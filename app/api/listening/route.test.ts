import { afterEach, describe, expect, it, vi } from "vitest";
import { GET } from "@/app/api/listening/route";
import * as lastfm from "@/lib/lastfm";

describe("GET /api/listening", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("returns the latest track with no-store cache headers", async () => {
    const track: lastfm.ListeningTrack = {
      coverArt: "https://example.com/large.jpg",
      artist: "Nujabes",
      trackName: "Feather",
      isPlaying: true,
    };
    vi.spyOn(lastfm, "getLatestTrack").mockResolvedValue(track);

    const response = await GET();
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(response.headers.get("Cache-Control")).toBe("no-store");
    expect(body).toEqual({ track });
  });
});
