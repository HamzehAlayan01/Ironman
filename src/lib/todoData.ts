import "server-only";
import { cache } from "react";
import { addDays, dow, type ISODate } from "./dates";
import { getApp } from "./load";
import { getMoney } from "./moneyData";
import { getRead } from "./readData";
import { getBach, getCello } from "./celloData";
import { BACH_START, bachStats } from "./cello/bach";
import { getLife } from "./lifeData";
import { getY27 } from "./y27Data";
import { cardPool, session } from "./cello/path";
import { CHECKIN_DATES, KEY, planFor } from "./plan";
import { STEP_GOAL } from "./game";
import { LINE_START } from "./line";
import { SIT_GOAL, SIT_START, sitStats } from "./sit";
import { jd } from "./money";
import { createClient, supabaseConfigured } from "./supabase/server";
import { resolve, weekStart, type Auto, type Row, type Scope, type Tick } from "./todos";
import { weekShare } from "./read";

const short = (s: string) => s.replace(/\s*\(.*?\)/g, "").replace(/\s*·.*$/, "").replace(/\s*\+.*$/, "").trim().toLowerCase();
const wd = (d: ISODate) => ["sun", "mon", "tue", "wed", "thu", "fri", "sat"][dow(d)];
const day = (d: ISODate) => new Date(`${d}T12:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "UTC" }).toLowerCase();

/** Each room read on its own: one failing never takes the lists down. */
async function rooms() {
  const [app, money, read, cello, life, y27, bach] = await Promise.allSettled([getApp(), getMoney(), getRead(), getCello(), getLife(), getY27(), getBach()]);
  const v = <T,>(r: PromiseSettledResult<T>) => (r.status === "fulfilled" ? r.value : null);
  return { app: v(app), money: v(money), read: v(read), cello: v(cello), life: v(life), y27: v(y27), bach: v(bach) };
}
type Rooms = Awaited<ReturnType<typeof rooms>>;

/** The week's list (Sat → Fri), pulled from every room's goals. */
export function weekAuto(r: Rooms, today: ISODate): Auto[] {
  const out: Auto[] = [];
  const ws = weekStart(today);
  const days = [...Array(7)].map((_, i) => addDays(ws, i));
  const inWeek = (d: ISODate | null | undefined) => !!d && d >= ws && d <= days[6];

  // 42k — runs, the long run, lifts, steps, supplements, green days, meal prep, check-in
  if (r.app) {
    const { data, game } = r.app;
    const res = game.results;
    const plans = days.map((d) => planFor(d));
    const runs = plans.filter((p) => p.km && !p.isLongRun);
    if (runs.length)
      out.push({
        key: "42k.runs",
        room: "42k",
        title: "runs",
        note: runs.map((p) => `${wd(p.date)} ${p.km}`).join(" · ") + " km",
        value: runs.filter((p) => res[p.date]?.runDone).length,
        target: runs.length,
        href: "/42k/plan",
        done: false,
      });
    const long = plans.find((p) => p.km && p.isLongRun);
    if (long)
      out.push({ key: "42k.long", room: "42k", title: `long run · ${long.km} km`, note: wd(long.date), value: 0, target: null, href: "/42k", done: !!res[long.date]?.runDone });
    const lifts = plans.filter((p) => p.liftPlanned);
    if (lifts.length)
      out.push({
        key: "42k.lifts",
        room: "42k",
        title: "lifts",
        note: lifts.map((p) => short(p.lift)).join(" · "),
        value: lifts.filter((p) => res[p.date]?.liftDone).length,
        target: lifts.length,
        href: "/42k/train",
        done: false,
      });
    const count = (k: "steps" | "supplements") => days.filter((d) => res[d]?.habits[k]).length;
    out.push({ key: "42k.steps", room: "42k", title: `${STEP_GOAL / 1000}k steps`, value: count("steps"), target: 7, unit: "days", href: "/42k", done: false });
    out.push({ key: "42k.supps", room: "42k", title: "supplements", note: "creatine · magnesium · omega-3 · zinc", value: count("supplements"), target: 7, unit: "days", href: "/42k", done: false });
    out.push({ key: "42k.green", room: "42k", title: "green days", note: "5 of 7 habits, diet one of them", value: days.filter((d) => res[d]?.green).length, target: 6, unit: "days", href: "/42k/progress", done: false });
    if (ws <= KEY.race)
      {
        const prepDay = data.logs.find((l) => inWeek(l.date) && l.meal_prep)?.date ?? today;
        out.push({ key: "42k.prep", room: "42k", title: "meal prep", note: "saturday", value: 0, target: null, href: "/42k", done: data.logs.some((l) => inWeek(l.date) && l.meal_prep), act: { kind: "day", fields: ["meal_prep"], date: prepDay } });
      }
    const ci = CHECKIN_DATES.find((d) => inWeek(d));
    if (ci) out.push({ key: "42k.checkin", room: "42k", title: "check-in · photos + waist", note: wd(ci), value: 0, target: null, href: "/42k/progress", done: data.checkins.some((c) => c.date === ci) });

    // the sit — 30 minutes a day, one storm day a week
    if (days[6] >= SIT_START) {
      const sit = sitStats(data.settings.sits, today);
      out.push({ key: "mind.sit", room: "mind", title: "the sit", note: `${SIT_GOAL} min · waking up · ${sit.current} in a row`, value: sit.week, target: days.filter((d) => d >= SIT_START).length, unit: "days", href: "/42k", done: false });
    }

    // the line — discreet on purpose: clean days this week so far
    if (days[6] >= LINE_START) {
      const slips = new Set(data.settings.slips);
      const counted = days.filter((d) => d >= LINE_START && d < today);
      out.push({ key: "line.week", room: "line", title: "the line.", value: counted.filter((d) => !slips.has(d)).length, target: days.filter((d) => d >= LINE_START).length, unit: "days", href: "/42k", done: false });
    }
  }

  // read — each book in hand at this week's pace (the long book every day; the others Sun → Thu), the week's podcast
  if (r.read) {
    const { data, reading, listen } = r.read;
    for (const x of reading) {
      const w = weekShare(x.book, data.sessions, ws, days[6]);
      if (!w.goal && !w.read) continue;
      const audio = x.book.kind === "audio";
      out.push({
        key: `read.week:${x.book.id}`,
        room: "read",
        title: x.book.title,
        note: x.book.kind === "long" ? "the long book · every day" : `${audio ? "audiobook" : "short book"} · Sun → Thu`,
        value: w.read,
        target: Math.max(w.goal, 1),
        unit: audio ? "min" : "pages",
        href: `/read/book/${x.book.id}`,
        done: x.today.done,
      });
    }
    if (listen.needsPick) out.push({ key: "read.podcast.pick", room: "read", title: `pick this ${data.settings.podcast_per}'s podcast`, note: "nothing is picked for you", value: 0, target: null, href: "/read/listen", done: false });
    else
      out.push({
        key: "read.podcast",
        room: "read",
        title: listen.picked.length === 1 ? listen.picked[0].title : `this ${data.settings.podcast_per}'s podcasts`,
        note: listen.picked.length === 1 ? (listen.picked[0].show ?? "podcast") : listen.picked.map((e) => e.title).slice(0, 2).join(" · "),
        value: listen.pickedDone,
        target: listen.picked.length,
        unit: listen.picked.length === 1 ? undefined : "heard",
        href: "/read/listen",
        done: false,
      });
  }

  // cello — lectures heard, study days
  if (r.cello) {
    const heard = [...r.cello.heard.values()].filter((h) => inWeek(h.heard_on)).length;
    out.push({ key: "cello.lectures", room: "cello", title: "Greenberg lectures", value: heard, target: 3, unit: "heard", href: "/cello", done: false });
    out.push({ key: "cello.days", room: "cello", title: "cello study days", note: "cards, a lecture, the ear", value: days.filter((d) => r.cello!.active.has(d)).length, target: 5, unit: "days", href: "/cello/cards", done: false });
  }

  // cello — one bar of the Bach a day
  if (r.bach && !r.bach.missing && days[6] >= BACH_START) {
    const b = bachStats(r.bach.rows, today);
    out.push({ key: "cello.bach", room: "cello", title: "one bar of Bach a day", note: `${b.learned}/${b.total} bars · ${b.current} in a row`, value: b.week, target: days.filter((d) => d >= BACH_START).length, unit: "days", href: "/cello", done: false });
  }

  // life — a moment a day
  if (r.life && !r.life.missing) {
    const kept = new Set(r.life.entries.filter((e) => e.kind === "day" && inWeek(e.date)).map((e) => e.date)).size;
    out.push({ key: "life.moments", room: "life", title: "a moment a day", value: kept, target: 7, unit: "days", href: "/life", done: false });
  }

  // money — casual spending under the weekly limit, payday transfer
  if (r.money) {
    const w = r.money.week;
    const limit = r.money.data.settings.weekly;
    if (limit > 0) out.push({ key: "money.casual", room: "money", title: "casual spending", note: `money week · ${wd(w.start)} → ${wd(w.end)}`, value: w.spent, target: limit, unit: "JD", limit: true, href: "/money", done: false });
    const t = r.money.transfer;
    if (t.pending || (t.doneNow && inWeek(t.date)))
      out.push({ key: "money.payday", room: "money", title: "payday transfer", note: day(t.date), value: 0, target: null, href: "/money", done: !t.pending });
  }

  // 2027 — the Saturday review, milestones due this week (and any overdue)
  if (r.y27) {
    const y = r.y27;
    out.push({ key: "2027.review", room: "2027", title: "saturday review", note: "20 minutes · the week in one page", value: 0, target: null, href: "/saturday", done: !!y.thisReview });
    const live = new Map(y.active.map((g) => [g.id, g.title]));
    y.data.milestones
      .filter((m) => live.has(m.goal_id) && m.due && (inWeek(m.due) || (!m.done_on && m.due < ws)))
      .forEach((m) =>
        out.push({ key: `2027.ms:${m.id}`, room: "2027", title: m.title, note: `${live.get(m.goal_id)} · ${m.due! < ws ? `was ${day(m.due!)}` : wd(m.due!)}`, value: 0, target: null, href: `/2027/g/${m.goal_id}`, done: !!m.done_on, act: { kind: "ms", id: m.id } }),
      );
  }
  return out;
}

/** Today's list, pulled from the same rooms. */
export function dayAuto(r: Rooms, today: ISODate): Auto[] {
  const out: Auto[] = [];
  if (r.app) {
    const { data, game } = r.app;
    const p = planFor(today);
    const res = game.results[today];
    const log = data.logs.find((l) => l.date === today);
    const dayAct = (...fields: string[]) => ({ kind: "day" as const, fields, date: today });
    if (p.liftPlanned) out.push({ key: "42k.lift", room: "42k", title: short(p.lift), note: "log the top sets", value: 0, target: null, href: "/42k/train", done: !!log?.lift_done, act: dayAct("lift_done") });
    if (p.km) out.push({ key: "42k.run", room: "42k", title: `${p.run.split(" — ")[0].toLowerCase()} · ${p.km} km`, value: log?.run_km ?? 0, target: null, href: "/42k", done: !!res?.runDone, act: { kind: "num", field: "run_km", date: today, suggest: p.km, unit: "km" } });
    if (!p.liftPlanned && !p.km) out.push({ key: "42k.rest", room: "42k", title: "walk + mobility", note: "rest day", value: 0, target: null, href: "/42k", done: !!log?.lift_done, act: dayAct("lift_done") });
    out.push({ key: "42k.steps", room: "42k", title: "steps", value: log?.steps ?? 0, target: STEP_GOAL, href: "/42k", done: false, act: { kind: "num", field: "steps", date: today, suggest: STEP_GOAL, unit: "steps" } });
    out.push({ key: "42k.protein", room: "42k", title: "protein", value: log?.protein ?? 0, target: p.macros.protein, unit: "g", href: "/42k", done: false, act: { kind: "num", field: "protein", date: today, suggest: p.macros.protein, unit: "g" } });
    out.push({
      key: "42k.diet",
      room: "42k",
      title: "eat to plan",
      note: `≤ ${p.macros.kcal.toLocaleString("en")} kcal${p.keto && p.carbCap ? ` · ≤ ${p.carbCap} g net carbs` : ""}`,
      value: 0,
      target: null,
      href: "/42k",
      done: !!res?.habits.diet,
    });
    out.push({ key: "42k.supps", room: "42k", title: "supplements", note: "creatine · magnesium · omega-3 · zinc", value: 0, target: null, href: "/42k", done: !!log?.creatine && !!log?.magnesium && !!log?.omega3 && !!log?.zinc, act: dayAct("creatine", "magnesium", "omega3", "zinc") });
    out.push({ key: "42k.acv", room: "42k", title: "ACV", value: 0, target: null, href: "/42k", done: !!log?.acv, act: dayAct("acv") });
    out.push({ key: "42k.window", room: "42k", title: p.ramadan ? "the fast" : "16:8 window", value: 0, target: null, href: "/42k", done: !!log?.window_kept, act: dayAct("window_kept") });
    if (today >= SIT_START) {
      const sit = sitStats(data.settings.sits, today);
      out.push({ key: "mind.sit", room: "mind", title: "the sit", note: "waking up", value: sit.today, target: SIT_GOAL, unit: "min", href: "/42k", done: sit.todayKind === "full" || sit.todayKind === "storm", act: { kind: "sit", date: today } });
    }
    if (dow(today) === 6 && today <= KEY.race) out.push({ key: "42k.prep", room: "42k", title: "meal prep", value: 0, target: null, href: "/42k", done: !!log?.meal_prep, act: dayAct("meal_prep") });
  }

  if (r.read) {
    for (const x of r.read.reading) {
      if (x.today.done) continue;
      const goal = x.today.pages + x.today.readToday;
      if (!goal) continue;
      const audio = x.book.kind === "audio";
      out.push({ key: `read.book:${x.book.id}`, room: "read", title: x.book.title, value: x.today.readToday, target: goal, unit: audio ? "min" : "pages", href: `/read/book/${x.book.id}`, done: false, act: { kind: "read", bookId: x.book.id, amount: x.today.pages } });
    }
    // only the podcast he picked for the week — nothing chosen for him
    const one = r.read.listen.one;
    if (one) {
      const goal = one.today.pages + one.today.readToday;
      if (goal) out.push({ key: `read.ep:${one.episode.id}`, room: "read", title: one.episode.title, note: one.episode.show ?? "podcast", value: one.today.readToday, target: goal, unit: "min", href: "/read/listen", done: false, act: one.today.pages > 0 ? { kind: "ep", id: one.episode.id, minutes: one.today.pages } : undefined });
    } else if (r.read.listen.next) {
      const e = r.read.listen.next;
      out.push({ key: `read.ep:${e.id}`, room: "read", title: e.title, note: `${e.show ?? "podcast"} · this week's pick`, value: 0, target: null, href: "/read/listen", done: false });
    }
  }

  if (r.cello) {
    const c = r.cello;
    const heardSet = new Set([...c.heard.values()].filter((h) => h.heard_on).map((h) => h.lecture_id));
    const left = session(cardPool(heardSet, c.mine), c.cards, c.today, c.newToday).queue.length;
    const doneToday = [...c.cards.values()].filter((s) => s.last_on === today).length;
    if (left + doneToday > 0) out.push({ key: "cello.cards", room: "cello", title: "cello cards", value: doneToday, target: left + doneToday, unit: "cards", href: "/cello/cards", done: false });
  }

  if (r.bach && !r.bach.missing && today >= BACH_START) {
    const b = bachStats(r.bach.rows, today);
    const bar = b.doneToday ? b.today[b.today.length - 1] : b.next;
    if (bar) out.push({ key: "cello.bach", room: "cello", title: `bach · ${bar.name.toLowerCase()}, bar ${bar.bar}`, note: "slowly · from memory · join it", value: 0, target: null, href: "/cello", done: b.doneToday, act: { kind: "bach", piece: bar.piece, bar: bar.bar } });
  }

  if (r.life && !r.life.missing) {
    out.push({ key: "life.moment", room: "life", title: "today's moment", note: "homework for life", value: 0, target: null, href: "/life", done: r.life.entries.some((e) => e.kind === "day" && e.date === today) });
  }

  if (r.y27) {
    const live = new Map(r.y27.active.map((g) => [g.id, g.title]));
    r.y27.data.milestones
      .filter((m) => live.has(m.goal_id) && m.due === today)
      .forEach((m) => out.push({ key: `2027.ms:${m.id}`, room: "2027", title: m.title, note: live.get(m.goal_id), value: 0, target: null, href: `/2027/g/${m.goal_id}`, done: !!m.done_on, act: { kind: "ms", id: m.id } }));
  }
  return out;
}

async function stored(): Promise<{ rows: Row[]; ticks: Tick[]; missing: boolean }> {
  if (!supabaseConfigured()) return { rows: [], ticks: [], missing: false };
  try {
    const db = await createClient();
    const [a, b] = await Promise.all([
      db.from("todos").select("id,scope,key,period,title,target,hidden,sort").order("sort").order("created_at"),
      db.from("todo_ticks").select("scope,period,item,done").gte("period", addDays(new Date().toISOString().slice(0, 10), -40)),
    ]);
    if (a.error || b.error) return { rows: [], ticks: [], missing: true };
    const d = (v: unknown) => (v == null ? null : String(v).slice(0, 10));
    return {
      rows: (a.data ?? []).map((x) => ({
        id: String(x.id),
        scope: x.scope === "week" ? "week" : "day",
        key: x.key == null ? null : String(x.key),
        period: d(x.period),
        title: x.title == null ? null : String(x.title),
        target: x.target == null ? null : Number(x.target),
        hidden: !!x.hidden,
        sort: Number(x.sort) || 0,
      })),
      ticks: (b.data ?? []).map((x) => ({ scope: x.scope === "week" ? "week" : "day", period: String(x.period).slice(0, 10), item: String(x.item), done: !!x.done })),
      missing: false,
    };
  } catch {
    return { rows: [], ticks: [], missing: true };
  }
}

/** Both home lists, resolved with his edits. */
export const getTodos = cache(async () => {
  const [r, s] = await Promise.all([rooms(), stored()]);
  const today = r.app?.data.today ?? new Date().toISOString().slice(0, 10);
  const ws = weekStart(today);
  const build = (scope: Scope, period: ISODate, auto: Auto[]) => ({ scope, period, ...resolve(scope, period, auto, s.rows, s.ticks) });
  return {
    today,
    demo: !supabaseConfigured(),
    missing: s.missing,
    week: { ...build("week", ws, weekAuto(r, today)), end: addDays(ws, 6), dayOf: Math.min(7, Math.round((Date.parse(today) - Date.parse(ws)) / 864e5) + 1) },
    day: build("day", today, dayAuto(r, today)),
  };
});

export type TodosView = Awaited<ReturnType<typeof getTodos>>;
