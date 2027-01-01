// @vitest-environment jsdom

import { cleanup, render } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import HalftoneMeltOverlay, {
  drawHalftoneMeltFrame,
} from "./halftoneMeltOverlay";

describe("HalftoneMeltOverlay", () => {
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it("draws sumi halftone dot sweeps during active progress", () => {
    const beginPath = vi.fn();
    const arc = vi.fn();
    const fill = vi.fn();
    const ctx = {
      fillStyle: "",
      beginPath,
      arc,
      fill,
    } as unknown as CanvasRenderingContext2D;

    drawHalftoneMeltFrame(ctx, 60, 20, 0.0, 0, 5);
    expect(arc).not.toHaveBeenCalled();

    drawHalftoneMeltFrame(ctx, 60, 20, 0.4, 0, 5);
    expect(arc).toHaveBeenCalled();
    expect(fill).toHaveBeenCalled();

    arc.mockClear();
    drawHalftoneMeltFrame(ctx, 60, 20, 0.72, 0, 5);
    expect(arc).toHaveBeenCalled();
  });

  it("triggers animation frames when triggerKey changes and respects disabled", () => {
    const clearRect = vi.fn();
    const beginPath = vi.fn();
    const arc = vi.fn();
    const fill = vi.fn();
    const mockCtx = {
      fillStyle: "",
      clearRect,
      beginPath,
      arc,
      fill,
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
      <HalftoneMeltOverlay
        triggerKey="track-1"
        delay={0}
        cell={5}
        durationMs={500}
      />,
    );
    expect(rafCallbacks.length).toBe(0);

    rerender(
      <HalftoneMeltOverlay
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
      <HalftoneMeltOverlay
        triggerKey="track-3"
        disabled={true}
      />,
    );
    expect(rafCallbacks.length).toBe(2);

    unmount();
  });
});
