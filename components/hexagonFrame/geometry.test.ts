import { describe, expect, it } from "vitest";
import {
  createInitialTracks,
  createRandomKeyframe,
  DEFAULT_HEXAGON_CONFIG,
  formatHexagonClipPath,
  getRegularHexagonClipPath,
  randomInRange,
  sampleVertexTrack,
  smoothstep,
} from "./geometry";

describe("hexagonFrame geometry", () => {
  it("clamps and eases values with smoothstep", () => {
    expect(smoothstep(-1)).toBe(0);
    expect(smoothstep(0)).toBe(0);
    expect(smoothstep(0.5)).toBe(0.5);
    expect(smoothstep(1)).toBe(1);
    expect(smoothstep(2)).toBe(1);
  });

  it("generates values inside the requested range", () => {
    expect(randomInRange(10, 20, () => 0)).toBe(10);
    expect(randomInRange(10, 20, () => 0.5)).toBe(15);
    expect(randomInRange(10, 20, () => 1)).toBe(20);
  });

  it("creates 6 initial vertex tracks within bounds", () => {
    const tracks = createInitialTracks(100, DEFAULT_HEXAGON_CONFIG, () => 0.5);
    expect(tracks).toHaveLength(6);
    for (const track of tracks) {
      expect(track.startTime).toBe(100);
      expect(track.from.radius).toBeGreaterThanOrEqual(
        DEFAULT_HEXAGON_CONFIG.minRadius,
      );
      expect(track.from.radius).toBeLessThanOrEqual(
        DEFAULT_HEXAGON_CONFIG.maxRadius,
      );
      expect(track.duration).toBeGreaterThanOrEqual(
        DEFAULT_HEXAGON_CONFIG.minDurationMs,
      );
      expect(track.duration).toBeLessThanOrEqual(
        DEFAULT_HEXAGON_CONFIG.maxDurationMs,
      );
    }
  });

  it("interpolates along a track and advances to a new target when finished", () => {
    const track = {
      from: { radius: 0.42, angleOffset: -0.1 },
      to: { radius: 0.5, angleOffset: 0.1 },
      startTime: 0,
      duration: 1000,
    };

    const mid = sampleVertexTrack(track, 500);
    expect(mid.keyframe.radius).toBeCloseTo(0.46, 5);
    expect(mid.keyframe.angleOffset).toBeCloseTo(0, 5);
    expect(mid.track).toBe(track);

    const next = sampleVertexTrack(
      track,
      1000,
      DEFAULT_HEXAGON_CONFIG,
      () => 0,
    );
    expect(next.track.startTime).toBe(1000);
    expect(next.track.from).toEqual(track.to);
    expect(next.track.to).toEqual(
      createRandomKeyframe(DEFAULT_HEXAGON_CONFIG, () => 0),
    );
    expect(next.keyframe).toEqual(track.to);
  });

  it("formats a 6-point CSS polygon clip-path", () => {
    const clipPath = getRegularHexagonClipPath(0.5);
    expect(clipPath.startsWith("polygon(")).toBe(true);
    expect(clipPath.endsWith(")")).toBe(true);
    const points = clipPath.slice("polygon(".length, -1).split(", ");
    expect(points).toHaveLength(6);
    expect(points[0]).toBe("50.00% 0.00%");
    expect(points[3]).toBe("50.00% 100.00%");
  });

  it("reflects custom vertex keyframes in formatted clip-path", () => {
    const keyframes = Array.from({ length: 6 }, () => ({
      radius: 0.4,
      angleOffset: 0,
    }));
    const clipPath = formatHexagonClipPath(keyframes);
    expect(clipPath).toContain("50.00% 10.00%");
  });
});
