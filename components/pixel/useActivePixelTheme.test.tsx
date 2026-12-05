// @vitest-environment jsdom

import { act, cleanup, render } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import type { PixelThemeId } from "@/lib/pixel/palettes";
import { useActivePixelTheme } from "./useActivePixelTheme";

function ThemeProbe({ fallback }: { readonly fallback?: PixelThemeId }) {
  const theme = useActivePixelTheme(fallback);
  return <span data-testid="theme-id">{theme.id}</span>;
}

describe("useActivePixelTheme", () => {
  afterEach(() => {
    cleanup();
    delete document.documentElement.dataset.theme;
  });

  it("uses fallback when no data-theme is set and reacts to theme changes", async () => {
    const { getByTestId } = render(<ThemeProbe fallback="sumi" />);
    expect(getByTestId("theme-id").textContent).toBe("sumi");

    await act(async () => {
      document.documentElement.dataset.theme = "matcha";
      await Promise.resolve();
    });
    expect(getByTestId("theme-id").textContent).toBe("matcha");

    await act(async () => {
      document.documentElement.dataset.theme = "unknown-theme";
      await Promise.resolve();
    });
    expect(getByTestId("theme-id").textContent).toBe("sumi");
  });
});
