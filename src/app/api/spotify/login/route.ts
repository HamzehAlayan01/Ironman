import { randomBytes } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { redirectUri, SCOPES, spotifyConfigured } from "@/lib/spotify";

/** Sends him to Spotify to say yes; Spotify sends him back to /api/spotify/callback. */
export async function GET(req: NextRequest) {
  if (!spotifyConfigured()) return NextResponse.redirect(new URL("/read/listen?spotify=setup", req.url));
  const state = randomBytes(16).toString("hex");
  const url = new URL("https://accounts.spotify.com/authorize");
  url.search = new URLSearchParams({
    response_type: "code",
    client_id: process.env.SPOTIFY_CLIENT_ID!,
    scope: SCOPES,
    redirect_uri: redirectUri(req.nextUrl.origin),
    state,
  }).toString();
  const res = NextResponse.redirect(url);
  res.cookies.set("sp_state", state, { httpOnly: true, secure: true, sameSite: "lax", maxAge: 600, path: "/" });
  return res;
}
