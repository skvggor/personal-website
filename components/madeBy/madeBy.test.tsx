// @vitest-environment jsdom

import { cleanup, render } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import MadeBy from "./madeBy";

describe("MadeBy", () => {
  afterEach(() => {
    cleanup();
  });

  it("renders author credit linking to GitHub", () => {
    const { getByRole } = render(<MadeBy />);
    const link = getByRole("link", { name: "Marcos Lima" });
    expect(link.getAttribute("href")).toBe("https://github.com/skvggor");
  });
});
