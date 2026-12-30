// The curved bookshelf (components/Bookshelf.tsx) shows these. Pure: it only turns books and the 2027 plan into a row
// of shelf books — which state each is in, its cloth colour, where it sits on the ruler. Tested in tests/shelf.test.ts.
import type { ISODate } from "./dates.ts";
import type { Book } from "./read.ts";
import { stateOf, type PlanItem } from "./readPlan.ts";

/** Book-cloth colours for the generated spines and typeset covers: [cloth, foil]. Bottle green is the room's ink. */
export const CLOTH: [string, string][] = [
  ["#1F4A36", "#E6CF9A"], // bottle green
  ["#5E1E17", "#E7C98E"], // oxblood
  ["#1C2741", "#DCC38E"], // navy
  ["#A87A2A", "#22180C"], // mustard
  ["#18150F", "#D8B977"], // black
  ["#8A3A1B", "#F0DEC0"], // rust
  ["#3E4A4C", "#EDE3CC"], // slate
  ["#3F2433", "#E5CB98"], // plum
  ["#5A5A2C", "#F1E6C6"], // olive
  ["#C2AD84", "#2A2116"], // sand
  ["#21494D", "#E9D6A6"], // teal
  ["#9B3F2D", "#F3E3C4"], // brick
];

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

export type ShelfState = "done" | "reading" | "next" | "proof";

export type ShelfBook = {
  key: string;
  href: string;
  title: string;
  author: string | null;
  pages: number;
  unit: "pages" | "min";
  cover: string | null;
  state: ShelfState;
  current: number;
  /** Under the title: "January — long book", "finished 19 Dec", … */
  note: string;
  /** Palette index (CLOTH) and cover template, steady per title. */
  cloth: number;
  tpl: 0 | 1 | 2;
  /** Where today's share ends (page/minute), for the ruler's ring. */
  mark: number | null;
  /** 2027 ruler position: month 1–12 and the part of it (0 = the whole month, 1 = 1st–15th, 2 = 16th–end). */
  slot: { month: number; part: 0 | 1 | 2 } | null;
};

/** A small, steady hash so a title always gets the same cloth. */
export function hash(s: string) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}
const look = (title: string) => {
  const h = hash(title.toLowerCase());
  return { cloth: h % CLOTH.length, tpl: ((h >>> 8) % 3) as 0 | 1 | 2 };
};

const short = (d: ISODate) => `${Number(d.slice(8))} ${MONTHS[Number(d.slice(5, 7)) - 1].slice(0, 3)}`;
const unitOf = (b: Pick<Book, "kind">) => (b.kind === "audio" ? "min" : "pages");

function fromBook(b: Book, state: ShelfState, note: string, mark: number | null = null): ShelfBook {
  return {
    key: b.id,
    href: `/read/book/${b.id}`,
    title: b.title,
    author: b.author,
    pages: Math.max(1, b.pages),
    unit: unitOf(b),
    cover: b.cover,
    state,
    current: state === "done" ? b.pages : b.current,
    note,
    ...look(b.title),
    mark,
    slot: null,
  };
}

function planNote(i: PlanItem) {
  if (i.slot === "bonus" || i.month < 1) return "Bonus shelf";
  return `${MONTHS[i.month - 1]} — ${i.slot === "long" ? "long book" : `short book, ${i.sort % 2 === 0 ? "1–15" : "16–end"}`}`;
}

/** The 2027 list as one shelf, in reading order: each month's long book, then its two short ones. Unread = proof copies. */
export function yearShelf(plan: PlanItem[], books: Book[]): ShelfBook[] {
  return plan
    .filter((i) => i.slot !== "bonus" && i.month >= 1)
    .sort((a, b) => a.month - b.month || (a.slot === "long" ? -1 : 1) - (b.slot === "long" ? -1 : 1) || a.sort - b.sort)
    .map((i) => {
      const st = stateOf(i, books);
      const b = st.book;
      const state: ShelfState = st.state === "done" ? "done" : st.state === "reading" ? "reading" : "proof";
      return {
        key: i.id,
        href: `/read/book/${b?.id ?? i.id}`,
        title: i.title,
        author: i.author,
        pages: Math.max(1, b?.pages ?? i.pages),
        unit: b ? unitOf(b) : "pages",
        cover: b?.cover ?? null,
        state,
        current: b ? (state === "done" ? b.pages : b.current) : 0,
        note: planNote(i),
        ...look(i.title),
        mark: null,
        slot: { month: i.month, part: i.slot === "long" ? 0 : i.sort % 2 === 0 ? 1 : 2 },
      };
    });
}

/** Where the year shelf should open: the first book not finished (the one in hand), else the last. */
export function yearStart(shelf: ShelfBook[]) {
  const i = shelf.findIndex((b) => b.state === "reading");
  if (i >= 0) return i;
  const j = shelf.findIndex((b) => b.state !== "done");
  return j >= 0 ? j : Math.max(0, shelf.length - 1);
}

/**
 * Today's shelf: a few books finished lately (left), the ones in hand with the hero in the middle, then what's next on
 * the 2027 list. `shares` = today's share per reading book (from read.ts `today`).
 */
export function todayShelf(opts: {
  books: Book[];
  plan: PlanItem[];
  heroId: string | null;
  shares: Map<string, number>;
  today: ISODate;
  upNext?: number;
}): { shelf: ShelfBook[]; start: number } {
  const { books, plan, heroId, shares, today } = opts;
  const recent = books
    .filter((b) => b.status === "done" && b.finished && b.finished >= addDaysLite(today, -75))
    .sort((a, b) => (a.finished! < b.finished! ? -1 : 1))
    .slice(-4)
    .map((b) => fromBook(b, "done", `Finished ${short(b.finished!)}`));
  const reading = books.filter((b) => b.status === "reading");
  const noteFor = (b: Book) => {
    const p = plan.find((i) => i.book_id === b.id || i.title.toLowerCase() === b.title.toLowerCase());
    return p ? planNote(p) : b.kind === "audio" ? "Audiobook" : "Reading";
  };
  const live = (b: Book) => fromBook(b, "reading", noteFor(b), shares.has(b.id) ? Math.min(b.pages, b.current + (shares.get(b.id) ?? 0)) : null);
  const hero = reading.find((b) => b.id === heroId) ?? reading.find((b) => b.kind === "long") ?? reading[0] ?? null;
  const left = reading.filter((b) => b !== hero && b.kind === "audio").map(live);
  const right = reading.filter((b) => b !== hero && b.kind !== "audio").map(live);
  const inHand = new Set(books.filter((b) => b.status !== "queue").map((b) => b.title.toLowerCase()));
  const next = plan
    .filter((i) => i.slot !== "bonus" && i.month >= 1 && !inHand.has(i.title.toLowerCase()) && stateOf(i, books).state !== "done")
    .sort((a, b) => a.month - b.month || (a.slot === "long" ? -1 : 1) - (b.slot === "long" ? -1 : 1) || a.sort - b.sort)
    .slice(0, opts.upNext ?? 7)
    .map((i): ShelfBook => {
      const b = stateOf(i, books).book;
      return {
        key: i.id,
        href: `/read/book/${b?.id ?? i.id}`,
        title: i.title,
        author: i.author,
        pages: Math.max(1, i.pages),
        unit: "pages",
        cover: b?.cover ?? null,
        state: "next",
        current: 0,
        note: planNote(i),
        ...look(i.title),
        mark: null,
        slot: { month: i.month, part: i.slot === "long" ? 0 : i.sort % 2 === 0 ? 1 : 2 },
      };
    });
  const shelf = [...recent, ...left, ...(hero ? [live(hero)] : []), ...right, ...next];
  const start = hero ? recent.length + left.length : Math.max(0, recent.length - 1);
  return { shelf, start: Math.min(start, Math.max(0, shelf.length - 1)) };
}

/** Every book he has, finished ones first (oldest left), then the ones in hand, then the pile. */
export function wholeShelf(books: Book[]): { shelf: ShelfBook[]; start: number } {
  const done = books.filter((b) => b.status === "done").sort((a, b) => ((a.finished ?? "") < (b.finished ?? "") ? -1 : 1));
  const reading = books.filter((b) => b.status === "reading");
  const pile = books.filter((b) => b.status === "queue").sort((a, b) => a.sort - b.sort);
  const shelf = [
    ...done.map((b) => fromBook(b, "done", b.finished ? `Finished ${short(b.finished)}` : "Finished")),
    ...reading.map((b) => fromBook(b, "reading", b.kind === "audio" ? "Audiobook" : "Reading")),
    ...pile.map((b) => fromBook(b, "next", "On the pile")),
  ];
  return { shelf, start: done.length < shelf.length ? done.length : Math.max(0, shelf.length - 1) };
}

function addDaysLite(d: ISODate, n: number): ISODate {
  const t = Date.UTC(+d.slice(0, 4), +d.slice(5, 7) - 1, +d.slice(8, 10)) + n * 86_400_000;
  return new Date(t).toISOString().slice(0, 10);
}

/** One book as the shelf draws it — for the big cover on its own page. */
export function asShelf(b: Book): ShelfBook {
  return fromBook(b, b.status === "done" ? "done" : b.status === "reading" ? "reading" : "next", "");
}
/** A 2027-list book that isn't on the shelf yet. */
export function planAsShelf(i: PlanItem): ShelfBook {
  return {
    key: i.id,
    href: `/read/book/${i.id}`,
    title: i.title,
    author: i.author,
    pages: Math.max(1, i.pages),
    unit: "pages",
    cover: null,
    state: "proof",
    current: 0,
    note: planNote(i),
    ...look(i.title),
    mark: null,
    slot: i.month >= 1 ? { month: i.month, part: i.slot === "long" ? 0 : i.sort % 2 === 0 ? 1 : 2 } : null,
  };
}

/** Any book-ish thing as a cover (lists, cards): same cloth and style as on the shelf. */
export function coverOf(b: Pick<Book, "title" | "author" | "cover" | "pages" | "kind">): ShelfBook {
  return {
    key: b.title,
    href: "",
    title: b.title,
    author: b.author,
    pages: Math.max(1, b.pages),
    unit: unitOf(b),
    cover: b.cover,
    state: "next",
    current: 0,
    note: "",
    ...look(b.title),
    mark: null,
    slot: null,
  };
}
