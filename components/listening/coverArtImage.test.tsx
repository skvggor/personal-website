// @vitest-environment jsdom

import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
} from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import CoverArtImage, {
  DEFAULT_COVER_ART,
} from "@/components/listening/coverArtImage";
import { LanguageProvider } from "@/lib/i18n/context";

describe("CoverArtImage", () => {
  afterEach(() => {
    cleanup();
    localStorage.clear();
    vi.restoreAllMocks();
  });

  it("shows the skeleton while loading and reveals the image on load", async () => {
    const onReady = vi.fn();

    render(
      <LanguageProvider>
        <CoverArtImage
          src="https://lastfm.freetls.fastly.net/i/u/174s/cover.jpg"
          alt="Cover art"
          width={56}
          height={56}
          showSleeveCrease={true}
          onReady={onReady}
        />
      </LanguageProvider>,
    );

    expect(screen.getByTestId("cover-skeleton")).toBeTruthy();
    const img = screen.getByAltText("Cover art");
    expect(img.className).toContain("opacity-0");

    await act(async () => {
      fireEvent.load(img);
      await Promise.resolve();
    });

    expect(screen.queryByTestId("cover-skeleton")).toBeNull();
    expect(img.className).toContain("opacity-100");
    expect(onReady).toHaveBeenCalledTimes(1);
  });

  it("falls back to default cover art when image fails to load", () => {
    const onReady = vi.fn();

    render(
      <LanguageProvider>
        <CoverArtImage
          src="https://lastfm.freetls.fastly.net/i/u/174s/broken.jpg"
          alt="Cover art"
          width={56}
          height={56}
          onReady={onReady}
        />
      </LanguageProvider>,
    );

    const brokenImg = screen.getByAltText("Cover art");
    fireEvent.error(brokenImg);

    const fallbackImg = screen.getByAltText("Cover art");
    expect(fallbackImg.getAttribute("src")).toContain(
      DEFAULT_COVER_ART.replace("/", ""),
    );

    fireEvent.error(fallbackImg);
    expect(screen.queryByTestId("cover-skeleton")).toBeNull();
    expect(onReady).toHaveBeenCalledTimes(1);
  });

  it("renders a blurred progressive preview while loading a larger image", async () => {
    const { container } = render(
      <LanguageProvider>
        <CoverArtImage
          src="https://lastfm.freetls.fastly.net/i/u/300x300/large.jpg"
          previewSrc="https://lastfm.freetls.fastly.net/i/u/174s/small.jpg"
          alt="Large cover"
          width={300}
          height={300}
        />
      </LanguageProvider>,
    );

    expect(screen.getByTestId("cover-skeleton")).toBeTruthy();
    expect(container.querySelectorAll("img").length).toBe(2);

    await act(async () => {
      fireEvent.load(screen.getByAltText("Large cover"));
      await Promise.resolve();
    });

    expect(screen.queryByTestId("cover-skeleton")).toBeNull();
    expect(container.querySelectorAll("img").length).toBe(1);
  });

  it("reveals immediately if the img element is already complete on mount", async () => {
    const completeDescriptor = Object.getOwnPropertyDescriptor(
      HTMLImageElement.prototype,
      "complete",
    );
    const widthDescriptor = Object.getOwnPropertyDescriptor(
      HTMLImageElement.prototype,
      "naturalWidth",
    );

    Object.defineProperty(HTMLImageElement.prototype, "complete", {
      configurable: true,
      get: () => true,
    });
    Object.defineProperty(HTMLImageElement.prototype, "naturalWidth", {
      configurable: true,
      get: () => 174,
    });

    try {
      await act(async () => {
        render(
          <LanguageProvider>
            <CoverArtImage
              src="https://lastfm.freetls.fastly.net/i/u/174s/cached.jpg"
              alt="Cached cover"
              width={56}
              height={56}
            />
          </LanguageProvider>,
        );
      });

      expect(screen.queryByTestId("cover-skeleton")).toBeNull();
    } finally {
      if (completeDescriptor) {
        Object.defineProperty(
          HTMLImageElement.prototype,
          "complete",
          completeDescriptor,
        );
      }
      if (widthDescriptor) {
        Object.defineProperty(
          HTMLImageElement.prototype,
          "naturalWidth",
          widthDescriptor,
        );
      }
    }
  });
});
