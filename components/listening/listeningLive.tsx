"use client";

import { useEffect, useState } from "react";
import ListeningCard from "@/components/listening/listeningCard";
import ListeningLabel from "@/components/listening/listeningLabel";
import Loading from "@/components/loading/loading";
import type { ListeningTrack } from "@/lib/lastfm";

interface ListeningLiveProps {
  readonly initialTrack: ListeningTrack | null;
  readonly pollIntervalMs?: number;
}

interface ListeningApiResponse {
  readonly track: ListeningTrack | null;
}

const DEFAULT_POLL_INTERVAL_MS = 15_000;

function isSameTrack(
  a: ListeningTrack | null,
  b: ListeningTrack | null,
): boolean {
  if (a === b) {
    return true;
  }

  if (!a || !b) {
    return false;
  }

  return (
    a.coverArt === b.coverArt &&
    a.coverArtLarge === b.coverArtLarge &&
    a.artist === b.artist &&
    a.trackName === b.trackName &&
    a.album === b.album &&
    a.trackUrl === b.trackUrl &&
    a.profileUrl === b.profileUrl &&
    a.isPlaying === b.isPlaying
  );
}

async function fetchListeningTrack(
  signal: AbortSignal,
): Promise<ListeningTrack | null | undefined> {
  try {
    const response = await fetch("/api/listening", {
      cache: "no-store",
      signal,
    });

    if (!response.ok) {
      return undefined;
    }

    const data = (await response.json()) as ListeningApiResponse;
    return data.track ?? null;
  } catch {
    return undefined;
  }
}

export default function ListeningLive({
  initialTrack,
  pollIntervalMs = DEFAULT_POLL_INTERVAL_MS,
}: ListeningLiveProps) {
  const [track, setTrack] = useState<ListeningTrack | null>(initialTrack);

  useEffect(() => {
    let timerId: ReturnType<typeof setInterval> | null = null;
    let controller: AbortController | null = null;

    const refresh = async () => {
      controller?.abort();
      controller = new AbortController();

      const nextTrack = await fetchListeningTrack(controller.signal);

      if (nextTrack === undefined) {
        return;
      }

      setTrack((current) =>
        isSameTrack(current, nextTrack) ? current : nextTrack,
      );
    };

    const stopPolling = () => {
      if (timerId !== null) {
        clearInterval(timerId);
        timerId = null;
      }
      controller?.abort();
      controller = null;
    };

    const startPolling = () => {
      stopPolling();
      timerId = setInterval(() => {
        void refresh();
      }, pollIntervalMs);
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === "visible") {
        void refresh();
        startPolling();
      } else {
        stopPolling();
      }
    };

    if (document.visibilityState === "visible") {
      startPolling();
    }

    document.addEventListener("visibilitychange", handleVisibilityChange);

    return () => {
      stopPolling();
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, [pollIntervalMs]);

  if (!track) {
    return <Loading serviceName="last.fm" />;
  }

  return (
    <ListeningCard
      coverArt={track.coverArt}
      coverArtLarge={track.coverArtLarge}
      label={<ListeningLabel isPlaying={track.isPlaying} />}
      trackName={track.trackName}
      artist={track.artist}
      album={track.album}
      trackUrl={track.trackUrl}
      profileUrl={track.profileUrl}
      isPlaying={track.isPlaying}
    />
  );
}
