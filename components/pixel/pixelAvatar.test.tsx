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
  let reducedMotion = true;

  beforeEach(() => {
    putImageData.mockClear();
    drawImage.mockClear();
    clearRect.mockClear();
    reducedMotion = true;

    Object.defineProperty(window, "matchMedia", {
      writable: true,
      value: vi.fn().mockImplementation(() => ({
        matches: reducedMotion,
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

  it("renders PixelAvatar canvas and handles pointer hover and leave", () => {
    const theme = getPixelTheme("sumi");
    const { getByLabelText } = render(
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

    const canvas = getByLabelText("Marcos Lima") as HTMLCanvasElement;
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

    // Same logical cell should not trigger redundant repaint
    const callsSameCell = putImageData.mock.calls.length;
    fireEvent.pointerMove(canvas, { clientX: 161, clientY: 161 });
    expect(putImageData.mock.calls.length).toBe(callsSameCell);

    fireEvent.pointerLeave(canvas);
    expect(putImageData.mock.calls.length).toBeGreaterThan(callsSameCell);
  });

  it("animates PixelAvatar reveal when motion is allowed", () => {
    reducedMotion = false;
    const frames: FrameRequestCallback[] = [];
    vi.spyOn(window, "requestAnimationFrame").mockImplementation((cb) => {
      frames.push(cb);
      return frames.length;
    });
    vi.spyOn(window, "cancelAnimationFrame").mockImplementation(() => {});

    const theme = getPixelTheme("sumi");
    render(
      <PixelAvatar
        src="/profile.avif"
        alt="Marcos Lima animated"
        gridSize={16}
        styleMode="indexed"
        shape="circle"
        theme={theme}
        animateReveal
      />,
    );

    expect(frames.length).toBe(1);
    const start = performance.now();
    frames[0](start + 100);
    expect(frames.length).toBe(2);
    frames[1](start + 1000);
    expect(putImageData).toHaveBeenCalledTimes(2);
  });

  it("ignores pointer interactions when interactive is false", () => {
    const theme = getPixelTheme("sumi");
    const { getByLabelText } = render(
      <PixelAvatar
        src="/profile.avif"
        alt="Static avatar"
        gridSize={16}
        styleMode="indexed"
        shape="circle"
        theme={theme}
        interactive={false}
        animateReveal={false}
      />,
    );

    const canvas = getByLabelText("Static avatar");
    const callsBefore = putImageData.mock.calls.length;
    fireEvent.pointerMove(canvas, { clientX: 20, clientY: 20 });
    fireEvent.pointerLeave(canvas);
    expect(putImageData.mock.calls.length).toBe(callsBefore);
  });

  it("animates pixel dissolve and notifies completion when motion is allowed", () => {
    reducedMotion = false;
    const frames: FrameRequestCallback[] = [];
    vi.spyOn(window, "requestAnimationFrame").mockImplementation((cb) => {
      frames.push(cb);
      return frames.length;
    });
    const cancelSpy = vi
      .spyOn(window, "cancelAnimationFrame")
      .mockImplementation(() => {});

    const onDissolveComplete = vi.fn();
    const theme = getPixelTheme("terracotta");
    const { rerender, getByLabelText, unmount } = render(
      <PixelAvatar
        src="/profile.avif"
        alt="Dissolve avatar"
        gridSize={16}
        styleMode="indexed"
        shape="circle"
        theme={theme}
        animateReveal={false}
        dissolving={false}
        dissolveDurationMs={400}
        onDissolveComplete={onDissolveComplete}
      />,
    );

    const canvas = getByLabelText("Dissolve avatar") as HTMLCanvasElement;
    expect(canvas.width).toBe(16);

    putImageData.mockClear();
    rerender(
      <PixelAvatar
        src="/profile.avif"
        alt="Dissolve avatar"
        gridSize={16}
        styleMode="indexed"
        shape="circle"
        theme={theme}
        animateReveal={false}
        dissolving
        dissolveDurationMs={400}
        onDissolveComplete={onDissolveComplete}
      />,
    );

    expect(canvas.width).toBeGreaterThan(16);
    expect(canvas.style.position).toBe("absolute");
    expect(putImageData).toHaveBeenCalledTimes(1);
    expect(frames.length).toBe(1);

    fireEvent.pointerMove(canvas, { clientX: 20, clientY: 20 });
    expect(putImageData).toHaveBeenCalledTimes(1);

    const start = performance.now();
    frames[0](start + 150);
    expect(onDissolveComplete).not.toHaveBeenCalled();
    expect(frames.length).toBe(2);

    frames[1](start + 600);
    expect(onDissolveComplete).toHaveBeenCalledTimes(1);

    unmount();
    expect(cancelSpy).toHaveBeenCalled();
  });

  it("completes dissolve immediately when reduced motion is enabled", () => {
    reducedMotion = true;
    const onDissolveComplete = vi.fn();
    const theme = getPixelTheme("sumi");
    const { rerender } = render(
      <PixelAvatar
        src="/profile.avif"
        alt="Reduced motion dissolve"
        gridSize={16}
        styleMode="indexed"
        shape="circle"
        theme={theme}
        animateReveal={false}
        dissolving={false}
        onDissolveComplete={onDissolveComplete}
      />,
    );

    clearRect.mockClear();
    rerender(
      <PixelAvatar
        src="/profile.avif"
        alt="Reduced motion dissolve"
        gridSize={16}
        styleMode="indexed"
        shape="circle"
        theme={theme}
        animateReveal={false}
        dissolving
        onDissolveComplete={onDissolveComplete}
      />,
    );

    expect(clearRect).toHaveBeenCalled();
    expect(onDissolveComplete).toHaveBeenCalledTimes(1);
  });

  it("renders PixelAmbientBackground in static and animated modes with pointer and resize", () => {
    const theme = getPixelTheme("terracotta");
    const { container, unmount } = render(
      <PixelAmbientBackground
        theme={theme}
        pixelSize={8}
        animated={false}
      />,
    );

    const canvas = container.querySelector("canvas");
    expect(canvas).not.toBeNull();
    expect(canvas?.style.imageRendering).toBe("pixelated");
    expect(putImageData).toHaveBeenCalledTimes(1);
    unmount();

    reducedMotion = false;
    putImageData.mockClear();
    const frames: FrameRequestCallback[] = [];
    vi.spyOn(window, "requestAnimationFrame").mockImplementation((cb) => {
      frames.push(cb);
      return frames.length;
    });
    vi.spyOn(window, "cancelAnimationFrame").mockImplementation(() => {});

    render(
      <PixelAmbientBackground
        theme={theme}
        pixelSize={16}
        animated
      />,
    );

    window.dispatchEvent(
      new MouseEvent("pointermove", { clientX: 200, clientY: 120 }),
    );
    window.dispatchEvent(new Event("resize"));

    expect(frames.length).toBe(1);
    frames[0](performance.now() + 100);
    expect(putImageData).toHaveBeenCalledTimes(1);
  });
});
