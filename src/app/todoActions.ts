"use server";

// Home to-do lists: ticks, edits, removals and his own items (31 Dec). Auto items are keyed by their room key
// ("42k.steps"); his own are "own:<row id>". Nothing here touches any room's data or 42k's score.
import { revalidatePath } from "next/cache";
import { isISODate } from "@/lib/dates";
import { createClient, supabaseConfigured } from "@/lib/supabase/server";
import type { Scope } from "@/lib/todos";

type Result = { ok: true; id?: string } | { ok: false; error: string };
const DEMO: Result = { ok: false, error: "Demo mode — connect Supabase to save." };

async function userClient() {
  if (!supabaseConfigured()) return null;
  const db = await createClient();
  const { data } = await db.auth.getClaims();
  const uid = data?.claims?.sub;
  if (!uid) throw new Error("Not signed in");
  return { db, uid: uid as string };
}
type C = NonNullable<Awaited<ReturnType<typeof userClient>>>;

async function run(fn: (c: C) => Promise<Result | void>): Promise<Result> {
  try {
    const c = await userClient();
    if (!c) return DEMO;
    const r = await fn(c);
    revalidatePath("/");
    return r ?? { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : String(e) };
  }
}

const scopeOf = (s: unknown): Scope => {
  if (s !== "day" && s !== "week") throw new Error("Bad list");
  return s;
};
const itemOf = (v: unknown) => {
  if (typeof v !== "string" || !/^[a-z0-9.:_-]{1,90}$/i.test(v)) throw new Error("Bad item");
  return v;
};
const dateOf = (v: unknown) => {
  if (!isISODate(v)) throw new Error("Bad date");
  return v;
};
const ownRow = (item: string) => (item.startsWith("own:") ? item.slice(4) : null);
const check = (r: { error: { message: string } | null }) => {
  if (r.error) throw new Error(r.error.message);
};

/** The standing row for an auto item (its edits and "removed always"), created on first need. */
async function standing({ db, uid }: C, scope: Scope, key: string, patch: Record<string, unknown>) {
  const found = await db.from("todos").select("id").eq("scope", scope).eq("key", key).is("period", null).limit(1).maybeSingle();
  check(found);
  if (found.data) check(await db.from("todos").update(patch).eq("id", found.data.id));
  else check(await db.from("todos").insert({ user_id: uid, scope, key, period: null, ...patch }));
}

export async function tickTodo(scope: string, period: string, item: string, done: boolean): Promise<Result> {
  return run(async ({ db, uid }) => {
    check(await db.from("todo_ticks").upsert({ user_id: uid, scope: scopeOf(scope), period: dateOf(period), item: itemOf(item), done: !!done }, { onConflict: "user_id,scope,period,item" }));
  });
}

/** Rename and/or retarget. An empty title puts the room's own name back. Auto items: from now on. */
export async function editTodo(scope: string, item: string, title: string, target: number | null): Promise<Result> {
  return run(async (c) => {
    const s = scopeOf(scope);
    const it = itemOf(item);
    const t = String(title ?? "").trim().slice(0, 120) || null;
    const n = target == null || !Number.isFinite(Number(target)) || Number(target) <= 0 ? null : Math.min(100000, Number(target));
    const own = ownRow(it);
    if (own) {
      if (!t) throw new Error("Give it a name");
      check(await c.db.from("todos").update({ title: t }).eq("id", own));
    } else await standing(c, s, it, { title: t, target: n });
  });
}

/** Take it off the list: just this day/week, or always. His own one-offs are simply deleted. */
export async function removeTodo(scope: string, item: string, period: string, always: boolean): Promise<Result> {
  return run(async (c) => {
    const s = scopeOf(scope);
    const it = itemOf(item);
    const p = dateOf(period);
    const own = ownRow(it);
    if (own) {
      const row = await c.db.from("todos").select("period").eq("id", own).maybeSingle();
      check(row);
      if (always || row.data?.period) {
        check(await c.db.from("todos").delete().eq("id", own));
        check(await c.db.from("todos").delete().eq("scope", s).eq("key", it));
        check(await c.db.from("todo_ticks").delete().eq("scope", s).eq("item", it));
        return;
      }
    }
    if (always) await standing(c, s, it, { hidden: true });
    else check(await c.db.from("todos").insert({ user_id: c.uid, scope: s, key: it, period: p, hidden: true }));
  });
}

/** Bring a removed item back (both "this time" and "always"). */
export async function restoreTodo(scope: string, item: string, period: string): Promise<Result> {
  return run(async ({ db }) => {
    const s = scopeOf(scope);
    const it = itemOf(item);
    check(await db.from("todos").delete().eq("scope", s).eq("key", it).eq("period", dateOf(period)).eq("hidden", true));
    check(await db.from("todos").update({ hidden: false }).eq("scope", s).eq("key", it).is("period", null));
  });
}

/** His own item: every day/week (repeat) or just this one. */
export async function addTodo(scope: string, title: string, period: string, repeat: boolean): Promise<Result> {
  return run(async ({ db, uid }) => {
    const t = String(title ?? "").trim().slice(0, 120);
    if (!t) throw new Error("Write something first");
    const r = await db
      .from("todos")
      .insert({ user_id: uid, scope: scopeOf(scope), key: null, period: repeat ? null : dateOf(period), title: t, sort: Math.floor(Date.now() / 1000) % 1_000_000_000 })
      .select("id")
      .single();
    check(r);
    return { ok: true, id: String(r.data!.id) };
  });
}
