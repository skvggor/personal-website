// @vitest-environment jsdom

import { act, cleanup, render } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import Loading from "@/components/loading/loading";
import { LanguageProvider } from "@/lib/i18n/context";

describe("Loading", () => {
  afterEach(() => {
    cleanup();
    vi.useRealTimers();
  });

  it("shows the loading state and then the unavailable state", () => {
    vi.useFakeTimers();

    const { container } = render(
      <LanguageProvider>
        <Loading serviceName="Strava" />
      </LanguageProvider>,
    );

    expect(container.textContent).toContain("loading");

    act(() => {
      vi.advanceTimersByTime(7000);
    });

    expect(container.textContent).toContain("Strava");
    expect(container.querySelector(".animate-spin")).toBeNull();
  });
});
