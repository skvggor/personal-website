// @vitest-environment jsdom

import { cleanup, render } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import PixelText from "./pixelText";

describe("PixelText", () => {
  afterEach(() => {
    cleanup();
  });

  it("renders crisp pixel rects and accessible label for PixelText", () => {
    const { container, getByText } = render(
      <PixelText
        text="ENTRAR"
        pixelSize={2}
      />,
    );

    const svg = container.querySelector("svg");
    expect(svg).not.toBeNull();
    expect(svg?.getAttribute("shape-rendering")).toBe("crispEdges");
    expect(container.querySelectorAll("rect").length).toBeGreaterThan(20);
    expect(getByText("ENTRAR")).toBeTruthy();
  });

  it("omits screen-reader span when decorative is true", () => {
    const { queryByText } = render(
      <PixelText
        text="LAB"
        decorative
      />,
    );
    expect(queryByText("LAB")).toBeNull();
  });
});
