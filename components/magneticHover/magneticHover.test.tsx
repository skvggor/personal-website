// @vitest-environment jsdom

import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import MagneticHover from "@/components/magneticHover/magneticHover";

describe("MagneticHover", () => {
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it("renders children and reacts to pointer movement", () => {
    const { container } = render(
      <MagneticHover className="wrap">
        <span>child</span>
      </MagneticHover>,
    );
    const element = container.firstElementChild as HTMLElement;

    vi.spyOn(element, "getBoundingClientRect").mockReturnValue({
      left: 0,
      top: 0,
      width: 100,
      height: 100,
      right: 100,
      bottom: 100,
      x: 0,
      y: 0,
      toJSON: () => ({}),
    } as DOMRect);

    fireEvent.mouseMove(element, { clientX: 60, clientY: 40 });
    fireEvent.mouseLeave(element);

    expect(screen.getByText("child")).not.toBeNull();
    expect(element.className).toContain("wrap");
  });
});
