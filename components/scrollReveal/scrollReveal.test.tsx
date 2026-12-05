// @vitest-environment jsdom

import { cleanup, render } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import ScrollReveal from "./scrollReveal";

describe("ScrollReveal", () => {
  afterEach(() => {
    cleanup();
  });

  it("renders children with default and explicit directions", () => {
    const { getByText, rerender } = render(
      <ScrollReveal>
        <span>Hello</span>
      </ScrollReveal>,
    );
    expect(getByText("Hello")).toBeTruthy();

    rerender(
      <ScrollReveal
        direction="left"
        delay={0.2}
      >
        <span>Left</span>
      </ScrollReveal>,
    );
    expect(getByText("Left")).toBeTruthy();
  });
});
