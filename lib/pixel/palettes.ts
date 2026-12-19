export type RgbColor = readonly [number, number, number];

export type PixelThemeId = "sumi";

export interface PixelThemeConfig {
  readonly id: PixelThemeId;
  readonly label: string;
  readonly name: string;
  readonly swatch: string;
  readonly bg: RgbColor;
  readonly bgLight: RgbColor;
  readonly ink: RgbColor;
  readonly paper: RgbColor;
  readonly border: RgbColor;
  readonly ramp4: readonly [RgbColor, RgbColor, RgbColor, RgbColor];
  readonly ramp6: readonly [
    RgbColor,
    RgbColor,
    RgbColor,
    RgbColor,
    RgbColor,
    RgbColor,
  ];
  readonly ambientTones: readonly [RgbColor, RgbColor, RgbColor];
}

export function parseHexColor(hex: string): RgbColor {
  const cleaned = hex.trim().replace(/^#/, "");
  if (cleaned.length !== 6) {
    return [0, 0, 0];
  }
  const red = Number.parseInt(cleaned.slice(0, 2), 16);
  const green = Number.parseInt(cleaned.slice(2, 4), 16);
  const blue = Number.parseInt(cleaned.slice(4, 6), 16);
  if (Number.isNaN(red) || Number.isNaN(green) || Number.isNaN(blue)) {
    return [0, 0, 0];
  }
  return [red, green, blue];
}

export function rgbToCss(color: RgbColor): string {
  return `rgb(${color[0]}, ${color[1]}, ${color[2]})`;
}

export function luminance(color: RgbColor): number {
  return (0.2126 * color[0] + 0.7152 * color[1] + 0.0722 * color[2]) / 255;
}

export const PIXEL_THEMES: readonly PixelThemeConfig[] = [
  {
    id: "sumi",
    label: "Sumi",
    name: "Sumi",
    swatch: "#1c1a17",
    bg: [22, 20, 17],
    bgLight: [34, 30, 25],
    ink: [18, 16, 13],
    paper: [224, 210, 184],
    border: [138, 126, 106],
    ramp4: [
      [18, 16, 13],
      [74, 64, 50],
      [148, 134, 112],
      [224, 210, 184],
    ],
    ramp6: [
      [16, 14, 12],
      [52, 44, 36],
      [98, 82, 64],
      [148, 128, 102],
      [194, 174, 146],
      [234, 222, 200],
    ],
    ambientTones: [
      [22, 20, 17],
      [30, 27, 23],
      [42, 37, 31],
    ],
  },
];

export function getPixelTheme(
  themeId: PixelThemeId = "sumi",
): PixelThemeConfig {
  return PIXEL_THEMES.find((theme) => theme.id === themeId) ?? PIXEL_THEMES[0];
}
