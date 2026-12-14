import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { clearLastFmCache, getLatestTrack } from "@/lib/lastfm";

function createTrackResponse(name: string, nowplaying?: string) {
  return new Response(
    JSON.stringify({
      recenttracks: {
        "@attr": { user: "skvggor" },
        track: [
          {
            name,
            url: `https://www.last.fm/music/Nujabes/_/${encodeURIComponent(name)}`,
            artist: { "#text": "Nujabes" },
            album: { "#text": "Modal Soul" },
            image: [
              { size: "small", "#text": "https://example.com/small.jpg" },
              { size: "large", "#text": "https://example.com/large.jpg" },
              {
                size: "extralarge",
                "#text": "https://example.com/extralarge.jpg",
              },
            ],
            ...(nowplaying ? { "@attr": { nowplaying } } : {}),
          },
        ],
      },
    }),
    { status: 200 },
  );
}

describe("getLatestTrack", () => {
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
    vi.restoreAllMocks();
    vi.useRealTimers();
    process.env = { ...originalEnv };
  });

  it("caches successful responses for 10 seconds and deduplicates concurrent calls", async () => {
    vi.useFakeTimers();
    const fetchMock = vi
      .fn()
      .mockImplementationOnce(async () =>
        createTrackResponse("Feather", "true"),
      )
      .mockImplementationOnce(async () =>
        createTrackResponse("Luv(sic)", "true"),
      );
    vi.stubGlobal("fetch", fetchMock);

    const [first, second] = await Promise.all([
      getLatestTrack(),
      getLatestTrack(),
    ]);

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(first?.trackName).toBe("Feather");
    expect(first?.coverArt).toBe("https://example.com/large.jpg");
    expect(first?.coverArtLarge).toBe("https://example.com/extralarge.jpg");
    expect(first?.album).toBe("Modal Soul");
    expect(first?.trackUrl).toBe("https://www.last.fm/music/Nujabes/_/Feather");
    expect(first?.profileUrl).toBe("https://www.last.fm/user/skvggor");
    expect(second?.trackName).toBe("Feather");

    const cached = await getLatestTrack();
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(cached?.trackName).toBe("Feather");

    vi.advanceTimersByTime(10_001);

    const refreshed = await getLatestTrack();
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(refreshed?.trackName).toBe("Luv(sic)");
  });

  it("falls back through available cover art sizes and default artwork", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            recenttracks: {
              track: [
                {
                  name: "Counting Stars",
                  artist: { "#text": "Nujabes" },
                  image: [
                    { size: "small", "#text": "https://example.com/small.jpg" },
                    { size: "extralarge", "#text": "   " },
                  ],
                },
              ],
            },
          }),
          { status: 200 },
        ),
      ),
    );

    const withSmallOnly = await getLatestTrack();
    expect(withSmallOnly?.coverArt).toBe("https://example.com/small.jpg");
    expect(withSmallOnly?.coverArtLarge).toBe("https://example.com/small.jpg");

    clearLastFmCache();
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            recenttracks: {
              track: [
                {
                  name: "Mystline",
                  artist: { "#text": "Nujabes" },
                },
              ],
            },
          }),
          { status: 200 },
        ),
      ),
    );

    const withoutImages = await getLatestTrack();
    expect(withoutImages?.coverArt).toBe("/default-cover-art.webp");
    expect(withoutImages?.coverArtLarge).toBe("/default-cover-art.webp");
  });

  it("returns null when no tracks are present", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        new Response(JSON.stringify({ recenttracks: { track: [] } }), {
          status: 200,
        }),
      ),
    );

    expect(await getLatestTrack()).toBeNull();
  });

  it("returns null without calling fetch when URL is missing", async () => {
    delete process.env.URL_LASTFM_API_PROD;
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);

    expect(await getLatestTrack()).toBeNull();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("logs status and body without leaking the API key on failure", async () => {
    const consoleErrorSpy = vi
      .spyOn(console, "error")
      .mockImplementation(() => {});
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        new Response(JSON.stringify({ message: "Pro Required", error: 33 }), {
          status: 403,
          statusText: "Forbidden",
        }),
      ),
    );

    expect(await getLatestTrack()).toBeNull();
    expect(consoleErrorSpy).toHaveBeenCalledTimes(1);
    const loggedError = consoleErrorSpy.mock.calls[0]?.[1] as Error;
    expect(loggedError.message).toContain("403 Forbidden");
    expect(loggedError.message).toContain("Pro Required");
    expect(loggedError.message).not.toContain("secret-key");
  });
});
