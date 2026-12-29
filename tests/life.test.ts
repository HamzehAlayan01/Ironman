import { test } from "node:test";
import assert from "node:assert/strict";
import { checks, COACH, diffWords, filterEntries, gapBefore, gaps, nextQuestion, promptsFor, PROMPTS, reminderIcs, resurfaceOne, shownPeople, strip, themes, weekOf, type Entry } from "../src/lib/life.ts";

const entry = (date: string, extra: Partial<Entry> = {}): Entry => ({
  id: date, kind: "day", happened: null, date, title: null, body: null, time: null, place: null, people: [], people_private: false, emotions: [], senses: null, tags: [],
  status: "none", retell: null, coach: {}, beats: {}, story: null, spoken: null, updated_at: `${date}T10:00:00Z`, ...extra,
});

test("prompts: one steady per day, the rest one tap away", () => {
  assert.equal(promptsFor("2027-01-05").length, PROMPTS.length);
  assert.deepEqual(promptsFor("2027-01-05"), promptsFor("2027-01-05"));
  assert.notEqual(promptsFor("2027-01-05")[0], promptsFor("2027-01-06")[0]);
});

test("the coach asks the next unanswered question and points at gaps without filling them", () => {
  assert.equal(nextQuestion({}), 0);
  assert.equal(nextQuestion({ want: "to look calm", obstacle: " " }), 1);
  assert.equal(nextQuestion(Object.fromEntries(COACH.map((q) => [q.key, "x"]))), null);
  const g = gaps({ body: "I froze when she asked.", place: null, time: null, people: [], coach: {} });
  assert.equal(g.length, 4);
  assert.equal(gaps({ body: "At the office in the morning", place: null, time: null, people: [], coach: { want: "a", turn: "b" } }).length, 0);
});

test("draft checks: words, speaking time, 'and then', long opening", () => {
  const c = checks("I walked in and then I sat down and then nothing. The end.");
  assert.equal(c.andThen, 2);
  assert.equal(c.words, 13);
  assert.equal(checks(Array(280).fill("word").join(" ")).minutes, 2);
  assert.equal(checks(`${Array(40).fill("long").join(" ")}. Short.`).longOpening, true);
  assert.equal(checks(null).words, 0);
});

test("diff marks kept, added and removed words", () => {
  const d = diffWords("I was late again", "I was early again");
  assert.deepEqual(d.map((x) => `${x.t}:${x.w}`), ["same:I", "same:was", "del:late", "add:early", "same:again"]);
});

test("gentle consistency: the strip, the gap, weeks Sat → Fri", () => {
  const s = strip(new Set(["2027-01-10"]), "2027-01-10", 3);
  assert.deepEqual(s.map((x) => x.has), [false, false, true]);
  assert.equal(gapBefore(["2027-01-01", "2027-01-05"], "2027-01-10"), 5);
  assert.equal(gapBefore([], "2027-01-10"), null);
  const w = weekOf("2027-01-12"); // Tue
  assert.equal(w.start, "2027-01-09"); // Sat
  assert.equal(w.end, "2027-01-15");
});

test("resurface: an older moment, steady for the day", () => {
  const es = [entry("2026-12-10"), entry("2026-12-12"), entry("2027-01-09")];
  const a = resurfaceOne(es, "2027-01-10");
  assert.ok(a && a.date < "2027-01-01");
  assert.deepEqual(resurfaceOne(es, "2027-01-10"), a);
  assert.equal(resurfaceOne([entry("2027-01-09")], "2027-01-10"), null);
});

test("library: filters, private names, themes need two mentions", () => {
  const es = [
    entry("2027-01-01", { tags: ["work"], people: ["Sami"], status: "seed", body: "the lift broke" }),
    entry("2027-01-02", { tags: ["work", "family"], people: ["Sami"], people_private: true, status: "ready" }),
    entry("2027-01-03", { tags: ["run"], emotions: ["proud"] }),
  ];
  assert.equal(filterEntries(es, { status: "stories" }).length, 2);
  assert.equal(filterEntries(es, { tag: "WORK" }).length, 2);
  assert.equal(filterEntries(es, { q: "lift" }).length, 1);
  assert.equal(filterEntries(es, { q: "sami" }).length, 1); // the private one isn't found by name
  assert.equal(filterEntries(es, { from: "2027-01-02" }).length, 2);
  assert.deepEqual(shownPeople(es[1]), ["S."]);
  const t = themes(es);
  assert.deepEqual(t.tags, [["work", 2]]);
  assert.deepEqual(t.emotions, []);
});

test("reminder: a daily calendar event at his time", () => {
  const ics = reminderIcs("21:30", "2027-01-01");
  assert.match(ics, /DTSTART;TZID=Asia\/Amman:20270101T213000/);
  assert.match(ics, /RRULE:FREQ=DAILY/);
  assert.match(reminderIcs("23:58", "2027-01-01"), /DTEND;TZID=Asia\/Amman:20270101T000300/);
});

test("storyworthy: every coach question and beat points at a real tool; weak openings are flagged, good ones aren't", async () => {
  const { TOOL_IDS, weakOpening, flbwFor, FLBW_SUBJECTS } = await import("../src/lib/storyworthy.ts");
  const { BEATS } = await import("../src/lib/life.ts");
  for (const x of [...COACH, ...BEATS]) assert.ok(TOOL_IDS.includes(x.tool), x.tool);
  assert.equal(new Set(TOOL_IDS).size, TOOL_IDS.length);
  assert.match(weakOpening("So, this one time I was late.") ?? "", /so/);
  assert.match(weakOpening("This is a story about my grandfather.") ?? "", /announcing/);
  assert.match(weakOpening("It was a rainy Tuesday. I was late.") ?? "", /weather/);
  assert.match(weakOpening("Have you ever lost a key?") ?? "", /question/);
  assert.equal(weakOpening("I'm standing at the bus stop with a cello case and no umbrella."), null);
  assert.equal(weakOpening(""), null);
  assert.equal(flbwFor("2027-01-05").length, FLBW_SUBJECTS.length);
});

test("stories from any time: never fill a day, filter by kind, 'when it happened' answers the when-gap", async () => {
  const { daysOnly } = await import("../src/lib/life.ts");
  const es = [entry("2027-01-01"), entry("2027-01-01", { id: "m1", kind: "memory", happened: "summer 2009", body: "the bike with no brakes" })];
  assert.deepEqual(daysOnly(es).map((e) => e.id), ["2027-01-01"]);
  assert.equal(filterEntries(es, { kind: "memory" }).length, 1);
  assert.equal(filterEntries(es, { q: "2009" }).length, 1);
  const g = gaps({ ...es[1], coach: {} });
  assert.ok(!g.some((x) => x.startsWith("When was it")));
});
