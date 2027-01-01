import "server-only";
import { linkFor } from "./readPlan";
import { dueTakeaways, isMode, isTakeawayStatus, type NbMode, type Takeaway } from "./notebook";
import { cache } from "react";
import { addDays, todayISO, type ISODate } from "./dates";
import type { Quote } from "./quotes";
import {
  badges,
  DEFAULT_READ,
  listening,
  resurface,
  rhythm,
  today as todayFor,
  type Book,
  type BookKind,
  type Episode,
  type Highlight,
  type ReadSettings,
  type Session,
} from "./read";
import { owlLines } from "./owl";
import { carried, effectiveTarget, gearOf, milestones, monthOf, MY_2027, owlMood, progress, windowOf, type PlanItem } from "./readPlan";
import { createClient, supabaseConfigured } from "./supabase/server";

export type SpotifyStatus = {
  configured: boolean;
  linked: boolean;
  name: string | null;
  podcast: { id: string; name: string | null } | null;
  audiobook: { id: string; name: string | null } | null;
  synced_at: string | null;
  note: string | null;
};
export type ReadData = {
  demo: boolean;
  today: ISODate;
  settings: ReadSettings;
  books: Book[];
  sessions: Session[];
  highlights: Highlight[];
  episodes: Episode[];
  spotify: SpotifyStatus;
  /** The 2027 list; `planMissing` = the read_plan table isn't there yet (the SQL hasn't been run). */
  plan: PlanItem[];
  planMissing: boolean;
  /** lessons he means to use (empty if the notebook SQL hasn't been run) */
  takeaways: Takeaway[];
};

const n = (v: unknown) => (v == null || v === "" ? 0 : Number(v));
const s = (v: unknown) => (v == null || v === "" ? null : String(v));
const d = (v: unknown) => (v == null ? null : String(v).slice(0, 10));

export function normTakeaway(r: Record<string, unknown>): Takeaway {
  return {
    id: String(r.id),
    book_id: String(r.book_id),
    text: String(r.text),
    use_for: s(r.use_for),
    status: isTakeawayStatus(r.status) ? r.status : "idea",
    interval: n(r.interval) || 1,
    next_review: String(r.next_review).slice(0, 10),
    created: String(r.created_at ?? "").slice(0, 10),
  };
}

export function normBook(r: Record<string, unknown>): Book {
  return {
    id: String(r.id),
    title: String(r.title),
    author: s(r.author),
    pages: n(r.pages) || 1,
    cover: s(r.cover),
    isbn: s(r.isbn),
    kind: (["week", "long", "audio"].includes(String(r.kind)) ? r.kind : "week") as BookKind,
    status: (["queue", "reading", "done", "dropped"].includes(String(r.status)) ? r.status : "queue") as Book["status"],
    current: n(r.current),
    started: d(r.started),
    target: d(r.target),
    finished: d(r.finished),
    takeaway: s(r.takeaway),
    change: s(r.change),
    sort: n(r.sort),
  };
}

export function normPlan(r: Record<string, unknown>): PlanItem {
  return {
    id: String(r.id),
    year: n(r.year) || 2027,
    month: n(r.month),
    slot: (["long", "short", "bonus"].includes(String(r.slot)) ? r.slot : "short") as PlanItem["slot"],
    title: String(r.title),
    author: s(r.author),
    pages: n(r.pages) || 300,
    book_id: s(r.book_id),
    sort: n(r.sort),
  };
}

async function load(): Promise<ReadData> {
  if (!supabaseConfigured()) return demoRead();
  const db = await createClient();
  const [st, books, sessions, highlights, episodes, sp, plan] = await Promise.all([
    db.from("read_settings").select("*").maybeSingle(),
    db.from("read_books").select("*").order("sort").order("created_at"),
    db.from("read_sessions").select("id,book_id,date,pages,minutes").order("date").order("created_at"),
    db.from("read_highlights").select("*").order("created_at", { ascending: false }),
    db.from("read_episodes").select("*").order("position", { nullsFirst: false }).order("created_at"),
    db.from("spotify_links").select("display_name,podcast_playlist,podcast_playlist_name,audiobook_playlist,audiobook_playlist_name,synced_at,sync_note").maybeSingle(),
    db.from("read_plan").select("*").order("year").order("month").order("slot").order("sort"),
  ]);
  const tk = await db.from("read_takeaways").select("*").order("created_at");
  const err = st.error ?? books.error ?? sessions.error ?? highlights.error ?? episodes.error;
  if (err) throw new Error(`Database error: ${err.message}. Did you run supabase/schema.sql?`);
  return {
    demo: false,
    today: todayISO(),
    plan: (plan.data ?? []).map(normPlan),
    planMissing: !!plan.error,
    takeaways: tk.error ? [] : (tk.data ?? []).map(normTakeaway),
    settings: st.data
      ? {
          podcast_goal: n(st.data.podcast_goal),
          podcast_per: st.data.podcast_per === "month" ? "month" : "week",
          year_books: n(st.data.year_books),
          treats: Array.isArray(st.data.treats) ? st.data.treats.map(String) : [],
          fair_bought: n(st.data.fair_bought),
        }
      : DEFAULT_READ,
    books: (books.data ?? []).map(normBook),
    sessions: (sessions.data ?? []).map((r) => ({ id: String(r.id), book_id: String(r.book_id), date: String(r.date).slice(0, 10), pages: n(r.pages), minutes: n(r.minutes) })),
    highlights: (highlights.data ?? []).map((r) => ({
      id: String(r.id),
      book_id: s(r.book_id),
      kind: (["highlight", "quote", "note", "thought"].includes(String(r.kind)) ? r.kind : "highlight") as Highlight["kind"],
      text: String(r.text),
      page: r.page == null ? null : n(r.page),
      thought: s(r.thought),
      to_42k: !!r.to_42k,
      interval: n(r.interval) || 1,
      next_review: String(r.next_review).slice(0, 10),
      created: String(r.created_at).slice(0, 10),
    })),
    spotify: {
      configured: !!process.env.SPOTIFY_CLIENT_ID && !!process.env.SPOTIFY_CLIENT_SECRET,
      linked: !!sp.data,
      name: sp.data?.display_name ?? null,
      podcast: sp.data?.podcast_playlist ? { id: sp.data.podcast_playlist, name: sp.data.podcast_playlist_name } : null,
      audiobook: sp.data?.audiobook_playlist ? { id: sp.data.audiobook_playlist, name: sp.data.audiobook_playlist_name } : null,
      synced_at: sp.data?.synced_at ?? null,
      note: sp.data?.sync_note ?? null,
    },
    episodes: (episodes.data ?? []).map((r) => ({
      id: String(r.id),
      show: s(r.show),
      title: String(r.title),
      cover: s(r.cover),
      url: s(r.url),
      minutes: r.minutes == null ? null : n(r.minutes),
      status: r.status === "done" ? "done" : "queue",
      done_on: d(r.done_on),
      for_run: !!r.for_run,
      current: n(r.current),
      started: d(r.started),
      target: d(r.target),
      today_on: d(r.today_on),
      today_min: n(r.today_min),
      spotify: !!r.spotify_id,
      pick_week: d(r.pick_week),
    })),
  };
}

/** Everything the reading room shows, worked out once per request. */
export const getRead = cache(async () => {
  const data = await load();
  const { today, sessions, highlights, episodes, settings } = data;
  // old stored finish dates (work-week / weekend rules) are read through today's rules
  const books = data.books.map((b) => (b.status === "reading" ? { ...b, target: effectiveTarget(b, data.plan) } : b));
  data.books = books;
  const reading = books.filter((b) => b.status === "reading").map((b) => ({ book: b, today: todayFor(b, sessions, today) }));
  const marks = badges(books, sessions, highlights, episodes);
  const r = rhythm(books, sessions, today);
  const ms = milestones(data.plan, books);
  const mood = owlMood(books, sessions, today);
  return {
    data,
    list: {
      has: data.plan.length > 0,
      progress: progress(data.plan, books, today),
      month: monthOf(data.plan, books, today),
      carried: carried(data.plan, books, today),
      milestones: ms,
      gear: gearOf(ms),
      mood,
      lines: owlLines(mood, today),
    },
    reading,
    rhythm: r,
    badges: marks,
    resurfaced: resurface(highlights, today, 3),
    lessons: dueTakeaways(data.takeaways, today, 2),
    listen: listening(episodes, settings, today),
    titleOf: new Map(books.map((b) => [b.id, b])),
  };
});

export type ReadView = Awaited<ReturnType<typeof getRead>>;

/** Highlights he marked for the 42k quote card — "— Author, Title". Cheap, and never throws into 42k. */
export const ownQuotes = cache(async (): Promise<Quote[]> => {
  if (!supabaseConfigured()) return [];
  try {
    const db = await createClient();
    const { data } = await db.from("read_highlights").select("text, read_books(title, author)").eq("to_42k", true).limit(200);
    return (data ?? []).map((r) => {
      const b = (Array.isArray(r.read_books) ? r.read_books[0] : r.read_books) as { title?: string; author?: string } | null;
      const by = [b?.author, b?.title].filter(Boolean).join(", ");
      return { text: String(r.text), by: by || undefined };
    });
  } catch {
    return [];
  }
});

// ------------------------------------------------------------------ demo mode
// Invented titles and authors, invented lines — never words put in a real person's mouth.

export function demoRead(): ReadData {
  const today = process.env.DEMO_TODAY ?? todayISO();
  const B = (id: string, title: string, author: string, pages: number, kind: BookKind, status: Book["status"], extra: Partial<Book> = {}): Book => ({
    id, title, author, pages, cover: null, isbn: null, kind, status, current: 0, started: null, target: null, finished: null, takeaway: null, change: null, sort: 0, ...extra,
  });
  const books = [
    B("b1", "The Quiet Mile", "R. Haddad", 296, "week", "reading", { current: 118, started: addDays(today, -3), target: addDays(today, 3) }),
    B("b2", "A Long Winter Road", "M. Varga", 820, "long", "reading", { current: 210, started: addDays(today, -12), target: addDays(today, 20) }),
    B("b3", "Small Fires", "L. Osei", 240, "week", "queue"),
    B("b4", "Salt and Iron", "N. Farah", 312, "week", "queue"),
    B("b5", "The Cartographer's Year", "J. Lind", 640, "long", "queue"),
    B("b6", "Notes on Patience", "S. Amari", 220, "week", "done", { current: 220, finished: addDays(today, -6), takeaway: "Slow is a speed too.", change: "Read before the phone." }),
    B("b7", "The River Ledger", "A. Calder", 350, "week", "done", { current: 350, finished: addDays(today, -15) }),
    B("b8", "Glass Mornings", "K. Ito", 410, "long", "done", { current: 410, finished: addDays(today, -28) }),
  ];
  const sessions: Session[] = [];
  let i = 0;
  for (let k = 1; k <= 26; k++) {
    if (k % 6 === 0) continue;
    sessions.push({ id: `s${i++}`, book_id: k % 2 ? "b1" : "b2", date: addDays(today, -k), pages: 12 + ((k * 13) % 60), minutes: 20 + ((k * 7) % 50) });
  }
  sessions.push({ id: `s${i++}`, book_id: "b1", date: today, pages: 24, minutes: 30 });
  const H = (id: string, text: string, book_id: string | null, kind: Highlight["kind"], next: number, thought: string | null = null): Highlight => ({
    id, book_id, kind, text, page: 40 + id.length * 7, thought, to_42k: false, interval: 2, next_review: addDays(today, next), created: addDays(today, -10),
  });
  const highlights = [
    H("h1", "The road doesn't get shorter. You get longer.", "b1", "quote", -1, "Same as the long runs."),
    H("h2", "Most mornings are won the night before.", "b6", "highlight", 0),
    H("h3", "Read one page when you can't read ten.", null, "thought", 2),
    H("h4", "Patience is attention that stays.", "b6", "quote", -3),
  ];
  const E = (id: string, show: string, title: string, status: Episode["status"], done_on: ISODate | null, for_run = false, current = 0, started: ISODate | null = null): Episode => ({
    id, show, title, cover: null, url: null, minutes: 56, status, done_on, for_run, current, started, target: started ? addDays(started, 6) : null,
  });
  const episodes = [
    E("e1", "Slow Talks", "On attention", "done", addDays(today, -2)),
    { ...E("e2", "Long Form", "The craft of drafts", "queue", null, true, 16, addDays(today, -2)), pick_week: addDays(today, -((new Date(`${today}T12:00:00Z`).getUTCDay() + 1) % 7)) },
    E("e3", "Field Notes", "Walking cities", "queue", null),
  ];
  // his real 2027 list, with progress up to DEMO_TODAY: past windows finished (one left over), this month under way
  const plan: PlanItem[] = MY_2027.map((p, k) => ({ ...p, id: `p${k}`, year: 2027, book_id: null }));
  let skipped = false;
  for (const p of plan) {
    const w = windowOf(p);
    if (!w || w.start > today) continue;
    const id = `pb-${p.id}`;
    const kind: BookKind = p.slot === "long" ? "long" : "week";
    if (w.end < today) {
      if (!skipped && p.month >= 3) {
        skipped = true;
        books.push(B(id, p.title, p.author ?? "", p.pages, kind, "reading", { current: Math.round(p.pages * 0.4), started: w.start, target: w.end }));
      } else books.push(B(id, p.title, p.author ?? "", p.pages, kind, "done", { current: p.pages, started: w.start, finished: w.end }));
    } else books.push(B(id, p.title, p.author ?? "", p.pages, kind, "reading", { current: Math.round(p.pages * 0.35), started: w.start, target: w.end }));
    p.book_id = id;
  }
  return {
    demo: true, today, settings: { ...DEFAULT_READ, year_books: 36 }, books, sessions, highlights, episodes, plan, planMissing: false,
    takeaways: [
      { id: "t1", book_id: "b6", text: "Read for ten minutes before touching the phone.", use_for: "me", status: "trying", interval: 3, next_review: today, created: addDays(today, -6) },
      { id: "t2", book_id: "b1", text: "Lead with the problem, not the product.", use_for: "Tal3at", status: "idea", interval: 1, next_review: today, created: addDays(today, -2) },
      { id: "t3", book_id: "b1", text: "Make one offer so good people feel stupid saying no.", use_for: "my product", status: "idea", interval: 1, next_review: addDays(today, 2), created: addDays(today, -2) },
    ],
    spotify: { configured: false, linked: false, name: null, podcast: null, audiobook: null, synced_at: null, note: null },
  };
}


// ---------------------------------------------------------------- one book's page

export type Notebook = { mode: NbMode | null; fields: Record<string, string>; rating: number | null; missing: boolean };

/**
 * A book's page by its shelf id — or by a 2027-list id (a list book not started yet has no shelf row; its notebook
 * opens one on the first write). Null when neither exists.
 */
export async function getBook(id: string) {
  const view = await getRead();
  const { data } = view;
  const plan = data.plan.find((p) => p.id === id) ?? null;
  const book = data.books.find((b) => b.id === id) ?? (plan ? linkFor(plan, data.books) : null) ?? null;
  if (!book && !plan) return null;
  const item = plan ?? (book ? data.plan.find((p) => linkFor(p, data.books)?.id === book.id) ?? null : null);
  let notebook: Notebook = { mode: null, fields: {}, rating: null, missing: false };
  if (book && !data.demo) {
    const db = await createClient();
    const nb = await db.from("read_notebooks").select("mode,fields,rating").eq("book_id", book.id).maybeSingle();
    if (nb.error) notebook = { ...notebook, missing: true };
    else if (nb.data)
      notebook = {
        mode: isMode(nb.data.mode) ? nb.data.mode : null,
        fields: Object.fromEntries(Object.entries((nb.data.fields ?? {}) as Record<string, unknown>).map(([k, v]) => [k, String(v ?? "")])),
        rating: nb.data.rating == null ? null : Number(nb.data.rating),
        missing: false,
      };
  }
  if (book && data.demo && book.id === "b1")
    notebook = { mode: "ideas", fields: { why: "To get better at getting people to show up.", lessons: "Ask for the sale earlier.\nShow proof before promises." }, rating: 4, missing: false };
  return {
    view,
    book,
    item,
    notebook,
    sessions: book ? data.sessions.filter((s) => s.book_id === book.id) : [],
    highlights: book ? data.highlights.filter((h) => h.book_id === book.id) : [],
    takeaways: book ? data.takeaways.filter((t) => t.book_id === book.id) : [],
    allTakeaways: data.takeaways,
    reading: book ? view.reading.find((r) => r.book.id === book.id) ?? null : null,
  };
}
