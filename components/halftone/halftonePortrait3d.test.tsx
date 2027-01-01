// @vitest-environment jsdom

import { cleanup, fireEvent, render } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { DEFAULT_HALFTONE_CONFIG } from "@/lib/halftone/styles";
import HalftonePortrait3d from "./halftonePortrait3d";

describe("HalftonePortrait3d", () => {
  beforeEach(() => {
    Object.defineProperty(window, "matchMedia", {
      writable: true,
      value: vi.fn().mockImplementation(() => ({
        matches: true,
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
      })),
    });

    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockImplementation(
      () => null,
    );
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it("renders accessible portrait container and handles local pointer events", () => {
    const { getByRole } = render(
      <HalftonePortrait3d
        config={DEFAULT_HALFTONE_CONFIG}
        alt="Marcos Lima"
      />,
    );

    const container = getByRole("img", { name: "Marcos Lima" });
    fireEvent.pointerMove(container, { clientX: 120, clientY: 80 });
    fireEvent.pointerLeave(container);
    expect(container.textContent).toBe("");
  });

  it("attaches and cleans up window pointer listeners when trackWindowPointer is enabled", () => {
    const addSpy = vi.spyOn(window, "addEventListener");
    const removeSpy = vi.spyOn(window, "removeEventListener");

    const { unmount } = render(
      <HalftonePortrait3d
        config={DEFAULT_HALFTONE_CONFIG}
        alt="Marcos Lima"
        trackWindowPointer
      />,
    );

    expect(addSpy).toHaveBeenCalledWith("pointermove", expect.any(Function), {
      passive: true,
    });

    window.dispatchEvent(
      new MouseEvent("pointermove", { clientX: 200, clientY: 150 }),
    );
    document.dispatchEvent(new Event("mouseleave"));

    unmount();
    expect(removeSpy).toHaveBeenCalledWith("pointermove", expect.any(Function));
  });
});
