import "server-only";
import { randomBytes } from "node:crypto";
import { adminClient } from "./supabase/admin";
import { supabaseUrl } from "./supabase/env";
import { draw, SANTA_NAMES, slugOf } from "./santa";

// Secret Santa storage. Public page, no logins: each person has a private link carrying a 128-bit random key, which
// is the only way to see their match. The server holds the draw (service-role client; the `santa` table has RLS on
// and no policies, so no browser can read it) and hands a key's holder only their own match. Demo mode (no
// Supabase env) keeps everything in memory.

export type Row = {
  slug: string;
  name: string;
  gives_to: string;
  token: string;
  opened_at: string | null;
  wishlist: string[];
};

const g = globalThis as unknown as { __santa?: Map<string, Row> };
const demo = (g.__santa ??= new Map<string, Row>());
const isDemo = () => !supabaseUrl() || !process.env.SUPABASE_SERVICE_ROLE_KEY;
const newToken = () => randomBytes(16).toString("base64url");

function freshRows(): Row[] {
  const d = draw(SANTA_NAMES);
  return SANTA_NAMES.map((name) => ({ slug: slugOf(name), name, gives_to: slugOf(d[name]), token: newToken(), opened_at: null, wishlist: [] }));
}

const shape = (r: Record<string, unknown>) => ({ ...r, wishlist: Array.isArray(r.wishlist) ? r.wishlist : [] }) as Row;

/** Everyone, drawing once on the very first request (insert … on conflict do nothing: two first requests agree). */
export async function allRows(): Promise<Row[]> {
  if (isDemo()) {
    if (!demo.size) for (const r of freshRows()) demo.set(r.slug, r);
    return [...demo.values()];
  }
  const db = adminClient();
  const read = async () => {
    const { data, error } = await db.from("santa").select("slug,name,gives_to,token,opened_at,wishlist");
    if (error) throw new Error(error.message);
    return (data ?? []).map(shape);
  };
  let rows = await read();
  if (rows.length < SANTA_NAMES.length) {
    await db.from("santa").upsert(freshRows(), { onConflict: "slug", ignoreDuplicates: true });
    rows = await read();
  }
  // rows from the earlier PIN version have no key yet: give them one (only where still empty, so two requests agree)
  const missing = rows.filter((r) => !r.token);
  if (missing.length) {
    await Promise.all(missing.map((r) => db.from("santa").update({ token: newToken() }).eq("slug", r.slug).is("token", null)));
    rows = await read();
  }
  return rows;
}

export async function byToken(token: string): Promise<{ me: Row; rows: Row[] } | null> {
  const rows = await allRows();
  const me = rows.find((r) => r.token === token);
  return me ? { me, rows } : null;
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
