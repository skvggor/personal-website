import { describe, expect, it } from "vitest";
import {
  applyPixelStyle,
  bayerThreshold4,
  bayerThreshold8,
  isInsidePixelMask,
  isMaskBorderPixel,
  sampleAmbientToneIndex,
} from "./dither";
import {
  getPixelTheme,
  luminance,
  PIXEL_THEMES,
  parseHexColor,
  rgbToCss,
} from "./palettes";

describe("pixel palettes", () => {
  it("parses valid hex colors and falls back to black for invalid values", () => {
    expect(parseHexColor("#d89868")).toEqual([216, 152, 104]);
    expect(parseHexColor("1c1a17")).toEqual([28, 26, 23]);
    expect(parseHexColor("#fff")).toEqual([0, 0, 0]);
    expect(parseHexColor("#zzzzzz")).toEqual([0, 0, 0]);
  });

  it("formats rgb tuples to CSS strings and computes luminance", () => {
    expect(rgbToCss([10, 20, 30])).toBe("rgb(10, 20, 30)");
    expect(luminance([0, 0, 0])).toBe(0);
    expect(luminance([255, 255, 255])).toBeCloseTo(1, 5);
  });

  it("returns every configured theme by id", () => {
    for (const theme of PIXEL_THEMES) {
      expect(getPixelTheme(theme.id)).toEqual(theme);
    }
  });
});

describe("pixel dithering", () => {
  it("computes normalized Bayer thresholds including negative coordinates", () => {
    for (let y = -4; y < 8; y += 1) {
      for (let x = -4; x < 8; x += 1) {
        const t4 = bayerThreshold4(x, y);
        const t8 = bayerThreshold8(x, y);
        expect(t4).toBeGreaterThan(0);
        expect(t4).toBeLessThan(1);
        expect(t8).toBeGreaterThan(0);
        expect(t8).toBeLessThan(1);
      }
    }
  });

  it("masks square, octagon, and circle shapes with crisp borders", () => {
    expect(isInsidePixelMask(0, 0, 16, "square")).toBe(true);
    expect(isInsidePixelMask(-1, 0, 16, "square")).toBe(false);
    expect(isInsidePixelMask(0, 0, 16, "octagon")).toBe(false);
    expect(isInsidePixelMask(8, 8, 16, "octagon")).toBe(true);
    expect(isInsidePixelMask(0, 0, 16, "circle")).toBe(false);
    expect(isInsidePixelMask(8, 8, 16, "circle")).toBe(true);

    expect(isMaskBorderPixel(0, 0, 16, "square")).toBe(true);
    expect(isMaskBorderPixel(8, 8, 16, "square")).toBe(false);
    expect(isMaskBorderPixel(0, 0, 16, "octagon")).toBe(false);
  });

  it("processes RGBA buffers for all four pixel styles", () => {
    const size = 8;
    const source = new Uint8ClampedArray(size * size * 4);
    for (let i = 0; i < size * size; i += 1) {
      const value = Math.round((i / (size * size - 1)) * 255);
      source[i * 4] = value;
      source[i * 4 + 1] = value;
      source[i * 4 + 2] = value;
      source[i * 4 + 3] = i === 10 ? 0 : 255;
    }

    const theme = getPixelTheme("sumi");
    const styles = ["bayer4", "duotone", "indexed", "truecolor"] as const;

    for (const style of styles) {
      const result = applyPixelStyle(source, size, size, {
        style,
        shape: "octagon",
        theme,
        showBorder: true,
      });

      expect(result).toHaveLength(source.length);
      // Corner (0,0) is outside the octagon mask and must be transparent
      expect(result[3]).toBe(0);
      // Center pixel (4,4) must be opaque
      const centerOffset = (4 * size + 4) * 4;
      expect(result[centerOffset + 3]).toBe(255);
    }
  });

  it("samples ambient tone indices strictly in {0, 1, 2}", () => {
    const tones = new Set<number>();
    for (let y = 0; y < 12; y += 1) {
      for (let x = 0; x < 12; x += 1) {
        const tone = sampleAmbientToneIndex(x, y, 12, 12, 1.5, 0.5, 0.5);
        expect([0, 1, 2]).toContain(tone);
        tones.add(tone);
      }
    }
    expect(tones.size).toBeGreaterThanOrEqual(2);
  });
});
