import { NextResponse } from "next/server";
import { piece } from "@/lib/cello/pieces";
import { pausePlayback, playClip, spotifyToken } from "@/lib/spotify";
import { createClient, supabaseConfigured } from "@/lib/supabase/server";

/** Name that piece: play a clip on his phone's Spotify (Premium + playback scopes), or pause it. A plain route, not an action. */
export async function POST(req: Request) {
  if (!supabaseConfigured()) return NextResponse.json({ ok: false, error: "Demo mode — Spotify isn't connected here" });
  const db = await createClient();
  const { data } = await db.auth.getClaims();
  const uid = data?.claims?.sub;
  if (!uid) return NextResponse.json({ ok: false, error: "Not signed in" }, { status: 401 });
  const body = (await req.json().catch(() => ({}))) as { action?: string; piece?: string; seed?: number };
  try {
    const tok = await spotifyToken(db, uid);
    if (body.action === "pause") {
      await pausePlayback(tok);
      return NextResponse.json({ ok: true });
    }
    const p = piece(String(body.piece ?? ""));
    if (!p) return NextResponse.json({ ok: false, error: "Unknown piece" }, { status: 400 });
    const track = await playClip(tok, p.q, Number(body.seed) || 1);
    return NextResponse.json({ ok: true, track });
  } catch (e) {
    return NextResponse.json({ ok: false, error: e instanceof Error ? e.message : String(e) });
  }
}
