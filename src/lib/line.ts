// "the line." (31 Dec, his ask): clean days for the 2027 goal he keeps private on screen. Only slips are stored
// (settings.slips); every other day from LINE_START up to yesterday counts as clean. Today is still open.
// Two numbers, never one resetting streak (abstinence-violation effect): clean days this year + longest stretch.
// The current stretch is what earns the Jazzmaster (100 in a row) — a slip restarts that count, never the year.
import { addDays, diffDays } from "./dates.ts";

export const LINE_START = "2027-01-01";
export const JAZZ_DAYS = 100;

export type LineStats = {
  started: boolean;
  daysIn: number; // days counted so far (start → yesterday)
  clean: number; // of those, without a slip
  current: number; // clean days in a row up to yesterday
  longest: number;
  slips: string[]; // within the counted window, newest first
  slippedToday: boolean;
};

export function lineStats(slipsIn: string[], today: string, start = LINE_START): LineStats {
  const slips = [...new Set(slipsIn)].filter((d) => d >= start).sort();
  const slippedToday = slips.includes(today);
  const last = addDays(today, -1);
  if (today <= start) return { started: today >= start, daysIn: 0, clean: 0, current: 0, longest: 0, slips: [], slippedToday };
  const daysIn = diffDays(last, start) + 1;
  const inWin = slips.filter((d) => d <= last);
  let longest = 0;
  let run = 0;
  let prev = addDays(start, -1);
  for (const s of [...inWin, addDays(last, 1)]) {
    run = Math.max(0, diffDays(s, prev) - 1);
    longest = Math.max(longest, run);
    prev = s;
  }
  const lastSlip = inWin.at(-1);
  const current = slippedToday ? 0 : lastSlip ? diffDays(last, lastSlip) : daysIn;
  return { started: true, daysIn, clean: daysIn - inWin.length, current, longest, slips: [...inWin].reverse(), slippedToday };
}
