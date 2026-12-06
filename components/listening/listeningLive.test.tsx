// @vitest-environment jsdom

import { act, cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import ListeningLive from "@/components/listening/listeningLive";
import { LanguageProvider } from "@/lib/i18n/context";
import type { ListeningTrack } from "@/lib/lastfm";

const INITIAL_TRACK: ListeningTrack = {
  coverArt: "https://example.com/feather.jpg",
  artist: "Nujabes",
  trackName: "Feather",
  isPlaying: true,
};

const NEXT_TRACK: ListeningTrack = {
  coverArt: "https://example.com/aruarian.jpg",
  artist: "Nujabes",
  trackName: "Aruarian Dance",
  isPlaying: false,
};

function setVisibilityState(state: DocumentVisibilityState) {
  Object.defineProperty(document, "visibilityState", {
    configurable: true,
    value: state,
  });
}

describe("ListeningLive", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    setVisibilityState("visible");
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
    vi.useRealTimers();
    setVisibilityState("visible");
  });

  it("polls /api/listening and updates when the track changes", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ track: INITIAL_TRACK }), { status: 200 }),
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ track: NEXT_TRACK }), { status: 200 }),
      );
    vi.stubGlobal("fetch", fetchMock);

    render(
      <LanguageProvider>
        <ListeningLive
          initialTrack={INITIAL_TRACK}
          pollIntervalMs={5000}
        />
      </LanguageProvider>,
    );

    expect(screen.getByText("Feather")).toBeTruthy();

    await act(async () => {
      await vi.advanceTimersByTimeAsync(5000);
    });

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(screen.getByText("Feather")).toBeTruthy();

    await act(async () => {
      await vi.advanceTimersByTimeAsync(5000);
    });

    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(screen.getByText("Aruarian Dance")).toBeTruthy();
    expect(screen.getByText("Last played")).toBeTruthy();
  });

  it("pauses polling when hidden and refreshes immediately when visible", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValue(
        new Response(JSON.stringify({ track: NEXT_TRACK }), { status: 200 }),
      );
    vi.stubGlobal("fetch", fetchMock);

    render(
      <LanguageProvider>
        <ListeningLive
          initialTrack={INITIAL_TRACK}
          pollIntervalMs={5000}
        />
      </LanguageProvider>,
    );

    setVisibilityState("hidden");
    act(() => {
      document.dispatchEvent(new Event("visibilitychange"));
    });

    await act(async () => {
      await vi.advanceTimersByTimeAsync(15_000);
    });

    expect(fetchMock).not.toHaveBeenCalled();

    setVisibilityState("visible");
    await act(async () => {
      document.dispatchEvent(new Event("visibilitychange"));
      await Promise.resolve();
    });

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(screen.getByText("Aruarian Dance")).toBeTruthy();
  });

  it("keeps showing the current track if a poll fails", async () => {
    vi.stubGlobal(
      "fetch",
      vi
        .fn()
        .mockResolvedValueOnce(new Response("error", { status: 500 }))
        .mockRejectedValueOnce(new Error("network error")),
    );

    render(
      <LanguageProvider>
        <ListeningLive
          initialTrack={INITIAL_TRACK}
          pollIntervalMs={5000}
        />
      </LanguageProvider>,
    );

    await act(async () => {
      await vi.advanceTimersByTimeAsync(10_000);
    });

    expect(screen.getByText("Feather")).toBeTruthy();
  });

  it("renders loading when initialTrack is null", () => {
    const { container } = render(
      <LanguageProvider>
        <ListeningLive initialTrack={null} />
      </LanguageProvider>,
    );

    expect(container.textContent).toContain("loading");
  });
});
