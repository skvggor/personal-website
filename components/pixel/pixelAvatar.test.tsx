// @vitest-environment jsdom

import { cleanup, fireEvent, render } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { getPixelTheme } from "@/lib/pixel/palettes";
import PixelAmbientBackground from "./pixelAmbientBackground";
import PixelAvatar from "./pixelAvatar";

describe("pixel canvas components", () => {
  const putImageData = vi.fn();
  const drawImage = vi.fn();
  const clearRect = vi.fn();

  beforeEach(() => {
    putImageData.mockClear();
    drawImage.mockClear();
    clearRect.mockClear();

    Object.defineProperty(window, "matchMedia", {
      writable: true,
      value: vi.fn().mockImplementation(() => ({
        matches: true,
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
      })),
    });

    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockImplementation(
      () =>
        ({
          clearRect,
          drawImage,
          getImageData: (
            _x: number,
            _y: number,
            width: number,
            height: number,
          ) => ({
            data: new Uint8ClampedArray(width * height * 4).fill(180),
            width,
            height,
          }),
          createImageData: (width: number, height: number) => ({
            data: new Uint8ClampedArray(width * height * 4),
            width,
            height,
          }),
          putImageData,
          imageSmoothingEnabled: true,
          imageSmoothingQuality: "high",
        }) as unknown as CanvasRenderingContext2D,
    );

    vi.stubGlobal(
      "Image",
      class MockImage {
        onload: (() => void) | null = null;
        naturalWidth = 200;
        naturalHeight = 200;
        width = 200;
        height = 200;
        decoding = "async";

        set src(_value: string) {
          this.onload?.();
        }
      },
    );
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it("renders PixelAvatar canvas with pixelated image rendering and handles pointer hover", () => {
    const theme = getPixelTheme("sumi");
    const { getByRole } = render(
      <PixelAvatar
        src="/profile.avif"
        alt="Marcos Lima"
        gridSize={32}
        styleMode="bayer4"
        shape="octagon"
        theme={theme}
        animateReveal={false}
      />,
    );

    const canvas = getByRole("img", {
      name: "Marcos Lima",
    }) as HTMLCanvasElement;
    expect(canvas.style.imageRendering).toBe("pixelated");
    expect(putImageData).toHaveBeenCalled();

    vi.spyOn(canvas, "getBoundingClientRect").mockReturnValue({
      left: 0,
      top: 0,
      width: 320,
      height: 320,
      right: 320,
      bottom: 320,
      x: 0,
      y: 0,
      toJSON: () => ({}),
    });

    const callsBefore = putImageData.mock.calls.length;
    fireEvent.pointerMove(canvas, { clientX: 160, clientY: 160 });
    expect(putImageData.mock.calls.length).toBeGreaterThan(callsBefore);

    fireEvent.pointerLeave(canvas);
    expect(putImageData.mock.calls.length).toBeGreaterThan(callsBefore + 1);
  });

  it("renders PixelAmbientBackground canvas in static reduced-motion mode", () => {
    const theme = getPixelTheme("terracotta");
    const { container } = render(
      <PixelAmbientBackground
        theme={theme}
        pixelSize={8}
        animated={false}
      />,
    );

    const canvas = container.querySelector("canvas");
    expect(canvas).not.toBeNull();
    expect(canvas?.style.imageRendering).toBe("pixelated");
    expect(putImageData).toHaveBeenCalled();
  });
});
