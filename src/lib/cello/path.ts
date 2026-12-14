// The path through all four courses, what each heard lecture unlocks, spaced-repetition cards, quizzes, and the
// Spotify chapter matcher. Pure — tested in tests/cello.test.ts.
import { addDays, diffDays, type ISODate } from "../dates.ts";
import { FUND } from "./fund.ts";
import { LISTEN } from "./listen.ts";
import { ORCH } from "./orch.ts";
import { PIANO } from "./piano.ts";
import type { CardRef, Course, CourseId, EraId, Lecture, Q } from "./types.ts";
import { COMPOSERS, STORIES, TERMS } from "./world.ts";

export const COURSES: Course[] = [
  { id: "fund", title: "Understanding the Fundamentals of Music", short: "Fundamentals", lectures: FUND },
  { id: "listen", title: "How to Listen to and Understand Great Music", short: "How to Listen", lectures: LISTEN },
  { id: "orch", title: "The 30 Greatest Orchestral Works", short: "30 Orchestral", lectures: ORCH },
  { id: "piano", title: "The 23 Greatest Solo Piano Works", short: "23 Piano", lectures: PIANO },
];

export const ALL_LECTURES: Lecture[] = COURSES.flatMap((c) => c.lectures);
const BY_ID = new Map(ALL_LECTURES.map((l) => [l.id, l]));
export const lecture = (id: string) => BY_ID.get(id);
export const courseOf = (id: CourseId) => COURSES.find((c) => c.id === id)!;

const r = (course: string, from: number, to = from) => Array.from({ length: to - from + 1 }, (_, i) => `${course}-${String(from + i).padStart(2, "0")}`);

/**
 * One path through all 120 lectures: Fundamentals first (the vocabulary), How to Listen as the spine, and the
 * orchestral and piano works slotted in when the spine reaches their era.
 */
export const PATH: string[] = [
  ...r("fund", 1, 16),
  ...r("listen", 1, 16),
  ...r("orch", 1, 4), ...r("piano", 1, 3),
  ...r("listen", 17, 27),
  ...r("orch", 5, 7), ...r("piano", 4),
  ...r("listen", 28, 32),
  ...r("orch", 8, 10), ...r("piano", 5, 6),
  ...r("listen", 33, 34),
  ...r("orch", 11, 13), ...r("piano", 7, 10),
  ...r("listen", 35, 42),
  ...r("orch", 14, 17), ...r("piano", 13, 14),
  ...r("listen", 43),
  ...r("piano", 11, 12), ...r("orch", 18, 20), ...r("orch", 27),
  ...r("listen", 44),
  ...r("orch", 21), ...r("piano", 15), ...r("orch", 24), ...r("piano", 21), ...r("piano", 20),
  ...r("listen", 45),
  ...r("orch", 22, 23),
  ...r("listen", 46),
  ...r("orch", 25), ...r("piano", 16, 19), ...r("orch", 28),
  ...r("listen", 47),
  ...r("orch", 26),
  ...r("listen", 48),
  ...r("orch", 29, 31), ...r("piano", 22, 23), ...r("orch", 32), ...r("piano", 24),
];

/** The next lecture on the path he hasn't heard. */
export function nextUp(heard: Set<string>): Lecture | null {
  const id = PATH.find((x) => !heard.has(x));
  return id ? lecture(id)! : null;
}

export function eraProgress(heard: Set<string>): { era: EraId; done: number; total: number }[] {
  const eras: EraId[] = ["basics", "early", "renaissance", "baroque", "classical", "romantic", "modern"];
  return eras.map((era) => {
    const ls = ALL_LECTURES.filter((l) => l.era === era);
    return { era, done: ls.filter((l) => heard.has(l.id)).length, total: ls.length };
  });
}

/** What heard lectures unlock: their glossary terms, composers and stories. */
export function unlocked(heard: Set<string>) {
  const terms = new Set<string>();
  const composers = new Set<string>();
  const stories = new Set<string>();
  for (const id of heard) {
    const l = lecture(id);
    if (!l) continue;
    l.terms?.forEach((t) => terms.add(t));
    l.composers?.forEach((c) => composers.add(c));
    l.stories?.forEach((s) => stories.add(s));
  }
  return { terms, composers, stories };
}

// ---------------------------------------------------------------- cards (spaced repetition)

export type Mine = { id: string; lecture_id: string | null; front: string; back: string };

/** Every card he can study: heard lectures' cards + the terms, composers and stories they unlock + his own. */
export function cardPool(heard: Set<string>, mine: Mine[]): CardRef[] {
  const out: CardRef[] = [];
  for (const id of PATH) {
    if (!heard.has(id)) continue;
    lecture(id)!.cards.forEach(([front, back], i) => out.push({ id: `${id}:${i}`, front, back, kind: "lecture", from: id }));
  }
  const u = unlocked(heard);
  for (const t of TERMS) if (u.terms.has(t.id)) out.push({ id: `t:${t.id}`, front: `${t.term}?`, back: t.means, kind: "term" });
  for (const c of COMPOSERS)
    if (u.composers.has(c.id)) out.push({ id: `p:${c.id}`, front: `${c.name} — when, where, why?`, back: `${c.years}, ${c.from}. ${c.known}`, kind: "composer" });
  for (const s of STORIES) if (u.stories.has(s.id)) out.push({ id: `s:${s.id}`, front: `Tell it: ${s.title}`, back: s.text, kind: "story" });
  for (const m of mine) out.push({ id: `m:${m.id}`, front: m.front, back: m.back, kind: "mine", from: m.lecture_id ?? undefined });
  return out;
}

export type CardState = { card_id: string; due: ISODate; ivl: number; ease: number; reps: number; lapses: number };
export type Grade = 0 | 1 | 2 | 3; // again, hard, good, easy

/** SM-2-style scheduling, in days. */
export function review(s: CardState | null, grade: Grade, today: ISODate, cardId: string): CardState {
  const prev = s ?? { card_id: cardId, due: today, ivl: 0, ease: 2.5, reps: 0, lapses: 0 };
  let { ivl, ease, reps, lapses } = prev;
  if (grade === 0) {
    reps = 0;
    lapses += 1;
    ivl = 1;
    ease = Math.max(1.3, ease - 0.2);
  } else if (grade === 1) {
    ivl = Math.max(1, Math.round(Math.max(ivl, 1) * 1.2));
    ease = Math.max(1.3, ease - 0.15);
    reps += 1;
  } else if (grade === 2) {
    ivl = reps === 0 ? 1 : reps === 1 ? 3 : Math.round(ivl * ease);
    reps += 1;
  } else {
    ivl = reps === 0 ? 3 : Math.round(Math.max(ivl, 1) * ease * 1.3);
    ease = Math.min(3.2, ease + 0.15);
    reps += 1;
  }
  return { card_id: cardId, due: addDays(today, ivl), ivl, ease: Math.round(ease * 100) / 100, reps, lapses };
}

/** Today's session: due cards first (most overdue first), then up to `newPerDay` new cards in path order. */
export function session(pool: CardRef[], states: Map<string, CardState>, today: ISODate, newToday: number, newPerDay = 15) {
  const due = pool
    .filter((c) => states.has(c.id) && states.get(c.id)!.due <= today)
    .sort((a, b) => (states.get(a.id)!.due < states.get(b.id)!.due ? -1 : 1));
  const fresh = pool.filter((c) => !states.has(c.id)).slice(0, Math.max(0, newPerDay - newToday));
  return { due, fresh, queue: [...due, ...fresh] };
}

// ---------------------------------------------------------------- quizzes

/** Deterministic shuffle (so a quiz is the same on a refresh, different per lecture). */
export function seeded<T>(list: T[], seed: number): T[] {
  const a = [...list];
  let x = seed || 1;
  const rnd = () => ((x = (x * 1103515245 + 12345) % 2147483648), x / 2147483648);
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

const hash = (s: string) => [...s].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);

/** The lecture's own questions plus up to two drawn from its glossary terms; options shuffled. */
export function quizFor(l: Lecture, round = 0): Q[] {
  const seed = hash(l.id) + round * 97;
  const extra: Q[] = (l.terms ?? []).slice(0, 2).flatMap((tid, i) => {
    const t = TERMS.find((x) => x.id === tid);
    if (!t) return [];
    const others = seeded(TERMS.filter((x) => x.id !== tid), seed + i).slice(0, 3);
    return [{ q: `Which term means: “${t.means}”`, o: [t.term, ...others.map((o) => o.term)], a: 0, why: `${t.term}: ${t.means}` }];
  });
  return [...l.quiz, ...extra].map((qq, i) => {
    const order = seeded(qq.o.map((_, k) => k), seed + i * 13);
    return { ...qq, o: order.map((k) => qq.o[k]), a: order.indexOf(qq.a) };
  });
}

// ---------------------------------------------------------------- Spotify: course audiobooks → heard lectures

const norm = (s: string) => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, " ").trim();

/** Which course a Spotify audiobook is, by its title. */
export function courseFor(title: string): CourseId | null {
  const t = norm(title);
  if (t.includes("listen to and understand great music")) return "listen";
  if (t.includes("fundamentals of music")) return "fund";
  if (t.includes("greatest orchestral works")) return "orch";
  if (t.includes("greatest solo piano works")) return "piano";
  return null;
}

export type Chapter = { name: string; duration_ms: number; resume_point?: { fully_played?: boolean; resume_position_ms?: number } | null };

/** Lecture ids whose chapter is finished (fully played, or 90% through). Title match, then "Lecture N", then order. */
export function heardFromChapters(course: CourseId, chapters: Chapter[]): string[] {
  const lectures = courseOf(course).lectures;
  const done = (c: Chapter) => !!c.resume_point?.fully_played || (c.duration_ms > 0 && (c.resume_point?.resume_position_ms ?? 0) >= c.duration_ms * 0.9);
  const words = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve", "thirteen", "fourteen", "fifteen", "sixteen", "seventeen", "eighteen", "nineteen", "twenty"];
  const numberIn = (name: string): number | null => {
    const n = norm(name);
    const m = n.match(/\blecture (\d{1,2})\b/) ?? n.match(/^(\d{1,2})\b/);
    if (m) return Number(m[1]);
    const w = n.match(/\blecture ([a-z]+(?: [a-z]+)?)\b/);
    if (w) {
      const parts = w[1].split(" ");
      if (parts[0] === "twenty" || parts[0] === "thirty" || parts[0] === "forty") {
        const base = parts[0] === "twenty" ? 20 : parts[0] === "thirty" ? 30 : 40;
        const unit = parts[1] ? words.indexOf(parts[1]) : 0;
        return unit >= 0 && unit < 10 ? base + unit : null;
      }
      const k = words.indexOf(parts[0]);
      return k > 0 ? k : null;
    }
    return null;
  };
  const byTitle = (name: string) => {
    const n = norm(name);
    // the longest matching title wins ("Sonata Form, Part 1" over "Sonata Form")
    return lectures
      .filter((l) => norm(l.title).length >= 6 && n.includes(norm(l.title)))
      .sort((a, b) => b.title.length - a.title.length)[0];
  };
  const out = new Set<string>();
  const sameCount = chapters.length === lectures.length;
  chapters.forEach((c, i) => {
    if (!done(c)) return;
    const l = byTitle(c.name) ?? lectures.find((x) => x.n === numberIn(c.name)) ?? (sameCount ? lectures[i] : undefined);
    if (l) out.add(l.id);
  });
  return [...out];
}

// ---------------------------------------------------------------- streak-free rhythm (forgiving, like the read room)

/** Days in the last 7 with any cello-room activity (a lecture, a review, a quiz, a stamp). */
export function weekDots(activeDays: Set<ISODate>, today: ISODate) {
  return Array.from({ length: 7 }, (_, i) => {
    const d = addDays(today, i - 6);
    return { date: d, on: activeDays.has(d) };
  });
}

export const daysBetween = (a: ISODate, b: ISODate) => diffDays(b, a);
