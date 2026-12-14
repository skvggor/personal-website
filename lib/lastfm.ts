export interface ListeningTrack {
  readonly coverArt: string;
  readonly coverArtLarge?: string;
  readonly artist: string;
  readonly trackName: string;
  readonly album?: string;
  readonly trackUrl?: string;
  readonly profileUrl?: string;
  readonly isPlaying: boolean;
}

interface LastFmImage {
  size: string;
  "#text": string;
}

interface LastFmTrack {
  name: string;
  url?: string;
  artist?: {
    "#text"?: string;
  };
  album?: {
    "#text"?: string;
  };
  image?: LastFmImage[];
  "@attr"?: {
    nowplaying?: string;
  };
}

interface LastFmRecentTracksResponse {
  recenttracks?: {
    track?: LastFmTrack[];
    "@attr"?: {
      user?: string;
    };
  };
}

const CACHE_TTL_MS = 10_000;
const DEFAULT_COVER_ART = "/default-cover-art.webp";

let cachedEntry: {
  readonly track: ListeningTrack;
  readonly expiresAt: number;
} | null = null;

let pendingRequest: Promise<ListeningTrack | null> | null = null;

export function clearLastFmCache(): void {
  cachedEntry = null;
  pendingRequest = null;
}

function getLastFmUrl(): string | undefined {
  return process.env.APP_ENV === "development"
    ? process.env.URL_LASTFM_API_DEV
    : process.env.URL_LASTFM_API_PROD;
}

function pickCoverArt(
  images: LastFmImage[] | undefined,
  preferredSizes: readonly string[],
): string {
  if (!images?.length) {
    return DEFAULT_COVER_ART;
  }

  for (const size of preferredSizes) {
    const match = images
      .find((image) => image.size === size)
      ?.["#text"]?.trim();
    if (match) {
      return match;
    }
  }

  return DEFAULT_COVER_ART;
}

function parseTrack(data: LastFmRecentTracksResponse): ListeningTrack | null {
  const currentTrack = data.recenttracks?.track?.[0];

  if (!currentTrack) {
    return null;
  }

  const coverArt = pickCoverArt(currentTrack.image, [
    "large",
    "extralarge",
    "medium",
    "small",
  ]);
  const coverArtLarge = pickCoverArt(currentTrack.image, [
    "extralarge",
    "large",
    "medium",
    "small",
  ]);
  const album = currentTrack.album?.["#text"]?.trim() || undefined;
  const trackUrl = currentTrack.url?.trim() || undefined;
  const username = data.recenttracks?.["@attr"]?.user?.trim();
  const profileUrl = username
    ? `https://www.last.fm/user/${encodeURIComponent(username)}`
    : undefined;

  return {
    coverArt,
    coverArtLarge,
    artist: currentTrack.artist?.["#text"] ?? "",
    trackName: currentTrack.name ?? "",
    ...(album ? { album } : {}),
    ...(trackUrl ? { trackUrl } : {}),
    ...(profileUrl ? { profileUrl } : {}),
    isPlaying: currentTrack["@attr"]?.nowplaying === "true",
  };
}

async function fetchLatestTrack(url: string): Promise<ListeningTrack | null> {
  try {
    const response = await fetch(url, {
      cache: "no-store",
    });

    if (!response.ok) {
      const body = await response.text().catch(() => "");
      const statusLabel = [response.status, response.statusText]
        .filter(Boolean)
        .join(" ");
      const details = body ? `: ${body}` : "";
      throw new Error(`Failed to fetch data (${statusLabel})${details}`);
    }

    const data = (await response.json()) as LastFmRecentTracksResponse;
    const track = parseTrack(data);

    if (track) {
      cachedEntry = {
        track,
        expiresAt: Date.now() + CACHE_TTL_MS,
      };
    }

    return track;
  } catch (error) {
    console.error("lib/lastfm", error);
    return null;
  }
}

export async function getLatestTrack(): Promise<ListeningTrack | null> {
  if (cachedEntry && Date.now() < cachedEntry.expiresAt) {
    return cachedEntry.track;
  }

  const url = getLastFmUrl();

  if (!url) {
    return null;
  }

  pendingRequest ??= fetchLatestTrack(url).finally(() => {
    pendingRequest = null;
  });

  return pendingRequest;
}
