// The 2027 reading list (his list, 29 Dec 2026): 12 long books (one a month, mostly Fri/Sat) + 24 short ones (one
// every two weeks, on weekdays) = 36, plus a bonus shelf. Pure and tested. A plan item is "done" when the book it is
// linked to (by id, or by title) is finished. Every finished book lights a lamp on the canal; milestones dress the owl
// and change the scene. Kind on purpose, like the rest of the room: a pace word, never red.

import { addDays, type ISODate } from "./dates.ts";
import { defaultTarget, type Book, type BookKind, type Session } from "./read.ts";

export type PlanSlot = "long" | "short" | "bonus";
export type PlanItem = {
  id: string;
  year: number;
  /** 1–12; 0 for the bonus shelf. */
  month: number;
  slot: PlanSlot;
  title: string;
  author: string | null;
  /** Approximate page count; editable once it becomes a book. */
  pages: number;
  book_id: string | null;
  /** Order inside its month: the first short book takes the 1st–15th, the second the 16th–end. */
  sort: number;
};
export type PlanSeed = Omit<PlanItem, "id" | "year" | "book_id">;

const L = (month: number, title: string, author: string, pages: number): PlanSeed => ({ month, slot: "long", title, author, pages, sort: 0 });
const S = (month: number, sort: number, title: string, author: string | null, pages: number): PlanSeed => ({ month, slot: "short", title, author, pages, sort });
const X = (sort: number, title: string, author: string, pages: number): PlanSeed => ({ month: 0, slot: "bonus", title, author, pages, sort });

/** His list, laid out by month on 29 Dec. Page counts are approximate. */
export const MY_2027: PlanSeed[] = [
  L(1, "The Count of Monte Cristo", "Alexandre Dumas", 1276), S(1, 0, "Red Rising", "Pierce Brown", 382), S(1, 1, "White Nights", "Fyodor Dostoevsky", 80),
  L(2, "Blood Meridian", "Cormac McCarthy", 351), S(2, 0, "Golden Son", "Pierce Brown", 442), S(2, 1, "The Death of Ivan Ilych", "Leo Tolstoy", 96),
  L(3, "Morning Star", "Pierce Brown", 518), S(3, 0, "The Book of Five Rings", "Miyamoto Musashi", 110), S(3, 1, "Notes from Underground", "Fyodor Dostoevsky", 136),
  L(4, "Antifragile", "Nassim Nicholas Taleb", 519), S(4, 0, "Iron Gold", "Pierce Brown", 600), S(4, 1, "The Gambler", "Fyodor Dostoevsky", 176),
  L(5, "Anna Karenina", "Leo Tolstoy", 864), S(5, 0, "Dark Age", "Pierce Brown", 757), S(5, 1, "Candide", "Voltaire", 129),
  L(6, "Nexus", "Yuval Noah Harari", 528), S(6, 0, "Light Bringer", "Pierce Brown", 680), S(6, 1, "Web Performance Engineering", null, 300),
  L(7, "East of Eden", "John Steinbeck", 601), S(7, 0, "Stoner", "John Williams", 278), S(7, 1, "A Happy Death", "Albert Camus", 151),
  L(8, "The Brothers Karamazov", "Fyodor Dostoevsky", 796), S(8, 0, "The Plague", "Albert Camus", 308), S(8, 1, "The Myth of Sisyphus", "Albert Camus", 192),
  L(9, "The Idiot", "Fyodor Dostoevsky", 656), S(9, 0, "The Road", "Cormac McCarthy", 287), S(9, 1, "One Flew Over the Cuckoo's Nest", "Ken Kesey", 320),
  L(10, "Demons", "Fyodor Dostoevsky", 768), S(10, 0, "The Double", "Fyodor Dostoevsky", 176), S(10, 1, "An Unpleasant Predicament", "Fyodor Dostoevsky", 64),
  L(11, "Either/Or", "Søren Kierkegaard", 640), S(11, 0, "The Picture of Dorian Gray", "Oscar Wilde", 254), S(11, 1, "The House of the Dead", "Fyodor Dostoevsky", 368),
  L(12, "The Divine Comedy", "Dante Alighieri", 798), S(12, 0, "Absolutely on Music", "Haruki Murakami", 352), S(12, 1, "The Genetic Book of the Dead", "Richard Dawkins", 368),
  X(0, "DotCom Secrets", "Russell Brunson", 272), X(1, "$100M Leads", "Alex Hormozi", 400), X(2, "Letters from a Stoic", "Seneca", 254),
  X(3, "The Way of Kings", "Brandon Sanderson", 1007), X(4, "Empire of the Vampire", "Jay Kristoff", 736), X(5, "The E-Myth", "Michael E. Gerber", 288),
  X(6, "The Hitchhiker's Guide to the Galaxy", "Douglas Adams", 193), X(7, "The Bell Jar", "Sylvia Plath", 244), X(8, "Sputnik Sweetheart", "Haruki Murakami", 210),
];

export const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

/** "The Brothers Karamazov" ~ "brothers karamazov": lower case, no articles, no punctuation. */
export function norm(title: string): string {
  return title
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9$ ]/g, " ")
    .replace(/\b(the|a|an)\b/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/** The book a plan item points to: by its link, else the newest book with the same title. */
export function linkFor(item: Pick<PlanItem, "book_id" | "title">, books: Book[]): Book | null {
  if (item.book_id) {
    const b = books.find((x) => x.id === item.book_id);
    if (b) return b;
  }
  const k = norm(item.title);
  const same = books.filter((b) => norm(b.title) === k);
  return same.find((b) => b.status !== "dropped") ?? same[0] ?? null;
}

export type ItemState = "done" | "reading" | "waiting" | "dropped" | "none";
export function stateOf(item: PlanItem, books: Book[]): { book: Book | null; state: ItemState; pct: number } {
  const book = linkFor(item, books);
  if (!book) return { book: null, state: "none", pct: 0 };
  const state: ItemState = book.status === "done" ? "done" : book.status === "reading" ? "reading" : book.status === "dropped" ? "dropped" : "waiting";
  return { book, state, pct: state === "done" ? 1 : Math.min(1, book.current / Math.max(1, book.pages)) };
}

const lastDay = (y: number, m: number) => new Date(Date.UTC(y, m, 0)).getUTCDate();
const iso = (y: number, m: number, d: number) => `${y}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;

/** When a plan item is meant to be read: a long book gets its month, short books a half each. Bonus: none. */
export function windowOf(item: Pick<PlanItem, "year" | "month" | "slot" | "sort">): { start: ISODate; end: ISODate } | null {
  if (item.slot === "bonus" || item.month < 1) return null;
  const y = item.year;
  const m = item.month;
  const last = lastDay(y, m);
  if (item.slot === "long") return { start: iso(y, m, 1), end: iso(y, m, last) };
  return item.sort % 2 === 0 ? { start: iso(y, m, 1), end: iso(y, m, 15) } : { start: iso(y, m, 16), end: iso(y, m, last) };
}

/** The finish date a book gets when started from the plan: its window's end, or 5 reading days if that's too close. */
export function planTarget(item: PlanItem, today: ISODate): ISODate {
  const w = windowOf(item);
  if (w && w.end >= addDays(today, 4)) return w.end;
  return addDays(today, item.slot === "long" ? 27 : 13);
}

/** A plan book's kind on the shelf: the long one is the weekend book, the rest are work-week books. */
export const kindFor = (slot: PlanSlot): BookKind => (slot === "long" ? "long" : "week");

const main = (items: PlanItem[]) => items.filter((i) => i.slot !== "bonus");

/** How far through a window today is: 0 before it starts, 1 once it has ended. */
function elapsed(w: { start: ISODate; end: ISODate }, today: ISODate): number {
  if (today < w.start) return 0;
  if (today > w.end) return 1;
  const span = (Date.parse(w.end) - Date.parse(w.start)) / 864e5 + 1;
  return ((Date.parse(today) - Date.parse(w.start)) / 864e5 + 1) / span;
}

export type Pace = "ahead" | "on pace" | "a little behind" | "behind";
export const PACE_LINE: Record<Pace, string> = {
  ahead: "ahead of the list — the canal is bright",
  "on pace": "right on the list",
  "a little behind": "a little behind — one short book closes it",
  behind: "behind — skip to the shortest book this month, it all counts",
};

/** The year at a glance: lamps lit, where the list expects you today, and a kind word for the gap. */
export function progress(items: PlanItem[], books: Book[], today: ISODate) {
  const list = main(items);
  const total = list.length;
  const states = list.map((i) => ({ item: i, ...stateOf(i, books) }));
  const done = states.filter((s) => s.state === "done").length;
  const reading = states.filter((s) => s.state === "reading").length;
  let expected = 0;
  for (const s of states) {
    const w = windowOf(s.item);
    if (w) expected += elapsed(w, today);
  }
  expected = Math.round(expected * 10) / 10;
  const gap = done - expected;
  const pace: Pace = gap >= 1 ? "ahead" : gap > -1 ? "on pace" : gap > -3 ? "a little behind" : "behind";
  const pages = states.filter((s) => s.state === "done").reduce((a, s) => a + (s.book?.pages ?? s.item.pages), 0);
  return { total, done, reading, expected, gap: Math.round(gap * 10) / 10, pace, lamps: Math.min(36, done), pages, states };
}

/** This month's books (or January's before the year starts), with what each one needs. */
export function monthOf(items: PlanItem[], books: Book[], today: ISODate) {
  const year = items[0]?.year ?? 2027;
  const m = today < `${year}-01-01` ? 1 : today > `${year}-12-31` ? 12 : Number(today.slice(5, 7));
  const rows = main(items)
    .filter((i) => i.month === m)
    .sort((a, b) => (a.slot === b.slot ? a.sort - b.sort : a.slot === "long" ? -1 : 1))
    .map((i) => {
      const s = stateOf(i, books);
      const w = windowOf(i)!;
      const left = s.book ? Math.max(0, s.book.pages - s.book.current) : i.pages;
      const from = today < w.start ? w.start : today;
      const days = Math.max(1, (Date.parse(w.end) - Date.parse(from)) / 864e5 + 1);
      return { item: i, ...s, window: w, left, perDay: s.state === "done" ? 0 : Math.ceil(left / days), late: today > w.end && s.state !== "done" };
    });
  return { month: m, name: MONTHS[m - 1], rows };
}

/** Books from past windows that aren't finished yet — carried over, quietly. */
export function carried(items: PlanItem[], books: Book[], today: ISODate) {
  return main(items)
    .filter((i) => {
      const w = windowOf(i);
      return w && w.end < today && stateOf(i, books).state !== "done";
    })
    .sort((a, b) => a.month - b.month || a.sort - b.sort);
}

/** Per month: books planned and books from that month finished — the lamps per month. */
export function byMonth(items: PlanItem[], books: Book[]) {
  return MONTHS.map((name, k) => {
    const its = main(items).filter((i) => i.month === k + 1);
    return { month: k + 1, name: name.slice(0, 3), planned: its.length, done: its.filter((i) => stateOf(i, books).state === "done").length };
  });
}

/** Pages read per week (Sat → Fri, like 42k), the last `n` weeks, oldest first. */
export function weeklyPages(sessions: Session[], today: ISODate, n = 12) {
  const start = addDays(today, -((new Date(`${today}T12:00:00Z`).getUTCDay() + 1) % 7)); // this week's Saturday
  return [...Array(n)].map((_, k) => {
    const from = addDays(start, -7 * (n - 1 - k));
    const to = addDays(from, 6);
    const pages = sessions.filter((s) => s.date >= from && s.date <= to).reduce((a, s) => a + s.pages, 0);
    return { week: from, label: `${Number(from.slice(8))}/${Number(from.slice(5, 7))}`, pages };
  });
}

// ---------------------------------------------------------------- milestones: they dress the owl and change the canal

export type OwlGear = "glasses" | "scarf" | "ribbon" | "ushanka" | "sun" | "lantern" | "quill";
/**
 * `reward` is in the room (the owl, the canal); `treat` is a small real-life one for his coffee corner and reading
 * corner — cheap, but worth having (his ask, 29 Dec). Prices are rough Amman estimates.
 */
export type Milestone = { id: string; code: string; name: string; desc: string; reward: string; treat: string; gear?: OwlGear; have: number; need: number; earned: boolean };

export function milestones(items: PlanItem[], books: Book[]): Milestone[] {
  const states = main(items).map((i) => ({ item: i, ...stateOf(i, books) }));
  const doneOf = (f: (i: PlanItem) => boolean) => states.filter((s) => f(s.item) && s.state === "done").length;
  const countOf = (f: (i: PlanItem) => boolean) => states.filter((s) => f(s.item)).length;
  const done = states.filter((s) => s.state === "done").length;
  const fullMonth = Math.max(0, ...[...Array(12)].map((_, k) => doneOf((i) => i.month === k + 1)));
  const by = (a: string) => (i: PlanItem) => (i.author ?? "").includes(a);
  const camus = by("Camus");
  const m = (id: string, code: string, name: string, desc: string, reward: string, treat: string, have: number, need: number, gear?: OwlGear): Milestone => ({
    id, code, name, desc, reward, treat, gear, have: Math.min(have, need), need, earned: need > 0 && have >= need,
  });
  return [
    m("first", "I", "The first lamp", "Finish a book on the list", "The owl's reading glasses",
      "A proper bookmark, leather or metal (~5 JD)", done, 1, "glasses"),
    m("month", "III", "A full month", "Finish all three books of one month", "A lilac scarf for the owl",
      "A good mug for the coffee corner (~7 JD)", fullMonth, 3, "scarf"),
    m("red", "RR", "Red Rising, all six", "Finish the whole series", "A red ribbon bookmark",
      "A V60 pour-over dripper and filters (~10 JD)", doneOf(by("Pierce Brown")), countOf(by("Pierce Brown")) || 6, "ribbon"),
    m("camus", "CAMUS", "The absurd trio", "A Happy Death, The Plague, The Myth of Sisyphus", "A small gold sun on the owl's chest",
      "A bag of beans from a local roaster (~8 JD)", doneOf(camus), countOf(camus) || 3, "sun"),
    m("fyodor", "FMD", "Dostoevsky's nine", "Every Dostoevsky on the list", "A fur ushanka for the owl",
      "A warm reading lamp for the corner (~15 JD)", doneOf(by("Dostoevsky")), countOf(by("Dostoevsky")) || 9, "ushanka"),
    m("long", "XII", "Twelve long ones", "Every long book of the year", "A lantern for the owl",
      "A soft throw for the reading chair (~12 JD)", doneOf((i) => i.slot === "long"), countOf((i) => i.slot === "long") || 12, "lantern"),
    m("half", "18", "Halfway", "18 books on the list", "The moon rises over the canal",
      "A Kindle or PocketBook e-reader (~100–150 JD; a basic Kindle or a PocketBook Verse sits at the low end) — earned halfway, so it carries the second half of the list", done, 18),
    m("boat", "24", "Two thirds", "24 books on the list", "A boat with a lantern on the canal",
      "A hand coffee grinder and a gooseneck kettle (~38 JD)", done, 24),
    m("all", "36", "The whole list", "All 36 books", "The drawbridge opens, and the owl gets a gold quill",
      "A small shelf or side table for the reading corner (~30 JD)", done, 36, "quill"),
  ];
}

export const gearOf = (ms: Milestone[]): OwlGear[] => ms.filter((m) => m.earned && m.gear).map((m) => m.gear!) as OwlGear[];

// ---------------------------------------------------------------- the owl's mood

export type OwlMood = "proud" | "happy" | "calm" | "sleepy";
/** Proud on a day a book is finished, happy after reading today, sleepy after 3 quiet days, calm otherwise. */
export function owlMood(books: Book[], sessions: Session[], today: ISODate): OwlMood {
  if (books.some((b) => b.status === "done" && b.finished === today)) return "proud";
  if (sessions.some((s) => s.date === today && (s.pages > 0 || s.minutes > 0))) return "happy";
  const last = sessions.reduce<ISODate | null>((a, s) => (s.pages > 0 || s.minutes > 0 ? (!a || s.date > a ? s.date : a) : a), null);
  if (!last || last < addDays(today, -2)) return "sleepy";
  return "calm";
}

// ---------------------------------------------------------------- the book fair: every book read = one book bought

/** Every book finished in the reading year earns one book at the Amman book fair in October (his rule, 29 Dec). */
export function fair(booksFinished: number, bought: number) {
  const earned = Math.max(0, booksFinished);
  const spent = Math.max(0, bought);
  return { earned, bought: spent, left: Math.max(0, earned - spent) };
}


/**
 * The finish date a reading book is measured against. Targets stored under the old rules (work-week / weekend windows,
 * before 29 Dec) can sit days away — that's how a 1,240-page book showed "310 pages today". A list book follows its
 * slot (long → the month's end, short → its half); anything else gets at least the three-a-month length.
 */
export function effectiveTarget(book: Book, plan: PlanItem[]): ISODate | null {
  if (book.status !== "reading") return book.target;
  const item = plan.find((p) => linkFor(p, [book])?.id === book.id && p.slot !== "bonus");
  const w = item ? windowOf(item) : null;
  if (w && (!book.started || w.end >= book.started)) return w.end;
  const min = book.started ? defaultTarget(book.started, book.kind, book.pages) : null;
  if (!book.target) return min;
  return min && min > book.target ? min : book.target;
}
