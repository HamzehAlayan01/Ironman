import { test } from "node:test";
import assert from "node:assert/strict";
import { expected, isQuarterWeek, isSource, lastScores, MY_LIST, pace, progress, quarterOf, upcoming, weekOf, yearDay, yearFrac, type Goal, type Milestone } from "../src/lib/y27.ts";

const goal = (extra: Partial<Goal> = {}): Goal => ({
  id: "g", title: "A goal", area: "body", why: null, avoid: null, due: "2027-12-31", status: "active", source: null,
  target: null, value: 0, unit: null, sort: 0, created: "2026-12-22", done_on: null, tier: null, side: false, ...extra,
});
const ms = (id: string, done_on: string | null, due: string | null = null, goal_id = "g"): Milestone => ({ id, goal_id, title: id, due, done_on, sort: 0 });

test("the year counts down before it starts, then counts days", () => {
  assert.deepEqual(yearDay("2026-12-22"), { phase: "before", day: 0, left: 10, frac: 0 });
  assert.equal(yearDay("2027-01-01").day, 1);
  assert.equal(yearDay("2027-12-31").day, 365);
  assert.equal(yearDay("2028-01-02").phase, "after");
  assert.equal(yearFrac("2027-01-01"), 0);
  assert.equal(yearFrac("2027-12-31"), 1);
});

test("progress: done > another room > counter > milestones > last score > nothing", () => {
  assert.equal(progress(goal({ status: "done" }), [], null, null), 1);
  assert.equal(progress(goal(), [], { value: 21, target: 42.2, label: "", done: false }, null), 21 / 42.2);
  assert.equal(progress(goal(), [], { value: 3, target: 2, label: "", done: false }, null), 1);
  assert.equal(progress(goal({ target: 52, value: 13 }), [], null, null), 0.25);
  assert.equal(progress(goal(), [ms("a", "2027-01-03"), ms("b", null), ms("c", null), ms("x", "2027-01-01", null, "other")], null, 4), 1 / 3);
  assert.equal(progress(goal(), [], null, 7), 0.7);
  assert.equal(progress(goal(), [], null, null), null);
});

test("expected pace runs from the year's start (or when the goal was set) to its due date", () => {
  assert.equal(expected(goal({ due: "2027-04-02" }), "2026-12-30"), 0);
  assert.equal(expected(goal({ due: "2027-01-11" }), "2027-01-06"), 0.5);
  assert.equal(expected(goal({ created: "2027-03-01", due: "2027-03-11" }), "2027-03-06"), 0.5);
  assert.equal(expected(goal({ due: "2027-02-01" }), "2027-05-01"), 1);
});

test("pace words are kind, and nothing is behind before the year starts", () => {
  const g = goal({ due: "2027-12-31" });
  assert.equal(pace(g, 0, "2026-12-22"), "early");
  assert.equal(pace(g, 0.1, "2026-12-22"), "ahead");
  assert.equal(pace(g, 0.5, "2027-07-02"), "on");
  assert.equal(pace(g, 0.2, "2027-07-02"), "nudge");
  assert.equal(pace(g, 0.8, "2027-07-02"), "ahead");
  assert.equal(pace(g, null, "2027-07-02"), "unmeasured");
  assert.equal(pace(goal({ status: "dropped" }), 0.9, "2027-07-02"), "dropped");
  assert.equal(pace(g, 1, "2027-02-02"), "done");
});

test("upcoming milestones: soonest first, undated last, done and dropped goals left out", () => {
  const goals = [goal(), goal({ id: "d", status: "dropped" })];
  const list = upcoming([ms("late", null, "2027-05-01"), ms("soon", null, "2027-02-01"), ms("none", null), ms("did", "2027-01-02", "2027-01-05"), ms("gone", null, "2027-01-02", "d")], goals, "2027-03-01");
  assert.deepEqual(list.map((m) => m.id), ["soon", "late", "none"]);
  assert.equal(list[0].overdue, true);
  assert.equal(list[1].days, 61);
});

test("weeks run Saturday to Friday; quarter reviews are the last Saturday of each quarter", () => {
  assert.equal(weekOf("2027-03-27"), "2027-03-27"); // Sat
  assert.equal(weekOf("2027-04-02"), "2027-03-27"); // Fri, race day
  assert.equal(weekOf("2027-03-28"), "2027-03-27"); // Sun
  assert.equal(isQuarterWeek("2027-06-26"), true);
  assert.equal(isQuarterWeek("2027-06-19"), false);
  assert.equal(quarterOf("2027-04-01"), 2);
  assert.equal(quarterOf("2026-12-31"), 0);
});

test("latest score wins per goal", () => {
  const s = lastScores([
    { week: "2027-06-26", answers: { proud: "", quiet: "", win: "", drop: "" }, scores: { a: 8 } },
    { week: "2027-03-27", answers: { proud: "", quiet: "", win: "", drop: "" }, scores: { a: 5, b: 6 } },
  ]);
  assert.equal(s.get("a"), 8);
  assert.equal(s.get("b"), 6);
});

test("sources are whitelisted; his list is valid", () => {
  assert.equal(isSource("42k.race"), true);
  assert.equal(isSource("money.jar:3f2a9c1e-5b7d-4e8a-9c21-7d4e5f6a8b90"), true);
  assert.equal(isSource("money.jar:'; drop table"), false);
  assert.equal(isSource("42k.secret"), false);
  for (const s of MY_LIST) {
    assert.ok(s.title.length > 0 && s.title.length <= 120);
    if (s.source) assert.ok(isSource(s.source), s.source);
    for (const [, d] of s.milestones ?? []) if (d) assert.ok(d >= "2027-01-01" && d <= "2027-12-31", d);
  }
});

test("priority: a first guess from the title until he picks", async () => {
  const { guessTier, tierOf } = await import("../src/lib/y27.ts");
  assert.equal(guessTier("Run the marathon", "body"), 1);
  assert.equal(guessTier("Driving licence", "money"), 1);
  assert.equal(guessTier("Get a car", "money"), 1);
  assert.equal(guessTier("Road bike", "money"), 3);
  assert.equal(guessTier("Travel: Hungary or anywhere", "travel"), 3);
  assert.equal(guessTier("Read more", "mind"), 2);
  assert.equal(guessTier("Meditation in my routine", "inner"), 2);
  assert.equal(tierOf({ tier: 3, title: "Run the marathon", area: "body" }), 3);
});

test("side quests: stage from what's been done, never a pace; the ready-made list is sound", async () => {
  const { questStage, byStage, QUESTS, hasQuest } = await import("../src/lib/y27.ts");
  const q = { id: "q", status: "active" as const, value: 0 };
  assert.equal(questStage(q, []), "idea");
  assert.equal(questStage(q, [{ goal_id: "q", done_on: null }]), "idea");
  assert.equal(questStage(q, [{ goal_id: "q", done_on: "2027-01-05" }]), "on");
  assert.equal(questStage(q, [{ goal_id: "other", done_on: "2027-01-05" }]), "idea");
  assert.equal(questStage({ ...q, value: 1 }, []), "on");
  assert.equal(questStage({ ...q, status: "done" }, []), "done");
  assert.equal(questStage({ ...q, status: "dropped" }, []), "dropped");
  const sorted = [
    { stage: "done" as const, sort: 1 },
    { stage: "idea" as const, sort: 2 },
    { stage: "on" as const, sort: 3 },
    { stage: "idea" as const, sort: 1 },
  ].sort(byStage);
  assert.deepEqual(sorted.map((x) => `${x.stage}${x.sort}`), ["on3", "idea1", "idea2", "done1"]);
  const keys = new Set<string>();
  for (const s of QUESTS) {
    assert.ok(!keys.has(s.key), s.key);
    keys.add(s.key);
    assert.ok(s.title.length <= 120 && s.pitch.length > 0);
    for (const [t, d] of s.milestones ?? []) {
      assert.ok(t.length <= 120, t);
      if (d) assert.ok(d >= "2027-01-01" && d <= "2027-12-31", d);
    }
  }
  assert.ok(hasQuest(QUESTS[0], [{ title: " redecorate my room " }]));
  assert.ok(!hasQuest(QUESTS[0], [{ title: "Learn to swim" }]));
});
