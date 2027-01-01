// "one bar a day." (1 Jan 2027, his ask): Bach's Cello Suite No. 1 in G major, BWV 1007, learned one bar a day —
// practised slowly, memorised, repeated, then joined to the bars before it. Bar counts are per movement without repeats
// (Prélude 42, Allemande 32, Courante 42, Sarabande 16, Menuet I 24, Menuet II 24, Gigue 36 = 216); check them against
// his own edition. He asked for a streak here, so this is the one counted run in the cello room — kind as ever: a missed
// day restarts only the run, never the bars, no red. Pure rules, tested in tests/bach.test.ts.
import { addDays, dow } from "../dates.ts";

export const BACH_START = "2027-01-01";
export const SUITE = [
  { id: "prelude", name: "Prélude", bars: 42 },
  { id: "allemande", name: "Allemande", bars: 32 },
  { id: "courante", name: "Courante", bars: 42 },
  { id: "sarabande", name: "Sarabande", bars: 16 },
  { id: "menuet1", name: "Menuet I", bars: 24 },
  { id: "menuet2", name: "Menuet II", bars: 24 },
  { id: "gigue", name: "Gigue", bars: 36 },
] as const;
export type Movement = (typeof SUITE)[number]["id"];
export const SUITE_BARS = SUITE.reduce((a, m) => a + m.bars, 0);
export const isMovement = (v: unknown): v is Movement => SUITE.some((m) => m.id === v);
export const movement = (id: string) => SUITE.find((m) => m.id === id) ?? SUITE[0];

/** A learned bar. `known` = marked as already known ("I already know up to…"): counts toward the suite, not the run. */
export type BarRow = { piece: Movement; bar: number; learned_on: string; known: boolean };
export type BarRef = { piece: Movement; name: string; bar: number; of: number; index: number };

const key = (p: string, b: number) => `${p}:${b}`;

/** Every bar of the suite in playing order. */
export function allBars(): BarRef[] {
  const out: BarRef[] = [];
  for (const m of SUITE) for (let b = 1; b <= m.bars; b++) out.push({ piece: m.id, name: m.name, bar: b, of: m.bars, index: out.length + 1 });
  return out;
}

const weekStart = (d: string) => addDays(d, -((dow(d) + 1) % 7));

export type BachStats = {
  learned: number;
  total: number;
  next: BarRef | null; // the next bar to learn
  today: BarRef[]; // bars learned today
  doneToday: boolean;
  current: number; // days in a row with a new bar (through today once done, else through yesterday)
  longest: number;
  week: number; // days with a new bar this Sat → Fri week
  weekDays: { date: string; done: boolean; future: boolean }[];
  perMovement: { id: Movement; name: string; bars: number; learned: number }[];
  finishOn: string | null; // at one bar a day from here
};

export function bachStats(rows: BarRow[], today: string): BachStats {
  const learnedSet = new Set(rows.filter((r) => r.learned_on <= today).map((r) => key(r.piece, r.bar)));
  const bars = allBars();
  const next = bars.find((b) => !learnedSet.has(key(b.piece, b.bar))) ?? null;
  const days = new Set(rows.filter((r) => !r.known && r.learned_on >= BACH_START && r.learned_on <= today).map((r) => r.learned_on));
  const today_ = rows
    .filter((r) => !r.known && r.learned_on === today)
    .map((r) => bars.find((b) => b.piece === r.piece && b.bar === r.bar)!)
    .filter(Boolean)
    .sort((a, b) => a.index - b.index);
  let current = 0;
  for (let d = days.has(today) ? today : addDays(today, -1); days.has(d); d = addDays(d, -1)) current++;
  let longest = 0;
  let run = 0;
  const sorted = [...days].sort();
  sorted.forEach((d, i) => {
    run = i > 0 && addDays(sorted[i - 1], 1) === d ? run + 1 : 1;
    longest = Math.max(longest, run);
  });
  const ws = weekStart(today);
  const weekDays = [...Array(7)].map((_, i) => {
    const d = addDays(ws, i);
    return { date: d, done: days.has(d), future: d > today };
  });
  const left = bars.length - learnedSet.size;
  return {
    learned: learnedSet.size,
    total: bars.length,
    next,
    today: today_,
    doneToday: days.has(today),
    current,
    longest,
    week: weekDays.filter((x) => x.done).length,
    weekDays,
    perMovement: SUITE.map((m) => ({ id: m.id, name: m.name, bars: m.bars, learned: [...learnedSet].filter((k) => k.startsWith(`${m.id}:`)).length })),
    finishOn: left ? addDays(today, days.has(today) ? left : left - 1) : null,
  };
}

/** "I already know up to bar N of <movement>": every bar before it in the suite, as known. */
export function knownUpTo(piece: Movement, bar: number): { piece: Movement; bar: number }[] {
  const all = allBars();
  const at = all.find((b) => b.piece === piece && b.bar === Math.min(bar, movement(piece).bars));
  if (!at) return [];
  return all.filter((b) => b.index <= at.index).map((b) => ({ piece: b.piece, bar: b.bar }));
}
