import "server-only";
import { cache } from "react";
import { addDays, todayISO, type ISODate } from "./dates";
import { parseHHMM, schedule, type Done, type Kind, type ScheduleResult } from "./schedule";
import { createClient, supabaseConfigured } from "./supabase/server";
import type { DayLog, Settings } from "./types";

export type Planned = { date: ISODate; kind: Kind; title: string; start: string; end: string };

export function prefsFrom(s: Settings) {
  return { workStart: parseHHMM(s.work_start, 540), commute: s.commute_min ?? 45, goalPaceS: s.goal_pace_s };
}

/** What's already logged, so a re-plan doesn't schedule it again. */
export function doneFrom(logs: Pick<DayLog, "date" | "lift_done" | "run_km" | "meal_prep">[]): Record<ISODate, Done> {
  const out: Record<ISODate, Done> = {};
  for (const l of logs) out[l.date] = { lift: !!l.lift_done, run: (l.run_km ?? 0) > 0, meal_prep: !!l.meal_prep };
  return out;
}

export function toRows(userId: string, r: ScheduleResult) {
  return [...r.sessions, ...r.yours].map((s) => ({
    user_id: userId,
    date: s.date,
    kind: s.kind,
    title: s.title.replace(/^42k · /, ""),
    starts_at: s.start,
    ends_at: s.end,
  }));
}

/** This week's planned sessions (from the schedule table; generated without a calendar in demo mode). */
export const getSchedule = cache(async (): Promise<Planned[]> => {
  const today = process.env.DEMO_TODAY ?? todayISO();
  if (!supabaseConfigured()) {
    const { DEFAULT_SETTINGS } = await import("./types");
    const r = schedule({ now: `${today}T06:00:00+03:00`, busy: [], prefs: prefsFrom(DEFAULT_SETTINGS) });
    return [...r.sessions, ...r.yours].map((s) => ({ date: s.date, kind: s.kind, title: s.title.replace(/^42k · /, ""), start: s.start, end: s.end }));
  }
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("schedule")
    .select("date,kind,title,starts_at,ends_at")
    .gte("date", addDays(today, -7))
    .order("starts_at");
  if (error) return []; // table missing until schema.sql is re-run — don't break Today
  return (data ?? []).map((r) => ({
    date: String(r.date),
    kind: r.kind as Kind,
    title: String(r.title),
    start: String(r.starts_at),
    end: String(r.ends_at),
  }));
});

/** "2026-12-07T13:45:00+00:00" → "4:45 PM" in Amman. */
export function clock(isoStr: string): string {
  return new Intl.DateTimeFormat("en-US", { timeZone: "Asia/Amman", hour: "numeric", minute: "2-digit" }).format(new Date(isoStr));
}
