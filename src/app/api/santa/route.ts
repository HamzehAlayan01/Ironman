import { NextResponse } from "next/server";
import { cleanWishlist, validPin } from "@/lib/santa";
import { allRows, hashPin, pinMatches, update, type Row } from "@/lib/santaStore";

// Public (middleware lets /api/santa through). Actions:
//   list                         → names + who has opened theirs (never the draw)
//   claim  {slug, pin}           → first visit: sets that name's PIN
//   open   {slug, pin}           → your match + their wishlist + your own wishlist
//   save   {slug, pin, wishlist} → your wishlist
// Five wrong PINs lock a name for 15 minutes.

export const dynamic = "force-dynamic";

const LOCK_AFTER = 5;
const LOCK_MIN = 15;

const fail = (error: string, status = 400) => NextResponse.json({ ok: false, error }, { status });

function view(me: Row, rows: Row[]) {
  const to = rows.find((r) => r.slug === me.gives_to)!;
  return { ok: true, me: { slug: me.slug, name: me.name, wishlist: me.wishlist }, giftee: { name: to.name, wishlist: to.wishlist } };
}

/** Checks the PIN, counting wrong tries. Returns an error response or null when it's right. */
async function check(me: Row, pin: string) {
  if (!me.pin_hash) return fail("not_claimed", 409);
  if (me.locked_until && new Date(me.locked_until) > new Date()) {
    const min = Math.ceil((new Date(me.locked_until).getTime() - Date.now()) / 60000);
    return fail(`Too many wrong PINs — try again in ${min} min.`, 429);
  }
  if (pinMatches(pin, me.pin_hash)) {
    if (me.tries) await update(me.slug, { tries: 0, locked_until: null });
    return null;
  }
  const tries = me.tries + 1;
  const lock = tries >= LOCK_AFTER;
  await update(me.slug, { tries: lock ? 0 : tries, locked_until: lock ? new Date(Date.now() + LOCK_MIN * 60000).toISOString() : null });
  return fail(lock ? `Too many wrong PINs — locked for ${LOCK_MIN} min.` : `Wrong PIN (${LOCK_AFTER - tries} tries left).`, 403);
}

export async function POST(req: Request) {
  let body: { action?: string; slug?: string; pin?: string; wishlist?: unknown };
  try {
    body = await req.json();
  } catch {
    return fail("bad request");
  }
  try {
    const rows = await allRows();
    if (body.action === "list")
      return NextResponse.json({
        ok: true,
        people: rows
          .map((r) => ({ slug: r.slug, name: r.name, claimed: !!r.pin_hash }))
          .sort((a, b) => a.name.localeCompare(b.name)),
      });

    const me = rows.find((r) => r.slug === body.slug);
    if (!me) return fail("Unknown name.", 404);
    if (!validPin(body.pin)) return fail("The PIN is 4 digits.");
    const pin = body.pin as string;

    if (body.action === "claim") {
      if (me.pin_hash) return fail("taken", 409);
      await update(me.slug, { pin_hash: hashPin(pin), tries: 0, locked_until: null });
      return NextResponse.json(view({ ...me, pin_hash: "set" }, rows));
    }

    const bad = await check(me, pin);
    if (bad) return bad;

    if (body.action === "open") return NextResponse.json(view(me, rows));
    if (body.action === "save") {
      const wishlist = cleanWishlist(body.wishlist);
      await update(me.slug, { wishlist });
      return NextResponse.json(view({ ...me, wishlist }, rows));
    }
    return fail("Unknown action.");
  } catch (e) {
    console.error("santa", e);
    return fail("Something went wrong — try again.", 500);
  }
}
