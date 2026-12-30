import { test } from "node:test";
import assert from "node:assert/strict";
import type { Book } from "../src/lib/read.ts";
import { MY_2027, type PlanItem } from "../src/lib/readPlan.ts";
import { CLOTH, todayShelf, wholeShelf, yearShelf, yearStart } from "../src/lib/shelf.ts";
import { PICKED, READ_WORDS, wordFor, arabicDigits } from "../src/lib/readWords.ts";

const book = (title: string, extra: Partial<Book> = {}): Book => ({
  id: title.toLowerCase().replace(/\W+/g, "-"),
  title,
  author: null,
  pages: 300,
  cover: null,
  isbn: null,
  kind: "week",
  status: "queue",
  current: 0,
  started: null,
  target: null,
  finished: null,
  takeaway: null,
  change: null,
  sort: 0,
  ...extra,
});
const plan: PlanItem[] = MY_2027.map((s, i) => ({ id: `p${i}`, year: 2027, book_id: null, ...s }));

test("the year shelf is the 36 in reading order, unread ones as proofs", () => {
  const books = [book("The Count of Monte Cristo", { status: "reading", current: 400, pages: 1276, kind: "long" }), book("Red Rising", { status: "done", pages: 382, finished: "2026-12-20" })];
  const s = yearShelf(plan, books);
  assert.equal(s.length, 36);
  assert.equal(s[0].title, "The Count of Monte Cristo");
  assert.equal(s[1].title, "Red Rising");
  assert.equal(s[2].title, "White Nights");
  assert.equal(s[3].title, "Blood Meridian");
  assert.equal(s[0].state, "reading");
  assert.equal(s[1].state, "done");
  assert.equal(s[2].state, "proof");
  assert.deepEqual(s[0].slot, { month: 1, part: 0 });
  assert.deepEqual(s[2].slot, { month: 1, part: 2 });
  assert.equal(yearStart(s), 0);
  assert.ok(s.every((b) => b.cloth >= 0 && b.cloth < CLOTH.length));
});

test("today's shelf puts the month's long book in front, finished ones to its left, the list after", () => {
  const books = [
    book("Letters from a Stoic", { status: "done", finished: "2026-12-19" }),
    book("$100M Leads", { status: "reading", kind: "audio", pages: 440, current: 245 }),
    book("The Count of Monte Cristo", { id: "mc", status: "reading", current: 412, pages: 1276, kind: "long" }),
    book("Red Rising", { status: "reading", current: 120, pages: 382 }),
  ];
  const { shelf, start } = todayShelf({ books, plan, heroId: "mc", shares: new Map([["mc", 41]]), today: "2026-12-30" });
  assert.equal(shelf[start].title, "The Count of Monte Cristo");
  assert.equal(shelf[start].mark, 453);
  assert.equal(shelf[0].state, "done");
  assert.equal(shelf[start - 1].title, "$100M Leads");
  assert.equal(shelf[start + 1].title, "Red Rising");
  assert.equal(shelf[start + 2].title, "White Nights"); // the next list book not already in hand
  assert.ok(!shelf.slice(start + 2).some((b) => b.title === "Red Rising"));
});

test("the whole shelf opens on the first book in hand", () => {
  const { shelf, start } = wholeShelf([book("A", { status: "done", finished: "2026-12-02" }), book("B", { status: "reading" }), book("C")]);
  assert.deepEqual(shelf.map((b) => b.title), ["A", "B", "C"]);
  assert.equal(start, 1);
});

test("the halftone word goes round his picks, one a day", () => {
  const a = wordFor("2026-12-30");
  assert.equal(wordFor("2026-12-30"), a);
  const days = new Set([...Array(20)].map((_, i) => wordFor(new Date(Date.UTC(2027, 0, 1 + i)).toISOString().slice(0, 10)).ar));
  assert.equal(days.size, PICKED.length || READ_WORDS.length);
  assert.ok(PICKED.every((w) => READ_WORDS.some((x) => x.ar === w)));
  assert.equal(arabicDigits(2027), "٢٠٢٧");
});
