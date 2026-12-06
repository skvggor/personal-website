// @vitest-environment jsdom

import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import Listening from "@/components/listening/listening";
import { LanguageProvider } from "@/lib/i18n/context";
import { clearLastFmCache } from "@/lib/lastfm";

describe("Listening", () => {
  const originalEnv = { ...process.env };

  beforeEach(() => {
    clearLastFmCache();
    process.env.APP_ENV = "production";
    process.env.URL_LASTFM_API_PROD =
      "https://ws.audioscrobbler.com/2.0/?method=user.getrecenttracks&api_key=secret-key";
    process.env.URL_LASTFM_API_DEV =
      "https://ws.audioscrobbler.com/2.0/?method=user.getrecenttracks&api_key=dev-key";
  });

  afterEach(() => {
    clearLastFmCache();
    cleanup();
    vi.restoreAllMocks();
    process.env = { ...originalEnv };
  });

  it("renders the currently playing track with its large cover art", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        new Response(
          JSON.stringify({
            recenttracks: {
              track: [
                {
                  name: "Nujabes - Feather",
                  artist: { "#text": "Nujabes" },
                  image: [
                    { size: "small", "#text": "https://example.com/small.jpg" },
                    { size: "large", "#text": "https://example.com/large.jpg" },
                  ],
                  "@attr": { nowplaying: "true" },
                },
              ],
            },
          }),
          { status: 200 },
        ),
      ),
    );

    const element = await Listening();
    render(<LanguageProvider>{element}</LanguageProvider>);

    expect(screen.getByText("Nujabes - Feather")).toBeTruthy();
    expect(screen.getByText("Nujabes")).toBeTruthy();
    expect(screen.getByText("Listening now")).toBeTruthy();
    expect(screen.getByAltText("Cover art").getAttribute("src")).toContain(
      "large.jpg",
    );
  });

  it("falls back to default cover art and last played label", async () => {
    process.env.APP_ENV = "development";
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          recenttracks: {
            track: [
              {
                name: "Aruarian Dance",
                artist: { "#text": "Nujabes" },
                image: [{ size: "large", "#text": "" }],
              },
            ],
          },
        }),
        { status: 200 },
      ),
    );
    vi.stubGlobal("fetch", fetchMock);

    const element = await Listening();
    render(<LanguageProvider>{element}</LanguageProvider>);

    expect(fetchMock).toHaveBeenCalledWith(process.env.URL_LASTFM_API_DEV, {
      cache: "no-store",
    });
    expect(screen.getByText("Last played")).toBeTruthy();
    expect(screen.getByAltText("Cover art").getAttribute("src")).toContain(
      "default-cover-art.webp",
    );
  });

  it("renders loading when the API URL is not configured", async () => {
    delete process.env.URL_LASTFM_API_PROD;
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);

    const element = await Listening();
    const { container } = render(
      <LanguageProvider>{element}</LanguageProvider>,
    );

    expect(fetchMock).not.toHaveBeenCalled();
    expect(container.textContent).toContain("loading");
  });

  it("logs status and response body without exposing the API key on failure", async () => {
    const errorBody = JSON.stringify({
      message: "Pro Required",
      error: 33,
    });
    const consoleErrorSpy = vi
      .spyOn(console, "error")
      .mockImplementation(() => {});
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        new Response(errorBody, {
          status: 403,
          statusText: "Forbidden",
        }),
      ),
    );

    const element = await Listening();
    const { container } = render(
      <LanguageProvider>{element}</LanguageProvider>,
    );

    expect(container.textContent).toContain("loading");
    expect(consoleErrorSpy).toHaveBeenCalledTimes(1);
    const loggedError = consoleErrorSpy.mock.calls[0]?.[1] as Error;
    expect(loggedError.message).toContain("403 Forbidden");
    expect(loggedError.message).toContain("Pro Required");
    expect(loggedError.message).not.toContain("secret-key");
  });
});
