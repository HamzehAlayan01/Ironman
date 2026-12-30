// Fits the week's runs, lifts and meal prep into the free slots of Hamzeh's Google Calendar.
// Pure and deterministic: the Apps Script in his Google account sends the busy times, this decides,
// the script writes the events. Amman is UTC+3 all year (no DST since 2022), so local time = UTC + 3 h.

import { addDays, dateRange, dow, type ISODate } from "./dates.ts";
import { isRamadan, KEY, planFor } from "./plan.ts";

export type Kind = "lift" | "run" | "race" | "meal_prep";

/** What the Apps Script made of an event's title (matched inside Google — titles never reach the app). */
export type Tag = "work" | "lecture" | "commute" | "lift" | "run" | "busy";
export type Busy = { start: string; end: string; tag?: Tag; sub?: string }; // ISO instants; sub = push/pull/legs/arms
export type Done = { lift?: boolean; run?: boolean; meal_prep?: boolean };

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
  /** sessions he put in his own calendar ("Gym pull", "Run") — counted as the plan's, never duplicated */
  yours: Slot[];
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
type TSpan = { s: number; e: number; tag: Tag; sub?: string };

const TAGS: Tag[] = ["work", "lecture", "commute", "lift", "run", "busy"];
const LIFT_SUBS = ["push", "pull", "legs", "arms"];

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

/** Busy instants → per-date tagged spans in local minutes (multi-day events are split). */
function busyByDate(busy: Busy[]): Map<ISODate, TSpan[]> {
  const out = new Map<ISODate, TSpan[]>();
  for (const b of busy) {
    if (!b?.start || !b?.end || Number.isNaN(Date.parse(b.start)) || Number.isNaN(Date.parse(b.end))) continue;
    const tag: Tag = TAGS.includes(b.tag as Tag) ? (b.tag as Tag) : "busy";
    const sub = tag === "lift" && LIFT_SUBS.includes(String(b.sub)) ? String(b.sub) : undefined;
    let [d, s] = toLocal(b.start);
    const [d2, e2] = toLocal(b.end);
    for (let guard = 0; guard < 30 && d <= d2; guard++) {
      const e = d === d2 ? e2 : DAY;
      if (e > s) out.set(d, [...(out.get(d) ?? []), { s, e, tag, sub }]);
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
  /** windows (earliest start, latest end) in preference order, given the workday */
  windows: (w: Work | null) => Span[];
  remind: string;
  homeRun?: boolean;
};

type Work = { start: number; end: number; real: boolean };

/** What the day already holds, from the tagged calendar. */
type DayInfo = {
  deadline: number; // lifts end by this (30 min before a lecture)
  commuteInCalendar: boolean;
  yoursLift: boolean;
  yoursRun: boolean;
};

function cleanLift(lift: string): string {
  return lift
    .replace(/\s*·\s*meal prep/i, "")
    .replace(/\s*\((\d|after iftar|45 min)[^)]*\)/gi, "")
    .trim();
}

function liftMinutes(lift: string): number {
  if (/45 min/.test(lift)) return 45;
  if (/\+ Arms/.test(lift)) return 90;
  if (/light/i.test(lift)) return 60;
  return 75;
}

function tasksFor(d: ISODate, prefs: SchedulePrefs, done: Done, info: DayInfo): Task[] {
  const p = planFor(d);
  const wd = dow(d);
  const ram = isRamadan(d);
  const iftar = iftarMin(d);
  const afterIftar: Span = [iftar + 75, DAY];
  const tasks: Task[] = [];
  const easy = prefs.goalPaceS + 30;

  // lift
  if (p.liftPlanned && !done.lift && !info.yoursLift) {
    const title = cleanLift(p.lift);
    const deadline = info.deadline;
    const toWork = info.commuteInCalendar ? 0 : prefs.commute;
    tasks.push({
      kind: "lift",
      title,
      dur: liftMinutes(p.lift),
      remind: p.cue,
      windows: (w) => {
        if (ram) return [afterIftar];
        if (wd === 5) return [[13 * 60, 19 * 60], [EARLIEST + 30, LATEST]]; // Friday arms: after the long run
        if (!w) return [[9 * 60, 14 * 60], [EARLIEST + 30, LATEST]];
        return [[w.end + GYM, deadline], [EARLIEST, Math.min(deadline, w.start - toWork)]];
      },
    });
  }

  // runs
  if (p.km && !done.run && !info.yoursRun) {
    const race = p.isRace;
    const pace = race ? prefs.goalPaceS : easy;
    const runMin = Math.round((p.km * pace) / 60);
    const homeRun = /^Run home/.test(p.run);
    const dur = round5(runMin + (homeRun || race ? 0 : 10));
    const [runText, fuel] = p.run.split(" · fuel: ");
    const title = race ? runText.split(" — ")[0] : `${runText.replace(/\s*—\s*/, " — ")} · ${p.km} km`;
    const home = info.commuteInCalendar ? 0 : prefs.commute;
    tasks.push({
      kind: race ? "race" : "run",
      title,
      dur,
      remind: fuel ? `${p.cue} Fuel: ${fuel}.` : p.cue,
      homeRun,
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
        if (ram) return [[Math.max(iftar - dur - 40, w ? w.end + home : 0), iftar - 5], afterIftar];
        if (w) return [[w.end + home, LATEST], [EARLIEST, w.start - home]];
        return [[7 * 60, 11 * 60], [EARLIEST, LATEST]];
      },
    });
  }

  // on run-home days the run goes first (it's the commute), and on Fridays the long run does; the lift fits around it
  const home = tasks.findIndex((t) => t.homeRun || (wd === 5 && t.kind === "run"));
  if (home > 0) tasks.unshift(...tasks.splice(home, 1));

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

  // rest days stay unscheduled on purpose — no calendar pressure on a day off (his call, 2 Dec)
  return tasks;
}

function isWorkday(d: ISODate): boolean {
  const wd = dow(d);
  if (wd === 5 || wd === 6) return false; // Fri/Sat off
  if (d === KEY.eid || d === addDays(KEY.eid, 1) || d === addDays(KEY.eid, 2)) return false;
  return true;
}

type DayPlan = { slots: { task: Task; start: number }[]; missing: Task[]; work: Work | null };

function planDay(
  d: ISODate,
  tasks: Task[],
  spans: TSpan[],
  prefs: SchedulePrefs,
  notBefore: number,
  hardLecture: boolean,
): DayPlan {
  const commuteInCalendar = spans.some((x) => x.tag === "commute");
  // his real work hours, if Nextwo/work blocks are in the calendar: first start → last end
  const workSpans = spans.filter((x) => x.tag === "work");
  const real: Work | null = workSpans.length
    ? { start: Math.min(...workSpans.map((x) => x.s)), end: Math.max(...workSpans.map((x) => x.e)), real: true }
    : null;
  // otherwise try work starts 7:00–11:00, nearest to the usual start first
  const candidates: (Work | null)[] = real
    ? [real]
    : isWorkday(d)
      ? [...Array(9)]
          .map((_, i) => 7 * 60 + 30 * i)
          .sort((a, b) => Math.abs(a - prefs.workStart) - Math.abs(b - prefs.workStart) || a - b)
          .map((st) => ({ start: st, end: st + WORK, real: false }))
      : [null];
  const homeRun = tasks.some((t) => t.homeRun);
  let best: (DayPlan & { cost: number }) | null = null;

  for (const w of candidates) {
    const fixed: Span[] = spans
      // the run home replaces the commute home that day
      .filter((x) => !(homeRun && w && x.tag === "commute" && x.s >= w.end - 15 && x.s <= w.end + 120))
      .filter((x) => x.tag !== "work") // the workday block below covers it
      .map((x) => [x.s, x.e] as Span);
    if (notBefore > 0) fixed.push([0, notBefore]);
    if (w) fixed.push([w.start - (commuteInCalendar ? 0 : prefs.commute), w.end]);
    if (hardLecture) fixed.push([SECOND_JOB.from, SECOND_JOB.to]);

    const slots: DayPlan["slots"] = [];
    const missing: Task[] = [];
    let cost = w && !w.real ? Math.abs(w.start - prefs.workStart) / 3 : 0; // 10 per 30 min moved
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
  // if any lecture is in the calendar, trust the calendar; otherwise assume Sun/Tue 6:30–9:30
  const lecturesInCalendar = input.busy.some((b) => b?.tag === "lecture");
  const sessions: Slot[] = [];
  const yours: Slot[] = [];
  const work: ScheduleResult["work"] = [];
  const warnings: string[] = [];

  for (const d of dateRange(today, until)) {
    if (d < KEY.start || d > KEY.planEnd) continue;
    const p = planFor(d);
    const spans = busy.get(d) ?? [];
    const hardLecture = !lecturesInCalendar && (dow(d) === 0 || dow(d) === 2) && d <= KEY.race;
    const lectures = spans.filter((x) => x.tag === "lecture").map((x) => x.s);
    const lectureStart = lectures.length ? Math.min(...lectures) : hardLecture ? SECOND_JOB.from + 30 : null;
    const gym = spans.find((x) => x.tag === "lift");
    const run = spans.find((x) => x.tag === "run");
    const info: DayInfo = {
      deadline: lectureStart != null ? lectureStart - 30 : LATEST,
      commuteInCalendar: spans.some((x) => x.tag === "commute"),
      yoursLift: !!gym && p.liftPlanned,
      yoursRun: !!run && !!p.km,
    };
    const label = `${p.dayName} ${d.slice(8)}`;

    // sessions he placed himself
    if (info.yoursLift && gym) {
      const planned = cleanLift(p.lift);
      yours.push({ date: d, kind: "lift", title: planned, start: localISO(d, gym.s), end: localISO(d, gym.e), description: "" });
      // push/pull are upper-body: an old "Gym Push" block on an upper day is fine (no script re-paste needed)
      const fits = (sub: string) => planned.toLowerCase().includes(sub) || ((sub === "push" || sub === "pull") && /^upper/i.test(planned));
      if (gym.sub && !fits(gym.sub)) warnings.push(`${label}: your gym block says ${gym.sub}, the plan says ${planned}`);
    }
    if (info.yoursRun && run) {
      yours.push({ date: d, kind: p.isRace ? "race" : "run", title: `${p.run.split(" — ")[0]} · ${p.km} km`, start: localISO(d, run.s), end: localISO(d, run.e), description: "" });
    }

    const tasks = tasksFor(d, input.prefs, input.done?.[d] ?? {}, info);
    if (!tasks.length) continue;
    const day = planDay(d, tasks, spans, input.prefs, d === today ? nowMin + 15 : 0, hardLecture);
    const workNote =
      day.work && !day.work.real && day.work.start !== input.prefs.workStart && day.slots.length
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
    for (const t of day.missing) {
      let hint = "";
      if (t.kind === "lift" && day.work?.real && lectureStart != null) {
        const leaveBy = info.deadline - t.dur - GYM;
        if (leaveBy > day.work.start) hint = ` — fits if you leave work by ${hhmm(leaveBy)}`;
      }
      warnings.push(`${label}: no free slot for ${t.title} (${t.dur} min)${hint}`);
    }
  }
  sessions.sort((a, b) => (a.start < b.start ? -1 : 1));
  yours.sort((a, b) => (a.start < b.start ? -1 : 1));
  return { from: today, until, sessions, yours, work, warnings };
}
