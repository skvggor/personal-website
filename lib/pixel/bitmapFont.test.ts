import { describe, expect, it } from "vitest";
import { renderBitmapText } from "./bitmapFont";

describe("bitmapFont", () => {
  it("returns empty bitmap for empty string", () => {
    const bitmap = renderBitmapText("");
    expect(bitmap.width).toBe(0);
    expect(bitmap.height).toBe(7);
    expect(bitmap.pixels).toEqual([]);
  });

  it("renders uppercase, lowercase, accented characters, and icons", () => {
    const enter = renderBitmapText("entrar →", 1);
    expect(enter.height).toBe(7);
    expect(enter.width).toBe(8 * 5 + 7);
    expect(enter.pixels.length).toBeGreaterThan(20);

    const accented = renderBitmapText("Ação");
    const plain = renderBitmapText("ACAO");
    expect(accented).toEqual(plain);
  });

  it("treats unknown characters as blank spaces without throwing", () => {
    const bitmap = renderBitmapText("?");
    expect(bitmap.width).toBe(5);
    expect(bitmap.pixels).toEqual([]);
  });
});
