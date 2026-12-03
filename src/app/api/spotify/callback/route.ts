import { NextResponse, type NextRequest } from "next/server";
import { exchangeCode, redirectUri } from "@/lib/spotify";
import { createClient } from "@/lib/supabase/server";

export async function GET(req: NextRequest) {
  const back = (q: string) => {
    const res = NextResponse.redirect(new URL(`/read/listen?spotify=${q}`, req.url));
    res.cookies.delete("sp_state");
    return res;
  };
  const p = req.nextUrl.searchParams;
  if (p.get("error")) return back("declined");
  const code = p.get("code");
  if (!code || !p.get("state") || p.get("state") !== req.cookies.get("sp_state")?.value) return back("failed");
  try {
    const t = await exchangeCode(code, redirectUri(req.nextUrl.origin));
    const me = await fetch("https://api.spotify.com/v1/me", { headers: { Authorization: `Bearer ${t.access_token}` } }).then((r) => (r.ok ? r.json() : null));
    const db = await createClient();
    const { data } = await db.auth.getClaims();
    const uid = data?.claims?.sub;
    if (!uid) return back("failed");
    const { error } = await db.from("spotify_links").upsert({
      user_id: uid,
      access_token: t.access_token,
      refresh_token: t.refresh_token,
      expires_at: new Date(Date.now() + t.expires_in * 1000).toISOString(),
      display_name: me?.display_name ?? me?.id ?? null,
    });
    return back(error ? "failed" : "linked");
  } catch {
    return back("failed");
  }
}
