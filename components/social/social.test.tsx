// @vitest-environment jsdom

import { cleanup, render } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import Social from "./social";

describe("Social", () => {
  afterEach(() => {
    cleanup();
  });

  it("renders all four external social links", () => {
    const { getByTitle } = render(<Social />);
    expect(getByTitle("YouTube").getAttribute("href")).toBe(
      "https://youtube.com/@skvggor",
    );
    expect(getByTitle("GitHub").getAttribute("href")).toBe(
      "https://github.com/skvggor",
    );
    expect(getByTitle("LinkedIn").getAttribute("href")).toBe(
      "https://www.linkedin.com/in/marcker",
    );
    expect(getByTitle("Strava").getAttribute("href")).toBe(
      "https://www.strava.com/athletes/18616728",
    );
  });
});
