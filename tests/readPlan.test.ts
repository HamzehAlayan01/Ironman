import { test } from "node:test";
import assert from "node:assert/strict";
import type { Book, Session } from "../src/lib/read.ts";
import { byMonth, carried, fair, gearOf, linkFor, milestones, monthOf, MY_2027, norm, owlMood, planTarget, progress, weeklyPages, windowOf, type PlanItem } from "../src/lib/readPlan.ts";

const plan: PlanItem[] = MY_2027.map((s, i) => ({ ...s, id: `p${i}`, year: 2027, book_id: null }));
const book = (title: string, extra: Partial<Book> = {}): Book => ({
  id: `b-${title}`, title, author: null, pages: 300, cover: null, isbn: null, kind: "week", status: "done",
  current: 300, started: null, target: null, finished: "2027-01-10", takeaway: null, change: null, sort: 0, ...extra,
});

test("his list: 12 long + 24 short = 36, one long and two short a month, 9 bonus", () => {
  const main = plan.filter((p) => p.slot !== "bonus");
  assert.equal(main.length, 36);
  assert.equal(plan.filter((p) => p.slot === "long").length, 12);
  assert.equal(plan.filter((p) => p.slot === "bonus").length, 9);
  for (let m = 1; m <= 12; m++) {
    assert.equal(main.filter((p) => p.month === m && p.slot === "long").length, 1, `long in ${m}`);
    assert.equal(main.filter((p) => p.month === m && p.slot === "short").length, 2, `short in ${m}`);
  }
  assert.equal(new Set(plan.map((p) => norm(p.title))).size, plan.length, "no duplicate titles");
});

test("titles match loosely: case, articles and punctuation don't matter", () => {
  assert.equal(norm("The Brothers Karamazov"), norm("brothers karamazov"));
  assert.equal(norm("One Flew Over the Cuckoo's Nest"), norm("one flew over cuckoo s nest"));
  const b = book("the count of monte cristo", { status: "reading" });
  assert.equal(linkFor({ book_id: null, title: "The Count of Monte Cristo" }, [b])?.id, b.id);
  assert.equal(linkFor({ book_id: "nope", title: "Stoner" }, [b]), null);
});

test("windows: the long book gets the month, short books a half each", () => {
  const jan = plan.filter((p) => p.month === 1);
  assert.deepEqual(windowOf(jan[0]), { start: "2027-01-01", end: "2027-01-31" });
  assert.deepEqual(windowOf(jan[1]), { start: "2027-01-01", end: "2027-01-15" });
  assert.deepEqual(windowOf(jan[2]), { start: "2027-01-16", end: "2027-01-31" });
  assert.deepEqual(windowOf(plan.find((p) => p.month === 2 && p.sort === 1)!), { start: "2027-02-16", end: "2027-02-28" });
  assert.equal(windowOf(plan.find((p) => p.slot === "bonus")!), null);
  // started from the plan: its window's end, unless that's too close
  assert.equal(planTarget(jan[0], "2026-12-29"), "2027-01-31");
  assert.equal(planTarget(jan[1], "2027-01-14"), "2027-01-27");
});

test("progress: lamps = books done, pace against where the list expects you", () => {
  // mid-February: January's three are due, plus half of February's long book and February's first short book
  const books = [book("The Count of Monte Cristo", { pages: 1276, current: 1276 }), book("Red Rising"), book("White Nights")];
  const p = progress(plan, books, "2027-02-14");
  assert.equal(p.total, 36);
  assert.equal(p.done, 3);
  assert.equal(p.lamps, 3);
  assert.ok(p.expected > 4 && p.expected < 4.6, `expected ${p.expected}`);
  assert.equal(p.pace, "a little behind");
  assert.equal(progress(plan, books, "2027-01-20").pace, "ahead");
  assert.equal(progress(plan, [], "2026-12-29").expected, 0);
  assert.equal(progress(plan, [], "2026-12-29").pace, "on pace");
});

test("this month: long first, pages a day to the window's end; past windows carry over", () => {
  const books = [book("Red Rising", { status: "reading", pages: 382, current: 182 })];
  const m = monthOf(plan, books, "2027-01-11");
  assert.equal(m.name, "January");
  assert.equal(m.rows[0].item.slot, "long");
  assert.equal(m.rows[1].state, "reading");
  assert.equal(m.rows[1].perDay, 40); // 200 pages, 11th–15th = 5 days
  assert.equal(monthOf(plan, [], "2026-12-29").name, "January");
  assert.equal(carried(plan, books, "2027-02-01").length, 3);
});

test("milestones dress the owl: glasses at 1, the ribbon for all six Red Rising", () => {
  const rr = ["Red Rising", "Golden Son", "Morning Star", "Iron Gold", "Dark Age", "Light Bringer"].map((t) => book(t));
  const ms = milestones(plan, rr);
  assert.equal(ms.find((m) => m.id === "first")!.earned, true);
  assert.equal(ms.find((m) => m.id === "red")!.earned, true);
  assert.equal(ms.find((m) => m.id === "fyodor")!.need, 9);
  assert.equal(ms.find((m) => m.id === "half")!.earned, false);
  assert.deepEqual(gearOf(ms), ["glasses", "ribbon"]);
  assert.equal(byMonth(plan, rr).find((m) => m.month === 3)!.done, 1);
});

test("owl mood and weekly pages", () => {
  const s = (date: string, pages: number): Session => ({ id: date, book_id: "b", date, pages, minutes: 0 });
  assert.equal(owlMood([], [s("2027-01-10", 20)], "2027-01-10"), "happy");
  assert.equal(owlMood([], [s("2027-01-06", 20)], "2027-01-10"), "sleepy");
  assert.equal(owlMood([], [s("2027-01-09", 20)], "2027-01-10"), "calm");
  assert.equal(owlMood([book("X", { finished: "2027-01-10" })], [], "2027-01-10"), "proud");
  const w = weeklyPages([s("2027-01-09", 30), s("2027-01-15", 10), s("2027-01-16", 5)], "2027-01-16", 2);
  assert.deepEqual(w.map((x) => x.pages), [40, 5]); // Sat 9 – Fri 15, then Sat 16
});

test("book fair: every book finished earns one, bought ones come off", () => {
  assert.deepEqual(fair(7, 3), { earned: 7, bought: 3, left: 4 });
  assert.deepEqual(fair(2, 5), { earned: 2, bought: 5, left: 0 });
});

test("old stored finish dates are read through today's rules", async () => {
  const { effectiveTarget } = await import("../src/lib/readPlan.ts");
  const book = { id: "mc", title: "The Count of Monte Cristo", author: "Dumas", pages: 1240, cover: null, isbn: null, kind: "long" as const, status: "reading" as const, current: 0, started: "2026-12-30", target: "2027-01-02", finished: null, takeaway: null, change: null, sort: 0 };
  const item = { id: "p", year: 2027, month: 1, slot: "long" as const, title: "The Count of Monte Cristo", author: "Dumas", pages: 1240, book_id: "mc", sort: 0 };
  assert.equal(effectiveTarget(book, [item]), "2027-01-31");
  assert.equal(effectiveTarget(book, []), "2027-01-29"); // not on the list: at least a month for a long book
  assert.equal(effectiveTarget({ ...book, kind: "week", target: "2027-02-20" }, []), "2027-02-20"); // a later target he set stays
});
