import type { ISODate } from "./dates.ts";

export type DayLog = {
  date: ISODate;
  weight: number | null;
  steps: number | null;
  acv: boolean | null;
  creatine: boolean | null;
  magnesium: boolean | null;
  omega3: boolean | null;
  zinc: boolean | null;
  electrolytes: boolean | null; // legacy, no longer shown
  protein: number | null;
  kcal: number | null;
  net_carbs: number | null;
  window_kept: boolean | null;
  sleep_h: number | null; // legacy, no longer shown
  lift_done: boolean | null;
  run_km: number | null;
  run_seconds: number | null;
  energy: number | null;
  meal_prep: boolean | null;
  notes: string | null;
};

export const NUMBER_FIELDS = [
  "weight",
  "steps",
  "protein",
  "kcal",
  "net_carbs",
  "sleep_h",
  "run_km",
  "run_seconds",
  "energy",
] as const;
export const BOOL_FIELDS = [
  "acv",
  "creatine",
  "magnesium",
  "omega3",
  "zinc",
  "electrolytes",
  "window_kept",
  "lift_done",
  "meal_prep",
] as const;

export type DayPatch = Partial<Omit<DayLog, "date">>;

export function emptyLog(date: ISODate): DayLog {
  return {
    date,
    weight: null,
    steps: null,
    acv: null,
    creatine: null,
    magnesium: null,
    omega3: null,
    zinc: null,
    electrolytes: null,
    protein: null,
    kcal: null,
    net_carbs: null,
    window_kept: null,
    sleep_h: null,
    lift_done: null,
    run_km: null,
    run_seconds: null,
    energy: null,
    meal_prep: null,
    notes: null,
  };
}

export type StrengthLog = { id: string; date: ISODate; lift: string; kg: number; reps: number };

export type CheckIn = {
  date: ISODate;
  waist_cm: number | null;
  body_fat: number | null; // percent, e.g. 24
  notes: string | null;
};

export type CalendarKeywords = { commute: string[]; lecture: string[]; lift: string[]; run: string[]; work: string[] };

/** Checked in this order — "Commute to Nextwo" is a commute, "Gym pull" is a lift, "Qafza preparation" is just busy. */
export const KEYWORD_ORDER = ["commute", "lecture", "lift", "run", "work"] as const;

export const DEFAULT_KEYWORDS: CalendarKeywords = {
  commute: ["commute"],
  lecture: ["qafza lecture"],
  lift: ["gym"],
  run: ["run"],
  work: ["nextwo"],
};

export function cleanKeywords(v: unknown): CalendarKeywords {
  const o = (v && typeof v === "object" ? v : {}) as Record<string, unknown>;
  const out = { ...DEFAULT_KEYWORDS };
  for (const k of KEYWORD_ORDER) {
    if (!Array.isArray(o[k])) continue;
    out[k] = [...new Set((o[k] as unknown[]).map((x) => String(x).toLowerCase().replace(/\s+/g, " ").trim()).filter(Boolean))]
      .slice(0, 12)
      .map((x) => x.slice(0, 40));
  }
  return out;
}

export type Settings = {
  start_weight: number;
  goal_weight: number;
  goal_pace_s: number; // seconds per km
  jar_long_run: number; // JD
  jar_meal_prep: number;
  jar_double_miss: number;
  jar_paid: number;
  jar_mode: "xp" | "jd"; // fines in XP (default) or money
  why_text: string | null; // shown when a day goes badly
  identity: string | null; // "I'm someone who…"
  bundle: string | null; // temptation bundling: only during runs/lifts
  letter_written: boolean; // the offline letter to race-day him
  // Google Calendar planner
  calendar_key: string | null; // shared secret with his Apps Script
  calendar_script_url: string | null; // the script's web-app URL (for "re-plan")
  work_start: string; // usual work start "09:00"
  commute_min: number;
  calendar_synced_at: string | null;
  calendar_warnings: string | null; // newline-separated
  calendar_script_version: number | null; // which AppScript.MD version last called in
  calendar_keywords: CalendarKeywords; // title words the Apps Script uses to tag events (matched inside Google)
  reviews: Review[]; // Saturday check-in answers (calorie steps live here)
  sits: Record<ISODate, number>; // "the sit." — meditation minutes per day (lib/sit.ts), from 1 Jan 2027
  slips: ISODate[]; // "the line." — days it slipped (lib/line.ts); every other day from 1 Jan 2027 is clean
};

/** One Saturday check-in: what was suggested and what he said. `kcal` = total calorie change in force after a yes. */
export type Review = { date: ISODate; kind: string; answer: "yes" | "no"; kcal: number | null; focus: string | null };

export const DEFAULT_SETTINGS: Settings = {
  start_weight: 95.5,
  goal_weight: 85,
  goal_pace_s: 450,
  jar_long_run: 5,
  jar_meal_prep: 3,
  jar_double_miss: 2,
  jar_paid: 0,
  jar_mode: "xp",
  why_text: null,
  identity: null,
  bundle: null,
  letter_written: false,
  calendar_key: null,
  calendar_script_url: null,
  work_start: "09:00",
  commute_min: 45,
  calendar_synced_at: null,
  calendar_warnings: null,
  calendar_script_version: null,
  calendar_keywords: DEFAULT_KEYWORDS,
  reviews: [],
  sits: {},
  slips: [],
};

export type RewardClaim = { reward_id: string; claimed_at: string };

export const LIFTS = [
  "Incline DB press",
  "Hack squat / squat",
  "Row",
  "DB shoulder press",
  "Pull-ups",
  "EZ-bar curl",
] as const;
