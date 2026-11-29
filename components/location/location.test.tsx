// @vitest-environment jsdom

import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import Location from "@/components/location/location";
import { LanguageProvider } from "@/lib/i18n/context";

describe("Location", () => {
  afterEach(() => {
    cleanup();
  });

  it("links to the map with a translated label", () => {
    render(
      <LanguageProvider>
        <Location />
      </LanguageProvider>,
    );

    const link = screen.getByRole("link");

    expect(link.getAttribute("href")).toContain("google.com/maps");
    expect(link.textContent?.length).toBeGreaterThan(0);
  });
});
