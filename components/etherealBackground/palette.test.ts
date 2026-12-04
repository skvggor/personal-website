import { describe, expect, it } from "vitest";
import {
  buildFallbackGradient,
  capBackgroundPixelRatio,
  createEtherealPalette,
  hslToRgb,
  rgbTupleToCss,
  rgbTupleToHex,
} from "./palette";

describe("etherealBackground palette", () => {
  it("converts HSL colors to normalized RGB tuples", () => {
    expect(hslToRgb(0, 0, 0.5)).toEqual([0.5, 0.5, 0.5]);

    const red = hslToRgb(0, 1, 0.5);
    expect(red[0]).toBeCloseTo(1, 5);
    expect(red[1]).toBeCloseTo(0, 5);
    expect(red[2]).toBeCloseTo(0, 5);

    const green = hslToRgb(120, 1, 0.5);
    expect(green[0]).toBeCloseTo(0, 5);
    expect(green[1]).toBeCloseTo(1, 5);
    expect(green[2]).toBeCloseTo(0, 5);

    const blue = hslToRgb(240, 1, 0.5);
    expect(blue[0]).toBeCloseTo(0, 5);
    expect(blue[1]).toBeCloseTo(0, 5);
    expect(blue[2]).toBeCloseTo(1, 5);

    const wrapped = hslToRgb(-60, 1, 0.25);
    const positive = hslToRgb(300, 1, 0.25);
    expect(wrapped[0]).toBeCloseTo(positive[0], 5);
    expect(wrapped[1]).toBeCloseTo(positive[1], 5);
    expect(wrapped[2]).toBeCloseTo(positive[2], 5);
  });

  it("formats RGB tuples as CSS rgb, rgba, and hex strings", () => {
    expect(rgbTupleToCss([1, 0.5, 0])).toBe("rgb(255, 128, 0)");
    expect(rgbTupleToCss([1, 0, 0.5], 0.4)).toBe("rgba(255, 0, 128, 0.40)");
    expect(rgbTupleToCss([-1, 2, 0.5], 1)).toBe("rgb(0, 255, 128)");
    expect(rgbTupleToHex([1, 0.5, 0])).toBe("#ff8000");
    expect(rgbTupleToHex([-0.5, 2, 0.02])).toBe("#00ff05");
  });

  it("creates normalized ethereal palettes from a random source", () => {
    const lowPalette = createEtherealPalette(() => 0);
    const highPalette = createEtherealPalette(() => 0.999);

    for (const palette of [lowPalette, highPalette]) {
      expect(palette.seed).toBeGreaterThanOrEqual(0);
      expect(palette.seed).toBeLessThanOrEqual(100);
      for (const tuple of [
        palette.base,
        palette.primary,
        palette.secondary,
        palette.tertiary,
        palette.highlight,
      ]) {
        expect(tuple).toHaveLength(3);
        for (const channel of tuple) {
          expect(channel).toBeGreaterThanOrEqual(0);
          expect(channel).toBeLessThanOrEqual(1);
        }
      }
    }
  });

  it("builds a multi-layer radial gradient CSS fallback", () => {
    const palette = createEtherealPalette(() => 0.42);
    const gradient = buildFallbackGradient(palette);
    expect(gradient).toContain("radial-gradient(");
    expect(gradient).toContain(rgbTupleToCss(palette.base));
  });

  it("caps device pixel ratio separately for coarse and fine pointers", () => {
    expect(capBackgroundPixelRatio(3, true)).toBe(1.25);
    expect(capBackgroundPixelRatio(3, false)).toBe(1.75);
    expect(capBackgroundPixelRatio(1, false)).toBe(1);
    expect(capBackgroundPixelRatio(0, false)).toBe(1);
    expect(capBackgroundPixelRatio(Number.NaN, true)).toBe(1);
  });
});
