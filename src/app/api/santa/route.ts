import { NextResponse } from "next/server";
import { cleanWishlist, validPin, validToken } from "@/lib/santa";
import { allRows, checkPin, claim, endSession, newSession, sessionSlug, setWishlist, type Row } from "@/lib/santaStore";

// Public (middleware lets exactly /api/santa through). One group link, a 4-digit PIN per name:
//   list                      → names + who has opened theirs (never the draw)
//   claim  {slug, pin}        → first visit: sets the PIN (only if unclaimed) → session key + your match
//   login  {slug, pin}        → PIN (rate-limited: 5 wrong tries an hour) → session key + your match
//   open   {token}            → your match + their wishlist + your own wishlist
//   save   {token, wishlist}  → your wishlist
//   leave  {token}            → forget this phone

export const dynamic = "force-dynamic";

const H = { "Cache-Control": "no-store" };
const fail = (error: string, status = 400) => NextResponse.json({ ok: false, error }, { status, headers: H });
const ok = (body: object) => NextResponse.json({ ok: true, ...body }, { headers: H });

function view(me: Row, rows: Row[]) {
  const to = rows.find((r) => r.slug === me.gives_to)!;
  return { me: { name: me.name, wishlist: me.wishlist }, giftee: { name: to.name, wishlist: to.wishlist } };
}

export async function POST(req: Request) {
  let body: { action?: unknown; slug?: unknown; pin?: unknown; token?: unknown; wishlist?: unknown };
  try {
    const text = await req.text();
    if (text.length > 8000) return fail("Too long.", 413);
    body = JSON.parse(text);
  } catch {
    return fail("Bad request.");
  }
  try {
    const rows = await allRows();
    const { action } = body;

    if (action === "list")
      return ok({ people: rows.map((r) => ({ slug: r.slug, name: r.name, claimed: !!r.pin_hash })).sort((a, b) => a.name.localeCompare(b.name)) });

    if (action === "claim" || action === "login") {
      const me = rows.find((r) => r.slug === body.slug);
      if (!me) return fail("Unknown name.", 404);
      if (!validPin(body.pin)) return fail("The PIN is 4 digits.");
      if (action === "claim") {
        if (!(await claim(me.slug, body.pin as string))) return fail("taken", 409);
      } else {
        const r = await checkPin(me, body.pin as string);
        if (r === "locked") return fail("Too many wrong PINs. Try again in an hour.", 429);
        if (r === "wrong") return fail("caught in 4k.", 403);
      }
      return ok({ token: await newSession(me.slug), ...view(me, rows) });
    }

    if (!validToken(body.token)) return fail("signed_out", 401);
    const slug = await sessionSlug(body.token as string);
    const me = slug ? rows.find((r) => r.slug === slug) : null;
    if (!me) return fail("signed_out", 401);

    if (action === "open") return ok(view(me, rows));
    if (action === "save") {
      const wishlist = cleanWishlist(body.wishlist);
      await setWishlist(me.slug, wishlist);
      return ok(view({ ...me, wishlist }, rows));
    }
    if (action === "leave") {
      await endSession(body.token as string);
      return ok({});
    }
    return fail("Unknown action.");
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    console.error("santa", msg);
    if (/SUPABASE_SERVICE_ROLE_KEY/.test(msg)) return fail("Not set up yet: the server key is missing on Vercel.", 500);
    if (/does not exist|could not find the table|schema cache|column .* of relation/i.test(msg))
      return fail("Not set up yet: run the Secret Santa SQL in Supabase.", 500);
    return fail("Something went wrong, try again.", 500);
  }
}
