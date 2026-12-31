import { test } from "node:test";
import assert from "node:assert/strict";
import { sitKinds, sitStats } from "../src/lib/sit.ts";

test("full sits, one storm day a week, short days past it", () => {
  // week Sat 2 – Fri 8 Jan 2027
  const k = sitKinds({ "2027-01-01": 30, "2027-01-02": 12, "2027-01-03": 10, "2027-01-04": 5, "2027-01-09": 10 });
  assert.equal(k.get("2027-01-01"), "full");
  assert.equal(k.get("2027-01-02"), "storm");
  assert.equal(k.get("2027-01-03"), "short"); // second short day in the same week
  assert.equal(k.get("2027-01-04"), "short");
  assert.equal(k.get("2027-01-09"), "storm"); // a new week, a new storm day
});

test("before the start nothing counts", () => {
  const s = sitStats({ "2026-12-31": 30 }, "2026-12-31");
  assert.equal(s.started, false);
  assert.equal(s.year, 0);
});

test("the run reads through yesterday until today is done", () => {
  const sits = { "2027-01-01": 30, "2027-01-02": 35, "2027-01-03": 30 };
  const open = sitStats(sits, "2027-01-04");
  assert.equal(open.current, 3);
  assert.equal(open.today, 0);
  const done = sitStats({ ...sits, "2027-01-04": 30 }, "2027-01-04");
  assert.equal(done.current, 4);
  assert.equal(done.longest, 4);
  assert.equal(done.year, 4);
  assert.equal(done.minutes, 125);
});

test("a missed day restarts the run, never the year", () => {
  const s = sitStats({ "2027-01-01": 30, "2027-01-02": 30, "2027-01-04": 30, "2027-01-05": 10 }, "2027-01-06");
  assert.equal(s.current, 2); // 4th + the 5th's storm day
  assert.equal(s.longest, 2);
  assert.equal(s.year, 4);
  assert.equal(s.daysIn, 6);
  assert.equal(s.week, 3); // week from Sat 2 Jan: 2nd, 4th, 5th
});
