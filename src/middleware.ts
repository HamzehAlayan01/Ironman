import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { supabaseKey, supabaseUrl } from "./lib/supabase/env";

// exact paths only — a prefix match would also open anything else that starts the same way
const PUBLIC = new Set(["/login", "/santa", "/api/santa", "/robots.txt"]);
// the photo cards: exactly /santa/<name>.jpg (static files in public/santa)
const SANTA_PHOTO = /^\/santa\/[a-z-]+\.jpg$/;

export async function middleware(request: NextRequest) {
  const url = supabaseUrl();
  const key = supabaseKey();
  if (!url || !key) return NextResponse.next(); // demo mode

  const path = request.nextUrl.pathname;
  // the Apps Script calls this with its own key, no browser session
  if (path.startsWith("/api/calendar")) return NextResponse.next();
  // Secret Santa for his friends: public, one group link + a PIN per name (the server keeps the draw)
  if (PUBLIC.has(path) && path !== "/login") return NextResponse.next();
  if (SANTA_PHOTO.test(path)) return NextResponse.next();

  let response = NextResponse.next({ request });
  const supabase = createServerClient(url, key, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
      },
    },
  });

  const { data } = await supabase.auth.getClaims();
  const user = data?.claims;

  if (!user && !PUBLIC.has(path) && !SANTA_PHOTO.test(path)) {
    // signed out: everything private sends you to the Secret Santa (15 Dec, his ask) — he signs in at /login
    const to = request.nextUrl.clone();
    to.pathname = "/santa";
    to.search = "";
    return NextResponse.redirect(to);
  }
  if (user && path === "/login") {
    const to = request.nextUrl.clone();
    to.pathname = "/";
    return NextResponse.redirect(to);
  }
  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|icons/|manifest.webmanifest|sw.js).*)"],
};
