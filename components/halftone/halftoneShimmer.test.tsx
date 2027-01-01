// @vitest-environment jsdom

import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import HalftoneShimmer from "./halftoneShimmer";

describe("HalftoneShimmer", () => {
  afterEach(() => {
    cleanup();
  });

  it("renders dual-layer 17-degree halftone dot shimmer markup", () => {
    render(<HalftoneShimmer className="opacity-80" />);

    const shimmer = screen.getByTestId("halftone-shimmer");
    expect(shimmer.getAttribute("aria-hidden")).toBe("true");
    expect(shimmer.className).toContain("opacity-80");
    expect(shimmer.querySelector(".halftone-dots-base")).not.toBeNull();
    expect(shimmer.querySelector(".halftone-dots-crest")).not.toBeNull();
    expect(shimmer.querySelector(".animate-halftone-shimmer")).not.toBeNull();
  });
});
