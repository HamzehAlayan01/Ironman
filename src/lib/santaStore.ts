import "server-only";
import { randomBytes, scryptSync, timingSafeEqual } from "node:crypto";
import { adminClient } from "./supabase/admin";
import { supabaseUrl } from "./supabase/env";
import { draw, SANTA_NAMES, slugOf } from "./santa";

// Secret Santa storage. Public page, no logins: the server holds the draw (service-role client, the `santa` table has
// no policies, so the browser can never read it) and only ever hands a phone its own match, after that name's PIN.
// Demo mode (no Supabase env) keeps everything in memory.

export type Row = {
  slug: string;
  name: string;
  gives_to: string;
  pin_hash: string | null;
  tries: number;
  locked_until: string | null;
  wishlist: string[];
};

const demo = (globalThis as unknown as { __santa?: Map<string, Row> }).__santa ?? new Map<string, Row>();
(globalThis as unknown as { __santa?: Map<string, Row> }).__santa = demo;
const isDemo = () => !supabaseUrl() || !process.env.SUPABASE_SERVICE_ROLE_KEY;

function freshRows(): Row[] {
  const d = draw(SANTA_NAMES);
  return SANTA_NAMES.map((name) => ({
    slug: slugOf(name),
    name,
    gives_to: slugOf(d[name]),
    pin_hash: null,
    tries: 0,
    locked_until: null,
    wishlist: [],
  }));
}

/** Everyone, drawing once on the very first visit (insert … on conflict do nothing: two first visits agree). */
export async function allRows(): Promise<Row[]> {
  if (isDemo()) {
    if (!demo.size) for (const r of freshRows()) demo.set(r.slug, r);
    return [...demo.values()];
  }
  const db = adminClient();
  let { data, error } = await db.from("santa").select("*");
  if (error) throw new Error(error.message);
  if (!data || data.length < SANTA_NAMES.length) {
    await db.from("santa").upsert(freshRows(), { onConflict: "slug", ignoreDuplicates: true });
    ({ data, error } = await db.from("santa").select("*"));
    if (error) throw new Error(error.message);
  }
  return (data ?? []).map((r) => ({ ...r, wishlist: Array.isArray(r.wishlist) ? r.wishlist : [] })) as Row[];
}

export async function update(slug: string, patch: Partial<Row>) {
  if (isDemo()) {
    const r = demo.get(slug);
    if (r) demo.set(slug, { ...r, ...patch });
    return;
  }
  const { error } = await adminClient().from("santa").update({ ...patch, updated_at: new Date().toISOString() }).eq("slug", slug);
  if (error) throw new Error(error.message);
}

export function hashPin(pin: string) {
  const salt = randomBytes(16).toString("hex");
  return `${salt}:${scryptSync(pin, salt, 32).toString("hex")}`;
}

export function pinMatches(pin: string, stored: string) {
  const [salt, hex] = stored.split(":");
  if (!salt || !hex) return false;
  const a = Buffer.from(hex, "hex");
  const b = scryptSync(pin, salt, 32);
  return a.length === b.length && timingSafeEqual(a, b);
}
