import { luminance, type PixelThemeConfig, type RgbColor } from "./palettes";

export type PixelStyle = "bayer4" | "truecolor" | "duotone" | "indexed";
export type PixelFrameShape = "square" | "octagon" | "circle";

export interface PixelProcessOptions {
  readonly style: PixelStyle;
  readonly shape: PixelFrameShape;
  readonly theme: PixelThemeConfig;
  readonly showBorder?: boolean;
  readonly contrast?: number;
}

const BAYER_4X4: readonly (readonly number[])[] = [
  [0, 8, 2, 10],
  [12, 4, 14, 6],
  [3, 11, 1, 9],
  [15, 7, 13, 5],
];

const BAYER_8X8: readonly (readonly number[])[] = [
  [0, 32, 8, 40, 2, 34, 10, 42],
  [48, 16, 56, 24, 50, 18, 58, 26],
  [12, 44, 4, 36, 14, 46, 6, 38],
  [60, 28, 52, 20, 62, 30, 54, 22],
  [3, 35, 11, 43, 1, 33, 9, 41],
  [51, 19, 59, 27, 49, 17, 57, 25],
  [15, 47, 7, 39, 13, 45, 5, 37],
  [63, 31, 55, 23, 61, 29, 53, 21],
];

export function bayerThreshold4(x: number, y: number): number {
  const row = ((y % 4) + 4) % 4;
  const col = ((x % 4) + 4) % 4;
  return (BAYER_4X4[row][col] + 0.5) / 16;
}

export function bayerThreshold8(x: number, y: number): number {
  const row = ((y % 8) + 8) % 8;
  const col = ((x % 8) + 8) % 8;
  return (BAYER_8X8[row][col] + 0.5) / 64;
}

function clamp01(value: number): number {
  return Math.max(0, Math.min(1, value));
}

function clampByte(value: number): number {
  return Math.max(0, Math.min(255, Math.round(value)));
}

function applyContrast(value: number, contrast: number): number {
  return clamp01((value - 0.5) * contrast + 0.5);
}

export function isInsidePixelMask(
  x: number,
  y: number,
  size: number,
  shape: PixelFrameShape,
): boolean {
  if (x < 0 || y < 0 || x >= size || y >= size) {
    return false;
  }
  if (shape === "square") {
    return true;
  }

  const center = (size - 1) / 2;
  const dx = Math.abs(x - center);
  const dy = Math.abs(y - center);
  const radius = size / 2;

  if (shape === "circle") {
    return dx * dx + dy * dy <= (radius - 0.35) * (radius - 0.35);
  }

  // Pixel-stepped octagon: cut corners by ~28% of radius for crisp 45-degree pixel bevels
  const cornerLimit = radius * 1.42;
  return dx + dy <= cornerLimit;
}

export function isMaskBorderPixel(
  x: number,
  y: number,
  size: number,
  shape: PixelFrameShape,
): boolean {
  if (!isInsidePixelMask(x, y, size, shape)) {
    return false;
  }

  return (
    !isInsidePixelMask(x - 1, y, size, shape) ||
    !isInsidePixelMask(x + 1, y, size, shape) ||
    !isInsidePixelMask(x, y - 1, size, shape) ||
    !isInsidePixelMask(x, y + 1, size, shape)
  );
}

function mapToRamp(
  luma: number,
  threshold: number,
  ramp: readonly RgbColor[],
): RgbColor {
  const steps = ramp.length - 1;
  const scaled = luma * steps;
  const baseIndex = Math.floor(scaled);
  const fraction = scaled - baseIndex;
  const finalIndex = Math.min(
    steps,
    baseIndex + (fraction > threshold ? 1 : 0),
  );
  return ramp[finalIndex];
}

function quantizeTrueColor(
  rgb: RgbColor,
  threshold: number,
  contrast: number,
): RgbColor {
  const levels = 9;
  const ditherStrength = 0.45 / levels;

  const processChannel = (channel: number): number => {
    const normalized = applyContrast(channel / 255, contrast);
    const dithered = clamp01(normalized + (threshold - 0.5) * ditherStrength);
    const quantized = Math.round(dithered * levels) / levels;
    return clampByte(quantized * 255);
  };

  return [
    processChannel(rgb[0]),
    processChannel(rgb[1]),
    processChannel(rgb[2]),
  ];
}

export function applyPixelStyle(
  sourceRgba: Uint8ClampedArray,
  width: number,
  height: number,
  options: PixelProcessOptions,
): Uint8ClampedArray {
  const output = new Uint8ClampedArray(sourceRgba.length);
  const { style, shape, theme, showBorder = true, contrast = 1.14 } = options;
  const maskSize = Math.min(width, height);

  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const offset = (y * width + x) * 4;

      if (!isInsidePixelMask(x, y, maskSize, shape)) {
        output[offset] = 0;
        output[offset + 1] = 0;
        output[offset + 2] = 0;
        output[offset + 3] = 0;
        continue;
      }

      if (showBorder && isMaskBorderPixel(x, y, maskSize, shape)) {
        output[offset] = theme.border[0];
        output[offset + 1] = theme.border[1];
        output[offset + 2] = theme.border[2];
        output[offset + 3] = 255;
        continue;
      }

      const alpha = sourceRgba[offset + 3];
      if (alpha === 0) {
        output[offset] = theme.bg[0];
        output[offset + 1] = theme.bg[1];
        output[offset + 2] = theme.bg[2];
        output[offset + 3] = 255;
        continue;
      }

      const rgb: RgbColor = [
        sourceRgba[offset],
        sourceRgba[offset + 1],
        sourceRgba[offset + 2],
      ];
      const rawLuma = luminance(rgb);
      const adjustedLuma = applyContrast(rawLuma, contrast);

      let mapped: RgbColor;

      if (style === "bayer4") {
        mapped = mapToRamp(adjustedLuma, bayerThreshold4(x, y), theme.ramp4);
      } else if (style === "duotone") {
        const threshold = bayerThreshold8(x, y);
        mapped = adjustedLuma > threshold ? theme.paper : theme.ink;
      } else if (style === "indexed") {
        mapped = mapToRamp(adjustedLuma, bayerThreshold4(x, y), theme.ramp6);
      } else {
        mapped = quantizeTrueColor(rgb, bayerThreshold4(x, y), contrast);
      }

      output[offset] = mapped[0];
      output[offset + 1] = mapped[1];
      output[offset + 2] = mapped[2];
      output[offset + 3] = 255;
    }
  }

  return output;
}

export function sampleAmbientToneIndex(
  x: number,
  y: number,
  cols: number,
  rows: number,
  timeSeconds: number,
  pointerX: number,
  pointerY: number,
): 0 | 1 | 2 {
  const nx = cols > 1 ? x / (cols - 1) : 0.5;
  const ny = rows > 1 ? y / (rows - 1) : 0.5;

  const waveA = Math.sin(nx * 4.2 + timeSeconds * 0.28 + Math.cos(ny * 2.8));
  const waveB = Math.cos(ny * 3.6 - timeSeconds * 0.21 + nx * 1.9);
  const dx = nx - pointerX;
  const dy = ny - pointerY;
  const pointerGlow = Math.exp(-(dx * dx + dy * dy) * 7.5) * 0.32;

  const field = clamp01(0.42 + (waveA * 0.22 + waveB * 0.16) + pointerGlow);
  const threshold = bayerThreshold4(x, y);

  const scaled = field * 2;
  const base = Math.floor(scaled);
  const idx = Math.min(2, base + (scaled - base > threshold ? 1 : 0));
  return idx as 0 | 1 | 2;
}
