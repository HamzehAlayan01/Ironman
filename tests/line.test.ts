import { test } from "node:test";
import assert from "node:assert/strict";
import { lineStats } from "../src/lib/line.ts";

test("before the start nothing counts", () => {
  const s = lineStats([], "2026-12-31");
  assert.equal(s.started, false);
  assert.equal(s.daysIn, 0);
});

test("the first day is open, then days count up to yesterday", () => {
  assert.equal(lineStats([], "2027-01-01").daysIn, 0);
  const s = lineStats([], "2027-01-11");
  assert.deepEqual([s.daysIn, s.clean, s.current, s.longest], [10, 10, 10, 10]);
});

test("a slip restarts the run, not the year", () => {
  const s = lineStats(["2027-01-05"], "2027-01-11");
  assert.equal(s.daysIn, 10);
  assert.equal(s.clean, 9);
  assert.equal(s.current, 5); // 6..10 Jan
  assert.equal(s.longest, 5);
  const t = lineStats(["2027-01-08"], "2027-01-11");
  assert.equal(t.current, 2);
  assert.equal(t.longest, 7);
});

test("a slip today zeroes the current run but isn't counted yet", () => {
  const s = lineStats(["2027-01-11"], "2027-01-11");
  assert.equal(s.current, 0);
  assert.equal(s.clean, 10);
  assert.equal(s.slippedToday, true);
});

test("duplicates and slips before the start are ignored", () => {
  const s = lineStats(["2026-12-20", "2027-01-03", "2027-01-03"], "2027-01-06");
  assert.equal(s.clean, 4);
  assert.deepEqual(s.slips, ["2027-01-03"]);
});
