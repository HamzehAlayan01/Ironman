import { NextResponse } from "next/server";
import { cleanWishlist, validToken } from "@/lib/santa";
import { allRows, byToken, update, type Row } from "@/lib/santaStore";

// Public (middleware lets exactly /api/santa through). Actions:
//   list                   → names + who has opened their link (never the draw, never keys)
//   open  {token}          → your match + their wishlist + your own wishlist
//   save  {token, wishlist}→ your wishlist
// The key is 128 bits of randomness, so there is nothing to guess; malformed keys are rejected before any lookup.

export const dynamic = "force-dynamic";

const fail = (error: string, status = 400) => NextResponse.json({ ok: false, error }, { status, headers: { "Cache-Control": "no-store" } });
const ok = (body: object) => NextResponse.json({ ok: true, ...body }, { headers: { "Cache-Control": "no-store" } });

function view(me: Row, rows: Row[]) {
  const to = rows.find((r) => r.slug === me.gives_to)!;
  return { me: { name: me.name, wishlist: me.wishlist }, giftee: { name: to.name, wishlist: to.wishlist } };
}

export async function POST(req: Request) {
  let body: { action?: unknown; token?: unknown; wishlist?: unknown };
  try {
    const text = await req.text();
    if (text.length > 8000) return fail("Too long.", 413);
    body = JSON.parse(text);
  } catch {
    return fail("Bad request.");
  }
  try {
    if (body.action === "list") {
      const rows = await allRows();
      return ok({ people: rows.map((r) => ({ name: r.name, opened: !!r.opened_at })).sort((a, b) => a.name.localeCompare(b.name)) });
    }
    if (!validToken(body.token)) return fail("That link doesn't work.", 404);
    const hit = await byToken(body.token as string);
    if (!hit) return fail("That link doesn't work.", 404);
    const { me, rows } = hit;

    if (body.action === "open") {
      if (!me.opened_at) await update(me.slug, { opened_at: new Date().toISOString() });
      return ok(view(me, rows));
    }
    if (body.action === "save") {
      const wishlist = cleanWishlist(body.wishlist);
      await update(me.slug, { wishlist });
      return ok(view({ ...me, wishlist }, rows));
    }
    return fail("Unknown action.");
  } catch (e) {
    console.error("santa", e instanceof Error ? e.message : e);
    return fail("Something went wrong — try again.", 500);
  }
}
