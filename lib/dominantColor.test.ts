import { describe, expect, it } from "vitest";
import {
  extractDominantColorFromPixels,
  getContrastingInk,
  getVinylLabelSpec,
  invertRgbColor,
  resolveSameOriginImageUrl,
} from "@/lib/dominantColor";

function makePixels(
  colors: readonly (readonly [number, number, number, number])[],
) {
  const data = new Uint8ClampedArray(colors.length * 4);
  colors.forEach(([r, g, b, a], index) => {
    const offset = index * 4;
    data[offset] = r;
    data[offset + 1] = g;
    data[offset + 2] = b;
    data[offset + 3] = a;
  });
  return data;
}

describe("resolveSameOriginImageUrl", () => {
  it("returns empty, local, data, and blob URLs as-is", () => {
    expect(resolveSameOriginImageUrl("")).toBe("");
    expect(resolveSameOriginImageUrl("/cover.webp")).toBe("/cover.webp");
    expect(resolveSameOriginImageUrl("data:image/png;base64,abc")).toBe(
      "data:image/png;base64,abc",
    );
    expect(resolveSameOriginImageUrl("blob:https://example.com/1")).toBe(
      "blob:https://example.com/1",
    );
  });

  it("proxies remote URLs through Next.js image optimizer", () => {
    expect(
      resolveSameOriginImageUrl(
        "https://lastfm.freetls.fastly.net/i/u/300x300/cover.jpg",
      ),
    ).toBe(
      "/_next/image?url=https%3A%2F%2Flastfm.freetls.fastly.net%2Fi%2Fu%2F300x300%2Fcover.jpg&w=64&q=75",
    );
  });
});

describe("extractDominantColorFromPixels", () => {
  it("returns the dominant vibrant color while ignoring transparency, black, and white", () => {
    const pixels = makePixels([
      [0, 0, 0, 255],
      [255, 255, 255, 255],
      [200, 40, 40, 0],
      [120, 120, 120, 255],
      [122, 122, 122, 255],
      [210, 60, 40, 255],
      [214, 64, 42, 255],
    ]);

    expect(extractDominantColorFromPixels(pixels)).toBe("rgb(212, 62, 41)");
  });

  it("returns null when no usable pixels exist", () => {
    const pixels = makePixels([
      [0, 0, 0, 0],
      [10, 10, 10, 255],
      [245, 245, 245, 255],
    ]);

    expect(extractDominantColorFromPixels(pixels)).toBeNull();
  });
});

describe("invertRgbColor", () => {
  it("inverts valid rgb strings and leaves other values unchanged", () => {
    expect(invertRgbColor("rgb(212, 62, 41)")).toBe("rgb(43, 193, 214)");
    expect(invertRgbColor("hsl(120 55% 62%)")).toBe("hsl(120 55% 62%)");
  });
});

describe("getVinylLabelSpec", () => {
  it("generates deterministic label metadata from artist and album", () => {
    const first = getVinylLabelSpec("Nujabes", "Modal Soul");
    const same = getVinylLabelSpec(" nujabes ", "MODAL SOUL");
    const other = getVinylLabelSpec("J Dilla", "Donuts");

    expect(first).toEqual(same);
    expect(first.catalogCode).toMatch(/^NU-\d{3}$/);
    expect(other.catalogCode).toMatch(/^JD-\d{3}$/);
    expect(first).not.toEqual(other);
  });

  it("falls back to LP prefix when artist and album have few letters", () => {
    const spec = getVinylLabelSpec("1", "", "Track");
    expect(spec.catalogCode).toMatch(/^LP-\d{3}$/);
  });
});

describe("getContrastingInk", () => {
  it("picks dark ink on light labels and light ink on dark labels", () => {
    expect(getContrastingInk("rgb(240, 230, 210)")).toBe(
      "rgba(18, 14, 10, 0.82)",
    );
    expect(getContrastingInk("rgb(30, 24, 28)")).toBe(
      "rgba(248, 244, 236, 0.9)",
    );
    expect(getContrastingInk("hsl(120 55% 62%)")).toBe("rgba(18, 14, 10, 0.8)");
  });
});
