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

// ---- v2: the Apps Script tags events by title (work / lecture / commute / lift / run) inside Google

const T = (date: string, from: string, to: string, tag: string, sub?: string) => ({
  start: `${date}T${from}:00+03:00`,
  end: `${date}T${to}:00+03:00`,
  tag: tag as "work",
  sub,
});

test("real work hours from Nextwo blocks replace the 9-hour guess", () => {
  const busy = [T("2026-12-07", "08:00", "12:30", "work"), T("2026-12-07", "13:30", "15:00", "work")];
  const r = schedule({ now: "2026-12-05T03:00:00Z", busy, prefs });
  const pull = r.sessions.find((s) => s.date === "2026-12-07" && s.kind === "lift")!;
  assert.equal(at(pull), "15:15"); // straight from work to the gym, not into the 12:30 gap
  assert.ok(!r.work.some((w) => w.date === "2026-12-07"), "no start-time suggestion when hours are real");
});

test("lectures in the calendar replace the Sun/Tue assumption", () => {
  // lecture moved to Monday; Sunday has none → Sunday evening is free, Monday lift must end by 17:30
  const busy = [T("2026-12-06", "08:00", "17:00", "work"), T("2026-12-07", "18:00", "21:00", "lecture"), T("2026-12-07", "07:00", "15:00", "work")];
  const r = schedule({ now: "2026-12-05T03:00:00Z", busy, prefs });
  const sun = r.sessions.find((s) => s.date === "2026-12-06" && s.kind === "lift")!;
  assert.equal(at(sun), "17:15");
  const mon = r.sessions.find((s) => s.date === "2026-12-07" && s.kind === "lift")!;
  assert.ok(mon.end.slice(11, 16) <= "17:30");
  // "Qafza preparation" is just busy (not tagged lecture) — it doesn't switch the assumption on
  const r2 = schedule({ now: "2026-12-05T03:00:00Z", busy: [T("2026-12-06", "12:00", "13:00", "busy")], prefs });
  assert.ok(r2.sessions.filter((s) => s.date === "2026-12-06" && s.kind === "lift").every((s) => s.end.slice(11, 16) <= "18:00"));
});

test("a lift that can't fit before the lecture says when to leave work", () => {
  const busy = [T("2026-12-06", "09:00", "18:00", "work"), T("2026-12-06", "18:30", "21:30", "lecture")];
  // free morning → it goes before work instead of being dropped
  const early = schedule({ now: "2026-12-05T03:00:00Z", busy, prefs });
  assert.equal(at(early.sessions.find((s) => s.date === "2026-12-06" && s.kind === "lift")!), "06:00");
  // busy morning → reported, with when to leave work
  const r = schedule({ now: "2026-12-05T03:00:00Z", busy: [...busy, T("2026-12-06", "06:00", "08:15", "busy")], prefs });
  const w = r.warnings.find((x) => x.includes("Push"))!;
  assert.ok(w, "push didn't fit");
  assert.match(w, /leave work by 16:30/);
});

test("his own Gym / Run blocks count as the session — no duplicates, mismatch noted", () => {
  const busy = [T("2026-12-06", "17:00", "18:00", "lift", "legs"), T("2026-12-11", "06:30", "08:00", "run")];
  const r = schedule({ now: "2026-12-05T03:00:00Z", busy, prefs });
  assert.ok(!r.sessions.some((s) => s.date === "2026-12-06" && s.kind === "lift"));
  assert.ok(!r.sessions.some((s) => s.date === "2026-12-11" && s.kind === "run"));
  assert.equal(r.yours.length, 2);
  assert.ok(r.warnings.some((x) => /says legs, the plan says Push/.test(x)));
});

test("a commute block in the calendar is used instead of the assumed one; the run home replaces it", () => {
  const busy = [
    T("2026-12-09", "08:15", "09:00", "commute"),
    T("2026-12-09", "09:00", "17:00", "work"),
    T("2026-12-09", "17:00", "17:45", "commute"),
  ];
  const r = schedule({ now: "2026-12-05T03:00:00Z", busy, prefs });
  const wed = r.sessions.find((s) => s.date === "2026-12-09" && s.kind === "run")!;
  assert.equal(at(wed), "17:00");
});

test("Wednesday: run home first, arms after it", () => {
  const r = schedule({ now: "2026-12-05T03:00:00Z", busy: [], prefs });
  const wed = r.sessions.filter((s) => s.date === "2026-12-09");
  const run = wed.find((s) => s.kind === "run")!, lift = wed.find((s) => s.kind === "lift")!;
  assert.ok(run && lift, "both placed");
  assert.match(lift.title, /Arms/);
  assert.ok(lift.start >= run.end, "arms after the run home");
  assert.ok(!r.sessions.some((s) => s.date === "2026-12-08" && s.kind === "lift"), "Tuesday is lecture night");
});
