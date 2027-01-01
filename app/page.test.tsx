// @vitest-environment jsdom

import { cleanup, render } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { LanguageProvider } from "@/lib/i18n/context";
import { TransitionProvider } from "@/lib/transition/context";
import Home from "./page";

vi.mock("next/navigation", () => ({
  usePathname: () => "/",
  useRouter: () => ({
    push: vi.fn(),
    prefetch: vi.fn(),
  }),
}));

describe("Index page", () => {
  beforeEach(() => {
    Object.defineProperty(window, "matchMedia", {
      writable: true,
      value: vi.fn().mockImplementation(() => ({
        matches: true,
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
      })),
    });

    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockImplementation(
      () => null,
    );
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it("renders the 3D halftone portrait, ambient halftone canvas, and enter speech bubble", () => {
    const { container, getByLabelText, getAllByRole } = render(
      <TransitionProvider>
        <LanguageProvider>
          <Home />
        </LanguageProvider>
      </TransitionProvider>,
    );

    expect(getByLabelText("Marcos Lima")).toBeTruthy();
    expect(container.querySelector("canvas")).not.toBeNull();

    const links = getAllByRole("link");
    expect(links.length).toBe(2);
    for (const link of links) {
      expect(link.getAttribute("href")).toBe("/home");
    }

    const enterBubbleLink = links[0];
    expect(enterBubbleLink.textContent).toMatch(/ENTER|ENTRAR/);
    expect(container.querySelector('[role="tooltip"]')).toBeNull();
  });

  it("uses the sumi dark theme background", () => {
    const { container } = render(
      <TransitionProvider>
        <LanguageProvider>
          <Home />
        </LanguageProvider>
      </TransitionProvider>,
    );

    const main = container.querySelector("main");
    expect(main?.style.backgroundColor).toBe("rgb(22, 20, 17)");
  });
});
