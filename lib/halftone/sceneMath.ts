import type { HalftoneViewMode } from "./styles";

export interface PointerTarget {
  readonly x: number;
  readonly y: number;
}

export interface OrbitAngles {
  readonly rotX: number;
  readonly rotY: number;
}

export interface LightVector {
  readonly x: number;
  readonly y: number;
  readonly z: number;
}

export interface OrientationSample {
  readonly beta: number | null;
  readonly gamma: number | null;
}

export interface OrientationBaseline {
  readonly beta: number;
  readonly gamma: number;
}

export function adjustOrientationBaseline(
  sample: OrientationBaseline,
  baseline: OrientationBaseline | null,
  maxTiltDeg = 16,
): OrientationBaseline {
  if (!baseline) {
    return { beta: sample.beta, gamma: sample.gamma };
  }

  const range = Math.max(1, maxTiltDeg);
  const beta = Math.max(
    sample.beta - range,
    Math.min(sample.beta + range, baseline.beta),
  );
  const gamma = Math.max(
    sample.gamma - range,
    Math.min(sample.gamma + range, baseline.gamma),
  );

  return { beta, gamma };
}

export function orientationToPointer(
  sample: OrientationSample,
  baseline: OrientationBaseline,
  maxTiltDeg = 16,
): PointerTarget | null {
  if (
    sample.beta === null ||
    sample.gamma === null ||
    Number.isNaN(sample.beta) ||
    Number.isNaN(sample.gamma)
  ) {
    return null;
  }

  const range = Math.max(1, maxTiltDeg);
  const nx = (sample.gamma - baseline.gamma) / range;
  const ny = -(sample.beta - baseline.beta) / range;

  return {
    x: Math.max(-1, Math.min(1, nx)) || 0,
    y: Math.max(-1, Math.min(1, ny)) || 0,
  };
}

const VIEW_MODE_INDEX: Record<HalftoneViewMode, number> = {
  halftone: 0,
  sculpt: 1,
  photo3d: 2,
  depth: 3,
};

export function viewModeToIndex(mode: HalftoneViewMode): number {
  return VIEW_MODE_INDEX[mode];
}

export function normalizePointer(
  clientX: number,
  clientY: number,
  rect: {
    readonly left: number;
    readonly top: number;
    readonly width: number;
    readonly height: number;
  },
): PointerTarget {
  if (rect.width <= 0 || rect.height <= 0) {
    return { x: 0, y: 0 };
  }
  const nx = ((clientX - rect.left) / rect.width) * 2 - 1;
  const ny = -(((clientY - rect.top) / rect.height) * 2 - 1);
  return {
    x: Math.max(-1, Math.min(1, nx)) || 0,
    y: Math.max(-1, Math.min(1, ny)) || 0,
  };
}

export function computeTargetAngles(
  pointer: PointerTarget,
  elapsedSec: number,
  autoRotate: boolean,
  maxTiltRad = 0.26,
): OrbitAngles {
  const idleY = autoRotate ? Math.sin(elapsedSec * 0.65) * 0.18 : 0;
  const idleX = autoRotate ? Math.sin(elapsedSec * 0.42) * 0.06 : 0;

  const targetY = pointer.x * 0.22 + idleY;
  const targetX = -pointer.y * 0.16 + idleX;

  return {
    rotX: Math.max(-maxTiltRad, Math.min(maxTiltRad, targetX)),
    rotY: Math.max(-maxTiltRad, Math.min(maxTiltRad, targetY)),
  };
}

export function dampAngle(
  current: number,
  target: number,
  lambda: number,
  dt: number,
): number {
  const factor = 1 - Math.exp(-Math.max(0, lambda) * Math.max(0, dt));
  return current + (target - current) * factor;
}

export function computeLightDirection(
  pointer: PointerTarget,
  elapsedSec: number,
  autoRotate: boolean,
): LightVector {
  const sweepX = autoRotate ? Math.cos(elapsedSec * 0.8) * 0.55 : 0;
  const sweepY = autoRotate ? Math.sin(elapsedSec * 0.55) * 0.22 : 0;

  const lx = 0.35 + pointer.x * 0.75 + sweepX;
  const ly = 0.42 + pointer.y * 0.55 + sweepY;
  const lz = 0.92;
  const len = Math.hypot(lx, ly, lz) || 1;

  return {
    x: lx / len,
    y: ly / len,
    z: lz / len,
  };
}
