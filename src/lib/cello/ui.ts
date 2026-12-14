// Small helpers the cello pages share (not imported by tests).
import { COURSES, PATH, lecture } from "./path";
import { piece } from "./pieces";
import type { CourseId } from "./types";

export const spotifySearch = (q: string) => `https://open.spotify.com/search/${encodeURIComponent(q)}`;

const GREENBERG: Record<CourseId, string> = {
  fund: "Greenberg Understanding the Fundamentals of Music",
  listen: "Greenberg How to Listen to and Understand Great Music",
  orch: "Greenberg 30 Greatest Orchestral Works",
  piano: "Greenberg 23 Greatest Solo Piano Works",
};
export const courseSearch = (c: CourseId) => spotifySearch(GREENBERG[c]);
export const courseShort = (c: CourseId) => COURSES.find((x) => x.id === c)!.short;

/** Pieces from the lectures he's heard, in path order, no repeats. */
export function metPieces(heard: Set<string>) {
  const seen = new Set<string>();
  const out: { id: string; title: string; by: string }[] = [];
  for (const id of PATH) {
    if (!heard.has(id)) continue;
    for (const pid of lecture(id)!.listen) {
      const p = piece(pid);
      if (p && !seen.has(pid)) (seen.add(pid), out.push({ id: p.id, title: p.title, by: p.by }));
    }
  }
  return out;
}

/** The first lecture on the path that brings in a composer / term / story — "hear lecture N to unlock". */
export function firstLectureWith(kind: "composers" | "terms" | "stories", id: string) {
  const lid = PATH.find((x) => lecture(x)![kind]?.includes(id));
  return lid ? lecture(lid)! : null;
}

export const lectureNo = (id: string) => PATH.indexOf(id) + 1;
