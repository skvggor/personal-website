import { getLatestTrack } from "@/lib/lastfm";

export const dynamic = "force-dynamic";

export async function GET() {
  const track = await getLatestTrack();

  return Response.json(
    { track },
    {
      headers: {
        "Cache-Control": "no-store",
      },
    },
  );
}
