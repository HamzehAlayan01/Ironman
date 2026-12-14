import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { syncSpotify } from "@/lib/spotify";
import { createClient, supabaseConfigured } from "@/lib/supabase/server";

export const maxDuration = 60;

/**
 * Spotify sync as a plain request, not a server action: server actions run one at a time, so a slow sync used to hold
 * up every log he tapped while it ran.
 */
export async function POST() {
  if (!supabaseConfigured()) return NextResponse.json({ ok: false, error: "Demo mode" });
  const db = await createClient();
  const { data } = await db.auth.getClaims();
  const uid = data?.claims?.sub;
  if (!uid) return NextResponse.json({ ok: false, error: "Not signed in" }, { status: 401 });
  try {
    const r = await syncSpotify(db, uid);
    if (r.changed) {
      revalidatePath("/read", "layout");
      revalidatePath("/cello", "layout");
    }
    return NextResponse.json({ ok: true, text: r.note, changed: r.changed });
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    await db.from("spotify_links").update({ sync_note: msg }).eq("user_id", uid);
    return NextResponse.json({ ok: false, error: msg });
  }
}
