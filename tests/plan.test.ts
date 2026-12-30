import { test } from "node:test";
import assert from "node:assert/strict";
import { planFor, weekStart, weekEnd, KEY } from "../src/lib/plan.ts";
import { dateRange } from "../src/lib/dates.ts";
import { computeGame, scoreDay, levelFor, predictMarathon } from "../src/lib/game.ts";
import { DEFAULT_SETTINGS, emptyLog, type DayLog } from "../src/lib/types.ts";

test("weekly planned km matches the tracker sheet", () => {
  const sheet = [25.1, 18, 22, 25, 27, 23, 31, 34, 36, 28, 30, 35, 27, 37, 43, 38, 28, 51.2];
  const got = sheet.map((_, w) =>
    Math.round(dateRange(weekStart(w), weekEnd(w)).reduce((a, d) => a + (planFor(d).km ?? 0), 0) * 10) / 10,
  );
  assert.deepEqual(got, sheet);
});

test("key days", () => {
  assert.equal(planFor(KEY.half).km, 21.1);
  assert.equal(planFor(KEY.race).km, 42.2);
  assert.equal(planFor("2027-03-12").km, 31);
  assert.equal(planFor("2027-02-08").phase, "Ramadan");
  assert.equal(planFor("2027-02-08").dayType, "Keto · training");
  assert.equal(planFor("2027-02-27").dayType, "Carbs · training");
  assert.equal(planFor("2027-03-31").dayType, "Carb load");
  assert.equal(planFor("2026-12-05").liftPlanned, false);
  assert.equal(planFor("2026-12-06").lift, "Push (4:15–5:15)");
});

test("scoring + streak + jar", () => {
  const p = planFor("2026-12-07");
  const full = { ...emptyLog("2026-12-07"), steps: 8000, acv: true, creatine: true, magnesium: true, omega3: true, zinc: true,
    protein: 185, kcal: 2350, net_carbs: 22, window_kept: true, sleep_h: 7.5, weight: 94, lift_done: true, run_km: 3 };
  const r = scoreDay(full, p);
  assert.equal(r.score, 7);
  assert.equal(r.green, true);
  assert.equal(r.basePoints, 80 + 5 + 25 + 20 + 20);
  const logs: DayLog[] = dateRange("2026-12-01", "2026-12-10").map((d) => ({ ...full, date: d }));
  logs[5] = emptyLog(logs[5].date); // one miss → freeze
  const g = computeGame({ today: "2026-12-12", logs, settings: DEFAULT_SETTINGS, strength: [], checkins: [], claims: [] });
  // Dec 11 (Fri long run 10 km) is a non-green day after the 10th → miss #1 that week (freeze already used) → reset
  assert.ok(g.jar.charges.some((c) => c.reason.startsWith("Missed long run")));
  assert.ok(g.freezesUsed.includes("2026-12-06"));
  assert.ok(levelFor(0).level === 1 && levelFor(10000).level === 11);
});

test("marathon prediction", () => {
  const l = { ...emptyLog("2026-12-04"), run_km: 21.1, run_seconds: 2 * 3600 + 45 * 60 };
  const p = predictMarathon([l])!;
  assert.ok(p.seconds > 5.6 * 3600 && p.seconds < 5.9 * 3600, String(p.seconds / 3600));
});

test("every day has an if-then cue; quotes collection is unique", async () => {
  const { fullPlan } = await import("../src/lib/plan.ts");
  const { ALL_QUOTES } = await import("../src/lib/quotes.ts");
  assert.ok(fullPlan().every((p) => p.cue.length > 10 && !p.cue.includes("undefined")));
  assert.equal(new Set(ALL_QUOTES.map((q) => q.text)).size, ALL_QUOTES.length);
});

test("jar in XP mode costs XP, in JD mode costs nothing", () => {
  const logs: DayLog[] = []; // nothing logged → missed long runs, meal prep, double misses
  const base = { today: "2026-12-20", logs, strength: [], checkins: [], claims: [] };
  const xp = computeGame({ ...base, settings: { ...DEFAULT_SETTINGS, jar_mode: "xp" } });
  const jd = computeGame({ ...base, settings: { ...DEFAULT_SETTINGS, jar_mode: "jd" } });
  assert.ok(xp.jar.xpFined > 0);
  assert.equal(jd.totalPoints - xp.totalPoints, xp.jar.xpFined);
  assert.ok(jd.jar.owed > 0);
});

test("green needs 5 of 7 with diet", () => {
  const p = planFor("2026-12-08"); // Tue: Arms
  const noDiet = { ...emptyLog("2026-12-08"), steps: 9000, acv: true, creatine: true, magnesium: true, omega3: true, zinc: true,
    protein: 190, window_kept: true, lift_done: true };
  const r1 = scoreDay(noDiet, p);
  assert.equal(r1.score, 6);
  assert.equal(r1.green, false);
  const r2 = scoreDay({ ...noDiet, kcal: 2300, net_carbs: 20, acv: false, steps: 100 }, p);
  assert.equal(r2.score, 5);
  assert.equal(r2.green, true);
});

test("keto eases in: under 50 g the first week (6–12 Dec), 30 g from Sun 13 Dec", () => {
  assert.equal(planFor("2026-12-06").carbCap, 50);
  assert.equal(planFor("2026-12-12").carbCap, 50);
  assert.equal(planFor("2026-12-12").macros.carbs, 50);
  assert.equal(planFor("2026-12-13").carbCap, 30);
  assert.equal(planFor("2026-12-13").macros.carbs, 30);
  assert.equal(planFor("2026-12-05").carbCap, null);
  const p = planFor("2026-12-08");
  const day = { date: "2026-12-08", steps: 7000, protein: 185, kcal: 2300, net_carbs: 45, window_kept: true, sleep_h: 7, weight: null, lift_done: true, run_km: null };
  assert.equal(scoreDay(day as never, p).habits.diet, true);
  assert.equal(scoreDay({ ...day, date: "2026-12-15", net_carbs: 45 } as never, planFor("2026-12-15")).habits.diet, false);
});

test("from 23 Dec keto is ≤ 50 g net (his ask), 13–22 Dec keep 30 so history isn't re-scored", () => {
  assert.equal(planFor("2026-12-22").carbCap, 30);
  assert.equal(planFor("2026-12-23").carbCap, 50);
  assert.equal(planFor("2027-02-20").carbCap, 50); // Ramadan keto too
  assert.equal(planFor("2027-02-27").carbCap, null); // carbs back
  const p = planFor("2026-12-23");
  assert.equal(p.macros.carbs, 50);
  assert.equal(p.macros.kcal, planFor("2026-12-22").macros.kcal);
  const day = { date: "2026-12-23", steps: 7000, protein: 185, kcal: 2300, net_carbs: 45, window_kept: true, sleep_h: 7, weight: null, lift_done: true, run_km: null };
  assert.equal(scoreDay(day as never, p).habits.diet, true);
});

test("long-run Fridays on keto get ≤ 80 g from 1 Jan (same calories), never before", () => {
  const fri = planFor("2027-01-01");
  assert.equal(fri.carbCap, 80);
  assert.match(fri.run, /fuel:/);
  const thu = planFor("2026-12-31");
  assert.equal(thu.carbCap, 50);
  assert.equal(planFor("2026-12-25").carbCap, 50); // last Friday stays as it was
  const kcal = (p: { macros: { carbs: number; fat: number; protein: number } }) => p.macros.carbs * 4 + p.macros.fat * 9 + p.macros.protein * 4;
  assert.ok(Math.abs(kcal(fri) - kcal(planFor("2026-12-25"))) < 15);
  assert.match(planFor("2027-02-19").run, /iftar/); // a Ramadan Friday
  assert.equal(planFor("2027-03-05").carbCap ?? null, null); // carbs are back
});
