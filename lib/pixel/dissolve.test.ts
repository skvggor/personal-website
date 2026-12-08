import { describe, expect, it } from "vitest";
import { computeDissolvePadding, paintDissolveFrame } from "./dissolve";

function createSolidCircleBuffer(gridSize: number): Uint8ClampedArray {
  const buffer = new Uint8ClampedArray(gridSize * gridSize * 4);
  const center = (gridSize - 1) / 2;
  const radiusSq = (gridSize / 2 - 1) ** 2;

  for (let y = 0; y < gridSize; y += 1) {
    for (let x = 0; x < gridSize; x += 1) {
      const dx = x - center;
      const dy = y - center;
      if (dx * dx + dy * dy <= radiusSq) {
        const offset = (y * gridSize + x) * 4;
        buffer[offset] = 216;
        buffer[offset + 1] = 152;
        buffer[offset + 2] = 104;
        buffer[offset + 3] = 255;
      }
    }
  }

  return buffer;
}

function countVisiblePixels(data: Uint8ClampedArray): number {
  let count = 0;
  for (let i = 3; i < data.length; i += 4) {
    if (data[i] > 0) {
      count += 1;
    }
  }
  return count;
}

describe("pixel dissolve math", () => {
  it("computes minimum and proportional dissolve padding", () => {
    expect(computeDissolvePadding(16)).toBe(8);
    expect(computeDissolvePadding(48)).toBe(17);
  });

  it("preserves every pixel at progress 0 centered inside the padded canvas", () => {
    const gridSize = 16;
    const padding = 6;
    const source = createSolidCircleBuffer(gridSize);
    const frame = paintDissolveFrame(source, gridSize, 0, padding);

    expect(frame.width).toBe(gridSize + padding * 2);
    expect(frame.height).toBe(gridSize + padding * 2);
    expect(countVisiblePixels(frame.data)).toBe(countVisiblePixels(source));

    const centerOffset = ((8 + padding) * frame.width + (8 + padding)) * 4;
    expect(frame.data[centerOffset]).toBe(216);
    expect(frame.data[centerOffset + 3]).toBe(255);
  });

  it("scatters pixels into the padded region at intermediate progress and empties by 1", () => {
    const gridSize = 24;
    const padding = computeDissolvePadding(gridSize);
    const source = createSolidCircleBuffer(gridSize);

    const startCount = countVisiblePixels(
      paintDissolveFrame(source, gridSize, 0, padding).data,
    );
    const midFrame = paintDissolveFrame(source, gridSize, 0.5, padding);
    const lateFrame = paintDissolveFrame(source, gridSize, 0.85, padding);
    const endFrame = paintDissolveFrame(source, gridSize, 1, padding);

    const midCount = countVisiblePixels(midFrame.data);
    const lateCount = countVisiblePixels(lateFrame.data);

    expect(midCount).toBeGreaterThan(0);
    expect(midCount).toBeLessThan(startCount);
    expect(lateCount).toBeLessThan(midCount);
    expect(countVisiblePixels(endFrame.data)).toBe(0);

    let pixelsInPadding = 0;
    for (let y = 0; y < midFrame.height; y += 1) {
      for (let x = 0; x < midFrame.width; x += 1) {
        const insideCore =
          x >= padding &&
          x < padding + gridSize &&
          y >= padding &&
          y < padding + gridSize;
        if (
          !insideCore &&
          midFrame.data[(y * midFrame.width + x) * 4 + 3] > 0
        ) {
          pixelsInPadding += 1;
        }
      }
    }
    expect(pixelsInPadding).toBeGreaterThan(0);
  });

  it("handles zero padding and clips out-of-bounds scattered pixels safely", () => {
    const gridSize = 11;
    const source = new Uint8ClampedArray(gridSize * gridSize * 4).fill(255);
    const frame = paintDissolveFrame(source, gridSize, 0.45, 0);

    expect(frame.width).toBe(gridSize);
    expect(frame.height).toBe(gridSize);
    expect(countVisiblePixels(frame.data)).toBeLessThan(gridSize * gridSize);
  });
});
