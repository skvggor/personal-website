// @vitest-environment jsdom

import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
} from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import AnnouncementBar from "@/components/announcementBar/announcementBar";
import type { AnnouncementBarProps } from "@/components/announcementBar/announcementBar.d";
import { LanguageProvider } from "@/lib/i18n/context";

const config: AnnouncementBarProps["config"] = {
  enabled: true,
  text: "News",
  link: "https://example.com",
};

function renderBar(barConfig: AnnouncementBarProps["config"]) {
  return render(
    <LanguageProvider>
      <AnnouncementBar config={barConfig} />
    </LanguageProvider>,
  );
}

describe("AnnouncementBar", () => {
  beforeEach(() => {
    sessionStorage.clear();
  });

  afterEach(() => {
    cleanup();
  });

  it("shows the announcement and closes it", () => {
    renderBar(config);

    const link = screen.getByRole("link");

    expect(link.getAttribute("href")).toBe("https://example.com");
    expect(link.getAttribute("target")).toBe("_blank");

    act(() => {
      fireEvent.click(
        screen.getByRole("button", { name: "Close announcement" }),
      );
    });

    expect(screen.queryByRole("link")).toBeNull();
    expect(sessionStorage.getItem("announcement-dismissed")).toBe("News");
  });

  it("uses an internal link without target", () => {
    renderBar({ ...config, link: "/home" });

    expect(screen.getByRole("link").getAttribute("href")).toBe("/home");
    expect(screen.getByRole("link").getAttribute("target")).toBeNull();
  });

  it("stays hidden when disabled or already dismissed", () => {
    const { container, unmount } = renderBar({ ...config, enabled: false });

    expect(container.firstChild).toBeNull();
    unmount();

    sessionStorage.setItem("announcement-dismissed", "News");
    const dismissed = renderBar(config);

    expect(dismissed.container.firstChild).toBeNull();
  });

  it("translates the text when a translation key is present", () => {
    renderBar({ ...config, translationKey: "enter" });

    expect(screen.getByRole("link").textContent).toContain("enter");
  });
});
