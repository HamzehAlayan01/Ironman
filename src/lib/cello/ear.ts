// Ear-trainer questions: intervals, chord qualities, cadences, major vs minor. Pure; the page plays the notes with
// Web Audio. Notes are MIDI numbers (60 = middle C); a question is a list of steps, each step one or more notes.

export type Drill = "interval" | "chord" | "cadence" | "mode";
export type EarQ = { drill: Drill; steps: number[][]; answer: string; options: string[]; harmonic?: boolean };

export const INTERVALS: [string, number][] = [
  ["minor 2nd", 1], ["major 2nd", 2], ["minor 3rd", 3], ["major 3rd", 4], ["perfect 4th", 5], ["tritone", 6],
  ["perfect 5th", 7], ["minor 6th", 8], ["major 6th", 9], ["minor 7th", 10], ["major 7th", 11], ["octave", 12],
];
const LEVEL_INTERVALS: Record<number, string[]> = {
  1: ["major 3rd", "perfect 5th", "octave"],
  2: ["minor 3rd", "major 3rd", "perfect 4th", "perfect 5th", "major 6th", "octave"],
  3: INTERVALS.map(([n]) => n),
};
const CHORDS: [string, number[]][] = [
  ["major", [0, 4, 7]],
  ["minor", [0, 3, 7]],
  ["diminished", [0, 3, 6]],
  ["augmented", [0, 4, 8]],
];
// in C major, voiced simply: tonic, subdominant, dominant, supertonic, submediant
const I = [48, 64, 67, 72], IV = [53, 65, 69, 72], V = [55, 62, 67, 71], ii = [50, 65, 69, 74], vi = [57, 64, 69, 72];
const CADENCES: [string, number[][]][] = [
  ["authentic (V → I)", [I, IV, V, I]],
  ["half (ends on V)", [I, IV, ii, V]],
  ["deceptive (V → vi)", [I, IV, V, vi]],
  ["plagal (IV → I)", [I, V, IV, I]],
];

function rng(seed: number) {
  let x = seed || 1;
  return () => ((x = (x * 1103515245 + 12345) % 2147483648), x / 2147483648);
}
const pick = <T,>(r: () => number, a: T[]) => a[Math.floor(r() * a.length)];

export function earQuestion(drill: Drill, level: 1 | 2 | 3, seed: number): EarQ {
  const r = rng(seed);
  if (drill === "interval") {
    const names = LEVEL_INTERVALS[level];
    const name = pick(r, names);
    const semis = INTERVALS.find(([n]) => n === name)![1];
    const root = 52 + Math.floor(r() * 14);
    const harmonic = level === 3 && r() < 0.3;
    return { drill, steps: harmonic ? [[root, root + semis]] : [[root], [root + semis]], answer: name, options: names, harmonic };
  }
  if (drill === "chord") {
    const kinds = level === 1 ? CHORDS.slice(0, 2) : CHORDS;
    const [name, shape] = pick(r, kinds);
    const root = 52 + Math.floor(r() * 10);
    const notes = shape.map((s) => root + s);
    // level 2+: hear it broken first, then together
    return { drill, steps: level === 1 ? [notes] : [[notes[0]], [notes[1]], [notes[2]], notes], answer: name, options: kinds.map(([n]) => n) };
  }
  if (drill === "cadence") {
    const set = level === 1 ? CADENCES.slice(0, 2) : CADENCES;
    const [name, chords] = pick(r, set);
    const shift = Math.floor(r() * 5) - 2; // move the key a little so it's not always C
    return { drill, steps: chords.map((c) => c.map((n) => n + shift)), answer: name, options: set.map(([n]) => n) };
  }
  // mode: a scale up, major or natural minor (level 3 adds harmonic minor)
  const scales: [string, number[]][] = [
    ["major", [0, 2, 4, 5, 7, 9, 11, 12]],
    ["minor", [0, 2, 3, 5, 7, 8, 10, 12]],
    ...(level === 3 ? ([["harmonic minor", [0, 2, 3, 5, 7, 8, 11, 12]]] as [string, number[]][]) : []),
  ];
  const [name, shape] = pick(r, scales);
  const root = 55 + Math.floor(r() * 7);
  return { drill: "mode", steps: shape.map((s) => [root + s]), answer: name, options: scales.map(([n]) => n) };
}

export const midiToHz = (m: number) => 440 * Math.pow(2, (m - 69) / 12);
