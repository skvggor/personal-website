import { describe, expect, it } from "vitest";
import { renderBitmapText } from "./bitmapFont";
import {
  hasJapaneseGlyphs,
  JAPANESE_GLYPH_SIZE,
  renderJapaneseBitmapText,
} from "./japaneseFont";

describe("japaneseFont", () => {
  it("detects supported Japanese characters", () => {
    expect(hasJapaneseGlyphs("おまかせ")).toBe(true);
    expect(hasJapaneseGlyphs("赤土")).toBe(true);
    expect(hasJapaneseGlyphs("ENTRAR")).toBe(false);
  });

  it("returns an empty bitmap for an empty string", () => {
    const bitmap = renderJapaneseBitmapText("");
    expect(bitmap).toEqual({
      width: 0,
      height: JAPANESE_GLYPH_SIZE,
      pixels: [],
    });
  });

  it("renders all omakase and theme kanji glyphs via renderBitmapText", () => {
    const glyphs = [
      "お",
      "ま",
      "か",
      "せ",
      "赤",
      "土",
      "墨",
      "抹",
      "茶",
      "和",
      "紙",
      "藍",
      "桜",
    ];

    for (const glyph of glyphs) {
      const bitmap = renderBitmapText(glyph, 1);
      expect(bitmap.width).toBe(JAPANESE_GLYPH_SIZE);
      expect(bitmap.height).toBe(JAPANESE_GLYPH_SIZE);
      expect(bitmap.pixels.length).toBeGreaterThan(20);
    }
  });

  it("renders multi-character Japanese strings and blanks unknown characters", () => {
    const omakase = renderBitmapText("おまかせ", 2);
    expect(omakase.width).toBe(4 * JAPANESE_GLYPH_SIZE + 3 * 2);
    expect(omakase.height).toBe(JAPANESE_GLYPH_SIZE);

    const mixed = renderJapaneseBitmapText("墨?");
    expect(mixed.width).toBe(2 * JAPANESE_GLYPH_SIZE + 1);
    expect(mixed.pixels.length).toBeGreaterThan(20);
  });
});
