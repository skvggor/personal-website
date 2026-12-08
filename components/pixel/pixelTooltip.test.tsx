// @vitest-environment jsdom

import { cleanup, render } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { getPixelTheme } from "@/lib/pixel/palettes";
import PixelSpeechBubble from "./pixelSpeechBubble";
import PixelTooltip from "./pixelTooltip";

describe("PixelTooltip", () => {
  afterEach(() => {
    cleanup();
  });

  it("renders a pixelated tooltip bubble with crisp pixel text and pointer tail when visible", () => {
    const theme = getPixelTheme("terracotta");
    const { container, getByRole, getByText } = render(
      <PixelTooltip
        id="avatar-tooltip"
        text="Wow!"
        theme={theme}
        visible
      />,
    );

    const tooltip = getByRole("tooltip");
    expect(tooltip.id).toBe("avatar-tooltip");
    expect(tooltip.getAttribute("aria-hidden")).toBe("false");
    expect(tooltip.className).toContain("opacity-100");
    expect(getByText("Wow!")).toBeTruthy();

    const tail = container.querySelector("svg");
    expect(tail).not.toBeNull();
    expect(tail?.getAttribute("shape-rendering")).toBe("crispEdges");

    const pharos = container.querySelector(".pharos");
    expect(pharos).not.toBeNull();
  });

  it("hides visually and from assistive tech when visible is false", () => {
    const theme = getPixelTheme("sumi");
    const { container } = render(
      <PixelTooltip
        text="Wow!"
        theme={theme}
        visible={false}
      />,
    );

    const tooltip = container.querySelector('[role="tooltip"]');
    expect(tooltip?.getAttribute("aria-hidden")).toBe("true");
    expect(tooltip?.className).toContain("opacity-0");
  });

  it("supports upward tail direction and custom pixelUnit on PixelSpeechBubble", () => {
    const theme = getPixelTheme("ai");
    const { container, getByText } = render(
      <PixelSpeechBubble
        theme={theme}
        pixelUnit={3}
        tailDirection="up"
      >
        <span>ENTER</span>
      </PixelSpeechBubble>,
    );

    expect(getByText("ENTER")).toBeTruthy();
    const tail = container.querySelector("svg") as SVGSVGElement;
    expect(tail.getAttribute("width")).toBe("21");
    expect(tail.getAttribute("height")).toBe("12");
    expect(tail.style.transform).toContain("scaleY(-1)");
  });
});
