// The cello room's shared shapes. Content (lectures, composers, terms, stories, pieces) is written by hand in
// src/lib/cello/*.ts — my own words, built from the course lecture lists and his two guidebooks, never copied text.

export type CourseId = "fund" | "listen" | "orch" | "piano";
export type EraId = "basics" | "early" | "renaissance" | "baroque" | "classical" | "romantic" | "modern";

/** A multiple-choice question: `a` = index of the right option. */
export type Q = { q: string; o: string[]; a: number; why: string };

/** A piece to hear: `q` is the Spotify search text. */
export type Piece = { id: string; title: string; by: string; q: string; era: EraId; cello?: boolean };

export type Lecture = {
  id: string; // "fund-01", "listen-23", "orch-20", "piano-08"
  course: CourseId;
  n: number;
  title: string;
  era: EraId;
  gist: string; // one or two sentences: the point of the lecture
  listen: string[]; // piece ids (pieces.ts)
  cards: [string, string][]; // front, back
  quiz: Q[];
  terms?: string[]; // glossary ids
  composers?: string[]; // composer ids
  stories?: string[]; // story ids
};

export type Course = { id: CourseId; title: string; short: string; lectures: Lecture[] };

export type Composer = {
  id: string;
  name: string;
  years: string;
  from: string;
  era: EraId;
  known: string; // what to know them for, one line
  works: string[]; // a few names
  influences?: string[]; // composer ids who shaped them
};

export type Term = { id: string; term: string; means: string };

export type Story = { id: string; title: string; composer?: string; text: string; tell: string };

export type FormTemplate = { id: string; name: string; sections: string[]; hint: string; pieces: string[] };

export type CardRef = { id: string; front: string; back: string; kind: "lecture" | "term" | "composer" | "story" | "mine"; from?: string };
