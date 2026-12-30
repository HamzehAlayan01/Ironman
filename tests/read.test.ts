import { test } from "node:test";
import assert from "node:assert/strict";
import { chapter, defaultTarget, readingYear, isReadingDay, listening, readingDays, resurface, review, rhythm, roman, spine, today, type Book, type Highlight, type Session } from "../src/lib/read.ts";

const book = (extra: Partial<Book> = {}): Book => ({
  id: "b", title: "A book", author: null, pages: 300, cover: null, isbn: null, kind: "week", status: "reading",
  current: 0, started: null, target: null, finished: null, takeaway: null, change: null, sort: 0, ...extra,
});
let n = 0;
const ses = (date: string, pages: number, minutes = 0, book_id = "b"): Session => ({ id: `s${n++}`, book_id, date, pages, minutes });

test("three books a month: every day is a reading day", () => {
  assert.equal(isReadingDay("2026-12-04", "week"), true); // Fri
  assert.equal(isReadingDay("2026-12-06", "long"), true); // Sun
  assert.deepEqual(readingDays("2026-12-03", "2026-12-05", "week"), ["2026-12-03", "2026-12-04", "2026-12-05"]);
});

test("default finish: a long book gets a month, short books and audiobooks two weeks", () => {
  assert.equal(defaultTarget("2026-12-06", "week", 300), "2026-12-20");
  assert.equal(defaultTarget("2026-12-04", "long", 800), "2027-01-03");
  assert.equal(defaultTarget("2026-12-03", "audio", 420), "2026-12-17");
});

test("an audiobook is spread over its days; the reading year starts in December 2026", () => {
  const t = today(book({ kind: "audio", pages: 420, target: "2026-12-09" }), [], "2026-12-03");
  assert.equal(t.pages, 60); // 7 hours over 7 days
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
  assert.equal(today(book({ target: "2026-12-11" }), [], "2026-12-11").pages, 300); // Friday counts too now
});

test("past the target the finish date slides quietly — never 'behind'", () => {
  const t = today(book({ current: 200, target: "2026-12-03" }), [], "2026-12-06");
  assert.equal(t.slid, true);
  assert.equal(t.pages, 20); // 300 pages ÷ 15 days
  assert.equal(t.finish, "2026-12-10"); // 100 left at 20 a day → 5 days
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

test("listening: weeks run Sat → Fri, Friday suggests the long-run episode", () => {
  const ep = (id: string, status: "queue" | "done", done_on: string | null, for_run = false) => ({ id, show: null, title: id, cover: null, url: null, minutes: null, status, done_on, for_run, current: 0, started: null, target: null });
  const eps = [ep("old", "done", "2026-12-04"), ep("x", "queue", null), ep("run", "queue", null, true), ep("new", "done", "2026-12-06")];
  const l = listening(eps, { podcast_goal: 1, podcast_per: "week", year_books: 60 }, "2026-12-11"); // Fri
  assert.equal(l.start, "2026-12-05");
  assert.equal(l.done, 1);
  assert.equal(l.met, true);
  assert.equal(l.next?.id, "run");
});

test("spines: colour from the title, thickness from the pages", () => {
  const a = spine({ title: "Same", pages: 300, kind: "week" });
  assert.deepEqual(spine({ title: "Same", pages: 300, kind: "week" }), a);
  assert.ok(spine({ title: "x", pages: 900, kind: "long" }).width > a.width);
});

test("a started podcast is split over 7 days; Today shows one episode", () => {
  const e = { id: "p", show: "S", title: "E", cover: null, url: null, minutes: 70, status: "queue" as const, done_on: null, for_run: false, current: 20, started: "2026-12-03", target: "2026-12-09" };
  const l = listening([e], { podcast_goal: 1, podcast_per: "week", year_books: 60 }, "2026-12-05");
  assert.equal(l.plans[0].today.pages, 10); // 50 left over Sat–Wed
  // after 10 minutes today, today's share is done
  const after = listening([{ ...e, current: 30, today_on: "2026-12-05", today_min: 10 }], { podcast_goal: 1, podcast_per: "week", year_books: 60 }, "2026-12-05");
  assert.equal(after.plans[0].today.pages, 0);
  // several started: the one on Today is the latest started that isn't finished yet
  const two = listening(
    [
      { ...e, id: "old", started: "2026-12-01" },
      { ...e, id: "done", started: "2026-12-05", current: 70 },
      { ...e, id: "new", started: "2026-12-04" },
    ],
    { podcast_goal: 1, podcast_per: "week", year_books: 60 },
    "2026-12-05",
  );
  assert.equal(two.one?.episode.id, "new");
});
