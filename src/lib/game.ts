// Scoring, points, streaks, the penalty jar, badges and rewards.
// Everything is derived from the logs — nothing here is stored — so changing a
// rule simply re-scores the whole history.

import { addDays, dateRange, diffDays, fmtDay, fmtShort, type ISODate } from "./dates.ts";
import { KEY, planFor, weekEnd, weekOf, weekStart, type DayPlan } from "./plan.ts";
import type { CheckIn, DayLog, RewardClaim, Settings, StrengthLog } from "./types.ts";

// ---------------------------------------------------------------- habits

export type HabitKey =
  | "steps"
  | "acv"
  | "creatine"
  | "magnesium"
  | "electrolytes"
  | "protein"
  | "diet"
  | "window"
  | "sleep";

export const HABITS: { key: HabitKey; label: string; emoji: string; pts: number }[] = [
  { key: "steps", label: "6.5k steps", emoji: "👟", pts: 10 },
  { key: "protein", label: "Protein", emoji: "🥩", pts: 15 },
  { key: "diet", label: "Diet on target", emoji: "🎯", pts: 15 },
  { key: "window", label: "Window / fast", emoji: "⏱️", pts: 10 },
  { key: "sleep", label: "Sleep 7h+", emoji: "😴", pts: 10 },
  { key: "acv", label: "ACV", emoji: "🍎", pts: 5 },
  { key: "creatine", label: "Creatine", emoji: "💪", pts: 5 },
  { key: "magnesium", label: "Magnesium", emoji: "🌙", pts: 5 },
  { key: "electrolytes", label: "Electrolytes", emoji: "🧂", pts: 5 },
];

export const STEP_GOAL = 6500;
export const GREEN_SCORE = 7; // a day with 7+/9 keeps the streak alive

export function habitStatus(log: DayLog | undefined, plan: DayPlan): Record<HabitKey, boolean> {
  const l = log;
  const m = plan.macros;
  const kcal = l?.kcal ?? null;
  const carbs = l?.net_carbs ?? null;
  return {
    steps: (l?.steps ?? 0) >= STEP_GOAL,
    acv: !!l?.acv,
    creatine: !!l?.creatine,
    magnesium: !!l?.magnesium,
    electrolytes: !!l?.electrolytes,
    protein: (l?.protein ?? 0) >= m.protein - 10,
    diet: kcal != null && kcal > 0 && kcal <= m.kcal + 100 && (!plan.keto || (carbs != null && carbs <= 30)),
    window: !!l?.window_kept,
    sleep: (l?.sleep_h ?? 0) >= 7,
  };
}

export function isLogged(log: DayLog | undefined): boolean {
  if (!log) return false;
  return (
    log.weight != null ||
    log.steps != null ||
    log.protein != null ||
    log.kcal != null ||
    log.sleep_h != null ||
    log.run_km != null ||
    !!log.acv ||
    !!log.creatine ||
    !!log.magnesium ||
    !!log.electrolytes ||
    !!log.window_kept ||
    !!log.lift_done
  );
}

export type DayResult = {
  date: ISODate;
  logged: boolean;
  score: number; // 0–9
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
      if (plan.date === KEY.race) return { pts: 500, label: "🏁 MARATHON FINISHED", done: true };
      if (plan.date === KEY.half) return { pts: 200, label: "🏁 Half marathon", done: true };
      if (plan.km >= 30) return { pts: 150, label: "👹 Final boss: peak run", done: true };
      if (plan.isLongRun) return { pts: 60, label: "🐉 Boss beaten: long run", done: true };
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
      breakdown.push({ label: `${h.emoji} ${h.label}`, pts: h.pts });
    }
  }
  if (log?.weight != null) breakdown.push({ label: "⚖️ Weigh-in", pts: 5 });
  const liftDone = !!log?.lift_done;
  if (liftDone) breakdown.push({ label: plan.liftPlanned ? "🏋️ Lift done" : "🏋️ Bonus lift", pts: plan.liftPlanned ? 25 : 10 });
  const r = runPoints(plan, log?.run_km ?? null);
  if (r.pts) breakdown.push({ label: r.label, pts: r.pts });
  if (score === 9) breakdown.push({ label: "💎 Perfect 9/9", pts: 20 });
  return {
    date: plan.date,
    logged: isLogged(log),
    score,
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

export type JarCharge = { date: ISODate; reason: string; amount: number };
export type Badge = { id: string; emoji: string; name: string; desc: string; earned: boolean; date?: ISODate };
export type RewardView = {
  id: string;
  emoji: string;
  title: string;
  points: number;
  pointsProgress: number;
  conditions: { label: string; done: boolean }[];
  unlocked: boolean;
  claimedAt: string | null;
};

export type SeriesPoint = {
  date: ISODate;
  label: string;
  weight: number | null;
  avg7: number | null;
  target: number;
  score: number | null;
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
  const logMap = new Map(input.logs.map((l) => [l.date, l]));
  const last = today < KEY.start ? KEY.start : today;
  const days = dateRange(KEY.start, last > KEY.planEnd ? KEY.planEnd : last);

  const results = new Map<ISODate, DayResult & { streakBonus: number; points: number; freeze: boolean }>();
  let streak = 0;
  let best = 0;
  let prevMiss = false;
  let freezeWeek = -1;
  let total = 0;
  const charges: JarCharge[] = [];
  const freezesUsed: ISODate[] = [];

  for (const d of days) {
    const p = planFor(d);
    const r = scoreDay(logMap.get(d), p);
    const green = r.score >= GREEN_SCORE;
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
        charges.push({ date: d, reason: "Missed twice in a row", amount: s.jar_double_miss });
      } else if (freezeWeek !== p.week) {
        freezeWeek = p.week;
        freeze = true;
        freezesUsed.push(d);
      } else {
        streak = 0;
      }
      prevMiss = true;
    }
    const points = r.basePoints + bonus;
    total += points;
    results.set(d, { ...r, streakBonus: bonus, points, freeze });

    // missed long run → jar (race days excluded)
    if (d < today && p.isLongRun && !p.isRace && p.km && (logMap.get(d)?.run_km ?? 0) < p.km * 0.7) {
      charges.push({ date: d, reason: `Missed long run (${p.km} km)`, amount: s.jar_long_run });
    }
  }

  // meal prep: one per Sat→Fri week, charged once the week is over
  const lastWeek = weekOf(last);
  for (let w = 1; w <= lastWeek; w++) {
    const end = weekEnd(w);
    if (end >= today || end > KEY.planEnd) continue;
    const prepped = dateRange(weekStart(w), end).some((d) => !!logMap.get(d)?.meal_prep);
    if (!prepped) charges.push({ date: end, reason: `No meal prep in W${w}`, amount: s.jar_meal_prep });
  }
  charges.sort((a, b) => (a.date < b.date ? -1 : 1));
  const owed = charges.reduce((a, c) => a + c.amount, 0);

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
      greenDays: ds.filter((d) => (results.get(d)?.score ?? 0) >= GREEN_SCORE).length,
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

  const bodyFats = input.checkins.map((c) => c.body_fat).filter((x): x is number => x != null);
  const bestBodyFat = bodyFats.length ? Math.min(...bodyFats) : null;
  const totalSteps = input.logs.reduce((a, l) => a + (l.steps ?? 0), 0);

  // ------------------------------------------------ badges
  const loggedDays = days.filter((d) => results.get(d)?.logged);
  const firstWhere = (pred: (d: ISODate) => boolean) => days.find(pred);
  const ketoDays = days.filter((d) => {
    const l = logMap.get(d);
    return planFor(d).keto && l?.net_carbs != null && l.net_carbs <= 30;
  }).length;
  const ramadanGreen = days.filter((d) => planFor(d).ramadan && (results.get(d)?.score ?? 0) >= GREEN_SCORE).length;
  const ironWeek = weeks.find((w) => w.end < today && w.liftsPlanned >= 3 && w.liftsDone >= w.liftsPlanned);
  const perfectWeek = weeks.find((w) => w.week > 0 && w.greenDays >= 7);
  const runDate = (km: number) => input.logs.filter((l) => (l.run_km ?? 0) >= km).map((l) => l.date).sort()[0];
  const avgDate = (kg: number) => series.find((p) => p.avg7 != null && p.avg7 <= kg)?.date;

  const badges: Badge[] = [
    { id: "first", emoji: "🌱", name: "First step", desc: "Log your first day", date: loggedDays[0] },
    { id: "perfect", emoji: "💎", name: "Perfect 9", desc: "A 9/9 day", date: firstWhere((d) => results.get(d)?.score === 9) },
    { id: "streak7", emoji: "🔥", name: "On fire", desc: "7-day green streak", date: streakDate(days, results, 7) },
    { id: "streak30", emoji: "☄️", name: "Unbreakable", desc: "30-day green streak", date: streakDate(days, results, 30) },
    { id: "half", emoji: "🥈", name: "Half marathoner", desc: "Run 21.1 km", date: runDate(21) },
    { id: "k25", emoji: "🦵", name: "25K club", desc: "Run 25 km in one go", date: runDate(25) },
    { id: "k30", emoji: "👹", name: "Boss slayer", desc: "Run 30 km+", date: runDate(30) },
    { id: "k42", emoji: "🏅", name: "Marathoner", desc: "Run 42.2 km", date: runDate(42) },
    { id: "km300", emoji: "🛣️", name: "300 km", desc: "300 km run in total", date: cumulativeDate(input.logs, "run_km", 300) },
    { id: "steps1m", emoji: "🚶", name: "Millionaire", desc: "1,000,000 steps", date: cumulativeDate(input.logs, "steps", 1_000_000) },
    { id: "keto30", emoji: "🥑", name: "Keto 30", desc: "30 keto days ≤ 30 g carbs", date: ketoDays >= 30 ? today : undefined },
    { id: "ramadan", emoji: "🌙", name: "Ramadan warrior", desc: "20 green days in Ramadan", date: ramadanGreen >= 20 ? today : undefined },
    { id: "ironweek", emoji: "🏋️", name: "Iron week", desc: "Every planned lift in a week", date: ironWeek?.end },
    { id: "perfectweek", emoji: "🌈", name: "Green week", desc: "7 green days, Sat → Fri", date: perfectWeek?.end },
    { id: "pr", emoji: "📈", name: "PR breaker", desc: "Beat a strength record", date: firstPr },
    { id: "sub90", emoji: "🎯", name: "Sub-90", desc: "7-day avg under 90 kg", date: avgDate(89.9) },
    { id: "sub87", emoji: "⚡", name: "Sub-87", desc: "7-day avg under 87 kg", date: avgDate(86.9) },
    { id: "goal85", emoji: "🏆", name: "85 club", desc: "7-day avg at 85 kg", date: avgDate(85) },
  ].map((b) => ({ ...b, earned: !!b.date }));

  // ------------------------------------------------ rewards
  const claimMap = new Map(input.claims.map((c) => [c.reward_id, c.claimed_at]));
  const rewardDefs = [
    {
      id: "shoes",
      emoji: "👟",
      title: "New running shoes",
      points: 2500,
      conditions: [{ label: "7-day avg ≤ 90 kg", done: bestAvg != null && bestAvg <= 90 }],
    },
    {
      id: "kit",
      emoji: "🎽",
      title: "Race-day kit",
      points: 5000,
      conditions: [{ label: "Run 30 km+ (the peak run)", done: longestRun >= 30 }],
    },
    {
      id: "jazzmaster",
      emoji: "⌚",
      title: "Hamilton Jazzmaster Open Heart",
      points: 9000,
      conditions: [
        { label: "Finish the marathon (42.2 km)", done: longestRun >= 42 },
        { label: "7-day avg ≤ 85 kg", done: bestAvg != null && bestAvg <= 85 },
      ],
    },
    {
      id: "cello",
      emoji: "🎻",
      title: "New cello",
      points: 13000,
      conditions: [{ label: "Body fat ≤ 10% at a check-in (summer)", done: bestBodyFat != null && bestBodyFat <= 10 }],
    },
  ];
  const rewards: RewardView[] = rewardDefs.map((r) => ({
    ...r,
    pointsProgress: Math.min(1, total / r.points),
    unlocked: total >= r.points && r.conditions.every((c) => c.done),
    claimedAt: claimMap.get(r.id) ?? null,
  }));

  return {
    today,
    totalPoints: total,
    level: levelFor(total),
    streak,
    bestStreak: best,
    freezeAvailable,
    freezesUsed,
    results: Object.fromEntries(results),
    series,
    weeks,
    jar: { charges, owed, paid: s.jar_paid, due: Math.max(0, owed - s.jar_paid) },
    weight: {
      start: s.start_weight,
      goal: s.goal_weight,
      latestAvg,
      latestAvgDate,
      bestAvg,
      targetToday: targetWeight(today, s),
    },
    running: { totalKm, longestRun, prediction },
    strength: { liftBests, prCount },
    bestBodyFat,
    totalSteps,
    badges,
    rewards,
  };
}

export type Game = ReturnType<typeof computeGame>;

function streakDate(
  days: ISODate[],
  results: Map<ISODate, { score: number }>,
  n: number,
): ISODate | undefined {
  let run = 0;
  for (const d of days) {
    run = (results.get(d)?.score ?? 0) >= GREEN_SCORE ? run + 1 : 0;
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
