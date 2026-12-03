import { NextResponse, type NextRequest } from "next/server";

/** Podcast lookup through Apple's free directory: ?q= finds shows, ?show=<id> lists its latest episodes. */
export type FoundShow = { id: number; name: string; publisher: string | null; cover: string | null };
export type FoundEpisode = { title: string; show: string | null; cover: string | null; url: string | null; minutes: number | null; date: string | null };

export async function GET(req: NextRequest) {
  const q = (req.nextUrl.searchParams.get("q") ?? "").trim().slice(0, 120);
  const show = (req.nextUrl.searchParams.get("show") ?? "").replace(/\D/g, "");
  try {
    if (show) {
      const r = await fetch(`https://itunes.apple.com/lookup?id=${show}&entity=podcastEpisode&limit=15`, { next: { revalidate: 3600 } });
      const j = (await r.json()) as { results?: Record<string, unknown>[] };
      const eps: FoundEpisode[] = (j.results ?? [])
        .filter((x) => x.wrapperType === "podcastEpisode")
        .map((x) => ({
          title: String(x.trackName ?? "Episode"),
          show: x.collectionName ? String(x.collectionName) : null,
          cover: x.artworkUrl600 ? String(x.artworkUrl600) : x.artworkUrl160 ? String(x.artworkUrl160) : null,
          url: x.trackViewUrl ? String(x.trackViewUrl) : null,
          minutes: x.trackTimeMillis ? Math.round(Number(x.trackTimeMillis) / 60000) : null,
          date: x.releaseDate ? String(x.releaseDate).slice(0, 10) : null,
        }));
      return NextResponse.json({ episodes: eps });
    }
    if (!q) return NextResponse.json({ shows: [] });
    const r = await fetch(`https://itunes.apple.com/search?media=podcast&entity=podcast&limit=10&term=${encodeURIComponent(q)}`, { next: { revalidate: 86400 } });
    const j = (await r.json()) as { results?: Record<string, unknown>[] };
    const shows: FoundShow[] = (j.results ?? []).map((x) => ({
      id: Number(x.collectionId),
      name: String(x.collectionName ?? ""),
      publisher: x.artistName ? String(x.artistName) : null,
      cover: x.artworkUrl600 ? String(x.artworkUrl600) : x.artworkUrl100 ? String(x.artworkUrl100) : null,
    }));
    return NextResponse.json({ shows });
  } catch {
    return NextResponse.json({ shows: [], episodes: [], error: "Podcast search is down — add it by hand." });
  }
}
