"use server";

import { revalidatePath } from "next/cache";
import { isISODate, todayISO } from "@/lib/dates";
import { createClient, supabaseConfigured } from "@/lib/supabase/server";
import { BJJ_PLAN, BJJ_TITLE, hasQuest, isArea, isSource, MY_LIST, QUESTS, REVIEW_QUESTIONS, weekOf, type Area } from "@/lib/y27";

type Result = { ok: true } | { ok: false; error: string };
type Done = { error: { message: string } | null } | void;
const SIDE_SQL = "Side quests need one line of SQL first: alter table public.y27_goals add column if not exists side boolean not null default false;";
const DEMO: Result = { ok: false, error: "Demo mode — connect Supabase to save." };

async function userClient() {
  if (!supabaseConfigured()) return null;
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const id = data?.claims?.sub;
  if (!id) throw new Error("Not signed in");
  return { db: supabase, uid: id as string };
}
type C = NonNullable<Awaited<ReturnType<typeof userClient>>>;

async function run(fn: (c: C) => PromiseLike<Done> | Promise<Done>): Promise<Result> {
  try {
    const c = await userClient();
    if (!c) return DEMO;
    const r = await fn(c);
    if (r && r.error) return { ok: false, error: /\bside\b/.test(r.error.message) ? SIDE_SQL : r.error.message };
    revalidatePath("/2027", "layout");
    revalidatePath("/");
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : String(e) };
  }
}

const uuid = (v: unknown) => {
  if (typeof v !== "string" || !/^[0-9a-f-]{36}$/i.test(v)) throw new Error("Bad id");
  return v;
};
const text = (v: unknown, max: number) => {
  const t = typeof v === "string" ? v.trim().slice(0, max) : "";
  return t || null;
};
const title = (v: unknown) => {
  const t = text(v, 120);
  if (!t) throw new Error("Give it a name");
  return t;
};
const date = (v: unknown) => (v === "" || v == null ? null : isISODate(v) ? v : (() => { throw new Error("Bad date"); })());
const area = (v: unknown): Area => (isArea(v) ? v : "body");
const amount = (v: unknown) => {
  if (v === "" || v == null) return null;
  const x = Number(v);
  if (!Number.isFinite(x) || x < 0 || x > 1_000_000) throw new Error(`Number out of range: ${v}`);
  return Math.round(x * 100) / 100;
};
const source = (v: unknown) => (v === "" || v == null ? null : isSource(v) ? v : (() => { throw new Error("Unknown source"); })());

export type GoalInput = { title: string; area: string; due: string; why: string; avoid: string; source: string; target: string; unit: string };

function goalRow(f: GoalInput) {
  return {
    title: title(f.title),
    area: area(f.area),
    due: date(f.due),
    why: text(f.why, 600),
    avoid: text(f.avoid, 600),
    source: source(f.source),
    target: amount(f.target),
    unit: text(f.unit, 24),
  };
}

export async function addGoal(f: GoalInput): Promise<Result> {
  return run(async ({ db, uid }) => {
    const { count } = await db.from("y27_goals").select("id", { count: "exact", head: true });
    return db.from("y27_goals").insert({ user_id: uid, ...goalRow(f), sort: (count ?? 0) + 1 });
  });
}

export async function updateGoal(id: string, f: GoalInput): Promise<Result> {
  return run(({ db }) => db.from("y27_goals").update(goalRow(f)).eq("id", uuid(id)));
}

export async function setGoalStatus(id: string, status: "active" | "done" | "dropped"): Promise<Result> {
  if (!["active", "done", "dropped"].includes(status)) return { ok: false, error: "Bad status" };
  return run(({ db }) => db.from("y27_goals").update({ status, done_on: status === "done" ? todayISO() : null }).eq("id", uuid(id)));
}

/** Priority (31 Dec): first · steady · when there's room. */
export async function setTier(id: string, tier: number): Promise<Result> {
  if (![1, 2, 3].includes(tier)) return { ok: false, error: "Bad priority" };
  return run(({ db }) => db.from("y27_goals").update({ tier }).eq("id", uuid(id)));
}

export async function deleteGoal(id: string): Promise<Result> {
  return run(({ db }) => db.from("y27_goals").delete().eq("id", uuid(id)));
}

/** The manual counter: +1 or set. */
export async function setCount(id: string, value: number): Promise<Result> {
  return run(({ db }) => db.from("y27_goals").update({ value: amount(value) ?? 0 }).eq("id", uuid(id)));
}

export async function addMilestone(goalId: string, t: string, due: string): Promise<Result> {
  return run(async ({ db, uid }) => {
    const { count } = await db.from("y27_milestones").select("id", { count: "exact", head: true }).eq("goal_id", uuid(goalId));
    return db.from("y27_milestones").insert({ user_id: uid, goal_id: uuid(goalId), title: title(t), due: date(due), sort: (count ?? 0) + 1 });
  });
}

export async function toggleMilestone(id: string, done: boolean): Promise<Result> {
  return run(({ db }) => db.from("y27_milestones").update({ done_on: done ? todayISO() : null }).eq("id", uuid(id)));
}

export async function updateMilestone(id: string, t: string, due: string): Promise<Result> {
  return run(({ db }) => db.from("y27_milestones").update({ title: title(t), due: date(due) }).eq("id", uuid(id)));
}

export async function deleteMilestone(id: string): Promise<Result> {
  return run(({ db }) => db.from("y27_milestones").delete().eq("id", uuid(id)));
}

/** The weekly review (and, on the four quarter Saturdays, a 1–10 score per goal). One row per Sat→Fri week. */
export async function saveReview(answers: Record<string, string>, scores: Record<string, number>): Promise<Result> {
  return run(async ({ db, uid }) => {
    const a: Record<string, string> = {};
    for (const { key } of REVIEW_QUESTIONS) a[key] = text(answers[key], 2000) ?? "";
    const s: Record<string, number> = {};
    for (const [id, v] of Object.entries(scores ?? {})) {
      const x = Math.round(Number(v));
      if (Number.isFinite(x) && x >= 1 && x <= 10) s[uuid(id)] = x;
    }
    return db.from("y27_reviews").upsert({ user_id: uid, week: weekOf(todayISO()), answers: a, scores: s }, { onConflict: "user_id,week" });
  });
}

/** The jiu-jitsu year (2 Jan 2027): 78 classes to count + the skill checklist. Uses his jiu-jitsu goal if there is
 *  one (keeps his title, why and what he's counted), else makes it. Adds only the milestones that aren't there. */
export async function loadBjjPlan(): Promise<Result> {
  return run(async ({ db, uid }) => {
    const { data: goals, error } = await db.from("y27_goals").select("id,title,why,status").neq("status", "dropped");
    if (error) return { error };
    let id = (goals ?? []).find((g) => BJJ_TITLE.test(String(g.title)))?.id as string | undefined;
    if (id) {
      const g = (goals ?? []).find((x) => x.id === id)!;
      const up = await db.from("y27_goals").update({ target: BJJ_PLAN.target, unit: BJJ_PLAN.unit, source: null, why: g.why || BJJ_PLAN.why }).eq("id", id);
      if (up.error) return up;
    } else {
      const made = await db
        .from("y27_goals")
        .insert({ user_id: uid, title: BJJ_PLAN.title, area: BJJ_PLAN.area, due: BJJ_PLAN.due, why: BJJ_PLAN.why, target: BJJ_PLAN.target, unit: BJJ_PLAN.unit, value: 0, tier: 2, sort: 99 })
        .select("id")
        .single();
      if (made.error) return made;
      id = String(made.data.id);
    }
    const { data: have } = await db.from("y27_milestones").select("title").eq("goal_id", id);
    const got = new Set((have ?? []).map((m) => String(m.title).toLowerCase()));
    const add = BJJ_PLAN.milestones
      .filter(([t]) => !got.has(t.toLowerCase()))
      .map(([t, due], k) => ({ user_id: uid, goal_id: id, title: t, due, sort: (have?.length ?? 0) + k + 1 }));
    return add.length ? db.from("y27_milestones").insert(add) : undefined;
  });
}

/** Loads his 22 Dec list once: goals, milestones, and money jars linked by name where one matches. */
export async function loadMyList(): Promise<Result> {
  return run(async ({ db, uid }) => {
    const { count } = await db.from("y27_goals").select("id", { count: "exact", head: true });
    if ((count ?? 0) > 0) return { error: { message: "There are goals here already — the list only loads into an empty room." } };
    const { data: jars } = await db.from("money_jars").select("id,name,kind,done_at").eq("kind", "goal");
    const rows = MY_LIST.map((s, i) => {
      const jar = s.jar ? (jars ?? []).find((j) => !j.done_at && s.jar!.test(String(j.name))) : null;
      return {
        user_id: uid,
        title: s.title,
        area: s.area,
        due: s.due,
        why: s.why ?? null,
        source: s.source ?? (jar ? `money.jar:${jar.id}` : null),
        target: s.target ?? null,
        unit: s.unit ?? null,
        sort: i + 1,
      };
    });
    const { data: made, error } = await db.from("y27_goals").insert(rows).select("id,title");
    if (error) return { error };
    const id = new Map((made ?? []).map((g) => [String(g.title), String(g.id)]));
    const ms = MY_LIST.flatMap((s) =>
      (s.milestones ?? []).map(([t, due], k) => ({ user_id: uid, goal_id: id.get(s.title)!, title: t, due, sort: k + 1 })),
    ).filter((m) => m.goal_id);
    return ms.length ? db.from("y27_milestones").insert(ms) : undefined;
  });
}

// ---------------------------------------------------------------- side quests (2 Jan 2027)
/** A new side quest: a name, an area, an optional "by". Steps are added on its page. */
export async function addQuest(t: string, a: string, due: string): Promise<Result> {
  return run(async ({ db, uid }) => {
    const { count } = await db.from("y27_goals").select("id", { count: "exact", head: true });
    return db.from("y27_goals").insert({ user_id: uid, title: title(t), area: area(a), due: date(due), side: true, sort: (count ?? 0) + 1 });
  });
}

/** A ready-made quest with its steps, once (skipped if a goal with that title is already there). */
export async function addReadyQuest(key: string): Promise<Result> {
  const q = QUESTS.find((x) => x.key === key);
  if (!q) return { ok: false, error: "Unknown quest" };
  return run(async ({ db, uid }) => {
    const { data: have, error: e1 } = await db.from("y27_goals").select("title");
    if (e1) return { error: e1 };
    if (hasQuest(q, have ?? [])) return;
    const { count } = await db.from("y27_goals").select("id", { count: "exact", head: true });
    const { data: made, error } = await db
      .from("y27_goals")
      .insert({ user_id: uid, title: q.title, area: q.area, due: q.due, why: q.pitch, target: q.target ?? null, unit: q.unit ?? null, side: true, sort: (count ?? 0) + 1 })
      .select("id")
      .single();
    if (error || !made) return { error: error ?? { message: "Couldn't add it" } };
    const steps = (q.milestones ?? []).map(([t, d], i) => ({ user_id: uid, goal_id: made.id, title: t, due: d, sort: i + 1 }));
    return steps.length ? db.from("y27_milestones").insert(steps) : undefined;
  });
}

/** Move a goal between the main sky and the side quests. */
export async function setSide(id: string, side: boolean): Promise<Result> {
  return run(({ db }) => db.from("y27_goals").update({ side: !!side }).eq("id", uuid(id)));
}
