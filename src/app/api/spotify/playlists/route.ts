import { NextResponse } from "next/server";
import { getLink, myPlaylists } from "@/lib/spotify";
import { createClient, supabaseConfigured } from "@/lib/supabase/server";

/** His playlists, fetched only when he opens the playlist picker (not on every Listen page load). */
export async function GET() {
  if (!supabaseConfigured()) return NextResponse.json({ playlists: [] });
  const db = await createClient();
  const { data } = await db.auth.getClaims();
  const uid = data?.claims?.sub;
  if (!uid) return NextResponse.json({ playlists: [], error: "Not signed in" }, { status: 401 });
  try {
    const link = await getLink(db);
    if (!link) return NextResponse.json({ playlists: [] });
    return NextResponse.json({ playlists: await myPlaylists(db, uid, link) });
  } catch (e) {
    return NextResponse.json({ playlists: [], error: e instanceof Error ? e.message : "Couldn't reach Spotify" });
  }
}
