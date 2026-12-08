import { bayerThreshold4 } from "./dither";

export interface DissolveFrame {
  readonly width: number;
  readonly height: number;
  readonly data: Uint8ClampedArray;
}

const MAX_START_DELAY = 0.48;
const PIXEL_LIFETIME = 1 - MAX_START_DELAY;

function clamp01(value: number): number {
  return Math.max(0, Math.min(1, value));
}

function hash2d(x: number, y: number, seed: number): number {
  let value =
    Math.imul(x + 1, 374761393) ^
    Math.imul(y + 1, 668265263) ^
    Math.imul(seed + 1, 1442695041);
  value = Math.imul(value ^ (value >>> 13), 1274126177);
  return ((value ^ (value >>> 16)) >>> 0) / 4294967296;
}

export function computeDissolvePadding(gridSize: number): number {
  return Math.max(8, Math.round(gridSize * 0.35));
}

interface PixelScatterProfile {
  readonly startAt: number;
  readonly dirX: number;
  readonly dirY: number;
  readonly maxDistance: number;
  readonly fadeThreshold: number;
}

function computeScatterProfile(
  x: number,
  y: number,
  gridSize: number,
  padding: number,
): PixelScatterProfile {
  const center = (gridSize - 1) / 2;
  const dx = x - center;
  const dy = y - center;
  const radius = Math.hypot(dx, dy);
  const maxRadius = Math.max(1, gridSize / 2);
  const normalizedRadius = clamp01(radius / maxRadius);

  const hashA = hash2d(x, y, 1);
  const hashB = hash2d(x, y, 2);
  const bayer = bayerThreshold4(x, y);

  const startAt = clamp01(
    (1 - normalizedRadius) * 0.2 + bayer * 0.16 + hashA * 0.12,
  );
  const clampedStart = Math.min(MAX_START_DELAY, startAt);

  const baseAngle = radius > 0.001 ? Math.atan2(dy, dx) : hashB * Math.PI * 2;
  const angle = baseAngle + (hashB - 0.5) * 1.15;
  const dirX = Math.cos(angle);
  const dirY = Math.sin(angle) - 0.25;

  const travelRange = Math.max(6, padding * 0.9);
  const maxDistance = travelRange * (0.45 + 0.55 * hashA);

  return {
    startAt: clampedStart,
    dirX,
    dirY,
    maxDistance,
    fadeThreshold: bayer * 0.85,
  };
}

interface DissolveContext {
  readonly processed: Uint8ClampedArray;
  readonly output: Uint8ClampedArray;
  readonly gridSize: number;
  readonly padding: number;
  readonly paddedSize: number;
  readonly progress: number;
}

function isInsideBounds(x: number, y: number, size: number): boolean {
  return x >= 0 && x < size && y >= 0 && y < size;
}

function writePixelIfStronger(
  output: Uint8ClampedArray,
  dstOffset: number,
  source: Uint8ClampedArray,
  srcOffset: number,
  alpha: number,
): void {
  if (alpha < output[dstOffset + 3]) {
    return;
  }
  output[dstOffset] = source[srcOffset];
  output[dstOffset + 1] = source[srcOffset + 1];
  output[dstOffset + 2] = source[srcOffset + 2];
  output[dstOffset + 3] = alpha;
}

function paintScatteredPixel(
  context: DissolveContext,
  x: number,
  y: number,
  srcOffset: number,
  srcAlpha: number,
): void {
  const { processed, output, gridSize, padding, paddedSize, progress } =
    context;

  if (progress <= 0) {
    const dstOffset = ((y + padding) * paddedSize + (x + padding)) * 4;
    writePixelIfStronger(output, dstOffset, processed, srcOffset, srcAlpha);
    return;
  }

  const profile = computeScatterProfile(x, y, gridSize, padding);
  const localProgress = (progress - profile.startAt) / PIXEL_LIFETIME;
  if (localProgress >= 1) {
    return;
  }

  const activeT = Math.max(0, localProgress);
  const remaining = 1 - activeT;
  if (activeT > 0 && remaining < profile.fadeThreshold) {
    return;
  }

  const eased = activeT * activeT;
  const targetX = Math.round(
    x + padding + profile.dirX * eased * profile.maxDistance,
  );
  const targetY = Math.round(
    y + padding + profile.dirY * eased * profile.maxDistance,
  );

  if (!isInsideBounds(targetX, targetY, paddedSize)) {
    return;
  }

  const alphaSteps = Math.max(1, Math.ceil(remaining * 3));
  const steppedAlpha =
    activeT === 0 ? srcAlpha : Math.round((srcAlpha * alphaSteps) / 3);
  const dstOffset = (targetY * paddedSize + targetX) * 4;

  writePixelIfStronger(output, dstOffset, processed, srcOffset, steppedAlpha);
}

export function paintDissolveFrame(
  processed: Uint8ClampedArray,
  gridSize: number,
  progress: number,
  padding = 0,
): DissolveFrame {
  const safePadding = Math.max(0, Math.round(padding));
  const paddedSize = gridSize + safePadding * 2;
  const data = new Uint8ClampedArray(paddedSize * paddedSize * 4);
  const clampedProgress = clamp01(progress);

  if (clampedProgress >= 1) {
    return { width: paddedSize, height: paddedSize, data };
  }

  const context: DissolveContext = {
    processed,
    output: data,
    gridSize,
    padding: safePadding,
    paddedSize,
    progress: clampedProgress,
  };

  for (let y = 0; y < gridSize; y += 1) {
    for (let x = 0; x < gridSize; x += 1) {
      const srcOffset = (y * gridSize + x) * 4;
      const srcAlpha = processed[srcOffset + 3];
      if (srcAlpha > 0) {
        paintScatteredPixel(context, x, y, srcOffset, srcAlpha);
      }
    }
  }

  return { width: paddedSize, height: paddedSize, data };
}
