// @vitest-environment jsdom

import { cleanup, render } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { LanguageProvider } from "@/lib/i18n/context";
import Home from "./page";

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
    delete document.documentElement.dataset.theme;
  });

  it("renders the pixel portrait, ambient background, and visible enter speech bubble", () => {
    const { container, getByLabelText, getAllByRole } = render(
      <LanguageProvider>
        <Home />
      </LanguageProvider>,
    );

    expect(getByLabelText("Marcos Lima")).toBeTruthy();
    const links = getAllByRole("link");
    expect(links.length).toBe(2);
    for (const link of links) {
      expect(link.getAttribute("href")).toBe("/home");
    }

    const enterBubbleLink = links[0];
    expect(enterBubbleLink.querySelector(".pharos")).not.toBeNull();
    expect(
      enterBubbleLink.querySelector('svg[viewBox="0 0 7 4"]'),
    ).not.toBeNull();
    expect(container.querySelector('[role="tooltip"]')).toBeNull();
  });

  it("adapts foreground color for light themes like terracotta", () => {
    document.documentElement.dataset.theme = "terracotta";
    const { container } = render(
      <LanguageProvider>
        <Home />
      </LanguageProvider>,
    );

    const main = container.querySelector("main");
    expect(main?.style.backgroundColor).toBe("rgb(216, 152, 104)");
  });
});
