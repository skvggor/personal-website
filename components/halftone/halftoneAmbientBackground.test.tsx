// @vitest-environment jsdom

import { cleanup, render } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import HalftoneAmbientBackground, {
  drawHalftoneAmbientFrame,
} from "./halftoneAmbientBackground";
import HalftoneSpeechBubble from "./halftoneSpeechBubble";
import HalftoneTooltip from "./halftoneTooltip";

describe("halftone UI components", () => {
  const fillRect = vi.fn();
  const beginPath = vi.fn();
  const moveTo = vi.fn();
  const arc = vi.fn();
  const fill = vi.fn();
  const setTransform = vi.fn();
  let reducedMotion = true;

  beforeEach(() => {
    fillRect.mockClear();
    beginPath.mockClear();
    moveTo.mockClear();
    arc.mockClear();
    fill.mockClear();
    setTransform.mockClear();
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
          fillStyle: "",
          fillRect,
          beginPath,
          moveTo,
          arc,
          fill,
          setTransform,
        }) as unknown as CanvasRenderingContext2D,
    );
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it("draws halftone dot lattice frame onto canvas context", () => {
    const ctx = {
      fillStyle: "",
      fillRect,
      beginPath,
      moveTo,
      arc,
      fill,
    } as unknown as CanvasRenderingContext2D;

    drawHalftoneAmbientFrame({
      ctx,
      width: 200,
      height: 140,
      timeSeconds: 1.5,
      pointerX: 0.5,
      pointerY: 0.5,
    });
    expect(fillRect).toHaveBeenCalledWith(0, 0, 200, 140);
    expect(arc).toHaveBeenCalled();
    expect(fill).toHaveBeenCalledTimes(1);
  });

  it("renders HalftoneAmbientBackground in static and animated modes", () => {
    const { container, unmount } = render(
      <HalftoneAmbientBackground animated={false} />,
    );
    expect(container.querySelector("canvas")).not.toBeNull();
    expect(fill).toHaveBeenCalledTimes(1);
    unmount();

    reducedMotion = false;
    fill.mockClear();
    const frames: FrameRequestCallback[] = [];
    vi.spyOn(window, "requestAnimationFrame").mockImplementation((cb) => {
      frames.push(cb);
      return frames.length;
    });
    vi.spyOn(window, "cancelAnimationFrame").mockImplementation(vi.fn());

    render(<HalftoneAmbientBackground animated />);
    window.dispatchEvent(
      new MouseEvent("pointermove", { clientX: 200, clientY: 120 }),
    );
    window.dispatchEvent(new Event("resize"));

    expect(frames.length).toBe(1);
    frames[0](performance.now() + 100);
    expect(fill).toHaveBeenCalledTimes(1);
  });

  it("renders HalftoneSpeechBubble and HalftoneTooltip states", () => {
    const { getByText, rerender, container } = render(
      <HalftoneSpeechBubble>ENTER</HalftoneSpeechBubble>,
    );
    expect(getByText("ENTER")).toBeTruthy();

    rerender(
      <HalftoneTooltip
        id="tip"
        text="Wow!"
        visible={false}
      />,
    );
    const tooltip = container.querySelector('[role="tooltip"]');
    expect(tooltip?.getAttribute("aria-hidden")).toBe("true");
    expect(tooltip?.textContent).toContain("Wow!");

    rerender(
      <HalftoneTooltip
        id="tip"
        text="Wow!"
        visible
      />,
    );
    expect(tooltip?.getAttribute("aria-hidden")).toBe("false");
  });
});
