import "server-only";
import { cache } from "react";
import { addDays, todayISO, type ISODate } from "./dates";
import { getApp } from "./load";
import { jd, type JarView } from "./money";
import { sitStats } from "./sit";
import { bachStats } from "./cello/bach";
import { getMoney } from "./moneyData";
import { getRead } from "./readData";
import { getBach, getCello } from "./celloData";
import { createClient, supabaseConfigured } from "./supabase/server";
import {
  DAYS_IN_YEAR,
  EMPTY_ANSWERS,
  expected,
  isArea,
  isTier,
  tierOf,
  byStage,
  QUESTS,
  questStage,
  type QuestStage,
  lastScores,
  pace,
  progress,
  upcoming,
  weekOf,
  yearDay,
  type Goal,
  type Milestone,
  type Pace,
  type Reading,
  type Review,
  type ReviewAnswers,
  type Tier,
} from "./y27";

export type Y27Data = { demo: boolean; today: ISODate; goals: Goal[]; milestones: Milestone[]; reviews: Review[] };

const num = (v: unknown) => (v == null || v === "" ? null : Number(v));
const str = (v: unknown) => (v == null || v === "" ? null : String(v));
const day = (v: unknown) => (v == null ? null : String(v).slice(0, 10));

function normGoal(r: Record<string, unknown>): Goal {
  return {
    id: String(r.id),
    title: String(r.title),
    area: isArea(r.area) ? r.area : "body",
    why: str(r.why),
    avoid: str(r.avoid),
    due: day(r.due),
    status: r.status === "done" || r.status === "dropped" ? r.status : "active",
    source: str(r.source),
    target: num(r.target),
    value: num(r.value) ?? 0,
    unit: str(r.unit),
    sort: num(r.sort) ?? 0,
    created: String(r.created_at).slice(0, 10),
    done_on: day(r.done_on),
    tier: isTier(Number(r.tier)) ? (Number(r.tier) as Tier) : null,
    side: r.side === true,
  };
}

async function load(): Promise<Y27Data> {
  if (!supabaseConfigured()) return demoY27();
  const db = await createClient();
  const [g, m, r] = await Promise.all([
    db.from("y27_goals").select("*").order("sort").order("created_at"),
    db.from("y27_milestones").select("*").order("sort").order("created_at"),
    db.from("y27_reviews").select("week,answers,scores").order("week"),
  ]);
  const err = g.error ?? m.error ?? r.error;
  if (err) throw new Error(`Database error: ${err.message}. Did you run supabase/schema.sql?`);
  return {
    demo: false,
    today: todayISO(),
    goals: (g.data ?? []).map(normGoal),
    milestones: (m.data ?? []).map((x) => ({ id: String(x.id), goal_id: String(x.goal_id), title: String(x.title), due: day(x.due), done_on: day(x.done_on), sort: num(x.sort) ?? 0 })),
    reviews: (r.data ?? []).map((x) => ({
      week: String(x.week).slice(0, 10),
      answers: { ...EMPTY_ANSWERS, ...((x.answers ?? {}) as Partial<ReviewAnswers>) },
      scores: (x.scores ?? {}) as Record<string, number>,
    })),
  };
}

/** What the other rooms say, each read on its own so one broken room never breaks this one. */
async function readings(): Promise<{ map: Map<string, Reading>; jars: JarView[] }> {
  const map = new Map<string, Reading>();
  let jars: JarView[] = [];
  const [app, money, read, cello, bach] = await Promise.allSettled([getApp(), getMoney(), getRead(), getCello(), getBach()]);
  if (app.status === "fulfilled") {
    const { running, weight } = app.value.game;
    const longest = running.longestRun;
    map.set("42k.race", { value: longest, target: 42.2, label: longest ? `longest run ${Math.round(longest * 10) / 10} km` : "no long run logged yet", done: longest >= 42 });
    if (weight.latestAvg != null) {
      const lost = weight.start - weight.latestAvg;
      const need = weight.start - weight.goal;
      map.set("42k.weight", { value: lost, target: need, label: `${weight.latestAvg.toFixed(1)} kg · goal ${weight.goal}`, done: weight.latestAvg <= weight.goal });
    } else map.set("42k.weight", { value: 0, target: 1, label: "no weigh-in yet", done: false });
    const sit = sitStats(app.value.data.settings.sits, app.value.data.today);
    map.set("42k.sit", { value: sit.year, target: DAYS_IN_YEAR, label: `${sit.year} days sat · ${sit.current} in a row`, done: false });
  }
  if (bach.status === "fulfilled" && !bach.value.missing) {
    const b = bachStats(bach.value.rows, bach.value.today);
    map.set("cello.bach", { value: b.learned, target: b.total, label: `${b.learned} of ${b.total} Bach bars · ${b.current} in a row`, done: b.learned >= b.total });
  }
  if (money.status === "fulfilled") {
    jars = money.value.goals;
    for (const j of jars) map.set(`money.jar:${j.id}`, { value: j.balance, target: j.target, label: `${jd(j.balance)} / ${jd(j.target)} JD in the jar`, done: !!j.done_at });
  }
  if (read.status === "fulfilled") {
    const n = read.value.rhythm.booksYear;
    const t = read.value.data.settings.year_books || 12;
    map.set("read.books", { value: n, target: t, label: `${n} / ${t} books this year`, done: n >= t });
  }
  if (cello.status === "fulfilled") {
    const n = [...cello.value.heard.values()].filter((h) => h.heard_on).length;
    map.set("cello.lectures", { value: n, target: 120, label: `${n} / 120 lectures heard`, done: n >= 120 });
  }
  return { map, jars };
}

export type QuestView = GoalView & { stage: QuestStage };
export type GoalView = Goal & { p: number | null; e: number; pace: Pace; reading: Reading | null; ms: Milestone[]; score: number | null; rank: Tier };

/** Everything the 2027 room shows, worked out once per request. */
export const getY27 = cache(async () => {
  const [data, { map, jars }] = await Promise.all([load(), readings()]);
  const { today, goals, milestones, reviews } = data;
  const scores = lastScores(reviews);
  const views: GoalView[] = goals.map((g) => {
    // a meditation goal with no source reads from the sit (his 22 Dec list loaded before the sit existed)
    const src = g.source ?? (/meditat/i.test(g.title) ? "42k.sit" : /bach/i.test(g.title) ? "cello.bach" : null);
    const reading = src ? (map.get(src) ?? null) : null;
    const score = scores.get(g.id) ?? null;
    const p = progress(g, milestones, reading, score);
    return { ...g, p, e: expected(g, today), pace: pace(g, p, today), reading, ms: milestones.filter((m) => m.goal_id === g.id), score, rank: tierOf(g) };
  });
  // side quests live apart: no pace, no year map, no review score, not on the home lists
  const main = views.filter((g) => !g.side);
  const mainIds = new Set(main.map((g) => g.id));
  const quests = views.filter((g) => g.side).map((g) => ({ ...g, stage: questStage(g, milestones) })).sort(byStage);
  const active = main.filter((g) => g.status === "active");
  const week = weekOf(today);
  const mainMs = milestones.filter((m) => mainIds.has(m.goal_id));
  return {
    data,
    year: yearDay(today),
    goals: main,
    all: views,
    quests,
    active,
    done: main.filter((g) => g.status === "done"),
    dropped: main.filter((g) => g.status === "dropped"),
    next: upcoming(mainMs, goals.filter((g) => !g.side), today, 6),
    week,
    thisReview: reviews.find((r) => r.week === week) ?? null,
    reviews: [...reviews].sort((a, b) => b.week.localeCompare(a.week)),
    jars: jars.filter((j) => !j.done_at).map((j) => ({ id: j.id, name: j.name })),
    count: {
      ahead: active.filter((g) => g.pace === "ahead").length,
      on: active.filter((g) => g.pace === "on").length,
      nudge: active.filter((g) => g.pace === "nudge").length,
      done: main.filter((g) => g.status === "done").length,
      milestones: mainMs.filter((m) => m.done_on).length,
      milestonesAll: mainMs.length,
      quests: quests.filter((q) => q.stage === "on" || q.stage === "idea").length,
      questsDone: quests.filter((q) => q.stage === "done").length,
    },
  };
});

export type Y27View = Awaited<ReturnType<typeof getY27>>;

// ------------------------------------------------------------------ demo mode
export function demoY27(): Y27Data {
  const today = process.env.DEMO_TODAY ?? todayISO();
  const G = (id: string, title: string, area: Goal["area"], due: ISODate | null, extra: Partial<Goal> = {}): Goal => ({
    id, title, area, why: null, avoid: null, due, status: "active", source: null, target: null, value: 0, unit: null, sort: Number(id.slice(1)), created: "2026-12-22", done_on: null, tier: null, side: false, ...extra,
  });
  const goals = [
    G("g1", "Run the marathon", "body", "2027-04-02", { source: "42k.race" }),
    G("g2", "The aesthetic physique", "body", "2027-08-31", { source: "42k.weight" }),
    G("g3", "Learn to swim", "body", "2027-06-30"),
    G("g4", "Driving licence", "money", "2027-03-31"),
    G("g5", "Read more", "mind", "2027-12-31", { source: "read.books" }),
    G("g6", "Meet many more new people", "people", "2027-12-31", { target: 52, value: 3, unit: "people" }),
    G("g7", "Find my direction in IT", "work", "2027-06-30"),
    G("g8", "Meditation in my routine", "inner", null, { source: "42k.sit" }),
    G("g9", "Get a car", "money", "2027-03-15", { tier: 1 }),
    G("g10", "Road bike", "money", "2027-06-30"),
    G("g11", "Learn dabkeh", "body", "2027-09-30"),
    G("g12", "Storyworthy every day", "mind", null),
    G("g13", "Travel: Hungary or anywhere", "travel", "2027-05-20"),
    G("g14", "Redecorate my room", "inner", "2027-06-30", { side: true, why: QUESTS[0].pitch }),
    G("g15", "Start the reading circle", "people", "2027-12-31", { side: true, why: QUESTS[1].pitch, target: 40, unit: "challenges" }),
    G("g16", "A new corner of Jordan every month", "travel", "2027-12-31", { side: true, target: 12, value: 1, unit: "places" }),
    G("g17", "A night in Wadi Rum", "travel", "2027-10-31", { side: true }),
  ];
  const M = (id: string, goal_id: string, title: string, due: ISODate | null, done_on: ISODate | null = null): Milestone => ({ id, goal_id, title, due, done_on, sort: Number(id.slice(1)) });
  const milestones = [
    M("m1", "g1", "Peak run, 30 km", "2027-03-12"),
    M("m2", "g1", "Race day, 42.2 km", "2027-04-02"),
    M("m3", "g3", "Book lessons", "2027-04-15"),
    M("m4", "g3", "Swim 25 m without stopping", "2027-05-15"),
    M("m5", "g4", "Theory test", addDays(today, 14)),
    M("m6", "g4", "Pass the test", "2027-03-31"),
    M("m7", "g7", "One paid client project", null, addDays(today, -2)),
    M("m8", "g7", "One small product", null),
    M("m9", "g7", "Decide the direction", "2027-06-30"),
    M("m10", "g11", "Find a class or a teacher", "2027-04-30"),
    M("m11", "g13", "Book it", "2027-03-31"),
    M("m12", "g9", "Down payment saved", "2027-02-27"),
    M("m13", "g4", "Five lessons", addDays(today, -3), addDays(today, -3)),
    ...QUESTS[0].milestones!.map(([t, due], i) => M(`m${20 + i}`, "g14", t, due, i === 0 ? addDays(today, -1) : null)),
    ...QUESTS[1].milestones!.slice(0, 5).map(([t, due], i) => M(`m${30 + i}`, "g15", t, due)),
  ];
  const reviews: Review[] = [
    { week: "2026-12-26", answers: { ...EMPTY_ANSWERS }, scores: { g8: 3, g12: 6, g5: 5 } },
    { week: "2027-01-02", answers: { ...EMPTY_ANSWERS, win: "Sit every morning" }, scores: { g8: 6, g12: 7, g5: 6, g6: 4 } },
  ];
  return { demo: true, today, goals, milestones, reviews };
}
