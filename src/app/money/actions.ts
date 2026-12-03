"use server";

import { revalidatePath } from "next/cache";
import { isISODate, todayISO } from "@/lib/dates";
import { GROUPS } from "@/lib/money";
import { createClient, supabaseConfigured } from "@/lib/supabase/server";

type Result = { ok: true } | { ok: false; error: string };
const DEMO: Result = { ok: false, error: "Demo mode — connect Supabase to save." };
const REWARDS = ["shoes", "kit", "jazzmaster", "cello"];

async function userClient() {
  if (!supabaseConfigured()) return null;
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const id = data?.claims?.sub;
  if (!id) throw new Error("Not signed in");
  return { db: supabase, uid: id as string };
}

function amt(v: unknown, max = 100000): number {
  const x = Math.round(Number(v) * 100) / 100;
  if (!Number.isFinite(x) || x <= 0 || x > max) throw new Error("Amount must be a positive number");
  return x;
}
function text(v: unknown, max = 80): string | null {
  const t = typeof v === "string" ? v.trim().slice(0, max) : "";
  return t || null;
}
function date(v: unknown): string {
  if (v == null || v === "") return todayISO();
  if (!isISODate(v)) throw new Error("Bad date");
  return v;
}
const uuid = (v: unknown) => {
  if (typeof v !== "string" || !/^[0-9a-f-]{36}$/i.test(v)) throw new Error("Bad id");
  return v;
};

type Done = { error: { message: string } | null } | void;
async function run(fn: (c: NonNullable<Awaited<ReturnType<typeof userClient>>>) => PromiseLike<Done> | Promise<Done>): Promise<Result> {
  try {
    const c = await userClient();
    if (!c) return DEMO;
    const r = await fn(c);
    if (r && r.error) return { ok: false, error: r.error.message };
    revalidatePath("/", "layout");
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : String(e) };
  }
}

// ------------------------------------------------------------------ moves

export async function addCasual(amount: number, note: string | null, day?: string) {
  return run(({ db, uid }) => db.from("money_moves").insert({ user_id: uid, kind: "casual", amount: amt(amount, 5000), note: text(note, 40), date: date(day) }));
}

export async function deleteMove(id: string) {
  return run(({ db }) => db.from("money_moves").delete().eq("id", uuid(id)));
}

/** Extra money in (Qafza…). A future date = expected; it counts toward the jar plan until then. */
export async function addIncome(form: FormData) {
  return run(({ db, uid }) =>
    db.from("money_moves").insert({ user_id: uid, kind: "income", amount: amt(form.get("amount")), date: date(form.get("date")), note: text(form.get("note"), 40) }),
  );
}

export async function saveToJar(jarId: string, amount: number, note?: string) {
  return run(({ db, uid }) => db.from("money_moves").insert({ user_id: uid, kind: "save", jar_id: uuid(jarId), amount: amt(amount), date: todayISO(), note: text(note ?? null) }));
}

/**
 * Several jar deposits at once — payday, extra income or last week's leftover.
 * `tag` marks what was split (payday:<date> · split:<move id> · leftover:<week start>) so it isn't offered twice.
 */
export async function applySplit(items: { jar_id: string; amount: number }[], tag: string) {
  if (!/^(payday:\d{4}-\d{2}-\d{2}|leftover:\d{4}-\d{2}-\d{2}|split:[0-9a-f-]{36})$/i.test(tag)) return { ok: false, error: "Bad tag" } as Result;
  const rows = items.filter((x) => Number(x.amount) > 0);
  return run(async ({ db, uid }) => {
    const today = todayISO();
    const insert = rows.map((x) => ({ user_id: uid, kind: "save", jar_id: uuid(x.jar_id), amount: amt(x.amount), date: today, note: tag }));
    // nothing to move still records the split as handled
    if (!insert.length) return; // caller only offers it when there's something to split
    return db.from("money_moves").insert(insert);
  });
}

/** Spend from a jar. `done` closes the jar (bought it). */
export async function spendFromJar(jarId: string, amount: number, done: boolean) {
  return run(async ({ db, uid }) => {
    const id = uuid(jarId);
    if (amount > 0) {
      const r = await db.from("money_moves").insert({ user_id: uid, kind: "spend_jar", jar_id: id, amount: amt(amount), date: todayISO(), note: done ? "bought" : null });
      if (r.error) return r;
    }
    if (done) return db.from("money_jars").update({ done_at: todayISO() }).eq("id", id);
  });
}

export async function reopenJar(jarId: string) {
  return run(({ db }) => db.from("money_jars").update({ done_at: null }).eq("id", uuid(jarId)));
}

export async function payBill(lineId: string, amount: number) {
  return run(({ db, uid }) => db.from("money_moves").insert({ user_id: uid, kind: "bill", line_id: uuid(lineId), amount: amt(amount), date: todayISO() }));
}

// ------------------------------------------------------------------ jars + lines

export async function saveJar(form: FormData) {
  const id = form.get("id");
  const reward = text(form.get("reward"), 20);
  const due = form.get("due");
  const row = {
    name: text(form.get("name"), 40) ?? "Jar",
    kind: form.get("kind") === "emergency" ? "emergency" : "goal",
    target: amt(form.get("target"), 1_000_000),
    due: due ? date(due) : null,
    reward: reward && REWARDS.includes(reward) ? reward : null,
    note: text(form.get("note"), 120),
  };
  return run(({ db, uid }) => (id ? db.from("money_jars").update(row).eq("id", uuid(id)) : db.from("money_jars").insert({ ...row, user_id: uid })));
}

export async function deleteJar(id: string) {
  return run(({ db }) => db.from("money_jars").delete().eq("id", uuid(id)));
}

export async function saveLine(form: FormData) {
  const id = form.get("id");
  const grp = String(form.get("grp") ?? "other");
  const every = Math.round(Number(form.get("every") || 1));
  const row = {
    name: text(form.get("name"), 40) ?? "Line",
    grp: (GROUPS as string[]).includes(grp) ? grp : "other",
    amount: amt(form.get("amount"), 1_000_000),
    every: every >= 1 && every <= 12 ? every : 1,
  };
  return run(async ({ db, uid }) => {
    if (id) return db.from("money_lines").update(row).eq("id", uuid(id));
    const { count } = await db.from("money_lines").select("id", { count: "exact", head: true });
    return db.from("money_lines").insert({ ...row, user_id: uid, sort: (count ?? 0) + 1 });
  });
}

export async function deleteLine(id: string) {
  return run(({ db }) => db.from("money_lines").delete().eq("id", uuid(id)));
}

export async function saveMoneySettings(form: FormData) {
  const payday = Math.round(Number(form.get("payday")));
  const weekly = Number(form.get("weekly"));
  const week_start = Math.round(Number(form.get("week_start")));
  if (!(payday >= 1 && payday <= 28)) return { ok: false, error: "Payday must be 1–28" } as Result;
  if (!(weekly >= 0 && weekly <= 10000)) return { ok: false, error: "Weekly limit out of range" } as Result;
  if (!(week_start >= 0 && week_start <= 6)) return { ok: false, error: "Bad week start" } as Result;
  return run(({ db, uid }) => db.from("money_settings").upsert({ user_id: uid, payday, weekly, week_start }));
}
