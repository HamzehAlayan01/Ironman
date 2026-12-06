// The Saturday check-in: how fast the weight is really moving vs the pace the goal needs, which habit slipped most
// last week, and one suggestion he answers yes or no. Pure; the page passes in logs + the day's habit results.
// Points still never touch the scale — this only changes the plan (calories) or names a focus for the week.

import { addDays, dateRange, diffDays, dow, type ISODate } from "./dates.ts";
import { kcalDeltaFor, KEY, planFor } from "./plan.ts";

type HabitKey = "steps" | "protein" | "diet" | "window" | "acv" | "supplements" | "training";
type Answer = { date: ISODate; answer: "yes" | "no"; kcal: number | null; kind: string; focus: string | null };

export type Suggestion = {
  kind: "logging" | "diet" | "kcal_down" | "kcal_up" | "focus" | "keep";
  title: string;
  why: string;
  /** what "yes" does */
  yes: string;
  /** the total calorie change after a yes (kcal_* only) */
  kcal: number | null;
  /** the week's focus after a yes (focus/diet only) */
  focus: string | null;
};

export type WeeklyReview = {
  date: ISODate; // the Saturday
  week: number; // the week that just ended
  from: ISODate;
  to: ISODate;
  avg: number | null; // 7-day average weight, last week
  prevAvg: number | null; // the week before
  rate: number | null; // kg lost per week (positive = down)
  needed: number | null; // kg/week from here to the goal by race day
  weighIns: number;
  slipped: { key: HabitKey; label: string; missed: number; days: number } | null;
  green: number;
  logged: number;
  kcalNow: number; // calorie change in force today
  suggestion: Suggestion;
  answered: Answer | null;
};

const LABEL: Record<HabitKey, string> = {
  steps: "steps",
  protein: "protein",
  diet: "diet",
  window: "eating window",
  acv: "ACV",
  supplements: "supplements",
  training: "training",
};

/** if → then fixes for the habit that slipped, kept small and concrete */
const FIX: Record<HabitKey, string> = {
  steps: "After meal 2, walk 20 minutes before sitting down.",
  protein: "Shake first thing when the window opens; eggs if the boxes run short.",
  diet: "Eat from the prep boxes only; log carbs before you eat, not after.",
  window: "Kitchen closes at the window's end — brush your teeth right after the last meal.",
  acv: "ACV glass next to the water bottle; drink it before meal 1.",
  supplements: "Pills next to the coffee; take them with the first sip.",
  training: "Gym bag in the car the night before; on a bad day do the short version, not nothing.",
};

const ORDER: HabitKey[] = ["diet", "protein", "training", "steps", "window", "supplements", "acv"];

const avgOf = (xs: number[]) => (xs.length ? Math.round((xs.reduce((a, b) => a + b, 0) / xs.length) * 10) / 10 : null);

/** The Saturday this review belongs to: the latest Saturday on or before `today` (from W1's end, 12 Dec). */
export function reviewDate(today: ISODate): ISODate | null {
  const back = (dow(today) + 1) % 7; // Sat = 6 → 0
  const sat = addDays(today, -back);
  return sat >= "2026-12-12" && sat <= KEY.race ? sat : null;
}

export function weeklyReview(
  today: ISODate,
  logs: { date: ISODate; weight: number | null }[],
  habitsOn: (d: ISODate) => { logged: boolean; green: boolean; habits: Record<HabitKey, boolean> } | undefined,
  answers: Answer[],
  goalWeight: number,
): WeeklyReview | null {
  const date = reviewDate(today);
  if (!date) return null;
  const from = addDays(date, -7);
  const to = addDays(date, -1);
  const week = planFor(to).week;
  const w = new Map(logs.filter((l) => l.weight != null).map((l) => [l.date, l.weight as number]));
  const last = dateRange(from, to).map((d) => w.get(d)).filter((x): x is number => x != null);
  const prev = dateRange(addDays(from, -7), addDays(from, -1)).map((d) => w.get(d)).filter((x): x is number => x != null);
  const avg = last.length >= 2 ? avgOf(last) : null;
  const prevAvg = prev.length >= 2 ? avgOf(prev) : null;
  const rate = avg != null && prevAvg != null ? Math.round((prevAvg - avg) * 100) / 100 : null;
  const weeksLeft = Math.max(1, diffDays(KEY.race, date) / 7);
  const needed = avg != null ? Math.max(0, Math.round(((avg - goalWeight) / weeksLeft) * 100) / 100) : null;

  // habits over the week that ended (logged days only — an unlogged day is its own problem)
  const days = dateRange(from, to).map((d) => habitsOn(d));
  const logged = days.filter((r) => r?.logged).length;
  const green = days.filter((r) => r?.green).length;
  const missed = ORDER.map((k) => ({ key: k, missed: days.filter((r) => r?.logged && !r.habits[k]).length }));
  const worst = missed.reduce((a, b) => (b.missed > a.missed ? b : a), missed[0]);
  const slipped = worst && worst.missed > 0 ? { key: worst.key, label: LABEL[worst.key], missed: worst.missed, days: logged } : null;
  const dietHit = days.filter((r) => r?.logged && r.habits.diet).length;

  const kcalNow = kcalDeltaFor(addDays(date, 1), answers.filter((a) => a.date < date));
  const p = planFor(addDays(date, 1));
  const ketoWeeks = Math.floor(diffDays(date, KEY.ketoStart) / 7);
  const noCuts = p.ramadan || date >= KEY.taper; // fasting already, or tapering: never cut then

  let s: Suggestion;
  if (logged < 4) {
    s = {
      kind: "logging",
      title: "Log every day this week",
      why: `Only ${logged} of 7 days logged — too little to judge anything by.`,
      yes: "Sets it as this week's focus",
      kcal: null,
      focus: "Log every day — even the bad ones, even just the weight.",
    };
  } else if (dietHit < 5) {
    s = {
      kind: "diet",
      title: "Calories aren't the problem yet",
      why: `The diet habit hit on ${dietHit} of ${logged} logged days. Changing the numbers won't help until the plan is actually eaten.`,
      yes: "Sets it as this week's focus",
      kcal: null,
      focus: FIX.diet,
    };
  } else if (rate != null && needed != null && ketoWeeks >= 2 && !noCuts && rate < needed * 0.6 && kcalNow > -300) {
    const to = Math.max(-300, kcalNow - 150);
    s = {
      kind: "kcal_down",
      title: `Eat ${Math.abs(to - kcalNow)} kcal less a day`,
      why: `Down ${rate.toFixed(2)} kg last week; the goal needs ${needed.toFixed(2)}. You ate to plan, so the plan moves.`,
      yes: `Every day's target drops by ${Math.abs(to - kcalNow)} kcal from tomorrow (rest days stay ≥ 2,000)`,
      kcal: to,
      focus: null,
    };
  } else if (rate != null && ketoWeeks >= 3 && rate > 1.2 && kcalNow < 150) {
    const to = Math.min(150, kcalNow + 150);
    s = {
      kind: "kcal_up",
      title: `Eat ${to - kcalNow} kcal more a day`,
      why: `Down ${rate.toFixed(2)} kg in a week — faster than you need, and it costs muscle and long runs.`,
      yes: `Every day's target goes up by ${to - kcalNow} kcal from tomorrow`,
      kcal: to,
      focus: null,
    };
  } else if (slipped && slipped.missed >= 3) {
    s = {
      kind: "focus",
      title: `This week: ${slipped.label}`,
      why: `${slipped.label[0].toUpperCase()}${slipped.label.slice(1)} slipped on ${slipped.missed} of ${logged} days — the most of any habit.`,
      yes: "Sets it as this week's focus",
      kcal: null,
      focus: FIX[slipped.key],
    };
  } else {
    s = {
      kind: "keep",
      title: "Change nothing",
      why:
        ketoWeeks < 2 && rate != null && rate > 1
          ? "The first keto weeks drop water fast. Judge the pace from week 3."
          : rate != null && needed != null
            ? `Down ${rate.toFixed(2)} kg; the goal needs ${needed.toFixed(2)}. On pace.`
            : "Habits held. Weigh in at least twice a week so the pace can be read.",
      yes: "Same plan, another week",
      kcal: null,
      focus: null,
    };
  }

  return {
    date,
    week,
    from,
    to,
    avg,
    prevAvg,
    rate,
    needed,
    weighIns: last.length,
    slipped,
    green,
    logged,
    kcalNow: kcalDeltaFor(addDays(today, 1), answers),
    suggestion: s,
    answered: answers.find((a) => a.date === date) ?? null,
  };
}
