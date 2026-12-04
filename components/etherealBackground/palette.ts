export type RgbTuple = readonly [number, number, number];

export interface EtherealPalette {
  readonly base: RgbTuple;
  readonly primary: RgbTuple;
  readonly secondary: RgbTuple;
  readonly tertiary: RgbTuple;
  readonly highlight: RgbTuple;
  readonly seed: number;
}

const ETHEREAL_ACCENT_BANDS: ReadonlyArray<readonly [number, number]> = [
  [175, 208],
  [258, 295],
  [325, 355],
  [145, 172],
  [16, 34],
];

function wrapHue(degrees: number): number {
  const normalized = degrees % 360;
  return normalized < 0 ? normalized + 360 : normalized;
}

function randomBetween(min: number, max: number, random: () => number): number {
  return min + (max - min) * random();
}

export function hslToRgb(
  hueDegrees: number,
  saturation: number,
  lightness: number,
): RgbTuple {
  const hue = wrapHue(hueDegrees) / 360;
  const s = Math.max(0, Math.min(1, saturation));
  const l = Math.max(0, Math.min(1, lightness));

  if (s === 0) {
    return [l, l, l];
  }

  const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
  const p = 2 * l - q;

  const channel = (offset: number): number => {
    let t = hue + offset;
    if (t < 0) t += 1;
    if (t > 1) t -= 1;
    if (t < 1 / 6) return p + (q - p) * 6 * t;
    if (t < 1 / 2) return q;
    if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6;
    return p;
  };

  return [channel(1 / 3), channel(0), channel(-1 / 3)];
}

export const INITIAL_BACKGROUND_HEX = "#120c07";

export function rgbTupleToCss(rgb: RgbTuple, alpha = 1): string {
  const red = Math.round(Math.max(0, Math.min(1, rgb[0])) * 255);
  const green = Math.round(Math.max(0, Math.min(1, rgb[1])) * 255);
  const blue = Math.round(Math.max(0, Math.min(1, rgb[2])) * 255);
  if (alpha >= 1) {
    return `rgb(${red}, ${green}, ${blue})`;
  }
  return `rgba(${red}, ${green}, ${blue}, ${alpha.toFixed(2)})`;
}

export function rgbTupleToHex(rgb: RgbTuple): string {
  const toHex = (channel: number) =>
    Math.round(Math.max(0, Math.min(1, channel)) * 255)
      .toString(16)
      .padStart(2, "0");
  return `#${toHex(rgb[0])}${toHex(rgb[1])}${toHex(rgb[2])}`;
}

export function createEtherealPalette(
  random: () => number = Math.random,
): EtherealPalette {
  const bandIndex = Math.min(
    ETHEREAL_ACCENT_BANDS.length - 1,
    Math.floor(random() * ETHEREAL_ACCENT_BANDS.length),
  );
  const [bandMin, bandMax] = ETHEREAL_ACCENT_BANDS[bandIndex];

  const primaryHue = randomBetween(36, 52, random);
  const secondaryHue = randomBetween(bandMin, bandMax, random);
  const tertiaryShift =
    (random() < 0.5 ? -1 : 1) * randomBetween(55, 115, random);
  const tertiaryHue = wrapHue(secondaryHue + tertiaryShift);
  const baseHue = wrapHue(random() < 0.5 ? primaryHue - 10 : secondaryHue - 12);

  return {
    base: hslToRgb(
      baseHue,
      randomBetween(0.32, 0.5, random),
      randomBetween(0.05, 0.08, random),
    ),
    primary: hslToRgb(
      primaryHue,
      randomBetween(0.62, 0.84, random),
      randomBetween(0.42, 0.54, random),
    ),
    secondary: hslToRgb(
      secondaryHue,
      randomBetween(0.46, 0.72, random),
      randomBetween(0.32, 0.46, random),
    ),
    tertiary: hslToRgb(
      tertiaryHue,
      randomBetween(0.44, 0.68, random),
      randomBetween(0.3, 0.44, random),
    ),
    highlight: hslToRgb(
      wrapHue(primaryHue + randomBetween(-8, 16, random)),
      randomBetween(0.55, 0.78, random),
      randomBetween(0.68, 0.78, random),
    ),
    seed: randomBetween(0, 100, random),
  };
}

export function buildFallbackGradient(palette: EtherealPalette): string {
  return [
    `radial-gradient(circle at 22% 28%, ${rgbTupleToCss(palette.primary, 0.42)}, transparent 58%)`,
    `radial-gradient(circle at 78% 24%, ${rgbTupleToCss(palette.secondary, 0.45)}, transparent 55%)`,
    `radial-gradient(circle at 68% 78%, ${rgbTupleToCss(palette.tertiary, 0.4)}, transparent 60%)`,
    `radial-gradient(circle at 30% 76%, ${rgbTupleToCss(palette.highlight, 0.2)}, transparent 52%)`,
    rgbTupleToCss(palette.base),
  ].join(", ");
}

export function capBackgroundPixelRatio(
  devicePixelRatio: number,
  isCoarsePointer: boolean,
): number {
  const safeRatio =
    Number.isFinite(devicePixelRatio) && devicePixelRatio > 0
      ? devicePixelRatio
      : 1;
  return Math.min(safeRatio, isCoarsePointer ? 1.25 : 1.75);
}
