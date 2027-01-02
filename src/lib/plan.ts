// The training + diet plan, generated day by day. This mirrors the "Road to 42K"
// tracker sheet: weeks run Saturday → Friday, W0 is the half-marathon week.

import { addDays, dateRange, diffDays, dow, DOW, type ISODate } from "./dates.ts";

export const KEY = {
  start: "2026-12-01",
  half: "2026-12-04",
  week1: "2026-12-05",
  ketoStart: "2026-12-06",
  ketoEase: "2026-12-12", // his ask (6 Dec): the first keto week is < 50 g while he learns what carbs are in food, then 30
  carbs50: "2026-12-23", // his ask (23 Dec): 30 g was too low to live with — ≤ 50 g from here on (13–22 Dec keep 30)
  fridayFuel: "2027-01-01", // his ask (30 Dec): keto long-run Fridays get ≤ 80 g — a banana/dates before, a gel at halfway
  ketoEnd: "2027-02-26",
  ramadanStart: "2027-02-08", // ≈ moon sighting
  ramadanEnd: "2027-03-08",
  eid: "2027-03-09",
  carbsBack: "2027-02-27",
  peak: "2027-03-12",
  taper: "2027-03-20",
  carbLoad: "2027-03-31",
  race: "2027-04-02",
  planEnd: "2027-08-31", // keep logging through the summer cut
} as const;

/** Every second Saturday (plus the baseline and a post-race check). */
export const CHECKIN_DATES: ISODate[] = [
  "2026-12-01", "2026-12-19", "2027-01-02", "2027-01-16", "2027-01-30", "2027-02-13",
  "2027-02-27", "2027-03-13", "2027-03-27", "2027-04-03",
];

export type Macros = { kcal: number; protein: number; carbs: number; fat: number; note: string };

export const MACROS: Record<string, Macros> = {
  "Pre-race": { kcal: 2600, protein: 180, carbs: 250, fat: 95, note: "Normal carbs before the half" },
  "Half marathon": { kcal: 3000, protein: 160, carbs: 420, fat: 70, note: "Carbs before + gels during" },
  "Pre-keto": { kcal: 2350, protein: 180, carbs: 180, fat: 100, note: "Recovery day before keto" },
  "Keto · training": { kcal: 2400, protein: 180, carbs: 30, fat: 175, note: "Lift or run day" },
  "Keto · long run": { kcal: 2700, protein: 180, carbs: 30, fat: 205, note: "Extra fat + salt" },
  "Keto · rest": { kcal: 2200, protein: 180, carbs: 30, fat: 150, note: "Never go lower than this" },
  "Carbs · training": { kcal: 2500, protein: 180, carbs: 220, fat: 100, note: "Carbs around runs + lifts" },
  "Carbs · long run": { kcal: 2950, protein: 170, carbs: 360, fat: 90, note: "Fuel the big runs" },
  "Carbs · rest": { kcal: 2200, protein: 180, carbs: 155, fat: 95, note: "Rest day" },
  Taper: { kcal: 2500, protein: 170, carbs: 280, fat: 75, note: "Race week" },
  "Carb load": { kcal: 3350, protein: 120, carbs: 600, fat: 50, note: "~7 g/kg, low fibre, low fat" },
  "Race day": { kcal: 3000, protein: 100, carbs: 500, fat: 60, note: "Breakfast 3 h before + 40–60 g carbs/h" },
  "Summer cut": { kcal: 2300, protein: 180, carbs: 150, fat: 90, note: "Chasing ~10% body fat" },
};

export type Phase =
  | "Half week"
  | "Recovery"
  | "Base build"
  | "Ramadan"
  | "Peak"
  | "Taper"
  | "RACE DAY"
  | "Summer cut";

export type DayPlan = {
  date: ISODate;
  dayName: string;
  week: number;
  phase: Phase;
  dayType: string;
  macros: Macros;
  keto: boolean;
  /** Net-carb ceiling on keto days: 50 g the first week (Sun 6 – Sat 12 Dec), 30 g 13–22 Dec, 50 g from 23 Dec. null off keto. */
  carbCap: number | null;
  ramadan: boolean;
  lift: string;
  liftPlanned: boolean;
  run: string;
  km: number | null;
  isLongRun: boolean;
  isRace: boolean;
  /** implementation intention: "when X → do Y" */
  cue: string;
};

const LONG: Record<number, number> = {
  0: 21.1, 1: 10, 2: 14, 3: 16, 4: 18, 5: 14, 6: 20, 7: 22, 8: 24, 9: 16,
  10: 20, 11: 24, 12: 18, 13: 26, 14: 31, 15: 24, 16: 16, 17: 42.2,
};
const WED: Record<number, number> = {
  1: 5, 2: 5, 3: 6, 4: 6, 5: 5, 6: 7, 7: 8, 8: 8, 9: 8, 10: 7, 11: 8, 12: 6, 13: 8, 14: 9, 15: 10, 16: 8, 17: 5,
};
const MONKM: Record<number, number> = {
  1: 3, 2: 3, 3: 3, 4: 3, 5: 4, 6: 4, 7: 4, 8: 4, 9: 4, 10: 3, 11: 3, 12: 3, 13: 3, 14: 3, 15: 4, 16: 4, 17: 4,
};

// JS weekday numbers
const SUN = 0, MON = 1, TUE = 2, WED_ = 3, THU = 4, FRI = 5, SAT = 6;

export function weekOf(d: ISODate): number {
  return d < KEY.week1 ? 0 : Math.floor(diffDays(d, KEY.week1) / 7) + 1;
}

export function weekStart(week: number): ISODate {
  return week === 0 ? KEY.start : addDays(KEY.week1, 7 * (week - 1));
}

export function weekEnd(week: number): ISODate {
  return week === 0 ? KEY.half : addDays(weekStart(week), 6);
}

export function isRamadan(d: ISODate): boolean {
  return d >= KEY.ramadanStart && d <= KEY.ramadanEnd;
}

function phaseOf(d: ISODate): Phase {
  if (d <= KEY.half) return "Half week";
  if (d <= "2026-12-18") return "Recovery";
  if (isRamadan(d)) return "Ramadan";
  if (d < KEY.ramadanStart) return "Base build";
  if (d <= "2027-03-19") return "Peak";
  if (d < KEY.race) return "Taper";
  if (d === KEY.race) return "RACE DAY";
  return "Summer cut";
}

export function weekPhase(w: number): string {
  const m: Record<number, string> = {
    0: "Half week", 1: "Recovery", 2: "Recovery", 9: "Base (cutback)", 10: "Ramadan", 11: "Ramadan",
    12: "Ramadan (cutback)", 13: "Ramadan · carbs back", 14: "Peak", 15: "Peak", 16: "Taper", 17: "Taper · RACE",
  };
  if (w > 17) return "Summer cut";
  return m[w] ?? "Base build";
}

function dayType(d: ISODate): string {
  const wd = dow(d);
  if (d < KEY.half) return "Pre-race";
  if (d === KEY.half) return "Half marathon";
  if (d < KEY.ketoStart) return "Pre-keto";
  if (d === KEY.race) return "Race day";
  if (d > KEY.race) return "Summer cut";
  if (d >= KEY.carbLoad) return "Carb load";
  if (d >= "2027-03-27") return "Taper";
  const base = d <= KEY.ketoEnd ? "Keto" : "Carbs";
  return `${base} · ${wd === FRI ? "long run" : wd === THU ? "rest" : "training"}`;
}

const SPECIAL_LIFT: Record<ISODate, string> = {
  "2026-12-01": "Arms (light)",
  "2026-12-02": "—",
  "2026-12-03": "Rest day — walk + mobility",
  "2026-12-05": "Rest — recover from half · meal prep",
  "2026-12-10": "Rest day — walk + mobility",
  "2027-02-08": "— (first fast; legs were yesterday)",
  "2027-02-10": "Upper B — light (after iftar)",
  "2027-02-11": "Rest day — walk + mobility",
  "2027-03-08": "Legs — light (after iftar) · peak week",
  "2027-03-14": "Legs — very light (2 days after peak, skip if sore)",
  "2027-03-21": "Legs — light (last leg day)",
  "2027-03-27": "Upper A — light · meal prep",
  "2027-03-28": "—",
  "2027-03-30": "Upper B + Arms — light (last lift)",
  "2027-03-31": "—",
  "2027-04-02": "—",
};

function byDay(map: Record<number, string>, wd: number): string {
  return map[wd];
}

/**
 * Upper / Legs / Upper / Arms from Sat 19 Dec 2026 (his call, 16 Dec: chest and back twice a week instead of once;
 * the two upper days 3–4 days apart; arms on Friday after the long run). Days before it keep the old
 * Legs / Push / Pull / Arms split so logged history is never re-scored.
 */
export const UPPER_SPLIT_FROM: ISODate = "2026-12-19";
/** 2 Jan 2027 (his new set-up): Upper A Sat · Arms Sun · Legs Tue · Upper B Wed; Fridays are the long run only.
 *  Runs unchanged. Until Ramadan; Ramadan, post-Ramadan and the taper keep their own plans. */
export const SPLIT_JAN_FROM: ISODate = "2027-01-02";

function liftOf(d: ISODate): string {
  if (SPECIAL_LIFT[d]) return SPECIAL_LIFT[d];
  const wd = dow(d);
  if (isRamadan(d)) {
    return byDay({
      [SAT]: "Upper A (after iftar) · meal prep",
      [SUN]: "— (2nd job)",
      [MON]: "Legs + farmer walks (after iftar)",
      [TUE]: "— (2nd job)",
      [WED_]: "Upper B (after iftar)",
      [THU]: "Arms (optional, after iftar)",
      [FRI]: "—",
    }, wd);
  }
  if (d > KEY.race && d <= "2027-04-09") return wd === THU || wd === FRI ? "—" : "Mobility + easy walk (post-race)";
  if (d > KEY.ramadanEnd && d <= KEY.race) {
    return byDay({
      [SAT]: "Upper A · meal prep",
      [SUN]: "Legs — light, RIR 3 (4:15–5:15)",
      [MON]: "—",
      [TUE]: "— (lecture night)",
      [WED_]: "Upper B + Arms",
      [THU]: "Rest day — walk + mobility",
      [FRI]: "—",
    }, wd);
  }
  if (d >= SPLIT_JAN_FROM) {
    return byDay({
      [SAT]: "Upper A — chest + back · meal prep",
      [SUN]: "Arms (45 min, 4:15–5:00)",
      [MON]: "—",
      [TUE]: "Legs + farmer walks (4:15–5:30)",
      [WED_]: "Upper B — shoulders + back",
      [THU]: "Rest day — walk + mobility",
      [FRI]: "—",
    }, wd);
  }
  if (d >= UPPER_SPLIT_FROM) {
    return byDay({
      [SAT]: "Upper A — chest + back · meal prep",
      [SUN]: "Legs + farmer walks (4:15–5:30)",
      [MON]: "—",
      [TUE]: "— (lecture night)",
      [WED_]: "Upper B — shoulders + back",
      [THU]: "Rest day — walk + mobility",
      [FRI]: "Arms (45 min, after the long run)",
    }, wd);
  }
  // the old split, for days before 19 Dec
  return byDay({
    [SAT]: "Legs + farmer walks · meal prep",
    [SUN]: "Push (4:15–5:15)",
    [MON]: "Pull",
    [TUE]: "— (lecture night)",
    [WED_]: "Arms (45 min)", // moved from Tue on 2 Dec: push/pull/arms back-to-back was too much on the elbows
    [THU]: "Rest day — walk + mobility",
    [FRI]: "—",
  }, wd);
}

function runOf(d: ISODate): { run: string; km: number | null } {
  const wd = dow(d);
  const w = weekOf(d);
  if (d > KEY.race) {
    if (d < "2027-04-12") return { run: "— (recover from the marathon)", km: null };
    if (wd === MON || wd === WED_) return { run: "Easy run", km: 5 };
    if (wd === FRI) return { run: "Easy long run", km: 10 };
    return { run: "—", km: null };
  }
  if (w === 0) {
    if (d === "2026-12-02") return { run: "Shakeout — easy", km: 4 };
    if (d === KEY.half) return { run: "HALF MARATHON — solo, King Hussein Park", km: 21.1 };
    return { run: "—", km: null };
  }
  if (wd === MON) {
    let t = "Short easy run" + (isRamadan(d) ? " before iftar" : "");
    if (w === 1) t = "Short easy run (legs recovering)";
    if (w === 17) t = "Easy + 4 strides";
    return { run: t, km: MONKM[w] };
  }
  if (wd === WED_) {
    let t: string;
    if (w === 9) t = "Run home — incl. 3 km @ race pace";
    else if (isRamadan(d)) t = "Run home — easy, finish at iftar";
    else if (w === 14) t = "Run home — incl. 5 km @ race pace";
    else if (w === 15) t = "Run home — incl. 6 km @ race pace";
    else if (w === 16) t = "Run home — incl. 4 km @ race pace";
    else if (w === 17) t = "Easy 5 km incl. 2 km @ race pace (no run home)";
    else t = "Run home — easy";
    return { run: t, km: WED[w] };
  }
  if (wd === FRI) {
    if (w === 17) return { run: "MARATHON — 42.2 km", km: 42.2 };
    if (w === 14) return { run: "PEAK long run 30–32 km — race rehearsal", km: LONG[w] };
    let t: string;
    if (isRamadan(d)) t = "Long run — after iftar" + (w === 12 ? " (cutback)" : "");
    else if (w === 1) t = "Long run — easy recovery";
    else if (w === 5 || w === 9) t = "Long run — cutback week";
    else if (w === 15) t = "Long run — easy, practise race fuel";
    else if (w === 16) t = "Long run — taper";
    else t = "Long run — easy, conversational";
    return { run: t, km: LONG[w] };
  }
  return { run: "—", km: null };
}

function cueFor(d: ISODate, lift: string, liftPlanned: boolean, km: number | null): string {
  const wd = dow(d);
  const ram = isRamadan(d);
  if (d === KEY.race) return "When the alarm goes → the breakfast you practised, bathroom, start line. Nothing new today.";
  if (d === KEY.half) return "When the alarm goes → breakfast 3 h before, bottle at the car, first 5 km slow.";
  const parts: string[] = [];
  if (liftPlanned && km && wd === WED_ && !ram) {
    const what = /^Upper/.test(lift) ? "upper B" : "arms, 45 min";
    return `When you leave the office → shoes on, run home · after a shower → ${what}.`;
  }
  if (liftPlanned && km && wd === FRI && !ram) {
    return "When you wake up → water, coffee, shoes, out the door before 8 · after lunch → arms, 45 min.";
  }
  if (liftPlanned) {
    if (ram) parts.push("1–1.5 h after iftar → straight to the gym");
    else if (wd === SAT) parts.push(/^Upper/.test(lift) ? "Before noon → upper A, then meal prep" : "Before noon → legs, then meal prep");
    else if (wd === SUN || wd === TUE) parts.push("At 4:15 → gym, straight from work, before the lecture");
    else parts.push("When you leave work → gym before home");
  }
  if (km) {
    if (wd === FRI) parts.push(ram ? "90 min after iftar → long run, bottle and salt in hand" : "When you wake up → water, coffee, shoes, out the door before 8");
    else if (wd === WED_) parts.push(ram ? "When you leave the office → run home easy, break the fast at the door" : "When you leave the office → shoes on, run home");
    else if (wd === MON) parts.push(ram ? "30 min before iftar → short easy run" : "When you get home → shoes on before you sit down");
    else parts.push("When you finish work → easy run");
  }
  if (!parts.length) {
    if (wd === SAT && d <= KEY.race) parts.push("Before noon → meal prep for the week");
    else if (/Rest day/.test(lift)) parts.push("After dinner → 30-minute walk, then stretch");
    else parts.push("When you finish work → walk until 6.5k steps");
  }
  return parts.join(" · ") + ".";
}

/** 50 g carbs instead of 30 (same calories, a little less fat): the first keto week, and every keto day from 23 Dec. */
const fifty = (d: ISODate) => (d >= KEY.ketoStart && d <= KEY.ketoEase) || d >= KEY.carbs50;
function easing(d: ISODate, m: Macros): Macros {
  if (!m || !fifty(d) || m.carbs !== 30) return m;
  const note = d <= KEY.ketoEase ? "Keto week 1 — under 50 g while you learn the carbs" : `${m.note} · keto ≤ 50 g net`;
  return { ...m, carbs: 50, fat: m.fat - 9, note };
}

/** A Saturday check-in answer. `kcal` = the total calorie change in force after a "yes" (e.g. −150), applied from the next day. */
export type KcalStep = { date: ISODate; answer: "yes" | "no"; kcal: number | null };

/** The calorie change in force on `d` (0 if none). Answers count from the day after, so history is never re-scored. */
export function kcalDeltaFor(d: ISODate, steps: KcalStep[] | null | undefined): number {
  let out = 0;
  let at = "";
  for (const s of steps ?? []) if (s.answer === "yes" && s.kcal != null && s.date < d && s.date >= at) (out = s.kcal), (at = s.date);
  return out;
}

/** The day's plan with the check-in calorie change; rest days never drop under 2,000, nor any day under its own base − 300. */
export function withKcal(p: DayPlan, delta: number): DayPlan {
  if (!delta) return p;
  const base = p.macros.kcal;
  const d = Math.max(-300, Math.min(300, delta));
  const kcal = d < 0 ? Math.max(Math.min(base, 2000), base + d) : base + d;
  return kcal === base ? p : { ...p, macros: { ...p.macros, kcal } };
}

/** planFor + the check-in calorie change in force that day. */
export function planWith(d: ISODate, steps: KcalStep[] | null | undefined): DayPlan {
  return withKcal(planFor(d), kcalDeltaFor(d, steps));
}

/** Keto long-run Fridays from 1 Jan: ~30 g of fast carbs around the run (targeted keto), same calories. */
export const fuelDay = (d: ISODate, km: number | null) => d >= KEY.fridayFuel && dow(d) === FRI && (km ?? 0) >= 10 && dayType(d).startsWith("Keto");
function fueled(d: ISODate, m: Macros): Macros {
  return { ...m, carbs: 80, fat: m.fat - Math.round(((80 - m.carbs) * 4) / 9), note: `${m.note} · long-run Friday: ≤ 80 g` };
}

export function planFor(d: ISODate): DayPlan {
  const dt = dayType(d);
  const r = runOf(d);
  const fuel = fuelDay(d, r.km);
  const run = fuel ? `${r.run} · fuel: ${isRamadan(d) ? "dates at iftar, 2 dates at halfway" : "banana or 2 dates before, a gel or 2 dates at halfway"}` : r.run;
  const km = r.km;
  const lift = liftOf(d);
  return {
    date: d,
    dayName: DOW[dow(d)],
    week: weekOf(d),
    phase: phaseOf(d),
    dayType: dt,
    macros: fuel ? fueled(d, easing(d, MACROS[dt])) : easing(d, MACROS[dt]),
    keto: dt.startsWith("Keto"),
    carbCap: dt.startsWith("Keto") ? (fuel ? 80 : fifty(d) ? 50 : 30) : null,
    ramadan: isRamadan(d),
    lift,
    liftPlanned: /^(Legs|Push|Pull|Arms|Upper)/.test(lift),
    run,
    km,
    isLongRun: dow(d) === FRI && (km ?? 0) >= 10,
    isRace: d === KEY.half || d === KEY.race,
    cue: cueFor(d, lift, /^(Legs|Push|Pull|Arms|Upper)/.test(lift), km),
  };
}

let cache: DayPlan[] | null = null;
export function fullPlan(): DayPlan[] {
  if (!cache) cache = dateRange(KEY.start, KEY.planEnd).map(planFor);
  return cache;
}

export const RUN_NOTES: Record<number, string> = {
  0: "Taper for the half. Shakeout Wed, rest Thu. Race Fri 7 AM — first 5 km at 7:50–8:00.",
  1: "Recovery: everything easy. Legs moved to Thu. Keto starts Sun 6 Dec.",
  2: "Keto-flu week — extra salt and broth. Heavy legs are normal.",
  3: "Fat-adapting. Start building the long run.",
  4: "New Year's Day long run.",
  5: "Cutback — let the body absorb the work.",
  6: "First 20 km since the half.",
  7: "Steady build.",
  8: "Biggest run before Ramadan.",
  9: "Cutback + first race-pace work. Ramadan starts ≈ Mon 8 Feb.",
  10: "Ramadan: lift after iftar (Sat/Mon/Wed/Thu). Long run after iftar.",
  11: "24 km after iftar — light iftar (dates, water, soup), start 1.5–2 h later.",
  12: "Cutback. Keto ends Fri 26 Feb.",
  13: "Carbs back from Sat 27 Feb — practise gels on this long run.",
  14: "Eid ≈ Tue 9 Mar. PEAK 30–32 km Fri morning: rehearse kit, breakfast, gels, pace.",
  15: "Last big week. 3 lifting days, legs light.",
  16: "Taper starts — less volume, keep a little pace.",
  17: "Race week: no legs, no run home. Carb load Wed–Thu. Fri: 42.2 km.",
};

export const TIMELINE: { label: string; from: ISODate; to: ISODate; color: string }[] = [
  { label: "Half", from: KEY.start, to: KEY.half, color: "#f0a43a" },
  { label: "Recovery", from: "2026-12-05", to: "2026-12-18", color: "#5fb4ff" },
  { label: "Keto build", from: "2026-12-19", to: "2027-02-07", color: "#3ddc84" },
  { label: "Ramadan", from: KEY.ramadanStart, to: KEY.ramadanEnd, color: "#a78bfa" },
  { label: "Peak", from: "2027-03-09", to: "2027-03-19", color: "#ef4565" },
  { label: "Taper", from: KEY.taper, to: "2027-04-01", color: "#2dd4bf" },
  { label: "Race", from: KEY.race, to: KEY.race, color: "#facc15" },
];

/** The block as chapters: each opens with a full-screen cover and three rules. */
export type Chapter = { n: number; id: string; title: string; from: ISODate; color: string; rules: string[] };
export const CHAPTERS: Chapter[] = [
  { n: 1, id: "half", title: "the half", from: KEY.start, color: "#f0a43a", rules: ["First 5 km slow.", "Water at the car, every lap.", "Finish. The time doesn't matter."] },
  { n: 2, id: "recovery", title: "recovery", from: "2026-12-05", color: "#5fb4ff", rules: ["Everything easy.", "Keto starts Sunday. Salt your food.", "Patience is the workout."] },
  { n: 3, id: "keto", title: "keto build", from: "2026-12-19", color: "#3ddc84", rules: ["50 g net carbs at most. Count the sauces.", "The Friday long run doesn't move.", "Meal prep Saturday, or the week falls apart."] },
  { n: 4, id: "ramadan", title: "ramadan", from: KEY.ramadanStart, color: "#a78bfa", rules: ["Two meals and a shake. Protein first.", "Lift 1–1.5 h after iftar.", "Long runs after iftar, headlamp on."] },
  { n: 5, id: "peak", title: "the peak", from: "2027-03-09", color: "#ef4565", rules: ["Carbs are fuel now. Practise the gels.", "30–32 km on Friday: the full rehearsal.", "Legs light. Nothing heroic in the gym."] },
  { n: 6, id: "taper", title: "taper", from: KEY.taper, color: "#2dd4bf", rules: ["Less volume, same rhythm.", "Feeling flat is normal. Trust it.", "No new shoes, food or ideas."] },
  { n: 7, id: "race", title: "race", from: KEY.race, color: "#facc15", rules: ["Slow first 5 km.", "A gel every 35 minutes.", "Run the mile you're in."] },
  { n: 8, id: "summer", title: "summer cut", from: "2027-04-03", color: "#ff8a4c", rules: ["Two weeks easy. Then chase 10%.", "Keep lifting heavy.", "The Ironman is next."] },
];

export function chapterFor(d: ISODate): Chapter {
  return [...CHAPTERS].reverse().find((c) => c.from <= d) ?? CHAPTERS[0];
}

/** Seasonal dressing for the 3D road. */
export function seasonFor(d: ISODate): "none" | "snow" | "ramadan" | "eid" | "peak" {
  if (isRamadan(d)) return "ramadan";
  if (d >= KEY.eid && d <= addDays(KEY.eid, 2)) return "eid";
  if (d >= "2027-03-09" && d <= "2027-03-19") return "peak";
  if (d >= "2026-12-15" && d < KEY.ramadanStart) return "snow";
  return "none";
}
