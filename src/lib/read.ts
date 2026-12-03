// The reading room's rules, pure and tested. Forgiving by design: no streak to break, no red, a finish date that
// slides quietly when life happens. Everything is derived from books, sessions, highlights and episodes.

import { addDays, dow, type ISODate } from "./dates.ts";
import { isRamadan } from "./plan.ts";

export type BookKind = "week" | "long" | "audio";
export type BookStatus = "queue" | "reading" | "done" | "dropped";
/** `pages` is minutes for an audiobook; `current` is the page (or minute) he's on. */
export type Book = {
  id: string;
  title: string;
  author: string | null;
  pages: number;
  cover: string | null;
  isbn: string | null;
  kind: BookKind;
  status: BookStatus;
  current: number;
  started: ISODate | null;
  target: ISODate | null;
  finished: ISODate | null;
  takeaway: string | null;
  change: string | null;
  sort: number;
};
export type Session = { id: string; book_id: string; date: ISODate; pages: number; minutes: number };
export type HighlightKind = "highlight" | "quote" | "note" | "thought";
export type Highlight = {
  id: string;
  book_id: string | null;
  kind: HighlightKind;
  text: string;
  page: number | null;
  thought: string | null;
  to_42k: boolean;
  interval: number;
  next_review: ISODate;
  created: ISODate;
};
export type Episode = {
  id: string;
  show: string | null;
  title: string;
  cover: string | null;
  url: string | null;
  minutes: number | null;
  status: "queue" | "done";
  done_on: ISODate | null;
  for_run: boolean;
};
export type ReadSettings = { podcast_goal: number; podcast_per: "week" | "month"; year_books: number };
export const DEFAULT_READ: ReadSettings = { podcast_goal: 1, podcast_per: "week", year_books: 60 };

/** His plan: work-week books in the early mornings Sun–Thu (~300 pages in 5 days), the long book on Fri/Sat. */
export const KIND_LABEL: Record<BookKind, string> = { week: "work-week book", long: "weekend book", audio: "audiobook" };
const PACE: Record<BookKind, number> = { week: 60, long: 100, audio: 45 };
/** A day counts as a reading day at 20 pages or 15 minutes. Anything less still counts toward the pages. */
export const READ_DAY = { pages: 20, minutes: 15 };

export function isReadingDay(d: ISODate, kind: BookKind): boolean {
  const w = dow(d);
  if (kind === "week") return w <= 4; // Sun–Thu
  if (kind === "long") return w >= 5; // Fri, Sat
  return true;
}

/** Reading days for this kind of book from `from` to `to`, both included. */
export function readingDays(from: ISODate, to: ISODate, kind: BookKind): ISODate[] {
  const out: ISODate[] = [];
  for (let d = from, i = 0; d <= to && i < 1000; d = addDays(d, 1), i++) if (isReadingDay(d, kind)) out.push(d);
  return out;
}

/** The nth reading day from `from` (1 = the first, `from` itself if it is one). */
export function nthReadingDay(from: ISODate, n: number, kind: BookKind): ISODate {
  let d = from;
  let k = 0;
  for (let i = 0; i < 1000; i++, d = addDays(d, 1)) {
    if (isReadingDay(d, kind) && ++k >= n) return d;
  }
  return d;
}

/** Default finish date when he starts a book: 5 work mornings, 4 weekends, or two weeks of listening. */
export function defaultTarget(start: ISODate, kind: BookKind, pages: number): ISODate {
  const days = kind === "week" ? Math.max(1, Math.ceil(pages / PACE.week)) : kind === "long" ? Math.max(2, Math.ceil(pages / PACE.long)) : 14;
  return nthReadingDay(start, kind === "week" ? Math.min(days, 10) : days, kind);
}

/**
 * Today's pages for a book: what's left at the start of today ÷ reading days until the target.
 * Past the target (or not enough days)? The finish date slides to what his usual pace allows — no "behind" anywhere.
 */
export function today(book: Book, sessions: Session[], date: ISODate) {
  const readToday = sessions.filter((s) => s.book_id === book.id && s.date === date).reduce((a, s) => a + s.pages, 0);
  const leftNow = Math.max(0, book.pages - book.current);
  const leftAtStart = leftNow + readToday;
  const readingDay = isReadingDay(date, book.kind);
  if (leftNow === 0) return { pages: 0, done: true, readToday, finish: date, slid: false, readingDay, left: 0 };
  const target = book.target && book.target >= date ? book.target : null;
  const days = target ? readingDays(date, target, book.kind) : [];
  let goal: number;
  let finish: ISODate;
  let slid = false;
  if (target && days.length > 0) {
    goal = Math.ceil(leftAtStart / days.length);
    finish = target;
  } else {
    goal = PACE[book.kind];
    const need = Math.ceil(leftAtStart / goal);
    finish = nthReadingDay(date, Math.max(1, need), book.kind);
    slid = !!book.target;
  }
  const pages = readingDay ? Math.max(0, Math.min(leftNow, goal - readToday)) : 0;
  return { pages, done: false, readToday, finish, slid, readingDay, left: leftNow };
}

// ---------------------------------------------------------------- the rhythm (kind, not a streak)

export function dayTotals(sessions: Session[]) {
  const m = new Map<ISODate, { pages: number; minutes: number }>();
  for (const s of sessions) {
    const t = m.get(s.date) ?? { pages: 0, minutes: 0 };
    t.pages += s.pages;
    t.minutes += s.minutes;
    m.set(s.date, t);
  }
  return m;
}

export const isReadDay = (t?: { pages: number; minutes: number }) => !!t && (t.pages >= READ_DAY.pages || t.minutes >= READ_DAY.minutes);

/** Chapters instead of levels: a new one every 1,000 pages (audiobook minutes count as pages). */
export function chapter(totalPages: number) {
  const n = Math.floor(totalPages / 1000) + 1;
  return { n, roman: roman(n), into: totalPages % 1000, toNext: 1000 - (totalPages % 1000) };
}

export function roman(n: number): string {
  const map: [number, string][] = [[1000, "M"], [900, "CM"], [500, "D"], [400, "CD"], [100, "C"], [90, "XC"], [50, "L"], [40, "XL"], [10, "X"], [9, "IX"], [5, "V"], [4, "IV"], [1, "I"]];
  let out = "";
  for (const [v, s] of map) while (n >= v) ((out += s), (n -= v));
  return out;
}

export function rhythm(books: Book[], sessions: Session[], date: ISODate) {
  const days = dayTotals(sessions);
  const month = date.slice(0, 7);
  const year = date.slice(0, 4);
  const week = [...Array(7)].map((_, i) => {
    const d = addDays(date, i - 6);
    const t = days.get(d);
    return { date: d, pages: t?.pages ?? 0, minutes: t?.minutes ?? 0, read: isReadDay(t) };
  });
  let readDaysMonth = 0;
  let pagesMonth = 0;
  let total = 0;
  let best = 0;
  for (const [d, t] of days) {
    total += t.pages;
    best = Math.max(best, t.pages);
    if (d.startsWith(month)) {
      pagesMonth += t.pages;
      if (isReadDay(t)) readDaysMonth++;
    }
  }
  const done = books.filter((b) => b.status === "done" && b.finished);
  const withTime = sessions.filter((s) => s.minutes > 0 && s.pages > 0).slice(-20);
  const mins = withTime.reduce((a, s) => a + s.minutes, 0);
  const pagesPerHour = mins >= 20 ? Math.round((withTime.reduce((a, s) => a + s.pages, 0) / mins) * 60) : null;
  return {
    week,
    readDaysMonth,
    pagesMonth,
    total,
    best,
    booksMonth: done.filter((b) => b.finished!.startsWith(month)).length,
    booksYear: done.filter((b) => b.finished!.startsWith(year)).length,
    chapter: chapter(total),
    pagesPerHour,
  };
}

export function badges(books: Book[], sessions: Session[], highlights: Highlight[], episodes: Episode[]) {
  const days = dayTotals(sessions);
  const done = books.filter((b) => b.status === "done" && b.finished);
  const byMonth = new Map<string, number>();
  for (const b of done) byMonth.set(b.finished!.slice(0, 7), (byMonth.get(b.finished!.slice(0, 7)) ?? 0) + 1);
  const arabic = /[؀-ۿ]/;
  const list = [
    { id: "first", code: "I", name: "First book", desc: "Finish a book here", earned: done.length > 0 },
    { id: "p100", code: "100", name: "Hundred-page day", desc: "100 pages in a day", earned: [...days.values()].some((t) => t.pages >= 100) },
    { id: "long", code: "LONG", name: "The long one", desc: "Finish a weekend book", earned: done.some((b) => b.kind === "long") },
    { id: "five", code: "5/M", name: "Five in a month", desc: "5 books finished in one month", earned: [...byMonth.values()].some((n) => n >= 5) },
    { id: "arabic", code: "ض", name: "Arabic shelf", desc: "Finish a book with an Arabic title", earned: done.some((b) => arabic.test(b.title)) },
    { id: "ramadan", code: "☾", name: "Ramadan reader", desc: "Read 10 days in Ramadan", earned: [...days.entries()].filter(([d, t]) => isRamadan(d) && isReadDay(t)).length >= 10 },
    { id: "vault", code: "25", name: "The vault", desc: "Keep 25 highlights", earned: highlights.length >= 25 },
    { id: "ears", code: "10EP", name: "Good ears", desc: "Finish 10 podcast episodes", earned: episodes.filter((e) => e.status === "done").length >= 10 },
  ];
  return list;
}

// ---------------------------------------------------------------- the vault

/** Up to `n` highlights due today (oldest due first). On a quiet day, older ones come back anyway. */
export function resurface(hs: Highlight[], date: ISODate, n = 3): Highlight[] {
  const due = hs.filter((h) => h.next_review <= date).sort((a, b) => (a.next_review < b.next_review ? -1 : 1));
  if (due.length >= n) return due.slice(0, n);
  // fill with a pick by date, so the page doesn't reshuffle on every visit
  const seed = date.replaceAll("-", "");
  const rest = hs.filter((h) => !due.includes(h)).sort((a, b) => hash(a.id + seed) - hash(b.id + seed));
  return [...due, ...rest].slice(0, n);
}

/** "Keep" spaces it out (×2.5), "again" brings it back tomorrow. */
export function review(h: Pick<Highlight, "interval">, keep: boolean, date: ISODate) {
  const interval = keep ? Math.min(365, Math.max(2, Math.round(h.interval * 2.5))) : 1;
  return { interval, next_review: addDays(date, interval) };
}

// ---------------------------------------------------------------- listening

export function listening(episodes: Episode[], s: ReadSettings, date: ISODate) {
  // weeks run Sat → Fri, like 42k
  const start = s.podcast_per === "week" ? addDays(date, -((dow(date) + 1) % 7)) : `${date.slice(0, 7)}-01`;
  const doneIn = episodes.filter((e) => e.status === "done" && e.done_on && e.done_on >= start && e.done_on <= date).length;
  const queue = episodes.filter((e) => e.status === "queue");
  const next = queue.find((e) => e.for_run && dow(date) === 5) ?? queue[0] ?? null;
  return { start, done: doneIn, goal: s.podcast_goal, met: doneIn >= s.podcast_goal, queue, next, longRun: dow(date) === 5 };
}

// ---------------------------------------------------------------- the shelf

export function hash(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}

const SPINES = ["#5a1c2a", "#8a2c3a", "#6b4440", "#a38c72", "#4a1622", "#7a3a46", "#c7a5aa", "#3a2226", "#b9bdb5"];
/** A spine's colour (from the title) and thickness (from the page count). */
export function spine(b: Pick<Book, "title" | "pages" | "kind">) {
  const color = SPINES[hash(b.title) % SPINES.length];
  const pages = b.kind === "audio" ? b.pages * 0.8 : b.pages;
  return { color, width: Math.round(Math.min(56, Math.max(14, pages / 12))), light: ["#a38c72", "#c7a5aa", "#b9bdb5"].includes(color) };
}
