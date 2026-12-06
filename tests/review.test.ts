import { test } from "node:test";
import assert from "node:assert/strict";
import { reviewDate, weeklyReview } from "../src/lib/review.ts";
import { kcalDeltaFor, planWith, withKcal, planFor } from "../src/lib/plan.ts";
import { addDays, dateRange } from "../src/lib/dates.ts";

const all = { steps: true, protein: true, diet: true, window: true, acv: true, supplements: true, training: true };
const good = () => ({ logged: true, green: true, habits: { ...all } });
// weights: two weeks, losing `perWeek` kg a week
const weights = (sat: string, start: number, perWeek: number) =>
  dateRange(addDays(sat, -14), addDays(sat, -1)).map((d, i) => ({ date: d, weight: Math.round((start - (perWeek / 7) * i) * 10) / 10 }));

test("the review belongs to the latest Saturday, from 12 Dec", () => {
  assert.equal(reviewDate("2026-12-06"), null);
  assert.equal(reviewDate("2026-12-12"), "2026-12-12");
  assert.equal(reviewDate("2026-12-15"), "2026-12-12");
  assert.equal(reviewDate("2026-12-19"), "2026-12-19");
});

test("ate to plan but losing slowly → eat 150 less", () => {
  const sat = "2027-01-09";
  const r = weeklyReview(sat, weights(sat, 92, 0.2), good, [], 85)!;
  assert.equal(r.suggestion.kind, "kcal_down");
  assert.equal(r.suggestion.kcal, -150);
  assert.ok(r.rate! < r.needed!);
});

test("missed the diet → no calorie change, fix the eating first", () => {
  const sat = "2027-01-09";
  const r = weeklyReview(sat, weights(sat, 92, 0.1), (d) => ({ logged: true, green: false, habits: { ...all, diet: d.endsWith("3") || d.endsWith("4") } }), [], 85)!;
  assert.equal(r.suggestion.kind, "diet");
  assert.equal(r.suggestion.kcal, null);
});

test("on pace with a slipping habit → that habit is the focus", () => {
  const sat = "2027-01-09";
  const r = weeklyReview(sat, weights(sat, 92, 0.8), (d) => ({ logged: true, green: true, habits: { ...all, steps: d < "2027-01-06" } }), [], 85)!;
  assert.equal(r.slipped?.key, "steps");
  assert.equal(r.suggestion.kind, "focus");
});

test("no cuts in the first keto weeks, Ramadan or the taper", () => {
  for (const sat of ["2026-12-12", "2027-02-13", "2027-03-20"]) {
    const r = weeklyReview(sat, weights(sat, 92, 0.1), good, [], 85)!;
    assert.notEqual(r.suggestion.kind, "kcal_down", sat);
  }
});

test("a yes counts from the next day and never re-scores the past", () => {
  const steps = [{ date: "2027-01-09", answer: "yes" as const, kcal: -150 }];
  assert.equal(kcalDeltaFor("2027-01-09", steps), 0);
  assert.equal(kcalDeltaFor("2027-01-10", steps), -150);
  assert.equal(planWith("2027-01-12", steps).macros.kcal, planFor("2027-01-12").macros.kcal - 150);
  // rest days never under 2,000
  assert.equal(withKcal(planFor("2027-01-14"), -300).macros.kcal, 2000);
  assert.equal(kcalDeltaFor("2027-01-20", [...steps, { date: "2027-01-16", answer: "no" as const, kcal: null }]), -150);
});
