// @vitest-environment jsdom

import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import Loading from "./loading";

describe("Home loading skeleton", () => {
  afterEach(() => {
    cleanup();
  });

  it("renders accessible halftone skeleton blocks", () => {
    render(<Loading />);

    const main = screen.getByLabelText("Loading");
    expect(main.getAttribute("aria-busy")).toBe("true");
    expect(screen.getAllByTestId("halftone-shimmer").length).toBeGreaterThan(5);
  });
});
