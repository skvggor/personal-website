export type RgbColor = readonly [number, number, number];

export type PixelThemeId =
  | "terracotta"
  | "sumi"
  | "matcha"
  | "washi"
  | "ai"
  | "sakura";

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
    label: "墨",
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
  {
    id: "terracotta",
    label: "赤土",
    name: "Terracotta",
    swatch: "#d89868",
    bg: [216, 152, 104],
    bgLight: [224, 168, 120],
    ink: [30, 17, 8],
    paper: [244, 230, 208],
    border: [42, 24, 16],
    ramp4: [
      [30, 17, 8],
      [112, 64, 36],
      [190, 124, 78],
      [244, 230, 208],
    ],
    ramp6: [
      [28, 16, 8],
      [78, 42, 24],
      [136, 78, 46],
      [188, 120, 76],
      [224, 174, 132],
      [246, 232, 212],
    ],
    ambientTones: [
      [212, 146, 98],
      [220, 158, 112],
      [230, 172, 128],
    ],
  },
  {
    id: "ai",
    label: "藍",
    name: "Ai",
    swatch: "#1b3a4b",
    bg: [24, 52, 68],
    bgLight: [35, 77, 99],
    ink: [14, 30, 40],
    paper: [206, 224, 236],
    border: [122, 154, 176],
    ramp4: [
      [14, 30, 40],
      [44, 88, 112],
      [112, 154, 180],
      [206, 224, 236],
    ],
    ramp6: [
      [14, 28, 38],
      [30, 62, 82],
      [62, 106, 132],
      [108, 148, 174],
      [162, 192, 210],
      [214, 230, 240],
    ],
    ambientTones: [
      [24, 52, 68],
      [30, 64, 84],
      [40, 82, 106],
    ],
  },
  {
    id: "matcha",
    label: "抹茶",
    name: "Matcha",
    swatch: "#354028",
    bg: [48, 58, 36],
    bgLight: [66, 80, 48],
    ink: [24, 30, 18],
    paper: [220, 228, 204],
    border: [138, 152, 120],
    ramp4: [
      [24, 30, 18],
      [74, 90, 56],
      [140, 156, 118],
      [220, 228, 204],
    ],
    ramp6: [
      [22, 28, 16],
      [52, 64, 40],
      [92, 108, 72],
      [138, 152, 116],
      [182, 194, 164],
      [224, 232, 210],
    ],
    ambientTones: [
      [48, 58, 36],
      [56, 68, 42],
      [68, 82, 52],
    ],
  },
  {
    id: "washi",
    label: "和紙",
    name: "Washi",
    swatch: "#d8cab0",
    bg: [216, 202, 176],
    bgLight: [226, 214, 192],
    ink: [42, 24, 16],
    paper: [248, 242, 232],
    border: [74, 56, 44],
    ramp4: [
      [42, 24, 16],
      [118, 98, 78],
      [184, 168, 144],
      [248, 242, 232],
    ],
    ramp6: [
      [38, 24, 16],
      [86, 68, 52],
      [134, 116, 94],
      [178, 162, 138],
      [216, 204, 184],
      [248, 242, 232],
    ],
    ambientTones: [
      [212, 198, 172],
      [220, 208, 184],
      [230, 218, 196],
    ],
  },
  {
    id: "sakura",
    label: "桜",
    name: "Sakura",
    swatch: "#deb0b0",
    bg: [222, 176, 176],
    bgLight: [232, 192, 192],
    ink: [46, 26, 26],
    paper: [248, 236, 236],
    border: [92, 58, 58],
    ramp4: [
      [46, 26, 26],
      [128, 82, 82],
      [194, 142, 142],
      [248, 236, 236],
    ],
    ramp6: [
      [44, 24, 24],
      [96, 58, 58],
      [148, 98, 98],
      [190, 142, 142],
      [224, 188, 188],
      [248, 238, 238],
    ],
    ambientTones: [
      [218, 172, 172],
      [226, 184, 184],
      [236, 198, 198],
    ],
  },
];

export function getPixelTheme(themeId: PixelThemeId): PixelThemeConfig {
  return PIXEL_THEMES.find((theme) => theme.id === themeId) ?? PIXEL_THEMES[0];
}
