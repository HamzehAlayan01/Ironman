import "server-only";
import { cache } from "react";
import { addDays, todayISO, type ISODate } from "./dates";
import {
  casualWeek,
  cycleView,
  DEFAULT_MONEY,
  GROUPS,
  monthly,
  planJars,
  transferPlan,
  type Group,
  type Jar,
  type Line,
  type MoneySettings,
  type Move,
  type MoveKind,
} from "./money";
import { createClient, supabaseConfigured } from "./supabase/server";

export type MoneyData = { demo: boolean; today: ISODate; settings: MoneySettings; lines: Line[]; jars: Jar[]; moves: Move[] };

const n = (v: unknown) => (v == null || v === "" ? 0 : Number(v));
const s = (v: unknown) => (v == null ? null : String(v));
const d = (v: unknown) => (v == null ? null : String(v).slice(0, 10));

async function load(): Promise<MoneyData> {
  if (!supabaseConfigured()) return demoMoney();
  const db = await createClient();
  const [settings, lines, jars, moves] = await Promise.all([
    db.from("money_settings").select("*").maybeSingle(),
    db.from("money_lines").select("*").order("sort").order("created_at"),
    db.from("money_jars").select("*").order("sort").order("created_at"),
    db.from("money_moves").select("*").order("date").order("created_at"),
  ]);
  const err = settings.error ?? lines.error ?? jars.error ?? moves.error;
  if (err) throw new Error(`Database error: ${err.message}. Did you run supabase/schema.sql?`);
  const st = settings.data;
  return {
    demo: false,
    today: todayISO(),
    settings: st
      ? { payday: n(st.payday) || DEFAULT_MONEY.payday, weekly: n(st.weekly), week_start: n(st.week_start) }
      : DEFAULT_MONEY,
    lines: (lines.data ?? []).map((r) => ({
      id: String(r.id),
      name: String(r.name),
      grp: (GROUPS.includes(r.grp) ? r.grp : "other") as Group,
      amount: n(r.amount),
      every: n(r.every) || 1,
      sort: n(r.sort),
    })),
    jars: (jars.data ?? []).map((r) => ({
      id: String(r.id),
      name: String(r.name),
      kind: r.kind === "emergency" ? "emergency" : "goal",
      target: n(r.target),
      due: d(r.due),
      reward: s(r.reward),
      note: s(r.note),
      sort: n(r.sort),
      done_at: d(r.done_at),
      priority: !!r.priority,
    })),
    moves: (moves.data ?? []).map((r) => ({
      id: String(r.id),
      date: String(r.date).slice(0, 10),
      kind: r.kind as MoveKind,
      amount: n(r.amount),
      jar_id: s(r.jar_id),
      line_id: s(r.line_id),
      note: s(r.note),
    })),
  };
}

/** Everything the money room shows, worked out once per request. */
export const getMoney = cache(async () => {
  const data = await load();
  const { today, settings, lines, jars, moves } = data;
  const month = monthly(lines, settings);
  const week = casualWeek(moves, today, settings);
  const goals = planJars(jars, moves, month.free, today, settings);
  const cycle = cycleView(lines, moves, today, settings);
  const emergency = jars
    .filter((j) => j.kind === "emergency")
    .map((j) => {
      const balance = moves.filter((m) => m.jar_id === j.id).reduce((a, m) => a + (m.kind === "save" ? m.amount : m.kind === "spend_jar" ? -m.amount : 0), 0);
      return { ...j, balance, progress: j.target > 0 ? Math.min(1, balance / j.target) : 0, months: month.fixed > 0 ? balance / month.fixed : 0 };
    });
  const started = moves.some((m) => m.date <= cycle.start);
  const transfer = transferPlan(goals, moves, month.free, today, settings, started);
  return { data, month, week, goals, cycle, emergency, transfer };
});

export type MoneyView = Awaited<ReturnType<typeof getMoney>>;

// ------------------------------------------------------------------ demo mode
// Made-up, round numbers — his real amounts live only in his database.

export function demoMoney(): MoneyData {
  const today = process.env.DEMO_TODAY ?? todayISO();
  const L = (id: string, name: string, grp: Group, amount: number, every = 1): Line => ({ id, name, grp, amount, every, sort: Number(id.slice(1)) });
  const lines = [
    L("l1", "Salary", "income", 1000),
    L("l2", "Internet", "bills", 20),
    L("l3", "Phone", "bills", 15),
    L("l4", "Streaming", "subscriptions", 8),
    L("l5", "Cloud storage", "subscriptions", 2),
    L("l6", "Music", "subscriptions", 6),
    L("l7", "Transport", "transport", 120),
    L("l8", "Groceries", "food", 220),
    L("l9", "Pet", "home", 20),
    L("l10", "Supplements", "fitness", 30, 2),
    L("l11", "Gym", "fitness", 25),
  ];
  const J = (id: string, name: string, target: number, due: ISODate | null, reward: string | null = null, kind: Jar["kind"] = "goal"): Jar => ({
    id,
    name,
    kind,
    target,
    due,
    reward,
    note: null,
    sort: Number(id.slice(1)),
    done_at: null,
  });
  const jars = [
    { ...J("j0", "Car down payment", 2000, addDays(today, 400)), priority: true },
    J("j1", "Running shoes", 120, addDays(today, 50), "shoes"),
    J("j2", "Running watch", 220, addDays(today, 110), "kit"),
    J("j3", "Trip", 600, addDays(today, 160)),
    J("j4", "Watch", 900, addDays(today, 390), "jazzmaster"),
  ];
  let i = 0;
  const M = (date: ISODate, kind: MoveKind, amount: number, extra: Partial<Move> = {}): Move => ({
    id: `m${i++}`,
    date,
    kind,
    amount,
    jar_id: null,
    line_id: null,
    note: null,
    ...extra,
  });
  const moves: Move[] = [
    M(addDays(today, -40), "save", 700, { jar_id: "j0" }),
    M(addDays(today, -20), "save", 40, { jar_id: "j1" }),
    M(addDays(today, -20), "save", 30, { jar_id: "j2" }),
    M(addDays(today, 24), "income", 250, { note: "side work" }),
  ];
  const notes = ["coffee", "food out", "snack", "taxi", "coffee", "book"];
  for (let k = 1; k <= 25; k++) {
    if (k % 3 === 0) continue;
    moves.push(M(addDays(today, -k), "casual", 3 + ((k * 7) % 9), { note: notes[k % notes.length] }));
  }
  moves.push(M(today, "casual", 3.5, { note: "coffee" }));
  return { demo: true, today, settings: DEFAULT_MONEY, lines, jars, moves };
}
