// The money room's rules, pure and tested. Everything is derived from three things he keeps:
// budget lines (what a month looks like), jars (goals, the emergency fund) and moves (what happened).

import { addDays, dow, type ISODate } from "./dates.ts";

export type Group = "income" | "bills" | "subscriptions" | "transport" | "food" | "home" | "fitness" | "other";
export const GROUPS: Group[] = ["income", "bills", "subscriptions", "transport", "food", "home", "fitness", "other"];

/** A line of the monthly budget. `amount` is per occurrence, every `every` months (supplements: 30 every 2). */
export type Line = { id: string; name: string; grp: Group; amount: number; every: number; sort: number };

export type JarKind = "goal" | "emergency";
/** `reward` links a jar to a 42k reward: shoes · kit (watch) · bike · jazzmaster · cello. */
export type Jar = {
  id: string;
  name: string;
  kind: JarKind;
  target: number;
  due: ISODate | null;
  reward: string | null;
  note: string | null;
  sort: number;
  done_at: ISODate | null;
  /** The one he's pushing (the car): extra income and leftovers go here first. Doesn't change the on-track maths. */
  priority?: boolean;
};

/**
 * casual: a casual spend (counts against the weekly limit) · income: money in beyond the budget (Qafza…);
 * a future date = expected · save: into a jar · spend_jar: out of a jar (bought it) · bill: a budget line paid.
 */
export type MoveKind = "casual" | "income" | "save" | "spend_jar" | "bill";
export type Move = {
  id: string;
  date: ISODate;
  kind: MoveKind;
  amount: number;
  jar_id: string | null;
  line_id: string | null;
  note: string | null;
};

export type MoneySettings = { payday: number; weekly: number; week_start: number };
export const DEFAULT_MONEY: MoneySettings = { payday: 27, weekly: 50, week_start: 0 };

const r2 = (n: number) => Math.round(n * 100) / 100;

// ---------------------------------------------------------------- calendar

function ymd(d: ISODate) {
  return { y: Number(d.slice(0, 4)), m: Number(d.slice(5, 7)), day: Number(d.slice(8, 10)) };
}
function make(y: number, m: number, day: number): ISODate {
  // m may run past 12 or below 1
  const dt = new Date(Date.UTC(y, m - 1, 1));
  const last = new Date(Date.UTC(dt.getUTCFullYear(), dt.getUTCMonth() + 1, 0)).getUTCDate();
  return `${dt.getUTCFullYear()}-${String(dt.getUTCMonth() + 1).padStart(2, "0")}-${String(Math.min(day, last)).padStart(2, "0")}`;
}

/** The pay cycle that `d` falls in: payday → the day before the next payday. */
export function cycleFor(d: ISODate, payday: number): { start: ISODate; end: ISODate; next: ISODate } {
  const { y, m, day } = ymd(d);
  const thisMonth = make(y, m, payday);
  const start = d >= thisMonth ? thisMonth : make(y, m - 1, payday);
  const s = ymd(start);
  const next = make(s.y, s.m + 1, payday);
  return { start, end: addDays(next, -1), next };
}

/** Paydays strictly after `from` and on or before `to`. */
export function paydaysBetween(from: ISODate, to: ISODate, payday: number): number {
  let n = 0;
  let p = cycleFor(from, payday).next;
  for (let i = 0; i < 400 && p <= to; i++) {
    n++;
    p = cycleFor(p, payday).next;
  }
  return n;
}

/** The casual week that `d` falls in (starts on `weekStart`, 0 = Sunday). */
export function weekFor(d: ISODate, weekStart: number): { start: ISODate; end: ISODate } {
  const start = addDays(d, -((dow(d) - weekStart + 7) % 7));
  return { start, end: addDays(start, 6) };
}

// ---------------------------------------------------------------- the month

export function monthly(lines: Line[], s: MoneySettings) {
  const per = (l: Line) => l.amount / Math.max(1, l.every);
  const income = r2(lines.filter((l) => l.grp === "income").reduce((a, l) => a + per(l), 0));
  const fixed = r2(lines.filter((l) => l.grp !== "income").reduce((a, l) => a + per(l), 0));
  const casual = r2((s.weekly * 52) / 12);
  const byGroup = GROUPS.map((g) => ({
    grp: g,
    total: r2(lines.filter((l) => l.grp === g).reduce((a, l) => a + per(l), 0)),
  })).filter((g) => g.total > 0);
  return { income, fixed, casual, free: r2(income - fixed - casual), byGroup };
}

// ---------------------------------------------------------------- the week

export function casualWeek(moves: Move[], today: ISODate, s: MoneySettings) {
  const wk = weekFor(today, s.week_start);
  const casual = moves.filter((m) => m.kind === "casual");
  const inWeek = (a: ISODate, b: ISODate) => casual.filter((m) => m.date >= a && m.date <= b);
  const spends = inWeek(wk.start, wk.end).sort((a, b) => (a.date < b.date ? 1 : -1));
  const spent = r2(spends.reduce((a, m) => a + m.amount, 0));
  const days = [...Array(7)].map((_, i) => {
    const d = addDays(wk.start, i);
    return { date: d, spent: r2(casual.filter((m) => m.date === d).reduce((a, m) => a + m.amount, 0)), future: d > today };
  });
  // weeks in a row at or under the limit, not counting this one (it isn't over yet)
  let streak = 0;
  for (let i = 1; i <= 52; i++) {
    const st = addDays(wk.start, -7 * i);
    if (!casual.some((m) => m.date <= addDays(st, 6))) break; // before he started tracking casual spends
    const total = inWeek(st, addDays(st, 6)).reduce((a, m) => a + m.amount, 0);
    if (total > s.weekly) break;
    streak++;
  }
  const lastStart = addDays(wk.start, -7);
  const lastSpent = r2(inWeek(lastStart, addDays(lastStart, 6)).reduce((a, m) => a + m.amount, 0));
  const lastRolled = moves.some((m) => m.kind === "save" && m.note === `leftover:${lastStart}`);
  const started = casual.some((m) => m.date < wk.start); // weeks count from his first casual spend
  return {
    ...wk,
    spends,
    spent,
    left: r2(s.weekly - spent),
    days,
    streak,
    last: { start: lastStart, spent: lastSpent, left: r2(Math.max(0, s.weekly - lastSpent)), rolled: lastRolled, counts: started },
  };
}

// ---------------------------------------------------------------- jars

export function jarBalance(jarId: string, moves: Move[]): number {
  let b = 0;
  for (const m of moves) {
    if (m.jar_id !== jarId) continue;
    if (m.kind === "save") b += m.amount;
    if (m.kind === "spend_jar") b -= m.amount;
  }
  return r2(b);
}

export type JarView = Jar & {
  balance: number;
  remaining: number;
  progress: number;
  paydaysLeft: number;
  perPayday: number;
  cumulative: number;
  availableBy: number | null;
  status: "done" | "funded" | "on track" | "short" | "open";
  short: number;
};

/**
 * Goal jars in due order, each with whether the plan funds it in time: money already in goal jars + the monthly
 * free amount × paydays until its due date + expected extra income until then, against every target up to it.
 */
export function planJars(jars: Jar[], moves: Move[], free: number, today: ISODate, s: MoneySettings): JarView[] {
  const goals = jars
    .filter((j) => j.kind === "goal")
    .sort((a, b) => (a.done_at ? 1 : 0) - (b.done_at ? 1 : 0) || (a.due ?? "9999").localeCompare(b.due ?? "9999") || a.sort - b.sort);
  const open = goals.filter((j) => !j.done_at);
  const inJars = open.reduce((a, j) => a + Math.max(0, jarBalance(j.id, moves)), 0);
  const expected = moves.filter((m) => m.kind === "income" && m.date > today);
  let cum = 0;
  return goals.map((j) => {
    const balance = jarBalance(j.id, moves);
    const remaining = r2(Math.max(0, j.target - balance));
    const paydaysLeft = j.due ? paydaysBetween(today, j.due, s.payday) : 0;
    const base = { ...j, balance, remaining, progress: j.target > 0 ? Math.min(1, balance / j.target) : 0, paydaysLeft };
    if (j.done_at) return { ...base, perPayday: 0, cumulative: cum, availableBy: null, status: "done" as const, short: 0 };
    cum = r2(cum + j.target);
    const perPayday = paydaysLeft > 0 ? r2(remaining / paydaysLeft) : remaining;
    if (remaining === 0) return { ...base, perPayday: 0, cumulative: cum, availableBy: null, status: "funded" as const, short: 0 };
    if (!j.due) return { ...base, perPayday, cumulative: cum, availableBy: null, status: "open" as const, short: 0 };
    const extra = expected.filter((m) => m.date <= j.due!).reduce((a, m) => a + m.amount, 0);
    const availableBy = r2(inJars + Math.max(0, free) * paydaysLeft + extra);
    const short = r2(Math.max(0, cum - availableBy));
    return { ...base, perPayday, cumulative: cum, availableBy, status: short > 0 ? ("short" as const) : ("on track" as const), short };
  });
}

/**
 * How to split an amount across the open goal jars: in due order, each takes what keeps it on pace
 * (what's left ÷ paydays until due); anything over goes to the soonest jar that still needs money.
 */
export function split(amount: number, jars: JarView[]): { jar: JarView; amount: number }[] {
  let left = r2(amount);
  const open = jars.filter((j) => j.status !== "done" && j.status !== "funded" && j.remaining > 0);
  const out = new Map<string, number>();
  for (const j of open) {
    if (left <= 0) break;
    const give = r2(Math.min(left, j.paydaysLeft > 0 ? Math.ceil(j.perPayday) : j.remaining, j.remaining));
    if (give > 0) {
      out.set(j.id, give);
      left = r2(left - give);
    }
  }
  for (const j of open) {
    if (left <= 0) break;
    const room = r2(j.remaining - (out.get(j.id) ?? 0));
    const give = Math.min(left, room);
    if (give > 0) {
      out.set(j.id, r2((out.get(j.id) ?? 0) + give));
      left = r2(left - give);
    }
  }
  return open.filter((j) => out.has(j.id)).map((j) => ({ jar: j, amount: out.get(j.id)! }));
}

/** Extra money (Qafza, last week's leftover): the priority jar first, then the soonest jars, filling each in turn. */
export function extraSplit(amount: number, jars: JarView[]): { jar: JarView; amount: number }[] {
  const open = jars.filter((j) => j.status !== "done" && j.remaining > 0);
  const order = [...open.filter((j) => j.priority), ...open.filter((j) => !j.priority)];
  let left = r2(amount);
  const out: { jar: JarView; amount: number }[] = [];
  for (const j of order) {
    if (left <= 0) break;
    const give = r2(Math.min(left, j.remaining));
    out.push({ jar: j, amount: give });
    left = r2(left - give);
  }
  return out;
}

// ---------------------------------------------------------------- the cycle

export function cycleView(lines: Line[], moves: Move[], today: ISODate, s: MoneySettings) {
  const c = cycleFor(today, s.payday);
  const inCycle = moves.filter((m) => m.date >= c.start && m.date <= c.end);
  const bills = lines
    .filter((l) => l.grp !== "income")
    .sort((a, b) => a.sort - b.sort)
    .map((l) => {
      const paid = inCycle.find((m) => m.kind === "bill" && m.line_id === l.id) ?? null;
      return { line: l, paid };
    });
  const daysLeft = Math.max(0, Math.round((Date.parse(c.next) - Date.parse(today)) / 86_400_000));
  const toPay = r2(bills.filter((b) => !b.paid && b.line.every === 1).reduce((a, b) => a + b.line.amount, 0));
  // money that arrived and still waits to go into jars: payday itself, and any extra income
  const paydaySplitDone = moves.some((m) => m.kind === "save" && m.note === `payday:${c.start}`);
  const arrivals = moves
    .filter((m) => m.kind === "income" && m.date <= today && m.date >= addDays(today, -14))
    .filter((m) => !moves.some((x) => x.kind === "save" && x.note === `split:${m.id}`));
  return { ...c, daysLeft, bills, toPay, paydaySplitDone, isPaydayWeek: today <= addDays(c.start, 6), arrivals };
}

/** What a car would cost a month against today's commute. */
export function carCheck(parts: { installment: number; fuel: number; insurance: number; fees: number; upkeep: number }, commute: number, free: number) {
  const total = r2(parts.installment + parts.fuel + parts.insurance + parts.fees + parts.upkeep);
  const extra = r2(total - commute);
  return { total, extra, freeAfter: r2(free - extra) };
}

/** "50", "3.5", "12.25" — JD without trailing zeros. */
export function jd(n: number): string {
  const x = r2(n);
  return Number.isInteger(x) ? x.toLocaleString("en-US") : x.toLocaleString("en-US", { minimumFractionDigits: 1, maximumFractionDigits: 2 });
}

// ---------------------------------------------------------------- the payday transfer
/**
 * One transfer into the savings account each payday — what the month frees up, rounded down to whole JD, so it can be
 * the same standing order every month. Split by jar: soonest due first, each up to its share (what's left ÷ paydays
 * until due, counting this payday, rounded up); what's left over goes to the priority jar, then the soonest with room.
 * `started` = he used the app before this cycle began (otherwise the first transfer is next payday).
 */
export function transferPlan(jars: JarView[], moves: Move[], free: number, today: ISODate, s: MoneySettings, started: boolean) {
  const c = cycleFor(today, s.payday);
  const doneNow = moves.some((m) => m.kind === "save" && m.note === `payday:${c.start}`);
  const pending = started && !doneNow;
  const date = pending ? c.start : c.next;
  const budget = Math.max(0, Math.floor(free));
  const open = jars.filter((j) => j.status !== "done" && j.remaining > 0); // already in due order
  const share = (j: JarView) => {
    if (!j.due) return 0;
    if (j.due < date) return j.remaining; // overdue: catch up
    const n = paydaysBetween(addDays(date, -1), j.due, s.payday);
    return n > 0 ? Math.min(j.remaining, Math.ceil(j.remaining / n)) : j.remaining;
  };
  const give = new Map<string, number>();
  let left = budget;
  let wanted = 0;
  for (const j of open) {
    const want = share(j);
    wanted += want;
    const g = Math.min(want, left);
    if (g > 0) give.set(j.id, g);
    left = r2(left - g);
  }
  const priority = open.find((j) => j.priority) ?? null;
  let spare = 0;
  for (const j of [...(priority ? [priority] : []), ...open.filter((x) => x !== priority)]) {
    if (left <= 0) break;
    const room = r2(j.remaining - (give.get(j.id) ?? 0));
    const g = Math.min(room, left);
    if (g > 0) {
      give.set(j.id, r2((give.get(j.id) ?? 0) + g));
      spare = r2(spare + g);
      left = r2(left - g);
    }
  }
  const rows = open.filter((j) => give.has(j.id)).map((j) => ({ jar: j, amount: give.get(j.id)!, share: share(j) }));
  const total = r2(rows.reduce((a, x) => a + x.amount, 0));
  const inSavings = r2(jars.filter((j) => j.status !== "done").reduce((a, j) => a + Math.max(0, j.balance), 0));
  const toFill = r2(open.reduce((a, j) => a + j.remaining, 0));
  // every open jar's own plan, whether or not it gets money this payday
  const plans = open.map((j) => ({
    id: j.id,
    paydays: j.due && j.due >= date ? paydaysBetween(addDays(date, -1), j.due, s.payday) : 0,
    share: share(j),
    gets: give.get(j.id) ?? 0,
  }));
  return { date, pending, doneNow, rows, total, spare, priority, budget, wanted: r2(wanted), short: r2(Math.max(0, wanted - budget)), toFill, inSavings, plans };
}
