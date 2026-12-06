import ListeningLive from "@/components/listening/listeningLive";
import { getLatestTrack } from "@/lib/lastfm";

export default async function Listening() {
  const initialTrack = await getLatestTrack();

  return <ListeningLive initialTrack={initialTrack} />;
}
