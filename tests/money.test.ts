import { test } from "node:test";
import assert from "node:assert/strict";
import { casualWeek, cycleFor, extraSplit, monthly, transferPlan, paydaysBetween, planJars, split, weekFor, type Jar, type Line, type Move } from "../src/lib/money.ts";

const S = { payday: 27, weekly: 50, week_start: 0 };
let n = 0;
const mv = (date: string, kind: Move["kind"], amount: number, extra: Partial<Move> = {}): Move => ({ id: `m${n++}`, date, kind, amount, jar_id: null, line_id: null, note: null, ...extra });
const jar = (id: string, target: number, due: string | null, extra: Partial<Jar> = {}): Jar => ({ id, name: id, kind: "goal", target, due, reward: null, note: null, sort: 0, done_at: null, ...extra });

test("pay cycle runs 27th → 26th, across the year end", () => {
  assert.deepEqual(cycleFor("2026-12-03", 27), { start: "2026-11-27", end: "2026-12-26", next: "2026-12-27" });
  assert.deepEqual(cycleFor("2026-12-27", 27), { start: "2026-12-27", end: "2027-01-26", next: "2027-01-27" });
  assert.equal(paydaysBetween("2026-12-03", "2027-01-31", 27), 2); // 27 Dec, 27 Jan
  assert.equal(paydaysBetween("2026-12-27", "2027-01-26", 27), 0);
});

test("casual week starts on Sunday", () => {
  assert.deepEqual(weekFor("2026-12-03", 0), { start: "2026-11-29", end: "2026-12-05" }); // Thu → Sun 29 Nov
  assert.deepEqual(weekFor("2026-12-06", 0), { start: "2026-12-06", end: "2026-12-12" });
});

test("the weekly meter, the streak and last week's leftover", () => {
  const moves = [
    mv("2026-11-16", "casual", 30), // week of 15 Nov: 30 — under
    mv("2026-11-23", "casual", 20), mv("2026-11-26", "casual", 18), // week of 22 Nov: 38 — under
    mv("2026-11-30", "casual", 6), mv("2026-12-01", "casual", 4), // this week
  ];
  const w = casualWeek(moves, "2026-12-03", S);
  assert.equal(w.spent, 10);
  assert.equal(w.left, 40);
  assert.equal(w.streak, 2);
  assert.equal(w.last.left, 12);
  assert.equal(w.days.filter((d) => d.future).length, 2); // Fri, Sat
});

test("month: income − fixed − 50/week", () => {
  const lines: Line[] = [
    { id: "s", name: "Salary", grp: "income", amount: 900, every: 1, sort: 0 },
    { id: "f", name: "Food", grp: "food", amount: 250, every: 1, sort: 1 },
    { id: "p", name: "Supplements", grp: "fitness", amount: 30, every: 2, sort: 2 },
  ];
  const m = monthly(lines, S);
  assert.equal(m.fixed, 265);
  assert.equal(m.casual, 216.67);
  assert.equal(m.free, 418.33);
});

test("jars: on track vs short, expected extra income counts, done jars drop out", () => {
  const jars = [jar("shoes", 130, "2027-01-31"), jar("trip", 500, "2027-02-28"), jar("old", 50, "2026-11-30", { done_at: "2026-11-30" })];
  const moves = [mv("2026-12-01", "save", 40, { jar_id: "shoes" }), mv("2026-12-27", "income", 200)];
  const v = planJars(jars, moves, 150, "2026-12-03", S);
  const shoes = v.find((j) => j.id === "shoes")!;
  assert.equal(shoes.balance, 40);
  assert.equal(shoes.status, "on track"); // 40 + 150×2 + 200
  const trip = v.find((j) => j.id === "trip")!;
  assert.equal(trip.cumulative, 630);
  assert.equal(trip.availableBy, 40 + 150 * 3 + 200); // 690 ≥ 630
  assert.equal(trip.status, "on track");
  assert.equal(planJars(jars, moves, 100, "2026-12-03", S).find((j) => j.id === "trip")!.status, "short");
  assert.equal(v.find((j) => j.id === "old")!.status, "done");
});

test("splitting a payday keeps each jar on pace, extra goes to the soonest", () => {
  const jars = planJars([jar("a", 100, "2027-01-31"), jar("b", 300, "2027-03-31")], [], 150, "2026-12-03", S);
  const s = split(158, jars);
  const total = s.reduce((x, p) => x + p.amount, 0);
  assert.equal(Math.round(total), 158);
  assert.ok(s[0].jar.id === "a" && s[0].amount >= 50); // 100 over 2 paydays
  assert.ok(s.every((p) => p.amount <= p.jar.remaining));
});

test("casual weeks only count from the first casual spend (a jar deposit doesn't start them)", () => {
  const moves = [{ id: "s", date: "2026-12-03", kind: "save" as const, amount: 500, jar_id: "e", line_id: null, note: null }];
  const w = casualWeek(moves, "2026-12-07", S);
  assert.equal(w.last.counts, false);
  assert.equal(w.streak, 0);
});

test("extra income goes to the priority jar first, then the soonest", () => {
  const jars = [jar("shoes", 130, "2027-01-31"), jar("car", 2000, "2028-01-31", { priority: true })];
  const v = planJars(jars, [mv("2026-12-03", "save", 800, { jar_id: "car" })], 150, "2026-12-03", S);
  assert.deepEqual(extraSplit(285, v).map((x) => [x.jar.id, x.amount]), [["car", 285]]);
  assert.deepEqual(extraSplit(1300, v).map((x) => [x.jar.id, x.amount]), [["car", 1200], ["shoes", 100]]);
});

test("payday transfer: what the month frees up, soonest jars first, the rest to the priority jar", () => {
  const jars = [jar("shoes", 130, "2027-01-31"), jar("car", 2000, "2028-01-31", { priority: true }), jar("cello", 800, null)];
  const moves = [mv("2026-12-03", "save", 800, { jar_id: "car" })];
  // 3 Dec: the cycle began before the app → first transfer is 27 Dec
  const v = planJars(jars, moves, 160.5, "2026-12-03", S);
  const t = transferPlan(v, moves, 160.5, "2026-12-03", S, false);
  assert.equal(t.date, "2026-12-27");
  assert.equal(t.pending, false);
  assert.equal(t.total, 160); // the same whole number every month
  assert.equal(t.rows.find((x) => x.jar.id === "shoes")!.amount, 65); // 130 over 27 Dec + 27 Jan
  assert.equal(t.rows.find((x) => x.jar.id === "car")!.amount, 95); // its 86 share + 9 spare
  assert.equal(t.spare, 9);
  assert.equal(t.rows.some((x) => x.jar.id === "cello"), false);
  assert.equal(t.inSavings, 800);
  // more wanted than there is: soonest first, and it says how much short
  const tight = transferPlan(planJars(jars, moves, 100, "2026-12-03", S), moves, 100, "2026-12-03", S, false);
  assert.deepEqual(tight.rows.map((x) => [x.jar.id, x.amount]), [["shoes", 65], ["car", 35]]);
  assert.equal(tight.short, 51);
  // a jar that gets nothing this payday still has its own plan
  const later = [jar("shoes", 130, "2027-01-31"), jar("gym", 90, "2027-03-27")];
  const lt = transferPlan(planJars(later, [], 65, "2026-12-03", S), [], 65, "2026-12-03", S, false);
  assert.deepEqual(lt.plans.find((x) => x.id === "gym"), { id: "gym", paydays: 4, share: 23, gets: 0 });
  // on payday it's due until marked, then it points at the next one
  const pay = transferPlan(planJars(jars, moves, 160.5, "2026-12-27", S), moves, 160.5, "2026-12-27", S, true);
  assert.equal(pay.pending, true);
  assert.equal(pay.date, "2026-12-27");
  const after = [...moves, mv("2026-12-27", "save", 65, { jar_id: "shoes", note: "payday:2026-12-27" })];
  const done = transferPlan(planJars(jars, after, 160.5, "2026-12-28", S), after, 160.5, "2026-12-28", S, true);
  assert.equal(done.doneNow, true);
  assert.equal(done.date, "2027-01-27");
});
