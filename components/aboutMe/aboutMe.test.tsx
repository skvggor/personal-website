// @vitest-environment jsdom

import { cleanup, render } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import AboutMe from "./aboutMe";

describe("AboutMe", () => {
  afterEach(() => {
    cleanup();
  });

  it("renders the Keep in touch heading", () => {
    const { getByRole } = render(<AboutMe />);
    expect(getByRole("heading", { name: "Keep in touch" })).toBeTruthy();
  });
});
