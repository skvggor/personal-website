// @vitest-environment jsdom

import { cleanup, render } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import PixelMeltOverlay, { drawMeltFrame } from "./pixelMeltOverlay";

describe("PixelMeltOverlay", () => {
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it("draws pixelated magenta/cyan/white/sumi frames during active progress", () => {
    const fillRect = vi.fn();
    const ctx = {
      fillStyle: "",
      fillRect,
    } as unknown as CanvasRenderingContext2D;

    drawMeltFrame(ctx, 60, 20, 0.0, 0, 4, 0);
    expect(fillRect).not.toHaveBeenCalled();

    drawMeltFrame(ctx, 60, 20, 0.4, 0, 4, 8);
    expect(fillRect).toHaveBeenCalled();

    fillRect.mockClear();
    drawMeltFrame(ctx, 60, 20, 0.72, 0, 4, 16);
    expect(fillRect).toHaveBeenCalled();
  });

  it("triggers animation frames when triggerKey changes and respects disabled", () => {
    const clearRect = vi.fn();
    const fillRect = vi.fn();
    const mockCtx = {
      fillStyle: "",
      clearRect,
      fillRect,
    } as unknown as CanvasRenderingContext2D;

    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(
      mockCtx,
    );

    const rafCallbacks: FrameRequestCallback[] = [];
    vi.spyOn(window, "requestAnimationFrame").mockImplementation((cb) => {
      rafCallbacks.push(cb);
      return rafCallbacks.length;
    });
    vi.spyOn(window, "cancelAnimationFrame").mockImplementation(vi.fn());

    const { rerender, unmount } = render(
      <PixelMeltOverlay
        triggerKey="track-1"
        delay={0}
        cell={5}
        durationMs={500}
      />,
    );
    expect(rafCallbacks.length).toBe(0);

    rerender(
      <PixelMeltOverlay
        triggerKey="track-2"
        delay={0}
        cell={5}
        durationMs={500}
      />,
    );
    expect(rafCallbacks.length).toBe(1);

    const first = rafCallbacks[0];
    first(performance.now() + 200);
    expect(clearRect).toHaveBeenCalled();

    const last = rafCallbacks.at(-1);
    last?.(performance.now() + 2000);

    rerender(
      <PixelMeltOverlay
        triggerKey="track-3"
        disabled={true}
      />,
    );
    expect(rafCallbacks.length).toBe(2);

    unmount();
  });
});
