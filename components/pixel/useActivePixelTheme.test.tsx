// @vitest-environment jsdom

import { cleanup, render } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { useActivePixelTheme } from "./useActivePixelTheme";

function ThemeProbe() {
  const theme = useActivePixelTheme();
  return <span data-testid="theme-id">{theme.id}</span>;
}

describe("useActivePixelTheme", () => {
  afterEach(() => {
    cleanup();
  });

  it("always returns the sumi theme", () => {
    const { getByTestId } = render(<ThemeProbe />);
    expect(getByTestId("theme-id").textContent).toBe("sumi");
  });
});
