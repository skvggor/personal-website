export type HalftoneStyleId =
  | "grid"
  | "vertical-lines"
  | "horizontal-lines"
  | "angle-lines-1"
  | "angle-lines-2"
  | "angle-grid"
  | "horizontal-dots"
  | "vertical-dots"
  | "angle-dots-1"
  | "angle-dots-2"
  | "horizontal-zig-zag"
  | "vertical-zig-zag"
  | "ripple-lines"
  | "wavy-dots"
  | "wavelength"
  | "ripple-dots";

export type HalftoneFamily = "lines" | "dots" | "waves" | "organic";

export type HalftoneViewMode = "halftone" | "sculpt" | "photo3d" | "depth";

export interface HalftoneStyleDefinition {
  readonly id: HalftoneStyleId;
  readonly index: number;
  readonly label: string;
  readonly family: HalftoneFamily;
  readonly supportsWave: boolean;
  readonly defaultCellSize: number;
  readonly defaultWaveAmp: number;
  readonly defaultWaveFreq: number;
}

export interface HalftonePalette {
  readonly id: string;
  readonly label: string;
  readonly background: string;
  readonly ink: string;
  readonly invertTone: boolean;
}

export interface HalftoneConfig {
  readonly style: HalftoneStyleId;
  readonly paletteId: string;
  readonly viewMode: HalftoneViewMode;
  readonly cellSize: number;
  readonly angleDeg: number;
  readonly contrast: number;
  readonly brightness: number;
  readonly depthStrength: number;
  readonly lightMix: number;
  readonly waveAmp: number;
  readonly waveFreq: number;
  readonly animateWave: boolean;
  readonly invertTone: boolean;
  readonly autoRotate: boolean;
}

export const HALFTONE_STYLES: readonly HalftoneStyleDefinition[] = [
  {
    id: "grid",
    index: 0,
    label: "GRID",
    family: "dots",
    supportsWave: false,
    defaultCellSize: 7,
    defaultWaveAmp: 0,
    defaultWaveFreq: 0.16,
  },
  {
    id: "vertical-lines",
    index: 1,
    label: "VERTICAL LINES",
    family: "lines",
    supportsWave: false,
    defaultCellSize: 6,
    defaultWaveAmp: 0,
    defaultWaveFreq: 0.16,
  },
  {
    id: "horizontal-lines",
    index: 2,
    label: "HORIZONTAL LINES",
    family: "lines",
    supportsWave: false,
    defaultCellSize: 6,
    defaultWaveAmp: 0,
    defaultWaveFreq: 0.16,
  },
  {
    id: "angle-lines-1",
    index: 3,
    label: "ANGLE LINES 1",
    family: "lines",
    supportsWave: false,
    defaultCellSize: 6,
    defaultWaveAmp: 0,
    defaultWaveFreq: 0.16,
  },
  {
    id: "angle-lines-2",
    index: 4,
    label: "ANGLE LINES 2",
    family: "lines",
    supportsWave: false,
    defaultCellSize: 6,
    defaultWaveAmp: 0,
    defaultWaveFreq: 0.16,
  },
  {
    id: "angle-grid",
    index: 5,
    label: "ANGLE GRID",
    family: "dots",
    supportsWave: false,
    defaultCellSize: 7,
    defaultWaveAmp: 0,
    defaultWaveFreq: 0.16,
  },
  {
    id: "horizontal-dots",
    index: 6,
    label: "HORIZONTAL DOTS",
    family: "dots",
    supportsWave: false,
    defaultCellSize: 7,
    defaultWaveAmp: 0,
    defaultWaveFreq: 0.16,
  },
  {
    id: "vertical-dots",
    index: 7,
    label: "VERTICAL DOTS",
    family: "dots",
    supportsWave: false,
    defaultCellSize: 7,
    defaultWaveAmp: 0,
    defaultWaveFreq: 0.16,
  },
  {
    id: "angle-dots-1",
    index: 8,
    label: "ANGLE DOTS 1",
    family: "dots",
    supportsWave: false,
    defaultCellSize: 7,
    defaultWaveAmp: 0,
    defaultWaveFreq: 0.16,
  },
  {
    id: "angle-dots-2",
    index: 9,
    label: "ANGLE DOTS 2",
    family: "dots",
    supportsWave: false,
    defaultCellSize: 7,
    defaultWaveAmp: 0,
    defaultWaveFreq: 0.16,
  },
  {
    id: "horizontal-zig-zag",
    index: 10,
    label: "HORIZONTAL ZIG ZAG",
    family: "waves",
    supportsWave: true,
    defaultCellSize: 6,
    defaultWaveAmp: 1.25,
    defaultWaveFreq: 0.13,
  },
  {
    id: "vertical-zig-zag",
    index: 11,
    label: "VERTICAL ZIG ZAG",
    family: "waves",
    supportsWave: true,
    defaultCellSize: 6,
    defaultWaveAmp: 1.25,
    defaultWaveFreq: 0.13,
  },
  {
    id: "ripple-lines",
    index: 12,
    label: "RIPPLE LINES",
    family: "organic",
    supportsWave: true,
    defaultCellSize: 6,
    defaultWaveAmp: 1.15,
    defaultWaveFreq: 0.18,
  },
  {
    id: "wavy-dots",
    index: 13,
    label: "WAVY DOTS",
    family: "organic",
    supportsWave: true,
    defaultCellSize: 7,
    defaultWaveAmp: 0.9,
    defaultWaveFreq: 0.18,
  },
  {
    id: "wavelength",
    index: 14,
    label: "WAVELENGTH",
    family: "waves",
    supportsWave: true,
    defaultCellSize: 6,
    defaultWaveAmp: 0.85,
    defaultWaveFreq: 0.16,
  },
  {
    id: "ripple-dots",
    index: 15,
    label: "RIPPLE DOTS",
    family: "organic",
    supportsWave: true,
    defaultCellSize: 5.5,
    defaultWaveAmp: 0.1,
    defaultWaveFreq: 0.18,
  },
];

export const HALFTONE_PALETTES: readonly HalftonePalette[] = [
  {
    id: "sumi",
    label: "Sumi",
    background: "#161411",
    ink: "#d4c4a8",
    invertTone: true,
  },
  {
    id: "sumi-poster",
    label: "Sumi Poster",
    background: "#1c1a17",
    ink: "#d4c4a8",
    invertTone: true,
  },
  {
    id: "reference",
    label: "Slate Print",
    background: "#c5e4ed",
    ink: "#33445e",
    invertTone: false,
  },
  {
    id: "washi",
    label: "Washi Ink",
    background: "#e7decb",
    ink: "#1c1a17",
    invertTone: false,
  },
  {
    id: "vermilion",
    label: "Shu Red",
    background: "#1c1a17",
    ink: "#d65a47",
    invertTone: true,
  },
  {
    id: "indigo",
    label: "Aizome",
    background: "#e4e8ec",
    ink: "#1d3354",
    invertTone: false,
  },
];

export const DEFAULT_HALFTONE_CONFIG: HalftoneConfig = {
  style: "ripple-dots",
  paletteId: "sumi",
  viewMode: "halftone",
  cellSize: 5.5,
  angleDeg: 17,
  contrast: 2.2,
  brightness: 0.18,
  depthStrength: 0.78,
  lightMix: 0.24,
  waveAmp: 0.1,
  waveFreq: 0.18,
  animateWave: false,
  invertTone: true,
  autoRotate: false,
};

export const AVATAR_HALFTONE_CONFIG: HalftoneConfig = {
  ...DEFAULT_HALFTONE_CONFIG,
  paletteId: "sumi-poster",
  cellSize: 2.6,
};

export function getHalftoneStyle(
  styleId: HalftoneStyleId,
): HalftoneStyleDefinition {
  return (
    HALFTONE_STYLES.find((style) => style.id === styleId) ?? HALFTONE_STYLES[0]
  );
}

export function getHalftonePalette(paletteId: string): HalftonePalette {
  return (
    HALFTONE_PALETTES.find((palette) => palette.id === paletteId) ??
    HALFTONE_PALETTES[0]
  );
}

export function clampNumber(value: number, min: number, max: number): number {
  if (Number.isNaN(value)) {
    return min;
  }
  return Math.min(max, Math.max(min, value));
}

export function hexToNormalizedRgb(
  hex: string,
): readonly [number, number, number] {
  const cleaned = hex.trim().replace(/^#/, "");
  if (!/^[0-9a-fA-F]{6}$/.test(cleaned)) {
    return [0, 0, 0];
  }
  const r = Number.parseInt(cleaned.slice(0, 2), 16) / 255;
  const g = Number.parseInt(cleaned.slice(2, 4), 16) / 255;
  const b = Number.parseInt(cleaned.slice(4, 6), 16) / 255;
  return [r, g, b];
}

export function applyStylePreset(
  current: HalftoneConfig,
  styleId: HalftoneStyleId,
): HalftoneConfig {
  const preset = getHalftoneStyle(styleId);
  return {
    ...current,
    style: preset.id,
    cellSize: preset.defaultCellSize,
    waveAmp: preset.supportsWave ? preset.defaultWaveAmp : current.waveAmp,
    waveFreq: preset.supportsWave ? preset.defaultWaveFreq : current.waveFreq,
  };
}

export function applyPalettePreset(
  current: HalftoneConfig,
  paletteId: string,
): HalftoneConfig {
  const palette = getHalftonePalette(paletteId);
  return {
    ...current,
    paletteId: palette.id,
    invertTone: palette.invertTone,
  };
}
