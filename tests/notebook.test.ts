import { test } from "node:test";
import assert from "node:assert/strict";
import { askOf, bookStats, byUse, dueTakeaways, filled, forLabels, guessMode, phaseOf, reviewTakeaway, SECTIONS, sectionsFor } from "../src/lib/notebook.ts";

test("every section has a question for each mode it's in, and ids are unique", () => {
  assert.equal(new Set(SECTIONS.map((s) => s.id)).size, SECTIONS.length);
  for (const s of SECTIONS) for (const m of s.modes) assert.ok(askOf(s, m).length > 5, `${s.id}/${m}`);
  // story gets the cast and the story so far; ideas gets frameworks — never the other way round
  assert.ok(sectionsFor("story").some((s) => s.id === "sofar"));
  assert.ok(!sectionsFor("ideas").some((s) => s.id === "cast"));
  assert.ok(sectionsFor("ideas", "while").some((s) => s.id === "frameworks"));
  for (const m of ["ideas", "story", "life"] as const) for (const p of ["before", "while", "after"] as const) assert.ok(sectionsFor(m, p).length > 0, `${m}/${p}`);
});

test("phase follows the book's status; filled counts sections + the two book fields", () => {
  assert.equal(phaseOf("queue"), "before");
  assert.equal(phaseOf(null), "before");
  assert.equal(phaseOf("reading"), "while");
  assert.equal(phaseOf("done"), "after");
  const f = filled("ideas", { why: "x", three: " " }, { takeaway: "y", change: null });
  assert.equal(f.done, 2);
  assert.equal(f.total, sectionsFor("ideas").length + 2);
});

test("a guess at the mode, only until he picks", () => {
  assert.equal(guessMode("$100M Leads", "Alex Hormozi"), "ideas");
  assert.equal(guessMode("The Count of Monte Cristo", "Alexandre Dumas"), "story");
  assert.equal(guessMode("Steve Jobs: a biography", "Walter Isaacson"), "life");
});

test("takeaway review: used stretches, not yet comes back in 3 days, habit retires it", () => {
  const used = reviewTakeaway({ interval: 1, status: "idea" }, "used", "2027-01-10");
  assert.deepEqual(used, { status: "trying", interval: 3, next_review: "2027-01-13" });
  const again = reviewTakeaway({ interval: 3, status: "trying" }, "used", "2027-01-13");
  assert.equal(again.interval, 8);
  assert.equal(reviewTakeaway({ interval: 8, status: "trying" }, "notyet", "2027-01-21").next_review, "2027-01-24");
  assert.equal(reviewTakeaway({ interval: 8, status: "trying" }, "habit", "2027-01-21").status, "habit");
  assert.equal(reviewTakeaway({ interval: 100, status: "trying" }, "used", "2027-01-21").interval, 180);
});

test("due takeaways, 'for' labels and grouping", () => {
  const ts = [
    { status: "idea" as const, next_review: "2027-01-01", use_for: "Tal3at" },
    { status: "trying" as const, next_review: "2027-01-05", use_for: "tal3at" },
    { status: "habit" as const, next_review: "2026-01-01", use_for: "my product" },
    { status: "idea" as const, next_review: "2027-02-01", use_for: null },
    { status: "dropped" as const, next_review: "2026-01-01", use_for: "x" },
  ];
  assert.equal(dueTakeaways(ts, "2027-01-05").length, 2);
  assert.deepEqual(forLabels(ts), ["Tal3at", "my product", "x"]);
  const g = byUse(ts);
  assert.equal(g[0][0], "Tal3at");
  assert.equal(g[0][1].length, 2);
  assert.equal(g.at(-1)![0], "anything");
  assert.ok(!g.some(([k]) => k === "x"));
});

test("book stats: %, pace and when it lands", () => {
  const s = bookStats({ pages: 300, current: 100, started: "2027-01-01", finished: null, status: "reading" }, [
    { date: "2027-01-01", pages: 60, minutes: 0 },
    { date: "2027-01-03", pages: 40, minutes: 0 },
  ], "2027-01-05", false);
  assert.equal(s.pct, 33);
  assert.equal(s.readingDays, 2);
  assert.equal(s.daysIn, 5);
  assert.equal(s.perDay, 20);
  assert.equal(s.eta, "2027-01-15");
  assert.equal(bookStats({ pages: 300, current: 0, started: null, finished: null, status: "queue" }, [], "2027-01-05", false).eta, null);
});
