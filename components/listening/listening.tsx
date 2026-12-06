import ListeningCard from "@/components/listening/listeningCard";
import ListeningLabel from "@/components/listening/listeningLabel";
import Loading from "@/components/loading/loading";

interface LastFmImage {
  size: string;
  "#text": string;
}

interface LastFmTrack {
  name: string;
  artist?: {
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
  };
}

async function getData(): Promise<LastFmRecentTracksResponse | undefined> {
  const url =
    process.env.APP_ENV === "development"
      ? process.env.URL_LASTFM_API_DEV
      : process.env.URL_LASTFM_API_PROD;

  if (!url) {
    return undefined;
  }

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

    return (await response.json()) as LastFmRecentTracksResponse;
  } catch (error) {
    console.error("components/listening", error);
    return undefined;
  }
}

export default async function Listening() {
  const data = await getData();
  const currentTrack = data?.recenttracks?.track?.[0];

  if (!currentTrack) {
    return <Loading serviceName="last.fm" />;
  }

  const coverArt =
    currentTrack.image?.find((image) => image.size === "large")?.["#text"] ||
    "/default-cover-art.webp";
  const artist = currentTrack.artist?.["#text"] ?? "";
  const trackName = currentTrack.name ?? "";
  const isPlaying = currentTrack["@attr"]?.nowplaying === "true";

  return (
    <ListeningCard
      coverArt={coverArt}
      label={<ListeningLabel isPlaying={isPlaying} />}
      trackName={trackName}
      artist={artist}
      isPlaying={isPlaying}
    />
  );
}
