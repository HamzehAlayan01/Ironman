import "server-only";
import { cache } from "react";
import { addDays, todayISO, type ISODate } from "./dates";
import { lecture, PATH, quizFor, type CardState, type Mine } from "./cello/path";
import { createClient, supabaseConfigured } from "./supabase/server";
import { BACH_START, isMovement, knownUpTo, type BarRow, type Movement } from "./cello/bach";

export type Heard = { lecture_id: string; heard_on: ISODate | null; source: "hand" | "spotify"; note: string | null; quiz_best: number | null; quiz_total: number | null; quiz_on: ISODate | null; pre_score: number | null; pre_total: number | null; pre_on: ISODate | null; pre_picks: Record<string, string> | null };
export type Stamp = { id: string; piece_id: string | null; title: string; by: string | null; recording: string | null; note: string | null; stars: number | null; heard_on: ISODate };
export type Compare = { id: string; piece: string; a: string; b: string; c: string | null; pick: string | null; why: string | null; on_date: ISODate };
export type Telling = { id: string; story_id: string; path: string; seconds: number | null; on_date: ISODate; url: string | null };
export type FormMap = { id: string; form_id: string; piece: string; marks: { label: string; t: number }[]; total: number; on_date: ISODate };
export type EarRow = { drill: string; level: number; right: number; total: number; on_date: ISODate };

export type CelloData = {
  demo: boolean;
  today: ISODate;
  heard: Map<string, Heard>;
  cards: Map<string, CardState & { first_on: ISODate; last_on: ISODate }>;
  newToday: number;
  mine: Mine[];
  stamps: Stamp[];
  compares: Compare[];
  tellings: Telling[];
  maps: FormMap[];
  ear: EarRow[];
  spotify: { linked: boolean; synced_at: string | null };
  active: Set<ISODate>;
};

const d = (v: unknown) => (v == null ? null : String(v).slice(0, 10));
const n = (v: unknown) => (v == null ? null : Number(v));

function finish(base: Omit<CelloData, "newToday" | "active">): CelloData {
  const active = new Set<ISODate>();
  base.heard.forEach((h) => (h.heard_on && active.add(h.heard_on), h.quiz_on && active.add(h.quiz_on), h.pre_on && active.add(h.pre_on)));
  base.cards.forEach((c) => active.add(c.last_on));
  [...base.stamps.map((x) => x.heard_on), ...base.compares.map((x) => x.on_date), ...base.tellings.map((x) => x.on_date), ...base.maps.map((x) => x.on_date), ...base.ear.map((x) => x.on_date)].forEach((x) => active.add(x));
  const newToday = [...base.cards.values()].filter((c) => c.first_on === base.today).length;
  return { ...base, newToday, active };
}

async function load(): Promise<CelloData> {
  if (!supabaseConfigured()) return demo();
  const db = await createClient();
  const today = todayISO();
  const [lec, cards, mine, stamps, compares, tellings, maps, ear, sp] = await Promise.all([
    db.from("cello_lectures").select("*"),
    db.from("cello_cards").select("*"),
    db.from("cello_mycards").select("id,lecture_id,front,back").order("created_at"),
    db.from("cello_stamps").select("*").order("heard_on", { ascending: false }),
    db.from("cello_compares").select("*").order("on_date", { ascending: false }),
    db.from("cello_tellings").select("*").order("on_date", { ascending: false }).limit(60),
    db.from("cello_maps").select("*").order("on_date", { ascending: false }).limit(40),
    db.from("cello_ear").select("drill,level,right,total,on_date").gte("on_date", addDays(today, -60)),
    db.from("spotify_links").select("refresh_token,synced_at").maybeSingle(),
  ]);
  const tellRows = (tellings.data ?? []) as Record<string, unknown>[];
  let urls = new Map<string, string>();
  if (tellRows.length) {
    const { data: signed } = await db.storage.from("r42k").createSignedUrls(tellRows.map((t) => String(t.path)), 3600);
    urls = new Map((signed ?? []).filter((s) => s.signedUrl).map((s) => [String(s.path), s.signedUrl]));
  }
  return finish({
    demo: false,
    today,
    heard: new Map(
      (lec.data ?? []).map((r) => [
        String(r.lecture_id),
        { lecture_id: String(r.lecture_id), heard_on: d(r.heard_on), source: r.source === "spotify" ? "spotify" : "hand", note: r.note ?? null, quiz_best: n(r.quiz_best), quiz_total: n(r.quiz_total), quiz_on: d(r.quiz_on), pre_score: n(r.pre_score), pre_total: n(r.pre_total), pre_on: d(r.pre_on), pre_picks: r.pre_picks && typeof r.pre_picks === "object" ? (r.pre_picks as Record<string, string>) : null } as Heard,
      ]),
    ),
    cards: new Map(
      (cards.data ?? []).map((r) => [
        String(r.card_id),
        { card_id: String(r.card_id), due: d(r.due)!, ivl: Number(r.ivl), ease: Number(r.ease), reps: Number(r.reps), lapses: Number(r.lapses), first_on: d(r.first_on)!, last_on: d(r.last_on)! },
      ]),
    ),
    mine: (mine.data ?? []).map((r) => ({ id: String(r.id), lecture_id: r.lecture_id ?? null, front: String(r.front), back: String(r.back) })),
    stamps: (stamps.data ?? []).map((r) => ({ id: String(r.id), piece_id: r.piece_id ?? null, title: String(r.title), by: r.by ?? null, recording: r.recording ?? null, note: r.note ?? null, stars: n(r.stars), heard_on: d(r.heard_on)! })),
    compares: (compares.data ?? []).map((r) => ({ id: String(r.id), piece: String(r.piece), a: String(r.a), b: String(r.b), c: r.c ?? null, pick: r.pick ?? null, why: r.why ?? null, on_date: d(r.on_date)! })),
    tellings: tellRows.map((r) => ({ id: String(r.id), story_id: String(r.story_id), path: String(r.path), seconds: n(r.seconds), on_date: d(r.on_date)!, url: urls.get(String(r.path)) ?? null })),
    maps: (maps.data ?? []).map((r) => ({ id: String(r.id), form_id: String(r.form_id), piece: String(r.piece), marks: Array.isArray(r.marks) ? r.marks : [], total: Number(r.total), on_date: d(r.on_date)! })),
    ear: (ear.data ?? []).map((r) => ({ drill: String(r.drill), level: Number(r.level), right: Number(r.right), total: Number(r.total), on_date: d(r.on_date)! })),
    spotify: { linked: !!sp.data?.refresh_token, synced_at: sp.data?.synced_at ?? null },
  });
}

/** Demo: the first dozen lectures heard over the last two weeks, a few stamps. Invented reactions only. */
function demo(): CelloData {
  const today = process.env.DEMO_TODAY && /^\d{4}-\d{2}-\d{2}$/.test(process.env.DEMO_TODAY) ? process.env.DEMO_TODAY : todayISO();
  const heard = new Map<string, Heard>();
  PATH.slice(0, 12).forEach((id, i) =>
    heard.set(id, { lecture_id: id, heard_on: addDays(today, i - 13), source: i % 3 ? "spotify" : "hand", note: null, quiz_best: i < 8 ? quizFor(lecture(id)!).length - (i % 2) : null, quiz_total: i < 8 ? quizFor(lecture(id)!).length : null, quiz_on: i < 8 ? addDays(today, i - 12) : null, pre_score: i < 8 ? 1 : null, pre_total: i < 8 ? quizFor(lecture(id)!).length : null, pre_on: i < 8 ? addDays(today, i - 14) : null, pre_picks: null }),
  );
  const cards = new Map<string, CardState & { first_on: ISODate; last_on: ISODate }>();
  PATH.slice(0, 6).forEach((id, i) =>
    [0, 1, 2].forEach((k) => cards.set(`${id}:${k}`, { card_id: `${id}:${k}`, due: addDays(today, (i + k) % 4 - 1), ivl: 3, ease: 2.5, reps: 2, lapses: 0, first_on: addDays(today, -10), last_on: addDays(today, -2) })),
  );
  return finish({
    demo: true,
    today,
    heard,
    cards,
    mine: [],
    stamps: [
      { id: "s1", piece_id: "bach-suite1", title: "Cello Suite No. 1 in G", by: "J. S. Bach", recording: "a favourite recording", note: "The prelude never stops moving.", stars: 5, heard_on: addDays(today, -3) },
      { id: "s2", piece_id: "beethoven-5", title: "Symphony No. 5 in C minor", by: "Ludwig van Beethoven", recording: null, note: "The bridge into the finale.", stars: 5, heard_on: addDays(today, -6) },
    ],
    compares: [],
    tellings: [],
    maps: [],
    ear: [{ drill: "interval", level: 1, right: 8, total: 10, on_date: addDays(today, -1) }],
    spotify: { linked: false, synced_at: null },
  });
}

export const getCello = cache(load);

/** "one bar a day." — Bach Suite No. 1 bars learned (table cello_bars). Read on its own: a missing table never breaks
 *  the room, it just shows the "run the SQL" line. */
export const getBach = cache(async (): Promise<{ today: ISODate; rows: BarRow[]; missing: boolean; demo: boolean }> => {
  if (!supabaseConfigured()) {
    const today = process.env.DEMO_TODAY && /^\d{4}-\d{2}-\d{2}$/.test(process.env.DEMO_TODAY) ? process.env.DEMO_TODAY : todayISO();
    const rows: BarRow[] = knownUpTo("prelude", 8).map((b) => ({ ...b, learned_on: BACH_START, known: true }));
    for (let i = 0, day = BACH_START; day < today && i < 6; i++, day = addDays(day, 1)) if (i !== 2) rows.push({ piece: "prelude", bar: 9 + rows.length - 8, learned_on: day, known: false });
    return { today, rows, missing: false, demo: true };
  }
  const today = todayISO();
  try {
    const db = await createClient();
    const { data, error } = await db.from("cello_bars").select("piece,bar,learned_on,known");
    if (error) return { today, rows: [], missing: true, demo: false };
    return {
      today,
      rows: (data ?? [])
        .filter((r) => isMovement(r.piece))
        .map((r) => ({ piece: r.piece as Movement, bar: Number(r.bar), learned_on: String(r.learned_on).slice(0, 10), known: !!r.known })),
      missing: false,
      demo: false,
    };
  } catch {
    return { today, rows: [], missing: true, demo: false };
  }
});
