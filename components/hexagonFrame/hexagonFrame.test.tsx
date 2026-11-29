// @vitest-environment jsdom
import { cleanup, render } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { getRegularHexagonClipPath } from "./geometry";
import HexagonFrame from "./hexagonFrame";

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe("HexagonFrame", () => {
  it("applies an animated hexagonal clip-path and cancels on unmount", () => {
    const callbacks: FrameRequestCallback[] = [];
    const requestFrameSpy = vi
      .spyOn(window, "requestAnimationFrame")
      .mockImplementation((callback) => {
        callbacks.push(callback);
        return 42;
      });
    const cancelFrameSpy = vi
      .spyOn(window, "cancelAnimationFrame")
      .mockImplementation(() => {});

    const { container, unmount } = render(
      <HexagonFrame className="h-20 w-20">
        <span>content</span>
      </HexagonFrame>,
    );

    const wrapper = container.firstElementChild as HTMLElement;
    expect(wrapper.className).toBe("h-20 w-20");
    expect(wrapper.style.clipPath).toBe(getRegularHexagonClipPath());
    expect(requestFrameSpy).toHaveBeenCalledTimes(1);

    callbacks[0]?.(performance.now() + 500);
    expect(wrapper.style.clipPath.startsWith("polygon(")).toBe(true);
    expect(requestFrameSpy).toHaveBeenCalledTimes(2);

    unmount();
    expect(cancelFrameSpy).toHaveBeenCalledWith(42);
  });

  it("keeps a static regular hexagon when prefers-reduced-motion is enabled", () => {
    Object.defineProperty(window, "matchMedia", {
      writable: true,
      value: vi.fn().mockReturnValue({ matches: true }),
    });
    const requestFrameSpy = vi.spyOn(window, "requestAnimationFrame");

    const { container } = render(
      <HexagonFrame>
        <span>content</span>
      </HexagonFrame>,
    );

    const wrapper = container.firstElementChild as HTMLElement;
    expect(wrapper.style.clipPath).toBe(getRegularHexagonClipPath());
    expect(requestFrameSpy).not.toHaveBeenCalled();
  });
});
