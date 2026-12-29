// The life room: a daily moment, a story workshop, rehearsal, a library. Pure and tested. Inspired by the broad idea of
// keeping a daily note of moments worth telling; every prompt, question and check here is written fresh for this app —
// no text or exercises copied from any book. Gentle on purpose: no streak, no red, nothing is ever "missed".

import { addDays, type ISODate } from "./dates.ts";

export type LifeStatus = "none" | "seed" | "progress" | "ready" | "told";
export const STATUS_WORD: Record<LifeStatus, string> = {
  none: "just a day",
  seed: "a story seed",
  progress: "still exploring",
  ready: "ready to tell",
  told: "told",
};
export type Beats = { orient?: string; situation?: string; build?: string; turn?: string; ending?: string };
export type Coach = Partial<Record<CoachKey, string>>;
export type EntryKind = "day" | "memory";
export type Entry = {
  id: string;
  /** a day's moment, or a story from any time (old memories — not tied to the day it was written) */
  kind: EntryKind;
  /** for memories: when it happened, in his words ("summer 2014", "grade 5") */
  happened: string | null;
  /** day: the day itself · memory: the day he wrote it down (for sorting) */
  date: ISODate;
  title: string | null;
  body: string | null;
  time: string | null;
  place: string | null;
  people: string[];
  people_private: boolean;
  emotions: string[];
  senses: string | null;
  tags: string[];
  status: LifeStatus;
  retell: string | null;
  coach: Coach;
  beats: Beats;
  story: string | null;
  spoken: string | null;
  updated_at: string;
};
export type Version = { id: string; entry_id: string; label: string | null; story: string | null; spoken: string | null; beats: Beats; created_at: string };
export type Telling = { id: string; entry_id: string; date: ISODate; seconds: number | null; audio: string | null; review: Record<string, "yes" | "not yet">; note: string | null; url?: string | null };

export const STATUSES: LifeStatus[] = ["none", "seed", "progress", "ready", "told"];
export const isStatus = (v: unknown): v is LifeStatus => STATUSES.includes(v as LifeStatus);

// ---------------------------------------------------------------- capture: optional prompts, one at a time

/** Small, ordinary-day prompts. None is required; an ordinary moment is enough. */
export const PROMPTS = [
  "What moment from today keeps replaying in your head?",
  "What did someone say or do that surprised you?",
  "When did you feel different at the end of a moment than at its start?",
  "What small detail would you mention if you told a friend about today?",
  "Did anything make you laugh, cringe, feel proud, or change your mind?",
  "Who did you notice today, and what were they doing?",
  "What did you almost not do today?",
  "Where were you when the day turned, even slightly?",
  "What did you want today that you didn't get — or did?",
  "What's one thing you saw that nobody else seemed to notice?",
  "What did you say that you're still thinking about?",
  "What surprised you about yourself today?",
  "Which ten seconds of today would you keep if you could keep only ten?",
  "What was the most ordinary moment today that still felt like something?",
  "What did a stranger do today?",
  "What did today smell, sound or feel like at one exact moment?",
];

/** Today's prompt (and the next ones when he asks for another), steady for the day. */
export function promptsFor(date: ISODate): string[] {
  const k = Number(date.replaceAll("-", "")) % PROMPTS.length;
  return [...PROMPTS.slice(k), ...PROMPTS.slice(0, k)];
}

export const EMOTIONS = ["calm", "proud", "embarrassed", "grateful", "annoyed", "surprised", "nervous", "relieved", "sad", "amused", "tender", "lonely", "hopeful", "ashamed", "free"];

// ---------------------------------------------------------------- the coach: one question at a time, never filling in

export type CoachKey = "want" | "obstacle" | "stakes" | "turn" | "before" | "after" | "details" | "cut" | "why";
/** `tool` = the Storyworthy idea behind the question (src/lib/storyworthy.ts). */
export const COACH: { key: CoachKey; q: string; hint: string; tool: string }[] = [
  { key: "want", q: "In that moment, what did you want?", hint: "Something small counts: to be left alone, to look calm, to get home.", tool: "elephant" },
  { key: "obstacle", q: "What got in the way of it?", hint: "A person, a situation, or something in you.", tool: "butthen" },
  { key: "stakes", q: "What could you have lost — even just a feeling, or how someone saw you?", hint: "Stakes can be quiet. Name them anyway.", tool: "backpack" },
  { key: "turn", q: "Where exactly did something change, or become clear?", hint: "Try to find the second, not the scene: a sentence, a look, a sound.", tool: "five" },
  { key: "before", q: "Before that moment, what did you believe or expect?", hint: "About yourself, about them, about how it would go.", tool: "opposite" },
  { key: "after", q: "And after it — what did you understand, or feel differently?", hint: "It's fine if it's small, or still unclear.", tool: "ending" },
  { key: "details", q: "What concrete details do you remember? What you saw, heard, held, smelled.", hint: "Two or three real ones beat ten general ones.", tool: "place" },
  { key: "cut", q: "What could you leave out because it pulls away from that one moment?", hint: "Backstory, side characters, the part you'd explain.", tool: "truth" },
  { key: "why", q: "Why would you want someone else to hear this?", hint: "Not a moral — just why it matters to you.", tool: "small" },
];

/** The next unanswered question (or null when every one has an answer). */
export function nextQuestion(c: Coach): number | null {
  const i = COACH.findIndex((q) => !(c[q.key] ?? "").trim());
  return i < 0 ? null : i;
}

/** What's still missing from the raw moment — said as questions, never guessed. */
export function gaps(e: Pick<Entry, "body" | "place" | "time" | "people" | "coach"> & { happened?: string | null }): string[] {
  const out: string[] = [];
  if (!e.place && !/\b(at|in|on)\s+(the|a|my)\b/i.test(e.body ?? "")) out.push("Where were you? A listener needs to stand somewhere.");
  if (!e.time && !e.happened && !/\b(morning|noon|afternoon|evening|night|am|pm|\d{1,2}:\d{2})\b/i.test(e.body ?? "")) out.push("When was it — roughly what time of day?");
  if (!(e.coach.turn ?? "").trim()) out.push("Which exact moment did it change? (the coach's fourth question)");
  if (!(e.coach.want ?? "").trim()) out.push("What did you want going in?");
  return out;
}

// ---------------------------------------------------------------- shaping: the beats, and plain checks on a draft

export const BEATS: { key: keyof Beats; label: string; hint: string; from: CoachKey[]; tool: string }[] = [
  { key: "orient", label: "Where, who, what you wanted", hint: "You, doing something, somewhere — then what you wanted.", from: ["want"], tool: "forward" },
  { key: "situation", label: "The situation", hint: "Only the backstory the moment needs.", from: ["obstacle", "stakes"], tool: "elephant" },
  { key: "build", label: "Toward the moment", hint: "Slow down as you get close — this is where the detail goes.", from: ["details", "before"], tool: "hourglass" },
  { key: "turn", label: "What changed", hint: "The second it shifted.", from: ["turn"], tool: "five" },
  { key: "ending", label: "Where it leaves you", hint: "The opposite of how you started. No moral.", from: ["after", "why"], tool: "ending" },
];

const words = (t: string) => t.trim().split(/\s+/).filter(Boolean);
/** Plain checks an editor would point at — counts, never judgements. */
export function checks(text: string | null) {
  const t = text ?? "";
  const n = words(t).length;
  const sentences = t.split(/(?<=[.!?])\s+/).filter((s) => s.trim());
  const long = sentences.filter((s) => words(s).length > 35).length;
  const andThen = (t.match(/\band then\b/gi) ?? []).length;
  const opener = sentences[0] ?? "";
  return {
    words: n,
    /** at ~140 spoken words a minute */
    minutes: Math.round((n / 140) * 10) / 10,
    longSentences: long,
    andThen,
    /** an opening longer than 30 words often means explaining before the interesting part */
    longOpening: words(opener).length > 30,
  };
}

/** Word-level diff (LCS) between two versions: what was kept, added, removed. */
export function diffWords(a: string, b: string): { t: "same" | "add" | "del"; w: string }[] {
  const A = words(a).slice(0, 1500);
  const B = words(b).slice(0, 1500);
  const n = A.length;
  const m = B.length;
  const L: number[][] = Array.from({ length: n + 1 }, () => new Array(m + 1).fill(0));
  for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) L[i][j] = A[i] === B[j] ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1]);
  const out: { t: "same" | "add" | "del"; w: string }[] = [];
  let i = 0;
  let j = 0;
  while (i < n && j < m) {
    if (A[i] === B[j]) (out.push({ t: "same", w: A[i] }), i++, j++);
    else if (L[i + 1][j] >= L[i][j + 1]) out.push({ t: "del", w: A[i++] });
    else out.push({ t: "add", w: B[j++] });
  }
  while (i < n) out.push({ t: "del", w: A[i++] });
  while (j < m) out.push({ t: "add", w: B[j++] });
  return out;
}

// ---------------------------------------------------------------- rehearsal: kind self-review, never a score

export const REVIEW_QS = [
  { key: "opening", q: "Was the opening easy to follow?" },
  { key: "early", q: "Did you get to the interesting part without explaining too much first?" },
  { key: "picture", q: "Could a listener picture the key moment?" },
  { key: "ending", q: "Did the ending land naturally?" },
  { key: "voice", q: "Did it still sound like you?" },
];

// ---------------------------------------------------------------- consistency without pressure

/** The last `n` days, newest last, with whether each has an entry. */
/** Days only — memories never fill a day in the strip or the week. */
export const daysOnly = <T extends Pick<Entry, "kind">>(es: T[]) => es.filter((e) => e.kind === "day");

export function strip(dates: Set<ISODate>, today: ISODate, n = 21) {
  return [...Array(n)].map((_, k) => {
    const d = addDays(today, k - (n - 1));
    return { date: d, has: dates.has(d) };
  });
}

/** Days since the last entry before today (null if none). Used only to say "welcome back" — never to scold. */
export function gapBefore(dates: ISODate[], today: ISODate): number | null {
  const prev = dates.filter((d) => d < today).sort().at(-1);
  if (!prev) return null;
  return Math.round((Date.parse(today) - Date.parse(prev)) / 864e5);
}

/** Weeks run Saturday → Friday, like the rest of the app. */
export function weekOf(d: ISODate): { start: ISODate; end: ISODate; days: ISODate[] } {
  const w = new Date(`${d}T12:00:00Z`).getUTCDay();
  const start = addDays(d, -((w + 1) % 7));
  return { start, end: addDays(start, 6), days: [...Array(7)].map((_, k) => addDays(start, k)) };
}

/** An older moment to bring back on review day: about a month ago, else a year ago, else the oldest; steady per date. */
export function resurfaceOne(entries: Pick<Entry, "date" | "id">[], today: ISODate) {
  const older = entries.filter((e) => e.date < addDays(today, -14));
  if (!older.length) return null;
  const near = (target: ISODate) => older.filter((e) => Math.abs(Date.parse(e.date) - Date.parse(target)) <= 10 * 864e5);
  const pool = near(addDays(today, -365)).length ? near(addDays(today, -365)) : near(addDays(today, -30)).length ? near(addDays(today, -30)) : older;
  return pool[Number(today.replaceAll("-", "")) % pool.length];
}

/** Things he keeps coming back to (tags, people, feelings, places) — counts, not conclusions. */
export function themes(entries: Pick<Entry, "tags" | "people" | "emotions" | "place">[], top = 6) {
  const count = (pick: (e: (typeof entries)[number]) => string[]) => {
    const m = new Map<string, number>();
    for (const e of entries) for (const v of pick(e)) if (v.trim()) m.set(v.trim().toLowerCase(), (m.get(v.trim().toLowerCase()) ?? 0) + 1);
    return [...m.entries()].filter(([, n]) => n >= 2).sort((a, b) => b[1] - a[1]).slice(0, top);
  };
  return { tags: count((e) => e.tags), people: count((e) => e.people), emotions: count((e) => e.emotions), places: count((e) => (e.place ? [e.place] : [])) };
}

/** Library filter, all client-side: text, status, tag, person, feeling, place, date range. */
export type LibFilter = { kind?: EntryKind | ""; q?: string; status?: LifeStatus | "stories" | ""; tag?: string; person?: string; emotion?: string; place?: string; from?: ISODate; to?: ISODate };
export function filterEntries<T extends Entry>(entries: T[], f: LibFilter): T[] {
  const q = (f.q ?? "").trim().toLowerCase();
  const eq = (a: string, b?: string) => !b || a.toLowerCase() === b.toLowerCase();
  return entries.filter((e) => {
    if (f.kind && e.kind !== f.kind) return false;
    if (f.status === "stories" ? !["seed", "progress", "ready", "told"].includes(e.status) : f.status && e.status !== f.status) return false;
    if (f.tag && !e.tags.some((t) => eq(t, f.tag))) return false;
    if (f.person && !e.people.some((p) => eq(p, f.person))) return false;
    if (f.emotion && !e.emotions.some((x) => eq(x, f.emotion))) return false;
    if (f.place && !eq(e.place ?? "", f.place)) return false;
    if (f.from && e.date < f.from) return false;
    if (f.to && e.date > f.to) return false;
    if (q) {
      const hay = [e.title, e.body, e.happened, e.story, e.spoken, e.place, ...e.tags, ...(e.people_private ? [] : e.people), ...e.emotions].join(" ").toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });
}

/** Names shown as initials when he marked the people in an entry private. */
export const shownPeople = (e: Pick<Entry, "people" | "people_private">) => (e.people_private ? e.people.map((p) => `${p.trim().charAt(0).toUpperCase()}.`) : e.people);

// ---------------------------------------------------------------- an optional reminder, owned by his own calendar

/** A daily calendar event (.ics) at the time he picks — his calendar reminds him; the app never pushes anything. */
export function reminderIcs(time: string, start: ISODate): string {
  const [h, m] = /^\d{1,2}:\d{2}$/.test(time) ? time.split(":").map(Number) : [21, 30];
  const hh = String(h).padStart(2, "0");
  const mm = String(m).padStart(2, "0");
  const d = start.replaceAll("-", "");
  const end = `${String((h + (m + 5 >= 60 ? 1 : 0)) % 24).padStart(2, "0")}${String((m + 5) % 60).padStart(2, "0")}00`;
  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//htc//life//EN",
    "BEGIN:VEVENT",
    `UID:life-moment-${d}@htc`,
    `DTSTAMP:${d}T000000Z`,
    `DTSTART;TZID=Asia/Amman:${d}T${hh}${mm}00`,
    `DTEND;TZID=Asia/Amman:${d}T${end}`,
    "RRULE:FREQ=DAILY",
    "SUMMARY:One moment from today",
    "DESCRIPTION:A few minutes in the life room. Small is fine.",
    "BEGIN:VALARM",
    "TRIGGER:PT0M",
    "ACTION:DISPLAY",
    "DESCRIPTION:One moment from today",
    "END:VALARM",
    "END:VEVENT",
    "END:VCALENDAR",
    "",
  ].join("\r\n");
}
