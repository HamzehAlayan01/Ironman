// What the runner says, and when. Picked on the server from the day's state.
// Lines credited to David Goggins are his own catchphrases, quoted as such.

import { addDays, dow, type ISODate } from "./dates.ts";
import type { Game } from "./game.ts";
import { isRamadan, KEY, planFor } from "./plan.ts";
import { quoteFor, type Quote } from "./quotes.ts";

export type HoodLine = { key: string; text: string; by?: string; mood: "low" | "ok" | "high" };

const GOGGINS = "David Goggins";

export function hoodLine(game: Game, today: ISODate, hour: number): HoodLine {
  const r = game.results[today];
  const y = game.results[addDays(today, -1)];
  const missed = today > KEY.start && !!y && !y.green;
  const plan = planFor(today);
  const green = !!r?.green;
  const mood: HoodLine["mood"] = green ? "high" : missed || (hour >= 19 && !green) ? "low" : "ok";
  const say = (key: string, text: string, by?: string): HoodLine => ({ key, text, by, mood });

  if (today === KEY.race) return say("race", "Stay hard.", GOGGINS);
  if (today >= addDays(KEY.race, -6) && today < KEY.race) return say("raceweek", "The work is done. Add nothing new.");
  if (today === KEY.half) return say("half", "First 5 k slow. Then go find out.");
  if (r && r.score === 7) return say("perfect", "Stay hard.", GOGGINS);
  if (missed) return say("missed", "Never miss twice. Today counts double.");
  if (plan.isLongRun && !r?.runDone) return say("longrun", "Who's gonna carry the boats?", GOGGINS);
  if ([7, 14, 21, 30, 45, 60, 90].includes(game.streak)) return say(`streak${game.streak}`, `${game.streak} days. Nobody needs to know.`);
  if (game.strength.lifts.some((l) => l.prThisWeek) && dow(today) !== 6) return say("pr", "New record. Back to work.");
  if (hour >= 19 && !green) {
    const need = !r?.habits.diet ? "Diet decides the day." : `${Math.max(1, 5 - (r?.score ?? 0))} more and it's green.`;
    return say("late", `Not green yet. ${need}`);
  }
  if (isRamadan(today) && hour >= 15) return say("ramadan", "Hungry and still here.");
  const q: Quote = quoteFor(today, { missedYesterday: missed });
  return say("quote", q.text, q.by);
}
