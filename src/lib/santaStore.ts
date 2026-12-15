import "server-only";
import { createHash, randomBytes, scryptSync, timingSafeEqual } from "node:crypto";
import { adminClient } from "./supabase/admin";
import { supabaseUrl } from "./supabase/env";
import { draw, SANTA_NAMES, slugOf } from "./santa";

// Secret Santa storage. One public link, no accounts. The server holds the draw (service-role client; the santa
// tables have RLS on and no policies, so no browser can read them). A name is opened with its 4-digit PIN (scrypt
// hash); that gives the phone a random 256-bit session key (stored hashed), so the PIN is never kept on the phone.
// Wrong PINs: at most 5 un-successful tries per name per hour, counted with an insert-then-count in Postgres so
// parallel guesses can't slip past it. Demo mode (no Supabase env) keeps everything in memory.

export type Row = { slug: string; name: string; gives_to: string; pin_hash: string | null; opened_at: string | null; wishlist: string[] };

const MAX_FAILS = 5;
const WINDOW_MS = 60 * 60 * 1000;

type Mem = { rows: Map<string, Row>; tries: { id: number; slug: string; at: number; ok: boolean | null }[]; sessions: Map<string, string>; n: number };
const g = globalThis as unknown as { __santa2?: Mem };
const mem: Mem = (g.__santa2 ??= { rows: new Map(), tries: [], sessions: new Map(), n: 0 } as Mem);
// demo (in memory) only when Supabase isn't configured at all — with Supabase on and the service key missing,
// adminClient() throws instead, so the draw can never silently live in one server's memory
const isDemo = () => !supabaseUrl();
const sha = (s: string) => createHash("sha256").update(s).digest("hex");

const shape = (r: Record<string, unknown>) => ({ ...r, wishlist: Array.isArray(r.wishlist) ? r.wishlist : [] }) as Row;

/** Everyone, drawing once on the very first request (insert … on conflict do nothing: two first requests agree). */
export async function allRows(): Promise<Row[]> {
  if (isDemo()) {
    if (!mem.rows.size) {
      const d = draw(SANTA_NAMES);
      for (const name of SANTA_NAMES) mem.rows.set(slugOf(name), { slug: slugOf(name), name, gives_to: slugOf(d[name]), pin_hash: null, opened_at: null, wishlist: [] });
    }
    return [...mem.rows.values()];
  }
  const db = adminClient();
  const read = async () => {
    const { data, error } = await db.from("santa").select("slug,name,gives_to,pin_hash,opened_at,wishlist");
    if (error) throw new Error(error.message);
    return (data ?? []).map(shape);
  };
  let rows = await read();
  if (rows.length < SANTA_NAMES.length) {
    const d = draw(SANTA_NAMES);
    const fresh = SANTA_NAMES.map((name) => ({ slug: slugOf(name), name, gives_to: slugOf(d[name]) }));
    await db.from("santa").upsert(fresh, { onConflict: "slug", ignoreDuplicates: true });
    rows = await read();
  }
  return rows;
}

export async function setWishlist(slug: string, wishlist: string[]) {
  if (isDemo()) {
    const r = mem.rows.get(slug);
    if (r) mem.rows.set(slug, { ...r, wishlist });
    return;
  }
  const { error } = await adminClient().from("santa").update({ wishlist, updated_at: new Date().toISOString() }).eq("slug", slug);
  if (error) throw new Error(error.message);
}

export function hashPin(pin: string) {
  const salt = randomBytes(16).toString("hex");
  return `${salt}:${scryptSync(pin, salt, 32).toString("hex")}`;
}
function pinMatches(pin: string, stored: string) {
  const [salt, hex] = stored.split(":");
  if (!salt || !hex) return false;
  const a = Buffer.from(hex, "hex");
  const b = scryptSync(pin, salt, 32);
  return a.length === b.length && timingSafeEqual(a, b);
}

/** First visit: sets the PIN only if the name is still unclaimed (one conditional update — two phones can't both win). */
export async function claim(slug: string, pin: string): Promise<boolean> {
  const hash = hashPin(pin);
  const now = new Date().toISOString();
  if (isDemo()) {
    const r = mem.rows.get(slug);
    if (!r || r.pin_hash) return false;
    mem.rows.set(slug, { ...r, pin_hash: hash, opened_at: now });
    return true;
  }
  const { data, error } = await adminClient()
    .from("santa")
    .update({ pin_hash: hash, opened_at: now, updated_at: now })
    .eq("slug", slug)
    .is("pin_hash", null)
    .select("slug");
  if (error) throw new Error(error.message);
  return (data ?? []).length === 1;
}

/**
 * Checks a PIN under the rate limit. Every try is recorded *before* it is checked, then the un-successful tries in
 * the last hour are counted: the n-th parallel request sees at least n, so at most 5 ever get checked.
 */
export async function checkPin(row: Row, pin: string): Promise<"ok" | "wrong" | "locked"> {
  if (!row.pin_hash) return "wrong";
  const since = Date.now() - WINDOW_MS;
  if (isDemo()) {
    const id = ++mem.n;
    mem.tries.push({ id, slug: row.slug, at: Date.now(), ok: null });
    const fails = mem.tries.filter((t) => t.slug === row.slug && t.at > since && t.ok !== true).length;
    if (fails > MAX_FAILS) return "locked";
    const good = pinMatches(pin, row.pin_hash);
    mem.tries.find((t) => t.id === id)!.ok = good;
    return good ? "ok" : "wrong";
  }
  const db = adminClient();
  const ins = await db.from("santa_tries").insert({ slug: row.slug }).select("id").single();
  if (ins.error) throw new Error(ins.error.message);
  const { count, error } = await db
    .from("santa_tries")
    .select("id", { count: "exact", head: true })
    .eq("slug", row.slug)
    .gt("at", new Date(since).toISOString())
    .or("ok.is.null,ok.eq.false");
  if (error) throw new Error(error.message);
  if ((count ?? 0) > MAX_FAILS) {
    await db.from("santa_tries").update({ ok: false }).eq("id", ins.data.id);
    return "locked";
  }
  const good = pinMatches(pin, row.pin_hash);
  await db.from("santa_tries").update({ ok: good }).eq("id", ins.data.id);
  return good ? "ok" : "wrong";
}

/** A fresh 256-bit key for this phone; only its hash is stored. */
export async function newSession(slug: string): Promise<string> {
  const token = randomBytes(32).toString("base64url");
  if (isDemo()) {
    mem.sessions.set(sha(token), slug);
    return token;
  }
  const { error } = await adminClient().from("santa_sessions").insert({ token_hash: sha(token), slug });
  if (error) throw new Error(error.message);
  return token;
}

export async function sessionSlug(token: string): Promise<string | null> {
  if (isDemo()) return mem.sessions.get(sha(token)) ?? null;
  const { data } = await adminClient().from("santa_sessions").select("slug").eq("token_hash", sha(token)).maybeSingle();
  return (data?.slug as string) ?? null;
}

export async function endSession(token: string) {
  if (isDemo()) return void mem.sessions.delete(sha(token));
  await adminClient().from("santa_sessions").delete().eq("token_hash", sha(token));
}
