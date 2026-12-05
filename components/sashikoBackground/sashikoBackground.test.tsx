// @vitest-environment jsdom

import { cleanup, render } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import SashikoBackground from "./sashikoBackground";

describe("SashikoBackground", () => {
  afterEach(() => {
    cleanup();
  });

  it("renders desktop and mobile SVG code topology layers", () => {
    const { container } = render(<SashikoBackground />);
    const svgs = container.querySelectorAll("svg");
    expect(svgs.length).toBe(2);
    expect(container.querySelectorAll("line").length).toBeGreaterThan(20);
    expect(container.querySelectorAll("circle").length).toBe(6);
  });
});
