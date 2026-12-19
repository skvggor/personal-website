interface ColorBucket {
  weight: number;
  rSum: number;
  gSum: number;
  bSum: number;
  count: number;
}

const QUANTIZE_STEP = 24;

function quantizeChannel(value: number): number {
  return Math.min(255, Math.round(value / QUANTIZE_STEP) * QUANTIZE_STEP);
}

function getSaturation(r: number, g: number, b: number): number {
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  if (max === 0) return 0;
  return (max - min) / max;
}

export function resolveSameOriginImageUrl(src: string): string {
  if (!src) return "";
  if (
    src.startsWith("/") ||
    src.startsWith("data:") ||
    src.startsWith("blob:")
  ) {
    return src;
  }
  return `/_next/image?url=${encodeURIComponent(src)}&w=64&q=75`;
}

export function extractDominantColorFromPixels(
  data: Uint8ClampedArray,
): string | null {
  const buckets = new Map<string, ColorBucket>();

  for (let i = 0; i + 3 < data.length; i += 4) {
    const r = data[i];
    const g = data[i + 1];
    const b = data[i + 2];
    const a = data[i + 3];

    if (a < 128) continue;

    const max = Math.max(r, g, b);
    const min = Math.min(r, g, b);
    if (max < 28 || min > 235) continue;

    const key = `${quantizeChannel(r)},${quantizeChannel(g)},${quantizeChannel(b)}`;
    const weight = 1 + getSaturation(r, g, b) * 2.5;
    const existing = buckets.get(key);

    if (existing) {
      existing.weight += weight;
      existing.rSum += r;
      existing.gSum += g;
      existing.bSum += b;
      existing.count += 1;
    } else {
      buckets.set(key, {
        weight,
        rSum: r,
        gSum: g,
        bSum: b,
        count: 1,
      });
    }
  }

  let best: ColorBucket | null = null;
  for (const bucket of buckets.values()) {
    if (!best || bucket.weight > best.weight) {
      best = bucket;
    }
  }

  if (!best) return null;

  const r = Math.round(best.rSum / best.count);
  const g = Math.round(best.gSum / best.count);
  const b = Math.round(best.bSum / best.count);
  return `rgb(${r}, ${g}, ${b})`;
}

const RGB_PATTERN = /^rgb\((\d+),\s*(\d+),\s*(\d+)\)$/;

function parseRgbColor(rgb: string): readonly [number, number, number] | null {
  const match = RGB_PATTERN.exec(rgb);
  if (!match) return null;
  return [Number(match[1]), Number(match[2]), Number(match[3])];
}

export function invertRgbColor(rgb: string): string {
  const parsed = parseRgbColor(rgb);
  if (!parsed) return rgb;
  return `rgb(${255 - parsed[0]}, ${255 - parsed[1]}, ${255 - parsed[2]})`;
}

export interface VinylLabelSpec {
  readonly layout: "band" | "split" | "minimal";
  readonly topText: string;
  readonly bottomText: string;
  readonly catalogCode: string;
  readonly sideLabel: string;
}

const TOP_MARKS = ["STEREO", "HI-FI", "MONO", "ANALOG", "EDITION"] as const;
const FORMAT_MARKS = ["33⅓", "45 RPM", "LP", "EP"] as const;
const SIDES = ["A", "B", "C", "D"] as const;

function fnv1aHash(input: string): number {
  let hash = 2166136261;
  for (let i = 0; i < input.length; i += 1) {
    hash ^= input.codePointAt(i) ?? 0;
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

function buildCatalogPrefix(artist: string, album: string): string {
  const cleaned = `${artist}${album}`.toUpperCase().replaceAll(/[^A-Z]/g, "");
  if (cleaned.length >= 2) {
    return cleaned.slice(0, 2);
  }
  return "LP";
}

export function getVinylLabelSpec(
  artist: string,
  album?: string,
  trackFallback = "",
): VinylLabelSpec {
  const salt = `${artist.trim().toLowerCase()}::${(album || trackFallback).trim().toLowerCase()}`;
  const hash = fnv1aHash(salt);
  const layouts = ["band", "split", "minimal"] as const;
  const layout = layouts[hash % layouts.length];
  const topText = TOP_MARKS[(hash >>> 3) % TOP_MARKS.length];
  const bottomText = FORMAT_MARKS[(hash >>> 6) % FORMAT_MARKS.length];
  const sideLabel = SIDES[(hash >>> 9) % SIDES.length];
  const catNumber = String(((hash >>> 12) % 900) + 100);
  const prefix = buildCatalogPrefix(artist, album ?? "");

  return {
    layout,
    topText,
    bottomText,
    catalogCode: `${prefix}-${catNumber}`,
    sideLabel,
  };
}

export function getContrastingInk(rgb: string): string {
  const parsed = parseRgbColor(rgb);
  if (!parsed) return "rgba(18, 14, 10, 0.8)";
  const luminance =
    (0.299 * parsed[0] + 0.587 * parsed[1] + 0.114 * parsed[2]) / 255;
  return luminance > 0.52
    ? "rgba(18, 14, 10, 0.82)"
    : "rgba(248, 244, 236, 0.9)";
}
