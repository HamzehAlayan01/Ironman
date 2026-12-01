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
  const full = { ...emptyLog("2026-12-07"), steps: 8000, acv: true, creatine: true, magnesium: true, electrolytes: true,
    protein: 185, kcal: 2350, net_carbs: 22, window_kept: true, sleep_h: 7.5, weight: 94, lift_done: true, run_km: 3 };
  const r = scoreDay(full, p);
  assert.equal(r.score, 9);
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
