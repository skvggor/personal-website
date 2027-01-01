import { describe, expect, it } from "vitest";
import { HALFTONE_FRAGMENT_SHADER, HALFTONE_VERTEX_SHADER } from "./shaders";
import {
  applyPalettePreset,
  applyStylePreset,
  clampNumber,
  DEFAULT_HALFTONE_CONFIG,
  getHalftonePalette,
  getHalftoneStyle,
  HALFTONE_PALETTES,
  HALFTONE_STYLES,
  hexToNormalizedRgb,
} from "./styles";

describe("halftone styles and shaders", () => {
  it("defines all 16 halftone styles with contiguous indices 0..15", () => {
    expect(HALFTONE_STYLES).toHaveLength(16);
    HALFTONE_STYLES.forEach((style, idx) => {
      expect(style.index).toBe(idx);
      expect(getHalftoneStyle(style.id)).toEqual(style);
    });
  });

  it("falls back to first style or palette for unknown ids", () => {
    expect(getHalftoneStyle("unknown" as never)).toEqual(HALFTONE_STYLES[0]);
    expect(getHalftonePalette("unknown")).toEqual(HALFTONE_PALETTES[0]);
  });

  it("converts valid and invalid hex colors to normalized RGB", () => {
    expect(hexToNormalizedRgb("#ffffff")).toEqual([1, 1, 1]);
    expect(hexToNormalizedRgb("#000000")).toEqual([0, 0, 0]);
    const [r, g, b] = hexToNormalizedRgb("#33445e");
    expect(r).toBeCloseTo(0x33 / 255, 5);
    expect(g).toBeCloseTo(0x44 / 255, 5);
    expect(b).toBeCloseTo(0x5e / 255, 5);
    expect(hexToNormalizedRgb("bad")).toEqual([0, 0, 0]);
  });

  it("clamps numbers safely including NaN", () => {
    expect(clampNumber(5, 0, 10)).toBe(5);
    expect(clampNumber(-2, 0, 10)).toBe(0);
    expect(clampNumber(20, 0, 10)).toBe(10);
    expect(clampNumber(Number.NaN, 1, 10)).toBe(1);
  });

  it("applies style and palette presets", () => {
    const waveConfig = applyStylePreset(DEFAULT_HALFTONE_CONFIG, "wavelength");
    expect(waveConfig.style).toBe("wavelength");
    expect(waveConfig.cellSize).toBe(6);
    expect(waveConfig.waveAmp).toBeCloseTo(0.85, 5);

    const gridConfig = applyStylePreset(waveConfig, "grid");
    expect(gridConfig.style).toBe("grid");
    expect(gridConfig.cellSize).toBe(7);
    expect(gridConfig.waveAmp).toBeCloseTo(0.85, 5);

    const printConfig = applyPalettePreset(gridConfig, "reference");
    expect(printConfig.paletteId).toBe("reference");
    expect(printConfig.invertTone).toBe(false);
  });

  it("exports non-empty vertex and fragment shaders covering all 16 styles", () => {
    expect(HALFTONE_VERTEX_SHADER).toContain("uDepthMap");
    expect(HALFTONE_FRAGMENT_SHADER).toContain("sampleScreenValue");
    for (let i = 0; i < 15; i += 1) {
      expect(HALFTONE_FRAGMENT_SHADER).toContain(`style == ${i}`);
    }
  });
});
