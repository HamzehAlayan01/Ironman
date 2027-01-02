/**
 * The 2027 room — the year's goals, their milestones and the weekly / quarterly reviews.
 * Pure (tested in tests/y27.test.ts). Forgiving like read: no streak, no red, never touches 42k's score.
 * Some goals read their progress from another room ("sources"); the rest move by milestones or a counter.
 */
import { addDays, diffDays, dow, type ISODate } from "./dates.ts";

export const YEAR = 2027;
export const YEAR_START: ISODate = "2027-01-01";
export const YEAR_END: ISODate = "2027-12-31";
export const DAYS_IN_YEAR = 365;

export type Area = "body" | "work" | "money" | "mind" | "people" | "inner" | "travel";
export const AREAS: { id: Area; label: string; hue: string }[] = [
  { id: "body", label: "body", hue: "#e9825a" },
  { id: "mind", label: "mind & craft", hue: "#d8b46a" },
  { id: "people", label: "people", hue: "#d98fa6" },
  { id: "inner", label: "inner life", hue: "#a99be0" },
  { id: "work", label: "work", hue: "#7fb4d8" },
  { id: "money", label: "money", hue: "#9cc59a" },
  { id: "travel", label: "travel", hue: "#e3cf8f" },
];
export const areaOf = (a: string): (typeof AREAS)[number] => AREAS.find((x) => x.id === a) ?? AREAS[0];
export const isArea = (a: unknown): a is Area => AREAS.some((x) => x.id === a);

export type GoalStatus = "active" | "done" | "dropped";
export type Goal = {
  id: string;
  title: string;
  area: Area;
  why: string | null;
  /** "If I don't": his life on 1 Jan 2028 if he lets this one slide all year (the Future Authoring half, 22 Dec). */
  avoid: string | null;
  due: ISODate | null;
  status: GoalStatus;
  /** Another room feeds the progress: "42k.race", "42k.weight", "read.books", "cello.lectures", "money.jar:<id>". */
  source: string | null;
  /** A manual counter ("meet 52 new people"): value / target. */
  target: number | null;
  value: number;
  unit: string | null;
  sort: number;
  created: ISODate;
  done_on: ISODate | null;
  /** Priority (31 Dec): 1 first · 2 steady · 3 when there's room. null = not chosen yet → guessTier. */
  tier: Tier | null;
  /** A side quest (2 Jan 2027): for fun, no pace, no priority, no review score, never on the year map. */
  side: boolean;
};
// ------------------------------------------------------------------ priority (31 Dec, his ask: "prioritized goals")
export type Tier = 1 | 2 | 3;
export const TIERS: { id: Tier; label: string; line: string }[] = [
  { id: 1, label: "first", line: "the big rocks — the year is judged on these" },
  { id: 2, label: "steady", line: "all year, a little every week" },
  { id: 3, label: "when there's room", line: "on the calendar, or bought when earned" },
];
export const isTier = (t: unknown): t is Tier => t === 1 || t === 2 || t === 3;

/** Until he picks, a sensible first guess from the title (his plan doc's tiers, 31 Dec). */
export function guessTier(title: string, area: Area): Tier {
  const t = title.toLowerCase();
  if (/marathon|physique|licen[cs]e|\bcar\b|swim|bach|cello i can|second income|business|suite/.test(t)) return 1;
  if (/bike|jazzmaster|buy a|travel|hungary|dabkeh|trip/.test(t)) return 3;
  if (area === "money" || area === "travel") return 3;
  return 2;
}
export const tierOf = (g: { tier: Tier | null; title: string; area: Area }): Tier => g.tier ?? guessTier(g.title, g.area);

export type Milestone = { id: string; goal_id: string; title: string; due: ISODate | null; done_on: ISODate | null; sort: number };
export type ReviewAnswers = { proud: string; quiet: string; win: string; drop: string };
export type Review = { week: ISODate; answers: ReviewAnswers; scores: Record<string, number> };

/** What another room says about a goal: value / target, a line to show, and whether it's reached. */
export type Reading = { value: number; target: number; label: string; done: boolean };

export const SOURCES: { id: string; label: string }[] = [
  { id: "42k.race", label: "42k · longest run toward 42.2 km" },
  { id: "42k.weight", label: "42k · weight toward the goal" },
  { id: "read.books", label: "read · books this year" },
  { id: "cello.lectures", label: "cello · lectures heard" },
  { id: "42k.sit", label: "the sit · days meditated this year" },
  { id: "cello.bach", label: "cello · Bach Suite No. 1 bars learned (/216)" },
];
export const isSource = (s: unknown): s is string =>
  typeof s === "string" && (SOURCES.some((x) => x.id === s) || /^money\.jar:[0-9a-f-]{36}$/i.test(s));

const clamp = (x: number) => Math.max(0, Math.min(1, x));

/** Where today sits in the year: before it (counting down), inside it (day n), or after. */
export function yearDay(today: ISODate) {
  if (today < YEAR_START) return { phase: "before" as const, day: 0, left: diffDays(YEAR_START, today), frac: 0 };
  if (today > YEAR_END) return { phase: "after" as const, day: DAYS_IN_YEAR, left: 0, frac: 1 };
  const day = diffDays(today, YEAR_START) + 1;
  return { phase: "in" as const, day, left: DAYS_IN_YEAR - day, frac: day / DAYS_IN_YEAR };
}

/** 0..1 around the year for a date (clamped), for the dial. */
export const yearFrac = (d: ISODate) => clamp(diffDays(d, YEAR_START) / (DAYS_IN_YEAR - 1));

/** How far along the goal is, 0..1 — or null when nothing measures it yet. */
export function progress(g: Goal, ms: Milestone[], reading: Reading | null, lastScore: number | null): number | null {
  if (g.status === "done") return 1;
  if (reading) return reading.done ? 1 : reading.target > 0 ? clamp(reading.value / reading.target) : 0;
  if (g.target && g.target > 0) return clamp(g.value / g.target);
  const mine = ms.filter((m) => m.goal_id === g.id);
  if (mine.length) return mine.filter((m) => m.done_on).length / mine.length;
  return lastScore == null ? null : clamp(lastScore / 10);
}

/** Where the goal "should" be by today if it moved evenly from the start of the year (or when it was set) to its due date. */
export function expected(g: Goal, today: ISODate): number {
  const start = g.created > YEAR_START ? g.created : YEAR_START;
  const end = g.due ?? YEAR_END;
  if (today <= start) return 0;
  const span = diffDays(end, start);
  return span <= 0 ? 1 : clamp(diffDays(today, start) / span);
}

export type Pace = "done" | "dropped" | "early" | "ahead" | "on" | "nudge" | "unmeasured";
export const PACE_WORD: Record<Pace, string> = {
  done: "done",
  dropped: "let go",
  early: "not started",
  ahead: "ahead",
  on: "on pace",
  nudge: "needs a nudge",
  unmeasured: "score it",
};

/** Kind words only: "needs a nudge", never "failing". */
export function pace(g: Goal, p: number | null, today: ISODate): Pace {
  if (g.status === "dropped") return "dropped";
  if (g.status === "done" || p === 1) return "done";
  const e = expected(g, today);
  if (p == null) return e < 0.05 ? "early" : "unmeasured";
  if (e < 0.05) return p > 0 ? "ahead" : "early";
  const d = p - e;
  if (d >= 0.1) return "ahead";
  if (d >= -0.15) return "on";
  return "nudge";
}

/** The next milestones, soonest first (undated ones last), with overdue ones flagged. */
export function upcoming(ms: Milestone[], goals: Goal[], today: ISODate, n = 6) {
  const live = new Set(goals.filter((g) => g.status === "active").map((g) => g.id));
  return ms
    .filter((m) => !m.done_on && live.has(m.goal_id))
    .sort((a, b) => (a.due ?? "9999").localeCompare(b.due ?? "9999") || a.sort - b.sort)
    .slice(0, n)
    .map((m) => ({ ...m, overdue: !!m.due && m.due < today, days: m.due ? diffDays(m.due, today) : null }));
}

/** Weeks run Sat → Fri, like 42k: the Saturday that starts the week holding `d`. */
export function weekOf(d: ISODate): ISODate {
  return addDays(d, -((dow(d) + 1) % 7));
}

/** The quarter reviews: the last Saturday of Mar, Jun, Sep and Dec. */
export const QUARTER_REVIEWS: ISODate[] = ["2027-03-27", "2027-06-26", "2027-09-25", "2027-12-25"];
export const isQuarterWeek = (week: ISODate) => QUARTER_REVIEWS.includes(week);
export const quarterOf = (d: ISODate) => (d < YEAR_START ? 0 : Math.min(4, Math.floor((Number(d.slice(5, 7)) - 1) / 3) + 1));

/** The latest 1–10 score each goal got in a review. */
export function lastScores(reviews: Review[]): Map<string, number> {
  const out = new Map<string, number>();
  for (const r of [...reviews].sort((a, b) => a.week.localeCompare(b.week))) {
    for (const [id, s] of Object.entries(r.scores)) if (Number.isFinite(s)) out.set(id, s);
  }
  return out;
}

export const EMPTY_ANSWERS: ReviewAnswers = { proud: "", quiet: "", win: "", drop: "" };
export const REVIEW_QUESTIONS: { key: keyof ReviewAnswers; q: string }[] = [
  { key: "proud", q: "What did I do this week that the 2028 me would be proud of?" },
  { key: "quiet", q: "Which goal got no attention? Why?" },
  { key: "win", q: "What one thing would make next week a win?" },
  { key: "drop", q: "What am I dropping or saying no to next week?" },
];

// ------------------------------------------------------------------ his list (22 Dec), ready to load
/** His first-draft 2027 list, with milestones he can change. `jar` names a money jar to link by keyword. */
export type Seed = {
  title: string;
  area: Area;
  due: ISODate | null;
  source?: string;
  jar?: RegExp;
  target?: number;
  unit?: string;
  why?: string;
  milestones?: [string, ISODate | null][];
};
export const MY_LIST: Seed[] = [
  { title: "Run the marathon", area: "body", due: "2027-04-02", source: "42k.race", milestones: [["Peak run, 30 km", "2027-03-12"], ["Race day, 42.2 km", "2027-04-02"]] },
  { title: "The aesthetic physique", area: "body", due: "2027-08-31", source: "42k.weight", milestones: [["85 kg on race day", "2027-04-02"], ["~10% body fat", "2027-08-31"]] },
  { title: "Learn to swim", area: "body", due: "2027-06-30", milestones: [["Book lessons", "2027-04-15"], ["Swim 25 m without stopping", "2027-05-15"], ["Swim 400 m without stopping", "2027-06-30"]] },
  { title: "Learn dabkeh", area: "body", due: "2027-09-30", milestones: [["Find a class or a teacher", "2027-04-30"], ["Ten classes", "2027-07-31"], ["Dance it at a wedding", null]] },
  { title: "Driving licence", area: "money", due: "2027-03-31", jar: /licen/i, milestones: [["Theory test", null], ["Driving lessons", null], ["Pass the test", "2027-03-31"]] },
  { title: "Get a car", area: "money", due: "2027-12-31", jar: /\bcar\b/i },
  { title: "Road bike", area: "money", due: "2027-09-30", jar: /bike/i },
  { title: "The Jazzmaster", area: "money", due: "2027-04-02", jar: /jazz/i },
  { title: "Buy a cello", area: "money", due: "2027-08-31", jar: /cello/i },
  { title: "Read more", area: "mind", due: "2027-12-31", source: "read.books" },
  { title: "Audiobooks and podcasts over music", area: "mind", due: null },
  { title: "Cello I can post", area: "mind", due: "2027-12-31", milestones: [["Back to weekly lessons", null], ["Learn The Swan", null], ["Post the first video", null]] },
  { title: "Storyworthy every day", area: "mind", due: null },
  { title: "Meditation in my routine", area: "inner", due: null, source: "42k.sit" },
  { title: "Better self-esteem", area: "inner", due: null },
  { title: "Meet many more new people", area: "people", due: "2027-12-31", target: 52, unit: "people" },
  { title: "A better dating life", area: "people", due: null, milestones: [["Write what I actually want", "2027-01-31"]] },
  { title: "Find my direction in IT", area: "work", due: "2027-06-30", milestones: [["One paid client project", null], ["One small product", null], ["One teaching or content offer", null], ["Decide the direction", "2027-06-30"]] },
  { title: "A second income outside IT", area: "work", due: "2027-12-31", milestones: [["Start posting the journey", "2027-01-31"], ["First money from it", null]] },
  { title: "Travel: Hungary or anywhere", area: "travel", due: "2027-12-31", jar: /hungar|travel|trip/i, milestones: [["Pick the place and dates", null], ["Book it", null], ["Go", null]] },
];

// ---------------------------------------------------------------- jiu-jitsu year (2 Jan 2027, his ask)
/** One class a week Jan–Jun, two a week Jul–Dec ≈ 78 classes. No belts or competitions (his call: skills, not rank). */
export const BJJ_TITLE = /jiu|jitsu|bjj/i;
export const BJJ_PLAN = {
  title: "Jiu-jitsu: never quit",
  area: "body" as Area,
  due: "2027-12-31",
  target: 78,
  unit: "classes",
  why: "Know my body, stay calm when someone is close, and be able to handle myself.",
  milestones: [
    ["Four classes in January — and never two weeks missed in a row", "2027-01-31"],
    ["Stay calm under a heavy top position: breathe, frame, don't panic", "2027-03-31"],
    ["Hold closed guard and break an opponent's posture", "2027-03-31"],
    ["Escape mount (trap and roll, elbow-knee)", "2027-04-30"],
    ["Escape side control back to guard", "2027-05-31"],
    ["Escape back control", "2027-06-30"],
    ["26 classes — then two a week", "2027-06-30"],
    ["One sweep that works on people my level", "2027-07-31"],
    ["Hold mount and side control without getting swept", "2027-08-31"],
    ["One guard pass that works live", "2027-09-30"],
    ["Take the back in a scramble and keep it", "2027-10-31"],
    ["A submission from top", "2027-11-15"],
    ["A submission from guard", "2027-11-30"],
    ["A takedown I can do live", "2027-12-31"],
    ["Five-minute rounds with white belts without gassing out", "2027-12-31"],
  ] as [string, string][],
};

// ---------------------------------------------------------------- side quests (2 Jan 2027, his ask)
/** Side quests: the fun ones. No pace, no "should be", no score, nothing behind — just where it stands. */
export type QuestStage = "idea" | "on" | "done" | "dropped";
export const QUEST_WORD: Record<QuestStage, string> = { idea: "an idea", on: "on it", done: "done", dropped: "let go" };

export function questStage(g: Pick<Goal, "id" | "status" | "value">, ms: Pick<Milestone, "goal_id" | "done_on">[]): QuestStage {
  if (g.status === "done") return "done";
  if (g.status === "dropped") return "dropped";
  return g.value > 0 || ms.some((m) => m.goal_id === g.id && m.done_on) ? "on" : "idea";
}
const STAGE_ORDER: Record<QuestStage, number> = { on: 0, idea: 1, done: 2, dropped: 3 };
export const byStage = <T extends { stage: QuestStage; sort: number }>(a: T, b: T) => STAGE_ORDER[a.stage] - STAGE_ORDER[b.stage] || a.sort - b.sort;

/** Ready-made side quests, one tap each (the steps are milestones he can change). */
export type Quest = Seed & { key: string; pitch: string };
export const QUESTS: Quest[] = [
  {
    key: "room",
    title: "Redecorate my room",
    area: "inner",
    due: "2027-06-30",
    pitch: "A room that looks like the 2028 me lives in it — the reading and coffee corner included.",
    milestones: [
      ["Pick the look: one board of 15 pictures, then cut it to 5", "2027-01-31"],
      ["Measure the room; list what stays, goes, comes", "2027-02-15"],
      ["Clear out: sell, give away, throw away", "2027-02-28"],
      ["A \"room\" jar in money with a number", "2027-02-28"],
      ["The big change (paint, bed or desk)", "2027-04-30"],
      ["The reading and coffee corner", "2027-05-31"],
      ["Light: warm lamps, no ceiling light at night", "2027-05-31"],
      ["Before-and-after photos", "2027-06-30"],
    ],
  },
  {
    key: "circle",
    title: "Start the reading circle",
    area: "people",
    due: "2027-12-31",
    pitch: "Weekly 2–4 hour reading challenges to win attention back — that could grow into a book club and meet-ups.",
    target: 40,
    unit: "challenges",
    milestones: [
      ["Name it and write the promise in one paragraph", "2027-01-31"],
      ["Pick the home (a WhatsApp community or Discord) and the weekly slot", "2027-01-31"],
      ["First challenge with 3 friends: 2 hours, phones in another room", "2027-02-13"],
      ["Four weeks in a row", "2027-03-13"],
      ["10 people in one challenge", "2027-04-30"],
      ["First reading session in person (a café, silent reading, then talk)", "2027-05-31"],
      ["First book-club discussion", "2027-07-31"],
      ["25 regulars", "2027-09-30"],
      ["A meet-up at the Amman book fair", "2027-10-31"],
    ],
  },
  {
    key: "petra",
    title: "Dana to Petra on foot",
    area: "body",
    due: "2027-11-30",
    pitch: "The best four days of the Jordan Trail, with a guide, after the race.",
    milestones: [["Pick the dates (spring after the race, or autumn)", "2027-05-31"], ["Book a guide or a group", null], ["Boots broken in on two long hikes", null], ["Walk into Petra from the back door", null]],
  },
  {
    key: "rum",
    title: "A night in Wadi Rum",
    area: "travel",
    due: "2027-10-31",
    pitch: "Sleep under the stars the 2027 room is drawn from.",
    milestones: [["Pick a weekend, not in summer", null], ["Book a camp (or a jeep and a bag)", null], ["Sunrise from a dune", null]],
  },
  {
    key: "corners",
    title: "A new corner of Jordan every month",
    area: "travel",
    due: "2027-12-31",
    pitch: "Twelve day trips: Ajloun, Umm Qais, Salt, Madaba, Mujib, Dana, Karak…",
    target: 12,
    unit: "places",
  },
  {
    key: "chess",
    title: "Chess, properly",
    area: "mind",
    due: "2027-12-31",
    pitch: "Back to the board, and actually good this time.",
    milestones: [["Finish one chess book, with the board out", null], ["50 rated games online", null], ["A club night in Amman", null], ["One over-the-board tournament", null]],
  },
  {
    key: "prelude",
    title: "Play the Prélude for someone",
    area: "mind",
    due: "2027-06-30",
    pitch: "When the 42 bars are in your hands, play them in a room with people in it.",
    milestones: [["All 42 bars of the Prélude learned", "2027-02-28"], ["Play it for the family", null], ["Record it, start to end", null]],
  },
  {
    key: "sanderson",
    title: "Brandon Sanderson's writing lectures",
    area: "mind",
    due: "2027-12-31",
    pitch: "A writer's lens for reading — and maybe, one day, writing one.",
    milestones: [["The first lecture", null], ["Halfway", null], ["The last one", null], ["Write one short story, start to end", null]],
  },
  {
    key: "second",
    title: "One second a day",
    area: "inner",
    due: "2027-12-31",
    pitch: "A one-second clip of every day of 2027, cut into one film on 31 December.",
    milestones: [["Pick the app and start", "2027-01-15"], ["The first month cut together", "2027-01-31"], ["Half the year", "2027-06-30"], ["Watch the film on 31 Dec", "2027-12-31"]],
  },
  {
    key: "berserk",
    title: "Berserk on the shelf",
    area: "mind",
    due: "2027-12-31",
    pitch: "One deluxe volume a month.",
    target: 12,
    unit: "volumes",
  },
];
/** Whether a ready-made quest is already in the room (same title). */
export const hasQuest = (q: Quest, goals: { title: string }[]) => goals.some((g) => g.title.trim().toLowerCase() === q.title.toLowerCase());
