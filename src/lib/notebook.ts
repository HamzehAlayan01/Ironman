// A notebook per book — the "book summary template" idea, made to fit every kind of book. Three modes: ideas
// (non-fiction: business, self-help, science), story (novels), life (memoir, biography, history). Sections follow the
// reading: before you start → while reading → when you finish. Pure and tested (tests/notebook.test.ts).

import { addDays, type ISODate } from "./dates.ts";

export type NbMode = "ideas" | "story" | "life";
export type NbPhase = "before" | "while" | "after";
export type NbSection = {
  id: string;
  title: string;
  /** the question, per mode (falls back to `all`) */
  ask: Partial<Record<NbMode | "all", string>>;
  hint?: string;
  modes: NbMode[];
  phase: NbPhase;
  rows: number;
};

export const MODES: { id: NbMode; label: string; line: string }[] = [
  { id: "ideas", label: "ideas", line: "non-fiction — business, self-help, science, how-to" },
  { id: "story", label: "story", line: "a novel — plot, people, what it's really about" },
  { id: "life", label: "a life", line: "memoir, biography, history — real people, real turns" },
];
export const isMode = (v: unknown): v is NbMode => v === "ideas" || v === "story" || v === "life";

const ALL: NbMode[] = ["ideas", "story", "life"];

export const SECTIONS: NbSection[] = [
  // ---------------------------------------------------------------- before
  {
    id: "why", title: "Why this one, why now", phase: "before", modes: ALL, rows: 2,
    ask: { all: "What made you pick it up?", ideas: "What problem should it help you with — Tal3at, your own product, teaching, you?" },
  },
  {
    id: "expect", title: "What I'm hoping for", phase: "before", modes: ALL, rows: 2,
    ask: { ideas: "What do you want to be able to do after it?", story: "What have you heard about it? What are you expecting?", life: "What do you want to understand about this person or time?" },
  },
  // ---------------------------------------------------------------- while
  {
    id: "frameworks", title: "Frameworks & models", phase: "while", modes: ["ideas"], rows: 5,
    ask: { ideas: "The lists, formulas and models the author keeps using — name each one and how it works." },
    hint: "e.g. a name, then its steps or parts, one per line",
  },
  {
    id: "lessons", title: "Key lessons", phase: "while", modes: ["ideas", "life"], rows: 6,
    ask: { ideas: "The ideas that matter, in your own words — one per line.", life: "What their life teaches — in your own words." },
    hint: "In your own words beats copying — that's what makes it stick.",
  },
  {
    id: "cast", title: "Who's who", phase: "while", modes: ["story", "life"], rows: 6,
    ask: { story: "Name — who they are to the story. Add people as they show up.", life: "The people who shaped them — name, and why they matter." },
    hint: "Long novels have a lot of names (Monte Cristo has many). This page is your map.",
  },
  {
    id: "sofar", title: "The story so far", phase: "while", modes: ["story"], rows: 5,
    ask: { story: "Where things stand, in a few lines — so you can pick it up again after a week away." },
  },
  {
    id: "timeline", title: "Timeline", phase: "while", modes: ["life"], rows: 5,
    ask: { life: "The turns of their life — year, what happened." },
  },
  {
    id: "predictions", title: "Predictions", phase: "while", modes: ["story"], rows: 3,
    ask: { story: "What you think will happen (and the page you guessed it on). Check them at the end." },
  },
  {
    id: "questions", title: "Questions & doubts", phase: "while", modes: ALL, rows: 3,
    ask: { ideas: "What you'd push back on, or want to test for yourself.", story: "Threads the story hasn't answered yet.", life: "What you'd ask them if you could." },
  },
  // ---------------------------------------------------------------- after
  {
    id: "three", title: "The book in three sentences", phase: "after", modes: ALL, rows: 3,
    ask: { all: "If you only had three sentences to describe it." },
  },
  {
    id: "themes", title: "What it's really about", phase: "after", modes: ["story"], rows: 3,
    ask: { story: "Under the plot — the themes. Revenge? Patience? Who gets to judge?" },
  },
  {
    id: "scenes", title: "Scenes I'll remember", phase: "after", modes: ["story", "life"], rows: 3,
    ask: { all: "The moments that stayed with you." },
  },
  {
    id: "felt", title: "How it made me feel", phase: "after", modes: ["story", "life"], rows: 2,
    ask: { all: "Honestly — moved, bored, angry, changed?" },
  },
  {
    id: "teach", title: "Teach it", phase: "after", modes: ALL, rows: 4,
    ask: { ideas: "Explain the main idea as if to a friend in two minutes — no jargon.", story: "Tell a friend why they should read it, without spoilers.", life: "Tell their story in two minutes." },
    hint: "If you can't explain it simply, that's the part to reread.",
  },
  {
    id: "impressions", title: "Impressions", phase: "after", modes: ALL, rows: 3,
    ask: { all: "What worked, what dragged, what surprised you." },
  },
  {
    id: "who", title: "Who should read it", phase: "after", modes: ALL, rows: 2,
    ask: { all: "Who would you hand it to — and who should skip it?" },
  },
  {
    id: "next", title: "Related & next", phase: "after", modes: ALL, rows: 2,
    ask: { all: "Books it reminds you of, or what it makes you want to read next." },
  },
];

/** The keys that live on the book itself (shown on the shelf and the finish card), edited from the notebook too. */
export const BOOK_FIELDS = [
  { id: "takeaway" as const, title: "The one idea worth keeping", ask: "If you remember one thing from it a year from now." },
  { id: "change" as const, title: "What I'll do differently", ask: "One thing in your life that changes because you read it." },
];

export const sectionsFor = (mode: NbMode, phase?: NbPhase) => SECTIONS.filter((s) => s.modes.includes(mode) && (!phase || s.phase === phase));
export const askOf = (s: NbSection, mode: NbMode) => s.ask[mode] ?? s.ask.all ?? s.title;
export const SECTION_IDS = new Set(SECTIONS.map((s) => s.id));

/** Which part of the notebook to open first: before you start, while reading, when finished. */
export function phaseOf(status: "queue" | "reading" | "done" | "dropped" | null): NbPhase {
  return status === "done" || status === "dropped" ? "after" : status === "reading" ? "while" : "before";
}

/** How full the notebook is for its mode (counts sections with something written + the two book fields). */
export function filled(mode: NbMode, fields: Record<string, string>, book: { takeaway: string | null; change: string | null }) {
  const secs = sectionsFor(mode);
  const done = secs.filter((s) => (fields[s.id] ?? "").trim()).length + (book.takeaway?.trim() ? 1 : 0) + (book.change?.trim() ? 1 : 0);
  return { done, total: secs.length + 2 };
}

/** A best guess at the mode from the title/author, only used until he picks one. */
export function guessMode(title: string, author: string | null): NbMode {
  const t = `${title} ${author ?? ""}`.toLowerCase();
  if (/\b(biography|memoir|autobiography|life of|history of|diary|letters)\b/.test(t)) return "life";
  if (/(\$|\bhow to\b|\bguide\b|\bhabits?\b|\bleads\b|\boffers?\b|\bmoney\b|\bbusiness\b|\bmarketing\b|\bsecrets\b|\bprinciples\b|\bthinking\b|\bmindset\b|\bstoic|\bmeditations\b|\brules\b|\bart of\b|\bbook of five rings\b|\bmyth of sisyphus\b|\bstoryworthy\b)/.test(t)) return "ideas";
  return "story";
}

// ---------------------------------------------------------------- takeaways: lessons you mean to use, resurfaced

export type TakeawayStatus = "idea" | "trying" | "habit" | "dropped";
export const TAKEAWAY_WORD: Record<TakeawayStatus, string> = { idea: "not tried yet", trying: "trying it", habit: "it's mine now", dropped: "let go" };
export const isTakeawayStatus = (v: unknown): v is TakeawayStatus => v === "idea" || v === "trying" || v === "habit" || v === "dropped";
export type Takeaway = { id: string; book_id: string; text: string; use_for: string | null; status: TakeawayStatus; interval: number; next_review: ISODate; created: ISODate };

/**
 * After a review: "used it" stretches the gap (×2.5, ≥ 3 days) and moves an idea to "trying"; "not yet" brings it back
 * in 3 days; "it's mine now" retires it from review (habit).
 */
export function reviewTakeaway(t: Pick<Takeaway, "interval" | "status">, outcome: "used" | "notyet" | "habit", today: ISODate) {
  if (outcome === "habit") return { status: "habit" as TakeawayStatus, interval: t.interval, next_review: addDays(today, 3650) };
  if (outcome === "notyet") return { status: t.status, interval: Math.max(1, t.interval), next_review: addDays(today, 3) };
  const interval = Math.max(3, Math.round(Math.max(1, t.interval) * 2.5));
  return { status: (t.status === "idea" ? "trying" : t.status) as TakeawayStatus, interval: Math.min(interval, 180), next_review: addDays(today, Math.min(interval, 180)) };
}

/** Takeaways due today (ideas and ones being tried), oldest due first. */
export const dueTakeaways = <T extends Pick<Takeaway, "status" | "next_review">>(ts: T[], today: ISODate, n = 3) =>
  ts.filter((t) => (t.status === "idea" || t.status === "trying") && t.next_review <= today).sort((a, b) => a.next_review.localeCompare(b.next_review)).slice(0, n);

/** "For" labels he has used before (Tal3at, my product…), most used first — offered as one-tap chips. */
export function forLabels(ts: Pick<Takeaway, "use_for">[]) {
  const m = new Map<string, { label: string; n: number }>();
  for (const t of ts) {
    const v = (t.use_for ?? "").trim();
    if (!v) continue;
    const k = v.toLowerCase();
    m.set(k, { label: m.get(k)?.label ?? v, n: (m.get(k)?.n ?? 0) + 1 });
  }
  return [...m.values()].sort((a, b) => b.n - a.n).map((x) => x.label);
}

/** Group takeaways by what they're for ("everything for Tal3at"). Untagged ones go under "anything". */
export function byUse<T extends Pick<Takeaway, "use_for" | "status">>(ts: T[]) {
  const m = new Map<string, T[]>();
  for (const t of ts) {
    if (t.status === "dropped") continue;
    const k = (t.use_for ?? "").trim() || "anything";
    const key = [...m.keys()].find((x) => x.toLowerCase() === k.toLowerCase()) ?? k;
    m.set(key, [...(m.get(key) ?? []), t]);
  }
  return [...m.entries()].sort((a, b) => (a[0] === "anything" ? 1 : b[0] === "anything" ? -1 : b[1].length - a[1].length));
}

// ---------------------------------------------------------------- where you're at

/** Progress on one book: done %, days in, average per reading day, and when it lands at that pace. */
export function bookStats(
  b: { pages: number; current: number; started: ISODate | null; finished: ISODate | null; status: string },
  sessions: { date: ISODate; pages: number; minutes: number }[],
  today: ISODate,
  audio: boolean,
) {
  const amount = (s: { pages: number; minutes: number }) => (audio ? s.minutes || s.pages : s.pages || 0);
  const days = new Set(sessions.filter((s) => amount(s) > 0 && (!b.started || s.date >= b.started)).map((s) => s.date));
  const total = sessions.reduce((a, s) => a + amount(s), 0);
  const pct = Math.max(0, Math.min(100, Math.round((b.current / Math.max(1, b.pages)) * 100)));
  const since = b.started ? Math.max(1, Math.round((Date.parse(b.finished ?? today) - Date.parse(b.started)) / 864e5) + 1) : 0;
  const perDay = since ? Math.round((b.current / since) * 10) / 10 : 0;
  const left = Math.max(0, b.pages - b.current);
  const eta = b.status === "reading" && perDay > 0 && left > 0 ? addDays(today, Math.ceil(left / perDay)) : null;
  return { pct, left, readingDays: days.size, logged: total, daysIn: since, perDay, eta };
}
