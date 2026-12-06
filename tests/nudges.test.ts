import { test } from "node:test";
import assert from "node:assert/strict";
import { nudgesFor, type NudgeFacts } from "../src/lib/nudges.ts";
import { planFor } from "../src/lib/plan.ts";
import { addDays } from "../src/lib/dates.ts";

const facts = (d: string, minutes: number, extra: Partial<NudgeFacts> = {}): NudgeFacts => ({
  minutes, today: planFor(d), tomorrow: planFor(addDays(d, 1)), logged: false, score: 0, green: false, missing: [],
  ranToday: false, weekPrepped: false, reviewWaiting: false, raceDone: false, ...extra,
});
const kinds = (f: NudgeFacts) => nudgesFor(f).map((n) => n.kind);

test("9 PM: unlogged or not green → nudge; green → quiet", () => {
  assert.deepEqual(kinds(facts("2026-12-08", 20 * 60)), []);
  assert.deepEqual(kinds(facts("2026-12-08", 21 * 60 + 5)), ["log"]);
  assert.match(nudgesFor(facts("2026-12-08", 21 * 60, { logged: true, score: 3, missing: ["steps"] }))[0].title, /3\/7/);
  assert.deepEqual(kinds(facts("2026-12-08", 21 * 60, { logged: true, green: true })), []);
});

test("Thursday night before a long run, Wednesday morning run home, Saturday prep", () => {
  assert.ok(kinds(facts("2026-12-10", 20 * 60 + 30)).includes("long_run")); // Thu → Fri long run
  assert.ok(kinds(facts("2026-12-09", 7 * 60)).includes("pack")); // Wed
  assert.deepEqual(kinds(facts("2026-12-09", 7 * 60, { ranToday: true })), []);
  assert.deepEqual(kinds(facts("2026-12-12", 11 * 60)), ["prep"]); // Sat
  assert.deepEqual(kinds(facts("2026-12-12", 11 * 60, { weekPrepped: true })), []);
  assert.match(nudgesFor(facts("2026-12-12", 11 * 60, { weekPrepped: true, reviewWaiting: true }))[0].title, /check-in/);
});
