import "server-only";
import { addDays, dateRange, todayISO, type ISODate } from "./dates";
import { KEY, planFor } from "./plan";
import { createClient, supabaseConfigured } from "./supabase/server";
import {
  cleanKeywords,
  DEFAULT_SETTINGS,
  LIFTS,
  type CheckIn,
  type DayLog,
  type Review,
  type RewardClaim,
  type Settings,
  type StrengthLog,
} from "./types";

export type AppData = {
  demo: boolean;
  email: string | null;
  today: ISODate;
  settings: Settings;
  logs: DayLog[];
  strength: StrengthLog[];
  checkins: CheckIn[];
  claims: RewardClaim[];
};

const num = (v: unknown): number | null => (v == null || v === "" ? null : Number(v));

/** Meditation minutes per day; anything that isn't a date → 1–600 minutes is dropped. */
function normSits(v: unknown): Record<string, number> {
  if (!v || typeof v !== "object" || Array.isArray(v)) return {};
  const out: Record<string, number> = {};
  for (const [d, m] of Object.entries(v as Record<string, unknown>)) {
    const n = Math.round(Number(m));
    if (/^\d{4}-\d{2}-\d{2}$/.test(d) && n > 0 && n <= 600) out[d] = n;
  }
  return out;
}

export function normLog(r: Record<string, unknown>): DayLog {
  return {
    date: String(r.date),
    weight: num(r.weight),
    steps: num(r.steps),
    acv: (r.acv as boolean) ?? null,
    creatine: (r.creatine as boolean) ?? null,
    magnesium: (r.magnesium as boolean) ?? null,
    omega3: (r.omega3 as boolean) ?? null,
    zinc: (r.zinc as boolean) ?? null,
    electrolytes: (r.electrolytes as boolean) ?? null,
    protein: num(r.protein),
    kcal: num(r.kcal),
    net_carbs: num(r.net_carbs),
    window_kept: (r.window_kept as boolean) ?? null,
    sleep_h: num(r.sleep_h),
    lift_done: (r.lift_done as boolean) ?? null,
    run_km: num(r.run_km),
    run_seconds: num(r.run_seconds),
    energy: num(r.energy),
    meal_prep: (r.meal_prep as boolean) ?? null,
    notes: (r.notes as string) ?? null,
  };
}

export function cleanReviews(v: unknown): Review[] {
  if (!Array.isArray(v)) return [];
  return v
    .filter((r) => r && typeof r === "object" && /^\d{4}-\d{2}-\d{2}$/.test(String(r.date)))
    .map((r) => ({
      date: String(r.date),
      kind: String(r.kind ?? "").slice(0, 30),
      answer: r.answer === "yes" ? ("yes" as const) : ("no" as const),
      kcal: r.kcal == null || !Number.isFinite(Number(r.kcal)) ? null : Math.max(-300, Math.min(300, Math.round(Number(r.kcal)))),
      focus: r.focus ? String(r.focus).slice(0, 200) : null,
    }))
    .slice(-60);
}

export function normSettings(s: Record<string, unknown> | null): Settings {
  if (!s) return DEFAULT_SETTINGS;
  return {
    start_weight: Number(s.start_weight),
    goal_weight: Number(s.goal_weight),
    goal_pace_s: Number(s.goal_pace_s),
    jar_long_run: Number(s.jar_long_run),
    jar_meal_prep: Number(s.jar_meal_prep),
    jar_double_miss: Number(s.jar_double_miss),
    jar_paid: Number(s.jar_paid),
    jar_mode: s.jar_mode === "jd" ? "jd" : "xp",
    why_text: (s.why_text as string) ?? null,
    identity: (s.identity as string) ?? null,
    bundle: (s.bundle as string) ?? null,
    letter_written: !!s.letter_written,
    calendar_key: (s.calendar_key as string) ?? null,
    calendar_script_url: (s.calendar_script_url as string) ?? null,
    work_start: typeof s.work_start === "string" ? s.work_start : "09:00",
    commute_min: s.commute_min == null ? 45 : Number(s.commute_min),
    calendar_synced_at: (s.calendar_synced_at as string) ?? null,
    calendar_warnings: (s.calendar_warnings as string) ?? null,
    calendar_script_version: s.calendar_script_version == null ? null : Number(s.calendar_script_version),
    calendar_keywords: cleanKeywords(s.calendar_keywords),
    reviews: cleanReviews(s.reviews),
    sits: normSits(s.sits),
    slips: Array.isArray(s.slips) ? (s.slips as unknown[]).map(String).filter((d) => /^\d{4}-\d{2}-\d{2}$/.test(d)) : [],
  };
}

export async function loadData(): Promise<AppData> {
  if (!supabaseConfigured()) return demoData();
  const supabase = await createClient();

  const [auth, logs, strength, checkins, settings, claims] = await Promise.all([
    supabase.auth.getClaims(),
    supabase.from("daily_logs").select("*").order("date"),
    supabase.from("strength_logs").select("id,date,lift,kg,reps").order("date"),
    supabase.from("checkins").select("date,waist_cm,body_fat,notes").order("date"),
    supabase.from("settings").select("*").maybeSingle(),
    supabase.from("reward_claims").select("reward_id,claimed_at"),
  ]);
  const user = auth.data?.claims;
  if (!user) throw new Error("Not signed in");
  const err = logs.error ?? strength.error ?? checkins.error ?? settings.error ?? claims.error;
  if (err) throw new Error(`Database error: ${err.message}. Did you run supabase/schema.sql?`);

  return {
    demo: false,
    email: typeof user.email === "string" ? user.email : null,
    today: todayISO(),
    settings: normSettings(settings.data),
    logs: (logs.data ?? []).map(normLog),
    strength: (strength.data ?? []).map((r) => ({
      id: String(r.id),
      date: String(r.date),
      lift: String(r.lift),
      kg: Number(r.kg),
      reps: Number(r.reps),
    })),
    checkins: (checkins.data ?? []).map((r) => ({
      date: String(r.date),
      waist_cm: num(r.waist_cm),
      body_fat: num(r.body_fat),
      notes: (r.notes as string) ?? null,
    })),
    claims: (claims.data ?? []) as RewardClaim[],
  };
}

// ------------------------------------------------------------------ demo mode
// Without Supabase env vars the app runs on made-up data so you can click around.
// DEMO_TODAY=2027-02-20 pretends it's a later date.

function rand(seed: number) {
  let x = seed;
  return () => {
    x = (x * 1664525 + 1013904223) % 4294967296;
    return x / 4294967296;
  };
}

export function demoData(): AppData {
  const today = process.env.DEMO_TODAY ?? todayISO();
  const r = rand(42);
  const logs: DayLog[] = [];
  let w = 95.5;
  const end = addDays(today, -1);
  for (const d of end >= KEY.start ? dateRange(KEY.start, end) : []) {
    const p = planFor(d);
    w = w - 0.085 + (r() - 0.5) * 0.5 - (d < "2026-12-14" && d >= KEY.ketoStart ? 0.25 : 0);
    const good = r() > 0.18;
    const ranPlan = p.km && r() > 0.1;
    logs.push({
      date: d,
      weight: r() > 0.15 ? Math.round(w * 10) / 10 : null,
      steps: Math.round(4000 + r() * 6500),
      acv: good || r() > 0.5,
      creatine: r() > 0.1,
      magnesium: good,
      omega3: r() > 0.2,
      zinc: r() > 0.25,
      electrolytes: null,
      protein: Math.round(p.macros.protein - 25 + r() * 40),
      kcal: Math.round(p.macros.kcal - 250 + r() * 400),
      net_carbs: p.keto ? Math.round(12 + r() * 25) : Math.round(p.macros.carbs * (0.8 + r() * 0.3)),
      window_kept: r() > 0.15,
      sleep_h: null,
      lift_done: p.liftPlanned ? r() > 0.12 : false,
      run_km: ranPlan ? Math.round(p.km! * (0.9 + r() * 0.15) * 10) / 10 : null,
      run_seconds: ranPlan ? Math.round(p.km! * (440 + r() * 60)) : null,
      energy: 2 + Math.round(r() * 3),
      meal_prep: p.dayName === "Sat" ? r() > 0.1 : null,
      notes: null,
    });
  }
  const strength: StrengthLog[] = [];
  let i = 0;
  for (const d of end >= KEY.week1 ? dateRange(KEY.week1, end).filter((x) => planFor(x).dayName === "Sun") : []) {
    LIFTS.forEach((lift, k) => {
      const base = [30, 140, 70, 22, 0, 32][k];
      strength.push({
        id: String(i++),
        date: d,
        lift,
        kg: lift === "Pull-ups" ? 0 : base + Math.round(r() * 4) * 2.5,
        reps: 6 + Math.round(r() * 4),
      });
    });
  }
  return {
    demo: true,
    email: "demo@example.com",
    today,
    settings: { ...DEFAULT_SETTINGS, slips: ["2027-01-04"], sits: { "2027-01-01": 30, "2027-01-02": 32, "2027-01-03": 12, "2027-01-05": 30 } }, // demo: one slip, so the stretch reads 4 of 8
    logs,
    strength,
    checkins: end >= "2026-12-19" ? [{ date: KEY.start, waist_cm: 102, body_fat: 24, notes: "Baseline" }] : [],
    claims: [],
  };
}
