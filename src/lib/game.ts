// Scoring, points, streaks, the penalty jar, badges and rewards.
// Everything is derived from the logs — nothing here is stored — so changing a
// rule simply re-scores the whole history.

import { JAZZ_DAYS, lineStats } from "./line.ts";
import { addDays, dateRange, diffDays, fmtDay, fmtShort, type ISODate } from "./dates.ts";
import { CHECKIN_DATES, KEY, planFor, planWith, weekEnd, weekOf, weekStart, type DayPlan } from "./plan.ts";
import { ALL_QUOTES } from "./quotes.ts";
import { LIFTS, type CheckIn, type DayLog, type RewardClaim, type Settings, type StrengthLog } from "./types.ts";

// ---------------------------------------------------------------- habits

export type HabitKey = "steps" | "protein" | "diet" | "window" | "acv" | "supplements" | "training";

/** `code` is the short typographic label used in the UI instead of an icon. */
export const HABITS: { key: HabitKey; label: string; code: string; pts: number }[] = [
  { key: "diet", label: "Diet on target", code: "DIET", pts: 20 },
  { key: "protein", label: "Protein", code: "PROT", pts: 15 },
  { key: "training", label: "Training as planned", code: "TRAIN", pts: 10 },
  { key: "steps", label: "6.5k steps", code: "STEP", pts: 10 },
  { key: "window", label: "Window / fast", code: "FAST", pts: 10 },
  { key: "supplements", label: "Supplements", code: "SUPP", pts: 10 },
  { key: "acv", label: "ACV", code: "ACV", pts: 5 },
];

export const SUPPLEMENTS = [
  { key: "creatine", label: "Creatine" },
  { key: "magnesium", label: "Magnesium" },
  { key: "omega3", label: "Omega-3" },
  { key: "zinc", label: "Zinc" },
] as const;

export const STEP_GOAL = 6500;
export const HABIT_COUNT = HABITS.length; // 7
export const GREEN_SCORE = 5; // green day = 5+ of 7, and diet must be one of them

/** Fines when the jar runs on XP instead of money. */
export const XP_FINES = { longRun: 150, mealPrep: 80, doubleMiss: 50 } as const;

/** Variable reward: a deterministic "random" drop for a green day (same date → same drop). */
export function dropFor(d: ISODate): { xp: number; card: boolean } {
  let h = 2166136261;
  for (let i = 0; i < d.length; i++) h = Math.imul(h ^ d.charCodeAt(i), 16777619) >>> 0;
  const u = h / 4294967296;
  const xp = u < 0.05 ? 100 : u < 0.15 ? 50 : u < 0.35 ? 25 : 0;
  return { xp, card: (h >>> 8) % 100 < 45 };
}

/** The planned session(s): lift and/or run. Rest days count the walk + mobility tick (lift_done). */
export function trainingDone(log: DayLog | undefined, plan: DayPlan): boolean {
  const lift = !!log?.lift_done;
  const runOk = plan.km ? (log?.run_km ?? 0) >= plan.km * 0.8 : true;
  if (plan.liftPlanned) return lift && runOk;
  if (plan.km) return runOk;
  return lift; // rest day: "walk + mobility" toggle
}

export function habitStatus(log: DayLog | undefined, plan: DayPlan): Record<HabitKey, boolean> {
  const l = log;
  const m = plan.macros;
  const kcal = l?.kcal ?? null;
  const carbs = l?.net_carbs ?? null;
  return {
    steps: (l?.steps ?? 0) >= STEP_GOAL,
    protein: (l?.protein ?? 0) >= m.protein - 10,
    diet: kcal != null && kcal > 0 && kcal <= m.kcal + 100 && (!plan.keto || (carbs != null && carbs <= (plan.carbCap ?? 30))),
    window: !!l?.window_kept,
    acv: !!l?.acv,
    supplements: !!l?.creatine && !!l?.magnesium && !!l?.omega3 && !!l?.zinc,
    training: trainingDone(l, plan),
  };
}

const PHASE_HEX: Record<string, string> = {
  "Half week": "#f0a43a", Recovery: "#5fb4ff", "Base build": "#3ddc84", Ramadan: "#a78bfa",
  Peak: "#ef4565", Taper: "#2dd4bf", "RACE DAY": "#facc15", "Summer cut": "#ff8a4c",
};
function PHASE_COLOR_BY_DATE(d: ISODate): string {
  if (d === KEY.carbsBack) return "#ff8a4c";
  return PHASE_HEX[planFor(d).phase] ?? "#9aa3ad";
}

export type Todo = { id: string; label: string; done: boolean; xp: number; href?: string };

/** Situational to-dos: crossed off for a little XP, never part of the score or streak. */
export function todosFor(
  d: ISODate,
  plan: DayPlan,
  log: DayLog | undefined,
  ctx: { strengthDates: Set<ISODate>; checkinDates: Set<ISODate>; weekPrepped: boolean; letterWritten: boolean; today: ISODate },
): Todo[] {
  const out: Todo[] = [];
  const isSat = plan.dayName === "Sat";
  if (d <= KEY.race && plan.week > 0 && (isSat || !ctx.weekPrepped || !!log?.meal_prep)) {
    out.push({ id: "meal_prep", label: isSat ? "Meal prep for the week" : "Meal prep — not done this week yet", done: !!log?.meal_prep, xp: 15 });
  }
  if (plan.liftPlanned) {
    out.push({ id: "top_sets", label: "Log today's top sets", done: ctx.strengthDates.has(d), xp: 10, href: "/42k/train" });
  }
  // the letter: written by hand, sealed, opened on race morning. Asked for from the first Saturday until it's done.
  if (d === ctx.today && d >= "2026-12-05" && d < KEY.race && !ctx.letterWritten) {
    out.push({ id: "letter", label: "Write a letter to race-day you — by hand, seal it, open it on 2 Apr", done: false, xp: 50 });
  }
  if (plan.dayName === "Sat" && plan.week >= 1 && d <= KEY.race) {
    out.push({ id: "poster", label: `Save your W${plan.week - 1} poster`, done: false, xp: 0, href: "/42k/poster" });
  }
  if (CHECKIN_DATES.includes(d)) {
    out.push({ id: "checkin", label: "Check-in: waist, body fat, photos", done: ctx.checkinDates.has(d), xp: 20, href: "/42k/progress#checkin" });
  }
  return out;
}

export function isGreen(score: number, habits: Record<HabitKey, boolean>): boolean {
  return score >= GREEN_SCORE && habits.diet;
}

export function isLogged(log: DayLog | undefined): boolean {
  if (!log) return false;
  return (
    log.weight != null ||
    log.steps != null ||
    log.protein != null ||
    log.kcal != null ||
    log.run_km != null ||
    !!log.acv ||
    !!log.creatine ||
    !!log.magnesium ||
    !!log.omega3 ||
    !!log.zinc ||
    !!log.window_kept ||
    !!log.lift_done
  );
}

export type DayResult = {
  date: ISODate;
  logged: boolean;
  score: number; // 0–7
  green: boolean; // 5+ of 7 with diet
  habits: Record<HabitKey, boolean>;
  basePoints: number; // before the streak bonus
  breakdown: { label: string; pts: number }[];
  runDone: boolean;
  liftDone: boolean;
};

export function runPoints(plan: DayPlan, km: number | null): { pts: number; label: string; done: boolean } {
  const ran = km ?? 0;
  if (ran <= 0) return { pts: 0, label: "", done: false };
  if (plan.km) {
    if (ran >= plan.km * 0.8) {
      if (plan.date === KEY.race) return { pts: 500, label: "Marathon finished", done: true };
      if (plan.date === KEY.half) return { pts: 200, label: "Half marathon", done: true };
      if (plan.km >= 30) return { pts: 150, label: "Peak run · final boss", done: true };
      if (plan.isLongRun) return { pts: 60, label: "Long run · boss", done: true };
      return { pts: 20, label: "Run done", done: true };
    }
    return { pts: Math.round(ran * 2), label: "Partial run", done: false };
  }
  return { pts: Math.min(20, Math.round(ran * 3)), label: "Bonus run", done: true };
}

export function scoreDay(log: DayLog | undefined, plan: DayPlan): DayResult {
  const habits = habitStatus(log, plan);
  const breakdown: { label: string; pts: number }[] = [];
  let score = 0;
  for (const h of HABITS) {
    if (habits[h.key]) {
      score++;
      breakdown.push({ label: h.label, pts: h.pts });
    }
  }
  if (log?.weight != null) breakdown.push({ label: "Weigh-in", pts: 5 });
  const liftDone = !!log?.lift_done;
  if (liftDone) {
    const rest = !plan.liftPlanned && !plan.km;
    breakdown.push({ label: plan.liftPlanned ? "Lift" : rest ? "Walk + mobility" : "Bonus lift", pts: plan.liftPlanned ? 25 : 10 });
  }
  const r = runPoints(plan, log?.run_km ?? null);
  if (r.pts) breakdown.push({ label: r.label, pts: r.pts });
  if (score === HABIT_COUNT) breakdown.push({ label: "Perfect day", pts: 20 });
  return {
    date: plan.date,
    logged: isLogged(log),
    score,
    green: isGreen(score, habits),
    habits,
    basePoints: breakdown.reduce((a, b) => a + b.pts, 0),
    breakdown,
    runDone: r.done,
    liftDone,
  };
}

// ---------------------------------------------------------------- levels

const LEVEL_NAMES = [
  "Couch Rookie",
  "Morning Walker",
  "Jogger",
  "Gym Regular",
  "Grinder",
  "Keto Machine",
  "Iron Disciple",
  "Road Warrior",
  "Half Beast",
  "Distance Demon",
  "Marathoner",
  "Shredded",
  "Ironman in Training",
];

export function levelFor(points: number) {
  const level = Math.floor(Math.sqrt(Math.max(0, points) / 100)) + 1;
  const from = 100 * (level - 1) ** 2;
  const to = 100 * level ** 2;
  return {
    level,
    name: LEVEL_NAMES[Math.min(level - 1, LEVEL_NAMES.length - 1)],
    from,
    to,
    progress: (points - from) / (to - from),
  };
}

// ---------------------------------------------------------------- strength

export function e1rm(lift: string, kg: number, reps: number): number {
  if (lift === "Pull-ups") return Math.round((reps + kg / 2.5) * 10) / 10; // reps-equivalent
  return Math.round(kg * (1 + reps / 30) * 10) / 10;
}

// ---------------------------------------------------------------- the whole game

export type JarCharge = { date: ISODate; reason: string; amount: number; xp: number };
export type Badge = { id: string; code: string; name: string; desc: string; earned: boolean; date?: ISODate };
export type RewardView = {
  id: string;
  title: string;
  points: number;
  pointsProgress: number;
  conditions: { label: string; done: boolean }[];
  unlocked: boolean;
  claimedAt: string | null;
  /** A reward earned by something other than XP (the Jazzmaster: clean days in a row). */
  meter?: { value: number; goal: number; unit: string };
};

export type SeriesPoint = {
  date: ISODate;
  label: string;
  weight: number | null;
  avg7: number | null;
  target: number;
  score: number | null;
  green: boolean;
  points: number; // cumulative
  future: boolean;
};

export type WeekSummary = {
  week: number;
  label: string;
  start: ISODate;
  end: ISODate;
  plannedKm: number;
  actualKm: number;
  liftsPlanned: number;
  liftsDone: number;
  greenDays: number;
  avgWeight: number | null;
  points: number;
  mealPrep: boolean;
};

export type GameInput = {
  today: ISODate;
  logs: DayLog[];
  settings: Settings;
  strength: StrengthLog[];
  checkins: CheckIn[];
  claims: RewardClaim[];
};

export function targetWeight(d: ISODate, s: Settings): number {
  const total = diffDays(KEY.race, KEY.start);
  const t = Math.min(Math.max(diffDays(d, KEY.start), 0), total);
  return Math.round((s.start_weight - ((s.start_weight - s.goal_weight) * t) / total) * 10) / 10;
}

export function computeGame(input: GameInput) {
  const { today, settings: s } = input;
  const line = lineStats(s.slips ?? [], today);
  const logMap = new Map(input.logs.map((l) => [l.date, l]));
  const last = today < KEY.start ? KEY.start : today;
  const days = dateRange(KEY.start, last > KEY.planEnd ? KEY.planEnd : last);

  const results = new Map<
    ISODate,
    DayResult & { streakBonus: number; drop: number; card: boolean; points: number; freeze: boolean; todos: Todo[] }
  >();
  const strengthDates = new Set(input.strength.map((x) => x.date));
  const checkinDates = new Set(input.checkins.map((x) => x.date));
  const preppedWeeks = new Set(input.logs.filter((l) => l.meal_prep).map((l) => weekOf(l.date)));
  let cards = 0;
  let streak = 0;
  let best = 0;
  let prevMiss = false;
  let freezeWeek = -1;
  let total = 0;
  const charges: JarCharge[] = [];
  const freezesUsed: ISODate[] = [];

  for (const d of days) {
    const p = planWith(d, s.reviews); // a calorie change he accepted at a check-in counts from the next day
    const r = scoreDay(logMap.get(d), p);
    const green = r.green;
    let bonus = 0;
    let freeze = false;
    if (green) {
      streak++;
      best = Math.max(best, streak);
      prevMiss = false;
      bonus = Math.min(streak, 30);
    } else if (d < today) {
      // a missed (non-green) day that is already over
      if (prevMiss) {
        streak = 0;
        charges.push({ date: d, reason: "Missed twice in a row", amount: s.jar_double_miss, xp: XP_FINES.doubleMiss });
      } else if (freezeWeek !== p.week) {
        freezeWeek = p.week;
        freeze = true;
        freezesUsed.push(d);
      } else {
        streak = 0;
      }
      prevMiss = true;
    }
    const drop = green ? dropFor(d) : { xp: 0, card: false };
    if (drop.card) cards++;
    const todos = todosFor(d, p, logMap.get(d), {
      strengthDates,
      checkinDates,
      weekPrepped: preppedWeeks.has(p.week),
      letterWritten: s.letter_written,
      today,
    });
    const todoXp = todos.filter((t) => t.done).reduce((a, t) => a + t.xp, 0);
    const breakdown = [...r.breakdown, ...todos.filter((t) => t.done).map((t) => ({ label: t.label.split(" —")[0], pts: t.xp }))];
    const points = r.basePoints + bonus + drop.xp + todoXp;
    total += points;
    results.set(d, { ...r, breakdown, streakBonus: bonus, drop: drop.xp, card: drop.card, points, freeze, todos });

    // missed long run → jar (race days excluded)
    if (d < today && p.isLongRun && !p.isRace && p.km && (logMap.get(d)?.run_km ?? 0) < p.km * 0.7) {
      charges.push({ date: d, reason: `Missed long run (${p.km} km)`, amount: s.jar_long_run, xp: XP_FINES.longRun });
    }
  }

  // meal prep: one per Sat→Fri week, charged once the week is over
  const lastWeek = weekOf(last);
  for (let w = 1; w <= lastWeek; w++) {
    const end = weekEnd(w);
    if (end >= today || end > KEY.planEnd) continue;
    const prepped = dateRange(weekStart(w), end).some((d) => !!logMap.get(d)?.meal_prep);
    if (!prepped) charges.push({ date: end, reason: `No meal prep in W${w}`, amount: s.jar_meal_prep, xp: XP_FINES.mealPrep });
  }
  charges.sort((a, b) => (a.date < b.date ? -1 : 1));
  const owed = charges.reduce((a, c) => a + c.amount, 0);
  const xpFined = s.jar_mode === "xp" ? charges.reduce((a, c) => a + c.xp, 0) : 0;
  if (xpFined) {
    total -= xpFined;
    for (const c of charges) {
      const r = results.get(c.date);
      if (r) r.points -= c.xp;
    }
  }

  // freezes left this week
  const thisWeek = weekOf(today < KEY.start ? KEY.start : today);
  const freezeAvailable = freezeWeek !== thisWeek;

  // ------------------------------------------------ weight + series
  const series: SeriesPoint[] = [];
  let cum = 0;
  let bestAvg: number | null = null;
  let latestAvg: number | null = null;
  let latestAvgDate: ISODate | null = null;
  const seriesEnd = today > KEY.race ? (today > KEY.planEnd ? KEY.planEnd : today) : KEY.race;
  for (const d of dateRange(KEY.start, seriesEnd)) {
    const log = logMap.get(d);
    const future = d > today;
    let avg7: number | null = null;
    if (log?.weight != null) {
      const ws = dateRange(addDays(d, -6), d)
        .map((x) => logMap.get(x)?.weight)
        .filter((w): w is number => w != null);
      avg7 = Math.round((ws.reduce((a, b) => a + b, 0) / ws.length) * 10) / 10;
      latestAvg = avg7;
      latestAvgDate = d;
      if (bestAvg == null || avg7 < bestAvg) bestAvg = avg7;
    }
    const r = results.get(d);
    if (r) cum += r.points;
    series.push({
      date: d,
      label: fmtShort(d),
      weight: log?.weight ?? null,
      avg7,
      target: targetWeight(d, s),
      score: r && r.logged ? r.score : null,
      green: !!r?.green,
      points: cum,
      future,
    });
  }

  // ------------------------------------------------ weeks
  const weeks: WeekSummary[] = [];
  const maxWeek = Math.max(17, weekOf(last));
  for (let w = 0; w <= maxWeek; w++) {
    const start = weekStart(w);
    const end = weekEnd(w);
    if (start > KEY.planEnd) break;
    const ds = dateRange(start, end);
    const ps = ds.map((d) => planFor(d));
    const ws = ds.map((d) => logMap.get(d)?.weight).filter((x): x is number => x != null);
    weeks.push({
      week: w,
      label: `W${w}`,
      start,
      end,
      plannedKm: Math.round(ps.reduce((a, p) => a + (p.km ?? 0), 0) * 10) / 10,
      actualKm: Math.round(ds.reduce((a, d) => a + (logMap.get(d)?.run_km ?? 0), 0) * 10) / 10,
      liftsPlanned: ps.filter((p) => p.liftPlanned).length,
      liftsDone: ds.filter((d) => !!logMap.get(d)?.lift_done).length,
      greenDays: ds.filter((d) => !!results.get(d)?.green).length,
      avgWeight: ws.length ? Math.round((ws.reduce((a, b) => a + b, 0) / ws.length) * 10) / 10 : null,
      points: ds.reduce((a, d) => a + (results.get(d)?.points ?? 0), 0),
      mealPrep: ds.some((d) => !!logMap.get(d)?.meal_prep),
    });
  }

  // ------------------------------------------------ running stats
  const runs = input.logs.filter((l) => (l.run_km ?? 0) > 0);
  const totalKm = Math.round(runs.reduce((a, l) => a + (l.run_km ?? 0), 0) * 10) / 10;
  const longestRun = runs.reduce((a, l) => Math.max(a, l.run_km ?? 0), 0);
  const prediction = predictMarathon(input.logs);

  // ------------------------------------------------ strength
  const byLift = new Map<string, StrengthLog[]>();
  for (const st of [...input.strength].sort((a, b) => (a.date < b.date ? -1 : 1))) {
    byLift.set(st.lift, [...(byLift.get(st.lift) ?? []), st]);
  }
  let prCount = 0;
  let firstPr: ISODate | undefined;
  const liftBests: { lift: string; best: number; first: number; change: number; last: StrengthLog }[] = [];
  for (const [lift, list] of byLift) {
    let top = -Infinity;
    for (const st of list) {
      const v = e1rm(lift, st.kg, st.reps);
      if (top !== -Infinity && v > top) {
        prCount++;
        if (!firstPr || st.date < firstPr) firstPr = st.date;
      }
      top = Math.max(top, v);
    }
    const first = e1rm(lift, list[0].kg, list[0].reps);
    liftBests.push({ lift, best: top, first, change: Math.round((top - first) * 10) / 10, last: list[list.length - 1] });
  }

  // per-lift view for the Train page
  const weekStartToday = weekStart(weekOf(today < KEY.start ? KEY.start : today));
  const prEvents: { date: ISODate; lift: string; value: number; delta: number; set: string }[] = [];
  const lifts = LIFTS.map((lift) => {
    const list = byLift.get(lift) ?? [];
    let top = -Infinity;
    let bestSet: StrengthLog | null = null;
    const history: { date: ISODate; v: number }[] = [];
    for (const st of list) {
      const v = e1rm(lift, st.kg, st.reps);
      history.push({ date: st.date, v });
      if (top !== -Infinity && v > top) {
        prEvents.push({ date: st.date, lift, value: v, delta: Math.round((v - top) * 10) / 10, set: `${st.kg} × ${st.reps}` });
      }
      if (v > top) {
        top = v;
        bestSet = st;
      }
    }
    const last = list.length ? list[list.length - 1] : null;
    const pull = lift === "Pull-ups";
    const inc = /squat/i.test(lift) ? 5 : /DB/.test(lift) ? 2 : 2.5; // DB press: next dumbbell, per hand
    let next = "Set a baseline: one honest top set";
    if (last) {
      if (last.reps >= 10) next = pull ? `+2.5 kg × 6` : `${last.kg + inc} kg × 6`;
      else next = pull ? `${last.kg ? `+${last.kg} kg × ` : ""}${last.reps + 1} reps` : `${last.kg} kg × ${last.reps + 1}`;
    }
    return {
      lift,
      unit: pull ? "reps-eq" : "kg",
      best: top === -Infinity ? null : top,
      bestSet,
      last,
      history,
      next,
      prThisWeek: prEvents.some((e) => e.lift === lift && e.date >= weekStartToday),
    };
  });
  prEvents.sort((a, b) => (a.date < b.date ? 1 : -1));

  // running records
  const timedRuns = input.logs.filter((l) => (l.run_km ?? 0) > 0 && (l.run_seconds ?? 0) > 0);
  const bestPace = (min: number) => {
    let best: { pace: number; date: ISODate; km: number } | null = null;
    for (const l of timedRuns) {
      if ((l.run_km ?? 0) < min) continue;
      const pace = l.run_seconds! / l.run_km!;
      if (!best || pace < best.pace) best = { pace, date: l.date, km: l.run_km! };
    }
    return best;
  };
  const runRecords = {
    longest: runs.reduce<{ km: number; date: ISODate } | null>((a, l) => (!a || (l.run_km ?? 0) > a.km ? { km: l.run_km ?? 0, date: l.date } : a), null),
    pace5: bestPace(5),
    pace10: bestPace(10),
    pace21: bestPace(21),
  };

  const bodyFats = input.checkins.map((c) => c.body_fat).filter((x): x is number => x != null);
  const bestBodyFat = bodyFats.length ? Math.min(...bodyFats) : null;
  const totalSteps = input.logs.reduce((a, l) => a + (l.steps ?? 0), 0);

  // ------------------------------------------------ badges
  const loggedDays = days.filter((d) => results.get(d)?.logged);
  const firstWhere = (pred: (d: ISODate) => boolean) => days.find(pred);
  const ketoDays = days.filter((d) => {
    const l = logMap.get(d);
    const p = planFor(d);
    return p.keto && l?.net_carbs != null && l.net_carbs <= (p.carbCap ?? 30);
  }).length;
  const ramadanGreen = days.filter((d) => planFor(d).ramadan && !!results.get(d)?.green).length;
  const ironWeek = weeks.find((w) => w.end < today && w.liftsPlanned >= 3 && w.liftsDone >= w.liftsPlanned);
  const perfectWeek = weeks.find((w) => w.week > 0 && w.greenDays >= 7);
  const runDate = (km: number) => input.logs.filter((l) => (l.run_km ?? 0) >= km).map((l) => l.date).sort()[0];
  const avgDate = (kg: number) => series.find((p) => p.avg7 != null && p.avg7 <= kg)?.date;

  const badges: Badge[] = [
    { id: "first", code: "01", name: "First step", desc: "Log your first day", date: loggedDays[0] },
    { id: "perfect", code: "ALL", name: "Perfect day", desc: "All 7 habits", date: firstWhere((d) => results.get(d)?.score === HABIT_COUNT) },
    { id: "streak7", code: "7D", name: "On fire", desc: "7-day green streak", date: streakDate(days, results, 7) },
    { id: "streak30", code: "30D", name: "Unbreakable", desc: "30-day green streak", date: streakDate(days, results, 30) },
    { id: "half", code: "21K", name: "Half marathoner", desc: "Run 21.1 km", date: runDate(21) },
    { id: "k25", code: "25K", name: "25K club", desc: "Run 25 km in one go", date: runDate(25) },
    { id: "k30", code: "30K", name: "Boss slayer", desc: "Run 30 km+", date: runDate(30) },
    { id: "k42", code: "42K", name: "Marathoner", desc: "Run 42.2 km", date: runDate(42) },
    { id: "km300", code: "300", name: "300 km", desc: "300 km run in total", date: cumulativeDate(input.logs, "run_km", 300) },
    { id: "steps1m", code: "1M", name: "Millionaire", desc: "1,000,000 steps", date: cumulativeDate(input.logs, "steps", 1_000_000) },
    { id: "keto30", code: "K30", name: "Keto 30", desc: "30 keto days under the carb cap", date: ketoDays >= 30 ? today : undefined },
    { id: "ramadan", code: "RMD", name: "Ramadan warrior", desc: "20 green days in Ramadan", date: ramadanGreen >= 20 ? today : undefined },
    { id: "ironweek", code: "IRN", name: "Iron week", desc: "Every planned lift in a week", date: ironWeek?.end },
    { id: "perfectweek", code: "7/7", name: "Green week", desc: "7 green days, Sat → Fri", date: perfectWeek?.end },
    { id: "pr", code: "PR", name: "PR breaker", desc: "Beat a strength record", date: firstPr },
    { id: "sub90", code: "<90", name: "Sub-90", desc: "7-day avg under 90 kg", date: avgDate(89.9) },
    { id: "sub87", code: "<87", name: "Sub-87", desc: "7-day avg under 87 kg", date: avgDate(86.9) },
    { id: "goal85", code: "85", name: "85 club", desc: "7-day avg at 85 kg", date: avgDate(85) },
  ].map((b) => ({ ...b, earned: !!b.date }));

  // ------------------------------------------------ rewards
  const claimMap = new Map(input.claims.map((c) => [c.reward_id, c.claimed_at]));
  const rewardDefs = [
    {
      id: "shoes",
      title: "New running shoes",
      points: 2500,
      conditions: [{ label: "7-day avg ≤ 90 kg", done: bestAvg != null && bestAvg <= 90 }],
    },
    {
      id: "kit",
      title: "GPS running watch (Garmin Forerunner)",
      points: 5000,
      conditions: [{ label: "Run 30 km+ (the peak run)", done: longestRun >= 30 }],
    },
    {
      // the marathon's reward since 31 Dec (his call): the next chapter's tool
      id: "bike",
      title: "Road bike",
      points: 9000,
      conditions: [
        { label: "Finish the marathon (42.2 km)", done: longestRun >= 42 },
        { label: "7-day avg ≤ 85 kg", done: bestAvg != null && bestAvg <= 85 },
      ],
    },
    {
      // moved to "the line." on 31 Dec (his call): 100 clean days in a row, no XP needed
      id: "jazzmaster",
      title: "Hamilton Jazzmaster Open Heart",
      points: 0,
      conditions: [{ label: `${JAZZ_DAYS} clean days in a row (the line.)`, done: line.longest >= JAZZ_DAYS }],
      meter: { value: Math.min(JAZZ_DAYS, Math.max(line.current, line.longest >= JAZZ_DAYS ? JAZZ_DAYS : 0)), goal: JAZZ_DAYS, unit: "clean days in a row" },
    },
    {
      id: "cello",
      title: "New cello",
      points: 13000,
      conditions: [{ label: "Body fat ≤ 10% at a check-in (summer)", done: bestBodyFat != null && bestBodyFat <= 10 }],
    },
  ];
  const rewards: RewardView[] = rewardDefs.map((r) => ({
    ...r,
    pointsProgress: r.points > 0 ? Math.min(1, total / r.points) : "meter" in r && r.meter ? r.meter.value / r.meter.goal : 1,
    unlocked: total >= r.points && r.conditions.every((c) => c.done),
    claimedAt: claimMap.get(r.id) ?? null,
  }));

  // ------------------------------------------------ free unlocks: background scenes
  const lvl = levelFor(total);
  const scenes = [
    { id: "night", name: "Night road", how: "Yours from day one", unlocked: true },
    { id: "dawn", name: "Blue hour", how: "Reach level 6", unlocked: lvl.level >= 6 },
    { id: "rain", name: "Overcast", how: "Run 20 km in one go", unlocked: longestRun >= 20 },
    { id: "desert", name: "Wadi Rum", how: "7-day avg under 90 kg", unlocked: bestAvg != null && bestAvg < 90 },
  ];

  // ------------------------------------------------ goal gradient: what's closest
  type Next = { label: string; detail: string; progress: number };
  const next: Next[] = [
    { label: `Level ${lvl.level + 1}`, detail: `${(lvl.to - total).toLocaleString()} xp`, progress: lvl.progress },
  ];
  const s7 = badges.find((b) => b.id === "streak7")!;
  const s30 = badges.find((b) => b.id === "streak30")!;
  if (!s7.earned) next.push({ label: "7-day streak", detail: `${7 - streak} green days`, progress: streak / 7 });
  else if (!s30.earned) next.push({ label: "30-day streak", detail: `${30 - streak} green days`, progress: streak / 30 });
  if (latestAvg != null) {
    const t = [90, 87, 85].find((x) => latestAvg! >= x);
    if (t != null) {
      next.push({
        label: `Under ${t} kg`,
        detail: `${Math.max(0.1, Math.round((latestAvg - t + 0.1) * 10) / 10)} kg`,
        progress: Math.max(0, (s.start_weight - latestAvg) / (s.start_weight - t)),
      });
    }
  }
  const dist = [21.1, 25, 30, 42.2].find((x) => longestRun < x);
  if (dist) next.push({ label: `A ${dist} km run`, detail: `longest ${longestRun || 0} km`, progress: longestRun / dist });
  const nextReward = rewards.find((r) => !r.claimedAt && r.pointsProgress < 1);
  if (nextReward) {
    next.push({
      label: nextReward.title,
      detail: `${(nextReward.points - total).toLocaleString()} xp`,
      progress: nextReward.pointsProgress,
    });
  }
  const nextUp = next.filter((n) => n.progress < 1).sort((a, b) => b.progress - a.progress).slice(0, 3);

  // ------------------------------------------------ ghost: this week so far vs the same days last week
  const curWeek = weekOf(today < KEY.start ? KEY.start : today);
  let ghost: null | { now: { km: number; lifts: number; green: number }; then: { km: number; lifts: number; green: number } } =
    null;
  if (curWeek >= 2 && today <= KEY.planEnd) {
    const span = (from: ISODate, to: ISODate) => {
      const ds = dateRange(from, to);
      return {
        km: Math.round(ds.reduce((a, d) => a + (logMap.get(d)?.run_km ?? 0), 0) * 10) / 10,
        lifts: ds.filter((d) => !!logMap.get(d)?.lift_done).length,
        green: ds.filter((d) => !!results.get(d)?.green).length,
      };
    };
    const ws = weekStart(curWeek);
    ghost = { now: span(ws, today), then: span(addDays(ws, -7), addDays(today, -7)) };
  }

  // ------------------------------------------------ the road: stations from start to race
  const STATIONS: { date: ISODate; name: string; note: string; km?: number }[] = [
    { date: KEY.start, name: "Start", note: `${s.start_weight} kg, day one` },
    { date: KEY.half, name: "Half marathon", note: "21.1 km, solo", km: 21 },
    { date: KEY.ketoStart, name: "Keto starts", note: "< 50 g the first week, ≤ 30 g, then ≤ 50 g from 23 Dec" },
    { date: "2026-12-20", name: "Fat-adapted", note: "keto flu behind you" },
    { date: "2027-01-15", name: "First 20K", note: "long run hits 20", km: 20 },
    { date: KEY.ramadanStart, name: "Ramadan", note: "lift after iftar" },
    { date: KEY.carbsBack, name: "Carbs back", note: "fuel the peak" },
    { date: KEY.peak, name: "Peak run", note: "30–32 km rehearsal", km: 30 },
    { date: KEY.taper, name: "Taper", note: "less volume, keep pace" },
    { date: KEY.race, name: "Marathon", note: "42.2 km", km: 42 },
  ];
  const avgNear = (d: ISODate) => {
    for (let i = 0; i <= 4; i++) {
      const v = series.find((p) => p.date === addDays(d, -i))?.avg7;
      if (v != null) return v;
    }
    return null;
  };
  const nextIdx = STATIONS.findIndex((st) => st.date > today);
  const stations = STATIONS.map((st, i) => {
    const passed = st.date <= today;
    const ranIt = st.km ? input.logs.some((l) => l.date <= addDays(st.date, 3) && (l.run_km ?? 0) >= st.km!) : null;
    return {
      ...st,
      phaseColor: PHASE_COLOR_BY_DATE(st.date),
      target: targetWeight(st.date, s),
      actual: passed ? avgNear(st.date) : null,
      status: passed ? (ranIt === false && st.date < today ? "missed" : "done") : i === nextIdx ? "next" : "ahead",
      daysAway: Math.max(0, diffDays(st.date, today)),
    };
  });
  const prev = nextIdx > 0 ? STATIONS[nextIdx - 1] : null;
  const nxt = nextIdx >= 0 ? STATIONS[nextIdx] : null;
  const legProgress =
    prev && nxt ? Math.min(1, Math.max(0, diffDays(today, prev.date) / Math.max(1, diffDays(nxt.date, prev.date)))) : 1;
  const profile = weeks
    .filter((w) => w.week <= 17)
    .map((w) => {
      const longPlan = dateRange(w.start, w.end).map(planFor).find((p) => p.isLongRun || p.isRace)?.km ?? 0;
      const longDone = dateRange(w.start, w.end).reduce((a, d) => Math.max(a, logMap.get(d)?.run_km ?? 0), 0);
      return { week: w.week, plan: longPlan, done: longDone, past: w.end < today, current: w.start <= today && today <= w.end };
    });
  const road = { stations, nextIdx, legProgress, profile };

  // ------------------------------------------------ collectible quote cards (dropped on green days)
  const collected = Math.min(cards, ALL_QUOTES.length);

  return {
    today,
    scenes,
    nextUp,
    ghost,
    road,
    cards: { collected, total: ALL_QUOTES.length, list: ALL_QUOTES.slice(0, collected) },
    totalPoints: total,
    level: lvl,
    streak,
    bestStreak: best,
    freezeAvailable,
    freezesUsed,
    results: Object.fromEntries(results),
    series,
    weeks,
    jar: { charges, owed, paid: s.jar_paid, due: Math.max(0, owed - s.jar_paid), mode: s.jar_mode, xpFined },
    weight: {
      start: s.start_weight,
      goal: s.goal_weight,
      latestAvg,
      latestAvgDate,
      bestAvg,
      targetToday: targetWeight(today, s),
    },
    running: { totalKm, longestRun, prediction },
    strength: { liftBests, prCount, lifts, prEvents, runRecords },
    bestBodyFat,
    totalSteps,
    badges,
    rewards,
  };
}

export type Game = ReturnType<typeof computeGame>;

function streakDate(
  days: ISODate[],
  results: Map<ISODate, { green: boolean }>,
  n: number,
): ISODate | undefined {
  let run = 0;
  for (const d of days) {
    run = results.get(d)?.green ? run + 1 : 0;
    if (run >= n) return d;
  }
  return undefined;
}

function cumulativeDate(logs: DayLog[], key: "run_km" | "steps", goal: number): ISODate | undefined {
  let sum = 0;
  for (const l of [...logs].sort((a, b) => (a.date < b.date ? -1 : 1))) {
    sum += l[key] ?? 0;
    if (sum >= goal) return l.date;
  }
  return undefined;
}

/** Riegel: T2 = T1 × (D2 / D1)^1.06, from the best recent run of 10 km+ (or 5 km+). */
export function predictMarathon(logs: DayLog[]) {
  const timed = logs.filter((l) => (l.run_km ?? 0) >= 5 && (l.run_seconds ?? 0) > 0);
  const pool = timed.some((l) => (l.run_km ?? 0) >= 10) ? timed.filter((l) => (l.run_km ?? 0) >= 10) : timed;
  let bestRes: { seconds: number; date: ISODate; km: number } | null = null;
  for (const l of pool) {
    const t = l.run_seconds! * Math.pow(42.195 / l.run_km!, 1.06);
    if (!bestRes || t < bestRes.seconds) bestRes = { seconds: Math.round(t), date: l.date, km: l.run_km! };
  }
  return bestRes;
}

export function describeDay(p: DayPlan): string {
  const bits = [`${fmtDay(p.date)} · ${p.phase}`];
  if (p.lift !== "—") bits.push(`Lift: ${p.lift}`);
  if (p.km) bits.push(`Run: ${p.run} (${p.km} km)`);
  bits.push(`Eat: ${p.dayType} · ${p.macros.kcal} kcal · ${p.macros.protein} g protein`);
  return bits.join("\n");
}
