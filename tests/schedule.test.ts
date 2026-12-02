import { test } from "node:test";
import assert from "node:assert/strict";
import { iftarMin, schedule } from "../src/lib/schedule.ts";

const prefs = { workStart: 540, commute: 45, goalPaceS: 450 };
const at = (s: { start: string }) => s.start.slice(11, 16);
const overlaps = (a: { start: string; end: string }, b: { start: string; end: string }) => a.start < b.end && b.start < a.end;

test("a normal week fits around the calendar, the jobs and the Friday long run", () => {
  const busy = [{ start: "2026-12-07T18:00:00+03:00", end: "2026-12-07T20:00:00+03:00" }];
  const r = schedule({ now: "2026-12-05T03:00:00Z", busy, prefs });
  assert.equal(r.until, "2026-12-11");
  assert.deepEqual(r.warnings, []);
  for (const s of r.sessions) for (const b of busy) assert.ok(!overlaps(s, b), `${s.title} clashes with a calendar event`);
  // Sun/Tue lifts finish before the 6:30 lecture
  for (const s of r.sessions.filter((x) => x.kind === "lift" && ["2026-12-06", "2026-12-08"].includes(x.date)))
    assert.ok(s.end.slice(11, 16) <= "18:00", s.title);
  const fri = r.sessions.find((s) => s.date === "2026-12-11")!;
  assert.equal(at(fri), "07:00");
  assert.ok(r.sessions.some((s) => s.kind === "meal_prep" && s.date === "2026-12-05"));
  assert.ok(r.work.some((w) => w.date === "2026-12-06"), "Sunday suggests an earlier start");
});

test("nothing in the past, nothing already done", () => {
  const r = schedule({ now: "2026-12-08T11:30:00Z", busy: [], prefs, done: { "2026-12-08": { lift: true } } });
  assert.ok(r.sessions.every((s) => s.start >= "2026-12-08T14:45"));
  assert.ok(!r.sessions.some((s) => s.date === "2026-12-08"));
});

test("Ramadan: lifts after iftar, Monday run before it, Wednesday run home ends at iftar", () => {
  const r = schedule({ now: "2027-02-13T03:00:00Z", busy: [], prefs });
  const ift = iftarMin("2027-02-15");
  const min = (s: string) => Number(s.slice(11, 13)) * 60 + Number(s.slice(14, 16));
  for (const s of r.sessions.filter((x) => x.kind === "lift")) assert.ok(min(s.start) >= ift + 60, s.title);
  const mon = r.sessions.find((s) => s.date === "2027-02-15" && s.kind === "run")!;
  assert.ok(min(mon.end) <= ift);
  const wed = r.sessions.find((s) => s.date === "2027-02-17" && s.kind === "run")!;
  assert.ok(Math.abs(min(wed.end) - iftarMin("2027-02-17")) <= 10);
});

test("a packed day is reported, not silently dropped", () => {
  const busy = [{ start: "2026-12-06T05:00:00+03:00", end: "2026-12-06T23:59:00+03:00" }];
  const r = schedule({ now: "2026-12-05T03:00:00Z", busy, prefs });
  assert.ok(r.warnings.some((w) => w.includes("Push")));
});
