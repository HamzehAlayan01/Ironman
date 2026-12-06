// Push nudges at the moments that decide the week (his pick, 6 Dec). Pure: the tick route passes in the facts.
// Times are Amman wall-clock minutes. Each nudge fires at most once a day (the route records what it sent).

import type { DayPlan } from "./plan.ts";

export type Nudge = { kind: "log" | "long_run" | "pack" | "prep"; title: string; body: string; url: string };

export type NudgeFacts = {
  minutes: number; // minutes since midnight in Amman
  today: DayPlan;
  tomorrow: DayPlan;
  logged: boolean; // anything logged today
  score: number; // habits hit today (0–7)
  green: boolean;
  missing: string[]; // habit labels still open today
  ranToday: boolean;
  weekPrepped: boolean; // meal prep ticked this Sat→Fri week
  reviewWaiting: boolean; // Saturday check-in not answered
  raceDone: boolean;
};

const at = (h: number, m = 0) => h * 60 + m;

export function nudgesFor(f: NudgeFacts): Nudge[] {
  if (f.raceDone) return [];
  const out: Nudge[] = [];
  const day = f.today.dayName;
  const t = f.minutes;

  // 9 PM: nothing logged, or the day isn't green yet
  if (t >= at(21) && t < at(23, 45) && !f.green) {
    out.push(
      f.logged
        ? {
            kind: "log",
            title: `${f.score}/7 so far`,
            body: f.missing.length ? `Still open: ${f.missing.slice(0, 3).join(", ")}. Close what you can, log the rest.` : "Log the last numbers before bed.",
            url: "/42k",
          }
        : { kind: "log", title: "Nothing logged today", body: "Two minutes: weight, steps, food. A logged bad day beats a blank one.", url: "/42k" },
    );
  }

  // Thursday night: the long run is tomorrow
  if (day === "Thu" && f.tomorrow.isLongRun && t >= at(20) && t < at(23)) {
    out.push({
      kind: "long_run",
      title: `Long run tomorrow · ${f.tomorrow.km} km`,
      body: f.tomorrow.ramadan
        ? "After iftar. Salt in the food, water through suhoor, headlamp charged."
        : "Salt + water tonight. Kit out, watch and headphones charged, gels by the door. Bed early.",
      url: "/42k",
    });
  }

  // Wednesday morning: run home from the office
  if (day === "Wed" && f.today.km && !f.ranToday && t >= at(6, 30) && t < at(10)) {
    out.push({ kind: "pack", title: `Run home today · ${f.today.km} km`, body: "Pack the running clothes, shoes and a bag for the laptop before you leave.", url: "/42k" });
  }

  // Saturday: meal prep (and the check-in, if it's waiting)
  if (day === "Sat" && t >= at(10) && t < at(20) && (!f.weekPrepped || f.reviewWaiting)) {
    out.push({
      kind: "prep",
      title: !f.weekPrepped ? "Meal prep day" : "Saturday check-in",
      body: [!f.weekPrepped && "The shop list and the week's boxes are ready.", f.reviewWaiting && "Your check-in has one question for you."].filter(Boolean).join(" "),
      url: !f.weekPrepped ? "/42k/prep" : "/42k",
    });
  }
  return out;
}
