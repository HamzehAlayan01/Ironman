// Fits the week's runs, lifts, meal prep and walks into the free slots of Hamzeh's Google Calendar.
// Pure and deterministic: the Apps Script in his Google account sends the busy times, this decides,
// the script writes the events. Amman is UTC+3 all year (no DST since 2022), so local time = UTC + 3 h.

import { addDays, dateRange, dow, type ISODate } from "./dates.ts";
import { isRamadan, KEY, planFor } from "./plan.ts";

export type Kind = "lift" | "run" | "race" | "meal_prep" | "walk";

export type Busy = { start: string; end: string }; // ISO instants
export type Done = { lift?: boolean; run?: boolean; meal_prep?: boolean; walk?: boolean };

export type SchedulePrefs = {
  workStart: number; // preferred work start, minutes after midnight (540 = 9:00)
  commute: number; // minutes, home ↔ office
  goalPaceS: number; // race pace, s/km — easy runs go 30 s/km slower
};

export type Slot = {
  date: ISODate;
  kind: Kind;
  title: string;
  start: string; // ISO with +03:00
  end: string;
  description: string;
};

export type ScheduleResult = {
  from: ISODate;
  until: ISODate; // inclusive
  sessions: Slot[];
  /** suggested work start per workday when it differs from the usual one */
  work: { date: ISODate; start: string; end: string }[];
  warnings: string[];
};

const OFFSET = 3 * 60; // minutes, Asia/Amman
const DAY = 1440;
const WORK = 9 * 60;
const GYM = 15; // office → gym
const SECOND_JOB = { from: 18 * 60, to: 21 * 60 + 30 }; // 6:30–9:30 PM lecture, leave 30 min early
const EARLIEST = 6 * 60;
const LATEST = 22 * 60 + 30;

type Span = [number, number]; // minutes from local midnight

/** Iftar (maghrib) in Amman, close enough for planning: ~17:37 on 8 Feb → ~18:00 on 8 Mar. */
export function iftarMin(d: ISODate): number {
  const t = Math.min(1, Math.max(0, (Date.parse(d) - Date.parse(KEY.ramadanStart)) / (28 * 86400000)));
  return Math.round(17 * 60 + 37 + 23 * t);
}

export function hhmm(min: number): string {
  const m = ((min % DAY) + DAY) % DAY;
  return `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
}

/** "13:05" → 785 */
export function parseHHMM(s: string | null | undefined, fallback: number): number {
  const m = /^(\d{1,2}):(\d{2})$/.exec(String(s ?? "").trim());
  if (!m) return fallback;
  const v = Number(m[1]) * 60 + Number(m[2]);
  return v >= 0 && v < DAY ? v : fallback;
}

function localISO(date: ISODate, min: number): string {
  const d = addDays(date, Math.floor(min / DAY));
  return `${d}T${hhmm(min)}:00+03:00`;
}

/** ISO instant → [Amman date, minutes after midnight]. */
function toLocal(isoStr: string): [ISODate, number] {
  const ms = Date.parse(isoStr) + OFFSET * 60000;
  const dt = new Date(ms);
  return [dt.toISOString().slice(0, 10), dt.getUTCHours() * 60 + dt.getUTCMinutes()];
}

/** Busy instants → per-date spans in local minutes (multi-day events are split). */
function busyByDate(busy: Busy[]): Map<ISODate, Span[]> {
  const out = new Map<ISODate, Span[]>();
  for (const b of busy) {
    if (!b?.start || !b?.end || Number.isNaN(Date.parse(b.start)) || Number.isNaN(Date.parse(b.end))) continue;
    let [d, s] = toLocal(b.start);
    const [d2, e2] = toLocal(b.end);
    for (let guard = 0; guard < 30 && d <= d2; guard++) {
      const e = d === d2 ? e2 : DAY;
      if (e > s) out.set(d, [...(out.get(d) ?? []), [s, e]]);
      d = addDays(d, 1);
      s = 0;
    }
  }
  return out;
}

const round5 = (n: number) => Math.ceil(n / 5) * 5;

/** Earliest start ≥ from so that [t, t+dur] is free and ends by `to`. */
function fit(busy: Span[], dur: number, from: number, to: number): number | null {
  const spans = [...busy].sort((a, b) => a[0] - b[0]);
  let t = round5(from);
  for (let i = 0; i < 400 && t + dur <= to; i++) {
    const clash = spans.find(([s, e]) => s < t + dur && e > t);
    if (!clash) return t;
    t = round5(clash[1]);
  }
  return null;
}

type Task = {
  kind: Kind;
  title: string;
  dur: number;
  /** windows (earliest start, latest end) in preference order, given work start/end */
  windows: (w: { start: number; end: number } | null) => Span[];
  remind: string;
};

function cleanLift(lift: string): string {
  return lift
    .replace(/\s*·\s*meal prep/i, "")
    .replace(/\s*\((\d|after iftar|45 min)[^)]*\)/gi, "")
    .trim();
}

function liftMinutes(lift: string): number {
  if (/45 min/.test(lift)) return 45;
  if (/Pull \+ Arms/.test(lift)) return 90;
  if (/light/i.test(lift)) return 60;
  return 75;
}

function tasksFor(d: ISODate, prefs: SchedulePrefs, done: Done): Task[] {
  const p = planFor(d);
  const wd = dow(d);
  const ram = isRamadan(d);
  const iftar = iftarMin(d);
  const afterIftar: Span = [iftar + 75, DAY];
  const tasks: Task[] = [];
  const easy = prefs.goalPaceS + 30;

  // lift
  if (p.liftPlanned && !done.lift) {
    const title = cleanLift(p.lift);
    const deadline = wd === 0 || wd === 2 ? SECOND_JOB.from : LATEST;
    tasks.push({
      kind: "lift",
      title,
      dur: liftMinutes(p.lift),
      remind: p.cue,
      windows: (w) => {
        if (ram) return [afterIftar];
        if (!w) return [[9 * 60, 14 * 60], [EARLIEST + 30, LATEST]];
        return [[w.end + GYM, deadline], [EARLIEST, w.start - prefs.commute]];
      },
    });
  }

  // runs
  if (p.km && !done.run) {
    const race = p.isRace;
    const pace = race ? prefs.goalPaceS : easy;
    const runMin = Math.round((p.km * pace) / 60);
    const homeRun = /^Run home/.test(p.run);
    const dur = round5(runMin + (homeRun || race ? 0 : 10));
    const title = race ? p.run.split(" — ")[0] : `${p.run.replace(/\s*—\s*/, " — ")} · ${p.km} km`;
    tasks.push({
      kind: race ? "race" : "run",
      title,
      dur,
      remind: p.cue,
      windows: (w) => {
        if (race) return [[7 * 60, 7 * 60 + dur]];
        if (wd === 5) {
          if (ram) return [[iftar + 90, DAY], afterIftar];
          return [[7 * 60, 8 * 60 + dur], [6 * 60, 18 * 60], [EARLIEST, LATEST]];
        }
        if (homeRun && w) {
          // the run IS the commute home; in Ramadan it should finish at iftar
          if (ram) return [[Math.max(w.end, iftar - dur), iftar + 5], [w.end, iftar + 30]];
          return [[w.end, w.end + dur], [w.end, w.end + dur + 60]];
        }
        if (ram) return [[Math.max(iftar - dur - 40, w ? w.end + prefs.commute : 0), iftar - 5], afterIftar];
        if (w) return [[w.end + prefs.commute, LATEST], [EARLIEST, w.start - prefs.commute]];
        return [[7 * 60, 11 * 60], [EARLIEST, LATEST]];
      },
    });
  }

  // meal prep (Saturdays)
  if (/meal prep/i.test(p.lift) && !done.meal_prep) {
    tasks.push({
      kind: "meal_prep",
      title: "Meal prep",
      dur: 120,
      remind: "Cook for the week: protein, veg, sauces. Portion it out.",
      windows: () => (ram ? [[11 * 60, iftar - 20], [9 * 60, iftar - 20]] : [[10 * 60, 18 * 60], [9 * 60, LATEST]]),
    });
  }

  // Thursday-style rest days
  if (/^Rest day/.test(p.lift) && !done.walk) {
    tasks.push({
      kind: "walk",
      title: "Walk + mobility",
      dur: 40,
      remind: "30-minute walk, then 10 minutes of stretching. Steps count.",
      windows: (w) => (ram ? [afterIftar] : w ? [[w.end + prefs.commute, LATEST], [EARLIEST, LATEST]] : [[EARLIEST, LATEST]]),
    });
  }
  return tasks;
}

function isWorkday(d: ISODate): boolean {
  const wd = dow(d);
  if (wd === 5 || wd === 6) return false; // Fri/Sat off
  if (d === KEY.eid || d === addDays(KEY.eid, 1) || d === addDays(KEY.eid, 2)) return false;
  return true;
}

type DayPlan = { slots: { task: Task; start: number }[]; missing: Task[]; work: { start: number; end: number } | null };

function planDay(d: ISODate, tasks: Task[], busy: Span[], prefs: SchedulePrefs, notBefore: number): DayPlan {
  const work = isWorkday(d);
  // try work starts 7:00–11:00, nearest to the usual start first
  const starts = work
    ? [...Array(9)].map((_, i) => 7 * 60 + 30 * i).sort((a, b) => Math.abs(a - prefs.workStart) - Math.abs(b - prefs.workStart) || a - b)
    : [null];
  let best: (DayPlan & { cost: number }) | null = null;

  for (const s of starts) {
    const w = s == null ? null : { start: s, end: s + WORK };
    const fixed: Span[] = [...busy];
    if (notBefore > 0) fixed.push([0, notBefore]);
    if (w) fixed.push([w.start - prefs.commute, w.end]);
    if ((dow(d) === 0 || dow(d) === 2) && d <= KEY.race) fixed.push([SECOND_JOB.from, SECOND_JOB.to]);

    const slots: DayPlan["slots"] = [];
    const missing: Task[] = [];
    let cost = s == null ? 0 : Math.abs(s - prefs.workStart) / 3; // 10 per 30 min moved
    for (const t of tasks) {
      const taken: Span[] = [...fixed, ...slots.map((x) => [x.start, x.start + x.task.dur] as Span)];
      let placed: number | null = null;
      const windows = t.windows(w);
      for (let i = 0; i < windows.length && placed == null; i++) {
        placed = fit(taken, t.dur, Math.max(windows[i][0], notBefore), Math.min(windows[i][1], DAY));
        if (placed != null) cost += i * 100;
      }
      if (placed == null) {
        missing.push(t);
        cost += 1000;
      } else slots.push({ task: t, start: placed });
    }
    if (!best || cost < best.cost) best = { slots, missing, work: w, cost };
    if (cost === 0) break;
  }
  return best!;
}

function upcomingFriday(d: ISODate): ISODate {
  const wd = dow(d);
  return addDays(d, wd === 5 ? 7 : (5 - wd + 7) % 7);
}

/**
 * Plan from `now` to the end of this Sat→Fri week (on a Friday: through next Friday).
 * Days already logged as done are skipped, and nothing is placed in the past.
 */
export function schedule(input: {
  now: string;
  busy: Busy[];
  prefs: SchedulePrefs;
  done?: Record<ISODate, Done>;
}): ScheduleResult {
  const [today, nowMin] = toLocal(input.now);
  const until = upcomingFriday(today);
  const busy = busyByDate(input.busy);
  const sessions: Slot[] = [];
  const work: ScheduleResult["work"] = [];
  const warnings: string[] = [];

  for (const d of dateRange(today, until)) {
    if (d < KEY.start || d > KEY.planEnd) continue;
    const tasks = tasksFor(d, input.prefs, input.done?.[d] ?? {});
    if (!tasks.length) continue;
    const day = planDay(d, tasks, busy.get(d) ?? [], input.prefs, d === today ? nowMin + 15 : 0);
    const p = planFor(d);
    const workNote =
      day.work && day.work.start !== input.prefs.workStart && day.slots.length
        ? `Start work at ${hhmm(day.work.start)} so you're out by ${hhmm(day.work.end)}.`
        : "";
    if (workNote && day.work) work.push({ date: d, start: localISO(d, day.work.start), end: localISO(d, day.work.end) });
    for (const { task, start } of day.slots) {
      sessions.push({
        date: d,
        kind: task.kind,
        title: `42k · ${task.title}`,
        start: localISO(d, start),
        end: localISO(d, start + task.dur),
        description: [task.remind, workNote, task.kind === "lift" || task.kind === "run" ? `W${p.week} · ${p.phase}` : ""]
          .filter(Boolean)
          .join("\n"),
      });
    }
    for (const t of day.missing) warnings.push(`${p.dayName} ${d.slice(8)}: no free slot for ${t.title} (${t.dur} min)`);
  }
  sessions.sort((a, b) => (a.start < b.start ? -1 : 1));
  return { from: today, until, sessions, work, warnings };
}
