// "the sit." (31 Dec, his ask): 30 minutes of meditation a day (Waking Up), from 1 Jan 2027. Minutes per day are stored
// (settings.sits { date: minutes }). The plan doc's storm floor: on a bad day 10 minutes still counts — once per Sat → Fri
// week; a second short day that week is logged but doesn't count. Today counts as soon as it's done; until then the run
// in a row reads through yesterday, so an open morning never shows a broken run. No rewards (his call), no red, never
// touches 42k's green day, streak or XP.
import { addDays, diffDays, dow } from "./dates.ts";

export const SIT_START = "2027-01-01";
export const SIT_GOAL = 30;
export const SIT_STORM = 10;

export type Sits = Record<string, number>;
export type SitDay = "full" | "storm" | "short" | "none";
export type SitStats = {
  started: boolean;
  today: number; // minutes today
  todayKind: SitDay;
  week: number; // days that count this Sat → Fri week (today included once done)
  weekDays: { date: string; kind: SitDay; minutes: number; future: boolean }[];
  stormUsed: boolean; // this week's short day is spent
  year: number; // days that count since 1 Jan
  daysIn: number; // days since 1 Jan, through today
  minutes: number; // minutes this year
  current: number; // in a row
  longest: number;
};

const weekStart = (d: string) => addDays(d, -((dow(d) + 1) % 7));

/** What each day counts as: a full sit, the week's one storm day, a short day past it, or nothing. */
export function sitKinds(sits: Sits, start = SIT_START): Map<string, SitDay> {
  const out = new Map<string, SitDay>();
  const stormIn = new Set<string>();
  for (const d of Object.keys(sits).filter((x) => x >= start && sits[x] > 0).sort()) {
    const m = sits[d];
    if (m >= SIT_GOAL) out.set(d, "full");
    else if (m >= SIT_STORM && !stormIn.has(weekStart(d))) {
      out.set(d, "storm");
      stormIn.add(weekStart(d));
    } else out.set(d, "short");
  }
  return out;
}

const counts = (k: SitDay | undefined) => k === "full" || k === "storm";

export function sitStats(sits: Sits, today: string, start = SIT_START): SitStats {
  const kinds = sitKinds(sits, start);
  const ws = weekStart(today);
  const weekDays = [...Array(7)].map((_, i) => {
    const d = addDays(ws, i);
    return { date: d, kind: d < start ? ("none" as SitDay) : (kinds.get(d) ?? "none"), minutes: sits[d] ?? 0, future: d > today };
  });
  const started = today >= start;
  const empty = { started, today: 0, todayKind: "none" as SitDay, week: 0, weekDays, stormUsed: false, year: 0, daysIn: 0, minutes: 0, current: 0, longest: 0 };
  if (!started) return empty;
  let longest = 0;
  let run = 0;
  for (let d = start; d <= today; d = addDays(d, 1)) {
    if (counts(kinds.get(d))) run++;
    else if (d !== today) run = 0;
    longest = Math.max(longest, run);
  }
  // in a row: through today if today counts, else through yesterday
  let current = 0;
  for (let d = counts(kinds.get(today)) ? today : addDays(today, -1); d >= start && counts(kinds.get(d)); d = addDays(d, -1)) current++;
  const yearDays = [...kinds.entries()].filter(([d]) => d <= today);
  return {
    started,
    today: sits[today] ?? 0,
    todayKind: kinds.get(today) ?? "none",
    week: weekDays.filter((x) => !x.future && counts(x.kind)).length,
    weekDays,
    stormUsed: weekDays.some((x) => x.kind === "storm" && x.date !== today),
    year: yearDays.filter(([, k]) => counts(k)).length,
    daysIn: diffDays(today, start) + 1,
    minutes: Object.entries(sits).filter(([d]) => d >= start && d <= today).reduce((a, [, m]) => a + m, 0),
    current,
    longest,
  };
}
