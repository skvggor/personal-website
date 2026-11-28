// @vitest-environment jsdom

import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
} from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import ThemeSelector from "@/components/themeSelector/themeSelector";
import { TransitionProvider } from "@/lib/transition/context";

function createStorageMock(): Storage {
  const store = new Map<string, string>();

  return {
    get length() {
      return store.size;
    },
    clear: () => store.clear(),
    getItem: (key: string) => store.get(key) ?? null,
    key: (index: number) => [...store.keys()][index] ?? null,
    removeItem: (key: string) => store.delete(key),
    setItem: (key: string, value: string) => store.set(key, value),
  };
}

function renderSelector() {
  return render(
    <TransitionProvider>
      <ThemeSelector />
    </TransitionProvider>,
  );
}

describe("ThemeSelector", () => {
  beforeEach(() => {
    Object.defineProperty(window, "localStorage", {
      configurable: true,
      writable: true,
      value: createStorageMock(),
    });
    window.matchMedia = vi.fn((query: string) => ({
      matches: false,
      media: query,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    })) as unknown as typeof window.matchMedia;
    document.documentElement.removeAttribute("data-theme");
  });

  afterEach(() => {
    cleanup();
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it("renders every theme", () => {
    renderSelector();

    expect(screen.getAllByRole("button")).toHaveLength(6);
  });

  it("applies a stored theme on mount", () => {
    localStorage.setItem("theme", "sumi");

    renderSelector();

    expect(document.documentElement.dataset.theme).toBe("sumi");
  });

  it("selects a theme and persists it", () => {
    vi.useFakeTimers();

    renderSelector();

    act(() => {
      fireEvent.click(screen.getByRole("button", { name: "Theme: 墨" }));
      vi.advanceTimersByTime(400);
    });

    expect(document.documentElement.dataset.theme).toBe("sumi");
    expect(localStorage.getItem("theme")).toBe("sumi");
  });

  it("uses the large layout on wide screens", () => {
    window.matchMedia = vi.fn((query: string) => ({
      matches: true,
      media: query,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    })) as unknown as typeof window.matchMedia;

    renderSelector();

    expect(
      screen.getByRole("button", { name: "Theme: 赤土" }).style.width,
    ).toBe("48px");
  });

  it("expands a theme while hovered", () => {
    renderSelector();

    const button = screen.getByRole("button", { name: "Theme: 赤土" });

    act(() => {
      fireEvent.pointerEnter(button);
    });

    expect(button.style.width).toBe("auto");

    act(() => {
      fireEvent.pointerLeave(button);
    });

    expect(button.style.width).toBe("40px");
  });
});
