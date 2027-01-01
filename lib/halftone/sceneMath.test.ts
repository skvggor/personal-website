import { describe, expect, it } from "vitest";
import {
  adjustOrientationBaseline,
  computeLightDirection,
  computeTargetAngles,
  dampAngle,
  normalizePointer,
  orientationToPointer,
  viewModeToIndex,
} from "./sceneMath";

describe("halftone 3D scene math", () => {
  it("maps view modes to shader indices", () => {
    expect(viewModeToIndex("halftone")).toBe(0);
    expect(viewModeToIndex("sculpt")).toBe(1);
    expect(viewModeToIndex("photo3d")).toBe(2);
    expect(viewModeToIndex("depth")).toBe(3);
  });

  it("normalizes pointer coordinates inside rect and handles degenerate rects", () => {
    expect(
      normalizePointer(50, 50, { left: 0, top: 0, width: 100, height: 100 }),
    ).toEqual({ x: 0, y: 0 });
    expect(
      normalizePointer(100, 0, { left: 0, top: 0, width: 100, height: 100 }),
    ).toEqual({ x: 1, y: 1 });
    expect(
      normalizePointer(-50, 500, { left: 0, top: 0, width: 100, height: 100 }),
    ).toEqual({ x: -1, y: -1 });
    expect(
      normalizePointer(10, 10, { left: 0, top: 0, width: 0, height: 100 }),
    ).toEqual({ x: 0, y: 0 });
  });

  it("computes clamped frontal parallax angles with and without autoRotate", () => {
    const manual = computeTargetAngles({ x: 1, y: -1 }, 1.2, false, 0.26);
    expect(manual.rotY).toBeCloseTo(0.22, 5);
    expect(manual.rotX).toBeCloseTo(0.16, 5);

    const clamped = computeTargetAngles({ x: 1, y: -1 }, 1.2, true, 0.2);
    expect(clamped.rotX).toBeLessThanOrEqual(0.2);
    expect(clamped.rotY).toBe(0.2);
  });

  it("smoothly damps angles toward target", () => {
    const mid = dampAngle(0, 1, 6, 0.1);
    expect(mid).toBeGreaterThan(0);
    expect(mid).toBeLessThan(1);
    expect(dampAngle(0.5, 1, 6, 0)).toBe(0.5);
  });

  it("returns a normalized 3D light direction vector", () => {
    const light = computeLightDirection({ x: 0.5, y: -0.25 }, 2.0, true);
    const len = Math.hypot(light.x, light.y, light.z);
    expect(len).toBeCloseTo(1, 5);
    expect(light.z).toBeGreaterThan(0);
  });

  it("adjusts baseline only when posture moves beyond max tilt range", () => {
    const initial = adjustOrientationBaseline({ beta: 50, gamma: 0 }, null, 16);
    expect(initial).toEqual({ beta: 50, gamma: 0 });

    const within = adjustOrientationBaseline(
      { beta: 60, gamma: -10 },
      initial,
      16,
    );
    expect(within).toEqual({ beta: 50, gamma: 0 });

    const shifted = adjustOrientationBaseline(
      { beta: 80, gamma: -30 },
      initial,
      16,
    );
    expect(shifted).toEqual({ beta: 64, gamma: -14 });
  });

  it("maps device orientation relative to baseline and clamps to [-1, 1]", () => {
    const baseline = { beta: 45, gamma: 0 };

    expect(orientationToPointer({ beta: 45, gamma: 0 }, baseline)).toEqual({
      x: 0,
      y: 0,
    });
    expect(orientationToPointer({ beta: 33, gamma: 12 }, baseline, 24)).toEqual(
      { x: 0.5, y: 0.5 },
    );
    expect(
      orientationToPointer({ beta: 100, gamma: -80 }, baseline, 24),
    ).toEqual({ x: -1, y: -1 });
    expect(
      orientationToPointer({ beta: null, gamma: 10 }, baseline),
    ).toBeNull();
  });
});
