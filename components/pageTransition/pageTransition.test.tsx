// @vitest-environment jsdom

import { cleanup, render } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { TransitionProvider } from "@/lib/transition/context";
import PageTransition from "./pageTransition";

describe("PageTransition", () => {
  afterEach(() => {
    cleanup();
  });

  it("renders children visibly in the idle phase", () => {
    const { getByText } = render(
      <TransitionProvider>
        <PageTransition>
          <span>Content</span>
        </PageTransition>
      </TransitionProvider>,
    );
    expect(getByText("Content")).toBeTruthy();
  });
});
