import { test } from "node:test";
import assert from "node:assert/strict";
import { measuredDone, periodOf, resolve, tally, weekStart, type Auto, type Row, type Tick } from "../src/lib/todos.ts";

const A = (key: string, extra: Partial<Auto> = {}): Auto => ({ key, room: "42k", title: key, value: 0, target: null, done: false, ...extra });
const R = (id: string, extra: Partial<Row> = {}): Row => ({ id, scope: "week", key: null, period: null, title: null, target: null, hidden: false, sort: 0, ...extra });

test("weeks run Sat → Fri", () => {
  assert.equal(weekStart("2027-01-02"), "2027-01-02"); // Sat
  assert.equal(weekStart("2027-01-08"), "2027-01-02"); // Fri
  assert.equal(weekStart("2027-01-09"), "2027-01-09");
  assert.equal(periodOf("day", "2027-01-05"), "2027-01-05");
  assert.equal(periodOf("week", "2027-01-05"), "2027-01-02");
});

test("done by the numbers: counts, checks, limits", () => {
  assert.equal(measuredDone({ value: 3, target: 3, done: false }, false), true);
  assert.equal(measuredDone({ value: 2, target: 3, done: false }, false), false);
  assert.equal(measuredDone({ value: 0, target: null, done: true }, false), true);
  assert.equal(measuredDone({ value: 20, target: 50, limit: true, done: false }, false), false);
  assert.equal(measuredDone({ value: 20, target: 50, limit: true, done: false }, true), true);
  assert.equal(measuredDone({ value: 60, target: 50, limit: true, done: false }, true), false);
});

test("standing edits rename and retarget; auto items follow their room, never a home-only tick", () => {
  const auto = [A("42k.steps", { value: 4, target: 7 }), A("read.pages", { room: "read", value: 100, target: 210 })];
  const rows = [R("1", { key: "42k.steps", title: "walk", target: 4 })];
  const ticks: Tick[] = [{ scope: "week", period: "2027-01-02", item: "read.pages", done: true }];
  const { items } = resolve("week", "2027-01-02", auto, rows, ticks);
  assert.equal(items[0].title, "walk");
  assert.equal(items[0].target, 4);
  assert.equal(items[0].done, true);
  assert.equal(items[0].renamed, true);
  assert.equal(items[1].done, false); // an old home tick is ignored: the room says 100 of 210
  assert.equal(items[1].manual, false);
});

test("removed always, or only this period", () => {
  const auto = [A("a"), A("b"), A("c")];
  const rows = [R("1", { key: "a", hidden: true }), R("2", { key: "b", hidden: true, period: "2027-01-02" })];
  const now = resolve("week", "2027-01-02", auto, rows, []);
  assert.deepEqual(now.items.map((i) => i.id), ["c"]);
  assert.deepEqual(now.hidden.map((h) => [h.id, h.always]), [["a", true], ["b", false]]);
  const next = resolve("week", "2027-01-09", auto, rows, []);
  assert.deepEqual(next.items.map((i) => i.id), ["b", "c"]);
});

test("his own items: repeating ones every time, one-offs only in their period", () => {
  const rows = [R("x", { title: "call grandma" }), R("y", { title: "book the theory test", period: "2027-01-02" }), R("z", { scope: "day", title: "not this list" })];
  const ticks: Tick[] = [{ scope: "week", period: "2027-01-02", item: "own:x", done: true }];
  const a = resolve("week", "2027-01-02", [], rows, ticks);
  assert.deepEqual(a.items.map((i) => [i.id, i.done, i.once]), [["own:x", true, false], ["own:y", false, true]]);
  const b = resolve("week", "2027-01-09", [], rows, ticks);
  assert.deepEqual(b.items.map((i) => [i.id, i.done]), [["own:x", false]]);
  assert.deepEqual(tally(a.items), { done: 1, total: 2, frac: 0.5 });
});
