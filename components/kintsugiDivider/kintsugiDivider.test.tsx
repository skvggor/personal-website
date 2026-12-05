// @vitest-environment jsdom

import { cleanup, render } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import KintsugiDivider from "./kintsugiDivider";

describe("KintsugiDivider", () => {
  beforeEach(() => {
    vi.stubGlobal(
      "IntersectionObserver",
      class MockIntersectionObserver {
        observe = vi.fn();
        unobserve = vi.fn();
        disconnect = vi.fn();
      },
    );
  });

  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  it("renders full and short divider variants", () => {
    const { container, rerender } = render(<KintsugiDivider />);
    expect(container.querySelector(".max-w-\\[300px\\]")).not.toBeNull();

    rerender(
      <KintsugiDivider
        variant="short"
        delay={0.2}
      />,
    );
    expect(container.querySelector(".w-\\[60px\\]")).not.toBeNull();
  });
});
