import { test } from "node:test";
import assert from "node:assert/strict";
import { chapter, defaultTarget, readingYear, isReadingDay, listening, readingDays, resurface, review, rhythm, roman, spine, today, type Book, type Highlight, type Session } from "../src/lib/read.ts";

const book = (extra: Partial<Book> = {}): Book => ({
  id: "b", title: "A book", author: null, pages: 300, cover: null, isbn: null, kind: "week", status: "reading",
  current: 0, started: null, target: null, finished: null, takeaway: null, change: null, sort: 0, ...extra,
});
let n = 0;
const ses = (date: string, pages: number, minutes = 0, book_id = "b"): Session => ({ id: `s${n++}`, book_id, date, pages, minutes });

test("the long book every day; the others Sunday → Thursday (1 Jan 2027)", () => {
  assert.equal(isReadingDay("2026-12-04", "week"), false); // Fri
  assert.equal(isReadingDay("2026-12-05", "audio"), false); // Sat
  assert.equal(isReadingDay("2026-12-06", "week"), true); // Sun
  assert.equal(isReadingDay("2026-12-04", "long"), true); // Fri
  assert.equal(isReadingDay("2026-12-05", "audio", true), true); // podcasts keep every day
  assert.deepEqual(readingDays("2026-12-03", "2026-12-07", "week"), ["2026-12-03", "2026-12-06", "2026-12-07"]);
});

test("default finish: a long book gets a month, short books and audiobooks 10 reading days", () => {
  assert.equal(defaultTarget("2026-12-06", "week", 300), "2026-12-17"); // Sun → the second Thursday
  assert.equal(defaultTarget("2026-12-04", "long", 800), "2027-01-03");
  assert.equal(defaultTarget("2026-12-03", "audio", 420), "2026-12-16");
});

test("an audiobook is spread over its days; the reading year starts in December 2026", () => {
  const t = today(book({ kind: "audio", pages: 420, target: "2026-12-09" }), [], "2026-12-03");
  assert.equal(t.pages, 84); // 7 hours over Thu + Sun–Wed
  assert.equal(today(book({ kind: "audio", pages: 420, target: "2026-12-09" }), [], "2026-12-04").pages, 0); // Friday: none
  assert.equal(readingYear("2026-12-20"), "2027");
  assert.equal(readingYear("2027-03-01"), "2027");
  assert.equal(readingYear("2028-01-01"), "2028");
  const r = rhythm([book({ status: "done", finished: "2026-12-20" })], [], "2027-01-05");
  assert.equal(r.booksYear, 1);
});

test("today's pages spread what's left over the days to the target, and count what's read today", () => {
  const b = book({ current: 60, target: "2026-12-10" });
  const t = today(b, [ses("2026-12-07", 60)], "2026-12-07"); // Mon: 300 left at the start of today over Mon–Thu
  assert.equal(t.pages, 15); // 75 a day, 60 done
  assert.equal(t.finish, "2026-12-10");
  assert.equal(today(book({ target: "2026-12-11" }), [], "2026-12-11").pages, 0); // Friday: short books rest
  assert.equal(today(book({ target: "2026-12-11" }), [], "2026-12-11").readingDay, false);
  assert.equal(today(book({ kind: "long", target: "2026-12-11" }), [], "2026-12-11").pages, 300); // the long book doesn't
});

test("past the target the finish date slides quietly — never 'behind'", () => {
  const t = today(book({ current: 200, target: "2026-12-03" }), [], "2026-12-06");
  assert.equal(t.slid, true);
  assert.equal(t.pages, 30); // 300 pages ÷ 10 reading days
  assert.equal(t.finish, "2026-12-09"); // 100 left at 30 a day → 4 reading days, Sun–Wed
});

test("rhythm: read days, pages, chapters, pages per hour", () => {
  const s = [ses("2026-12-01", 30, 40), ses("2026-12-02", 5), ses("2026-12-03", 1200, 0)];
  const r = rhythm([book({ status: "done", finished: "2026-12-03" })], s, "2026-12-03");
  assert.equal(r.readDaysMonth, 2); // 5 pages is still pages, not a reading day
  assert.equal(r.pagesMonth, 1235);
  assert.equal(r.chapter.n, 2);
  assert.equal(r.booksMonth, 1);
  assert.equal(r.pagesPerHour, 45);
  assert.equal(roman(14), "XIV");
  assert.deepEqual(chapter(2500), { n: 3, roman: "III", into: 500, toNext: 500 });
});

test("vault: due highlights first, keep spaces them out, again brings them back tomorrow", () => {
  const h = (id: string, next: string): Highlight => ({ id, book_id: null, kind: "highlight", text: id, page: null, thought: null, to_42k: false, interval: 1, next_review: next, created: "2026-12-01" });
  const all = [h("a", "2026-12-10"), h("b", "2026-12-02"), h("c", "2026-12-03"), h("d", "2026-12-20")];
  const r = resurface(all, "2026-12-03", 3);
  assert.deepEqual(r.slice(0, 2).map((x) => x.id), ["b", "c"]);
  assert.equal(r.length, 3);
  assert.deepEqual(resurface(all, "2026-12-03", 3), r); // stable for the day
  assert.deepEqual(review({ interval: 4 }, true, "2026-12-03"), { interval: 10, next_review: "2026-12-13" });
  assert.deepEqual(review({ interval: 10 }, false, "2026-12-03"), { interval: 1, next_review: "2026-12-04" });
});

test("listening: weeks run Sat → Fri, and he picks the week's podcast himself", () => {
  const ep = (id: string, status: "queue" | "done", done_on: string | null, pick_week: string | null = null) => ({ id, show: null, title: id, cover: null, url: null, minutes: null, status, done_on, for_run: false, current: 0, started: null, target: null, pick_week });
  const eps = [ep("old", "done", "2026-12-04"), ep("x", "queue", null), ep("run", "queue", null), ep("new", "done", "2026-12-06")];
  const l = listening(eps, { podcast_goal: 1, podcast_per: "week", year_books: 60 }, "2026-12-11"); // Fri
  assert.equal(l.start, "2026-12-05");
  assert.equal(l.end, "2026-12-11");
  assert.equal(l.done, 1);
  assert.equal(l.met, true);
  assert.equal(l.needsPick, true); // nothing is chosen for him
  assert.equal(l.next, null);
  const p = listening([...eps.slice(0, 2), ep("run", "queue", null, "2026-12-05")], { podcast_goal: 1, podcast_per: "week", year_books: 60 }, "2026-12-11");
  assert.equal(p.needsPick, false);
  assert.equal(p.next?.id, "run");
  assert.equal(listening([ep("run", "queue", null, "2026-11-28")], { podcast_goal: 1, podcast_per: "week", year_books: 60 }, "2026-12-11").needsPick, true); // last week's pick
});

test("spines: colour from the title, thickness from the pages", () => {
  const a = spine({ title: "Same", pages: 300, kind: "week" });
  assert.deepEqual(spine({ title: "Same", pages: 300, kind: "week" }), a);
  assert.ok(spine({ title: "x", pages: 900, kind: "long" }).width > a.width);
});

test("a picked podcast is split over its days; Today shows one episode", () => {
  const e = { id: "p", show: "S", title: "E", cover: null, url: null, minutes: 70, status: "queue" as const, done_on: null, for_run: false, current: 20, started: "2026-12-03", target: "2026-12-09", pick_week: "2026-12-05" };
  assert.equal(listening([{ ...e, pick_week: null }], { podcast_goal: 1, podcast_per: "week", year_books: 60 }, "2026-12-05").plans.length, 0); // not picked → not on Today
  const l = listening([e], { podcast_goal: 1, podcast_per: "week", year_books: 60 }, "2026-12-05");
  assert.equal(l.plans[0].today.pages, 10); // 50 left over Sat–Wed
  // after 10 minutes today, today's share is done
  const after = listening([{ ...e, current: 30, today_on: "2026-12-05", today_min: 10 }], { podcast_goal: 1, podcast_per: "week", year_books: 60 }, "2026-12-05");
  assert.equal(after.plans[0].today.pages, 0);
  // several picked: the one on Today is the one he's furthest into that isn't finished
  const two = listening(
    [
      { ...e, id: "old", started: "2026-12-01" },
      { ...e, id: "done", started: "2026-12-05", current: 70 },
      { ...e, id: "new", started: "2026-12-04", current: 40 },
    ],
    { podcast_goal: 1, podcast_per: "week", year_books: 60 },
    "2026-12-05",
  );
  assert.equal(two.one?.episode.id, "new");
});

test("a week's share: the book's per-day pages × its reading days this week", async () => {
  const { weekShare } = await import("../src/lib/read.ts");
  // short book, started Sun 6 Dec, due the second Thursday: 10 reading days → 30 a day, 5 this week
  assert.deepEqual(weekShare(book({ pages: 300, current: 0, target: "2026-12-17" }), [], "2026-12-05", "2026-12-11"), { goal: 150, read: 0, days: 5 });
  // the long book reads every day: 310 over 31 days → 70 this week
  assert.equal(weekShare(book({ kind: "long", pages: 310, current: 0, target: "2027-01-04" }), [], "2026-12-05", "2026-12-11").goal, 70);
  // what he read this week counts toward it
  assert.equal(weekShare(book({ pages: 300, current: 40, target: "2026-12-17" }), [ses("2026-12-06", 40)], "2026-12-05", "2026-12-11").read, 40);
});
