// Short, dry, no exclamation marks. One quote per day, picked by date so it
// doesn't change on every refresh; some days get a quote that fits the plan.

import { addDays, diffDays, dow, type ISODate } from "./dates.ts";
import { isRamadan, KEY } from "./plan.ts";

export type Quote = { text: string; by?: string };

const GENERAL: Quote[] = [
  { text: "Until it's done, tell none." },
  { text: "You're not special. Work harder." },
  { text: "Nobody is coming." },
  { text: "Do it tired." },
  { text: "You said you would." },
  { text: "Don't negotiate with yourself." },
  { text: "Make it boring. Make it daily." },
  { text: "Nobody claps at 5 AM." },
  { text: "Earn the rest." },
  { text: "Slow is still forward." },
  { text: "Show up. Log it. Repeat." },
  { text: "The scale lies. The habits don't." },
  { text: "Quiet work." },
  { text: "Motivation is a guest. Discipline lives here." },
  { text: "Be the one who didn't quit." },
  { text: "Same road. Every day." },
  { text: "Only the disciplined ones in life are free.", by: "Eliud Kipchoge" },
  { text: "No human is limited.", by: "Eliud Kipchoge" },
  { text: "What stands in the way becomes the way.", by: "Marcus Aurelius" },
  { text: "We suffer more often in imagination than in reality.", by: "Seneca" },
  { text: "Who's gonna carry the boats?", by: "David Goggins" },
  { text: "It never gets easier, you just go faster.", by: "Greg LeMond" },
  { text: "من جدّ وجد، ومن زرع حصد." },
];

const LONG_RUN: Quote[] = [
  { text: "The miles don't care how you feel." },
  { text: "Run the mile you're in." },
  { text: "Slow is still forward." },
  { text: "The fog lifts for those who keep moving." },
  { text: "It never gets easier, you just go faster.", by: "Greg LeMond" },
];

const RAMADAN: Quote[] = [
  { text: "Hungry and still here." },
  { text: "Discipline was always the point." },
  { text: "Nobody sees the 3 AM suhoor." },
  { text: "من صبر ظفر." },
];

const MISSED: Quote[] = [
  { text: "Never miss twice." },
  { text: "Yesterday is logged. Today isn't." },
  { text: "One bad day is data. Two is a pattern." },
];

const FRESH: Quote[] = [
  { text: "New week. Clean slate." },
  { text: "Nothing to make up for. Just today." },
  { text: "Start again. Quietly." },
];

const RACE_WEEK: Quote[] = [
  { text: "The work is done. Now trust it." },
  { text: "No human is limited.", by: "Eliud Kipchoge" },
  { text: "Until it's done, tell none." },
];

const PHASE_STARTS: ISODate[] = [KEY.ketoStart, KEY.ramadanStart, KEY.carbsBack, KEY.taper];

/** Every quote once, in a fixed shuffled order: the collectible "cards". */
export const ALL_QUOTES: Quote[] = (() => {
  const seen = new Set<string>();
  const all = [...GENERAL, ...LONG_RUN, ...RAMADAN, ...MISSED, ...FRESH, ...RACE_WEEK].filter((q) =>
    seen.has(q.text) ? false : (seen.add(q.text), true),
  );
  let x = 7;
  const rnd = () => ((x = (x * 1103515245 + 12345) % 2147483648), x / 2147483648);
  for (let i = all.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [all[i], all[j]] = [all[j], all[i]];
  }
  return all;
})();

function pick(list: Quote[], seed: ISODate): Quote {
  const n = diffDays(seed, "2026-01-01");
  return list[((n * 7) % list.length + list.length) % list.length];
}

/**
 * `own` = highlights he marked "use as a 42k quote card" in the reading room. They take every other ordinary day
 * (race week, a missed yesterday, Fridays and Saturdays keep their own pools).
 */
export function quoteFor(date: ISODate, opts: { missedYesterday?: boolean; own?: Quote[] } = {}): Quote {
  if (date >= addDays(KEY.race, -6) && date <= KEY.race) return pick(RACE_WEEK, date);
  if (opts.missedYesterday) return pick(MISSED, date);
  if (dow(date) === 5) return pick(LONG_RUN, date); // Friday
  if (dow(date) === 6 || PHASE_STARTS.includes(date)) return pick(FRESH, date); // Saturday = new week
  if (opts.own?.length && diffDays(date, "2026-01-01") % 2 === 0) return pick(opts.own, date);
  if (isRamadan(date)) return pick(RAMADAN, date);
  return pick(GENERAL, date);
}
