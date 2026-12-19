// @vitest-environment jsdom

import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
} from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import LanguageSelector from "@/components/languageSelector/languageSelector";
import { LanguageProvider } from "@/lib/i18n/context";
import { TransitionProvider } from "@/lib/transition/context";

vi.mock("next/navigation", () => ({
  usePathname: () => "/home",
}));

function renderSelector() {
  return render(
    <TransitionProvider>
      <LanguageProvider>
        <LanguageSelector />
      </LanguageProvider>
    </TransitionProvider>,
  );
}

describe("LanguageSelector", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  afterEach(() => {
    cleanup();
    vi.useRealTimers();
  });

  it("renders both languages", () => {
    renderSelector();

    expect(screen.getAllByRole("button")).toHaveLength(2);
  });

  it("changes the locale through a transition", () => {
    vi.useFakeTimers();

    renderSelector();

    act(() => {
      fireEvent.click(screen.getByRole("button", { name: "PT" }));
      vi.advanceTimersByTime(360);
    });

    expect(localStorage.getItem("language")).toBe("pt-BR");
  });

  it("ignores a click on the active language", () => {
    vi.useFakeTimers();

    renderSelector();

    act(() => {
      fireEvent.click(screen.getByRole("button", { name: "EN" }));
      vi.advanceTimersByTime(360);
    });

    expect(localStorage.getItem("language")).toBeNull();
  });
});
