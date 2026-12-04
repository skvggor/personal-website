import { describe, expect, it } from "vitest";
import {
  computeFacetLabelTransform,
  computeInnerParallax,
  createInitialTracks,
  createRandomKeyframe,
  DEFAULT_HEXAGON_CONFIG,
  formatHexagonClipPath,
  formatHexagonSvgPoints,
  formatInnerParallaxTransform,
  getHexagonPoints,
  getRegularHexagonClipPath,
  getRegularHexagonKeyframes,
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

  it("formats SVG polygon points and computes an outward facet label transform", () => {
    const points = getHexagonPoints(getRegularHexagonKeyframes(0.48));
    const svgPoints = formatHexagonSvgPoints(points);
    expect(svgPoints.split(" ")).toHaveLength(6);

    const transform = computeFacetLabelTransform(points);
    expect(transform.x).toBeGreaterThan(50);
    expect(transform.y).toBeGreaterThan(80);
    expect(transform.angleDegrees).toBeCloseTo(-30, 1);

    const reversedTransform = computeFacetLabelTransform(points, 2, 3);
    expect(reversedTransform.angleDegrees).toBeCloseTo(-30, 1);
    expect(reversedTransform.x).toBeCloseTo(transform.x, 3);
    expect(reversedTransform.y).toBeCloseTo(transform.y, 3);

    const topLeftTransform = computeFacetLabelTransform(points, 4, 5);
    expect(topLeftTransform.x).toBeLessThan(20);
    expect(Math.abs(topLeftTransform.angleDegrees)).toBeLessThanOrEqual(90);
  });

  it("computes clamped 3D inner parallax transforms from polygon centroid and time", () => {
    const shiftedPoints = [
      { x: 60, y: 60 },
      { x: 60, y: 60 },
    ];
    const parallax = computeInnerParallax(shiftedPoints, 0);
    expect(parallax.translateXPercent).toBeGreaterThanOrEqual(-3.2);
    expect(parallax.translateXPercent).toBeLessThanOrEqual(3.2);
    expect(parallax.scale).toBe(1.09);

    const css = formatInnerParallaxTransform(parallax);
    expect(css).toContain("perspective(650px)");
    expect(css).toContain("translate3d(");
    expect(css).toContain("rotateX(");
    expect(css).toContain("rotateY(");
    expect(css).toContain("scale(1.09)");
  });
});
