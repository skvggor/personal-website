// @vitest-environment jsdom
import { cleanup, render } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { getRegularHexagonClipPath } from "./geometry";
import HexagonFrame from "./hexagonFrame";

const originalMatchMedia = window.matchMedia;

afterEach(() => {
  cleanup();
  Object.defineProperty(window, "matchMedia", {
    writable: true,
    value: originalMatchMedia,
  });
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

  it("renders a live hexagonal halo and facet label synced to animation frames", () => {
    const callbacks: FrameRequestCallback[] = [];
    vi.spyOn(window, "requestAnimationFrame").mockImplementation((callback) => {
      callbacks.push(callback);
      return 7;
    });
    vi.spyOn(window, "cancelAnimationFrame").mockImplementation(() => {});

    const { container } = render(
      <HexagonFrame
        className="w-64 h-64"
        halo={{
          visible: true,
          glowColor: "rgba(230, 185, 110, 0.5)",
          ringColor: "rgba(240, 212, 160, 0.85)",
          label: "entrar",
        }}
      >
        <span>content</span>
      </HexagonFrame>,
    );

    const svg = container.querySelector("svg");
    const polygons = container.querySelectorAll("polygon");
    const label = container.querySelector("text");
    expect(svg).not.toBeNull();
    expect(polygons).toHaveLength(3);
    expect(label?.textContent).toBe("entrar");

    callbacks[0]?.(performance.now() + 250);
    expect(polygons[0]?.getAttribute("points")).toBeTruthy();
    expect(label?.getAttribute("transform")).toContain("translate(");
    const innerWrapper = container.querySelector(
      ".will-change-transform",
    ) as HTMLElement;
    expect(innerWrapper.style.transform).toContain("perspective(650px)");
  });
});
