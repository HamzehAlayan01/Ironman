"use server";

import { revalidatePath } from "next/cache";
import { isISODate, todayISO } from "@/lib/dates";
import { lecture, review, type Grade } from "@/lib/cello/path";
import { piece } from "@/lib/cello/pieces";
import { FORMS, story } from "@/lib/cello/world";
import { isMovement, knownUpTo, movement } from "@/lib/cello/bach";
import { createClient, supabaseConfigured } from "@/lib/supabase/server";

type Result = { ok: true } | { ok: false; error: string };
const DEMO: Result = { ok: false, error: "Demo mode — connect Supabase to save." };

async function userClient() {
  if (!supabaseConfigured()) return null;
  const db = await createClient();
  const { data } = await db.auth.getClaims();
  const uid = data?.claims?.sub;
  if (!uid) throw new Error("Not signed in");
  return { db, uid: uid as string };
}
type C = NonNullable<Awaited<ReturnType<typeof userClient>>>;

/** Runs a write; the cello room never touches 42k, so only /cello (and the home page) are refreshed. */
async function run(fn: (c: C) => PromiseLike<{ error: { message: string } | null } | void>, refresh = true): Promise<Result> {
  try {
    const c = await userClient();
    if (!c) return DEMO;
    const r = await fn(c);
    if (r && r.error) return { ok: false, error: r.error.message };
    if (refresh) {
      revalidatePath("/cello", "layout");
      revalidatePath("/");
    }
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : String(e) };
  }
}

const text = (v: unknown, max: number, need = false) => {
  const s = typeof v === "string" ? v.trim().slice(0, max) : "";
  if (need && !s) throw new Error("Can't be empty");
  return s || null;
};
const uuid = (v: unknown) => {
  if (typeof v !== "string" || !/^[0-9a-f-]{36}$/i.test(v)) throw new Error("Bad id");
  return v;
};
const lec = (v: unknown) => {
  if (typeof v !== "string" || !lecture(v)) throw new Error("Unknown lecture");
  return v;
};

export async function markHeard(lectureId: string, heard: boolean): Promise<Result> {
  return run(async ({ db, uid }) => {
    const id = lec(lectureId);
    if (!heard) return db.from("cello_lectures").update({ heard_on: null }).eq("lecture_id", id);
    return db.from("cello_lectures").upsert({ user_id: uid, lecture_id: id, heard_on: todayISO(), source: "hand" }, { onConflict: "user_id,lecture_id" });
  });
}

export async function saveNote(lectureId: string, note: string): Promise<Result> {
  return run(async ({ db, uid }) => db.from("cello_lectures").upsert({ user_id: uid, lecture_id: lec(lectureId), note: text(note, 4000) }, { onConflict: "user_id,lecture_id" }));
}

export async function saveQuiz(lectureId: string, right: number, total: number): Promise<Result> {
  return run(async ({ db, uid }) => {
    const id = lec(lectureId);
    const r = Math.max(0, Math.min(20, Math.round(right)));
    const t = Math.max(1, Math.min(20, Math.round(total)));
    const { data } = await db.from("cello_lectures").select("quiz_best,heard_on").eq("lecture_id", id).maybeSingle();
    const best = Math.max(r, Number(data?.quiz_best ?? 0));
    // taking the quiz counts as having heard it
    return db
      .from("cello_lectures")
      .upsert({ user_id: uid, lecture_id: id, quiz_best: best, quiz_total: t, quiz_on: todayISO(), heard_on: data?.heard_on ?? todayISO() }, { onConflict: "user_id,lecture_id" });
  });
}

/** The pre-quiz: guesses before listening. Only the first attempt counts — a retake would just be memory. */
export async function savePre(lectureId: string, right: number, total: number, picks: Record<string, string>): Promise<Result> {
  return run(async ({ db, uid }) => {
    const id = lec(lectureId);
    const { data } = await db.from("cello_lectures").select("pre_on").eq("lecture_id", id).maybeSingle();
    if (data?.pre_on) return;
    const clean: Record<string, string> = {};
    for (const [k, v] of Object.entries(picks && typeof picks === "object" ? picks : {}).slice(0, 12)) clean[String(k).slice(0, 300)] = String(v).slice(0, 300);
    return db.from("cello_lectures").upsert(
      {
        user_id: uid,
        lecture_id: id,
        pre_score: Math.max(0, Math.min(20, Math.round(right))),
        pre_total: Math.max(1, Math.min(20, Math.round(total))),
        pre_on: todayISO(),
        pre_picks: clean,
      },
      { onConflict: "user_id,lecture_id" },
    );
  });
}

export async function addMyCard(lectureId: string | null, front: string, back: string): Promise<Result> {
  return run(async ({ db, uid }) =>
    db.from("cello_mycards").insert({ user_id: uid, lecture_id: lectureId ? lec(lectureId) : null, front: text(front, 300, true), back: text(back, 800, true) }),
  );
}

export async function deleteMyCard(id: string): Promise<Result> {
  return run(async ({ db }) => {
    const i = uuid(id);
    await db.from("cello_cards").delete().eq("card_id", `m:${i}`);
    return db.from("cello_mycards").delete().eq("id", i);
  });
}

/** Grade a card. The schedule is computed here from the stored state, so a stale tab can't skew it. */
export async function gradeCard(cardId: string, grade: Grade): Promise<Result> {
  return run(async ({ db, uid }) => {
    if (typeof cardId !== "string" || cardId.length > 80 || ![0, 1, 2, 3].includes(grade)) throw new Error("Bad card");
    const { data } = await db.from("cello_cards").select("*").eq("card_id", cardId).maybeSingle();
    const today = todayISO();
    const next = review(
      data ? { card_id: cardId, due: String(data.due), ivl: Number(data.ivl), ease: Number(data.ease), reps: Number(data.reps), lapses: Number(data.lapses) } : null,
      grade,
      today,
      cardId,
    );
    return db.from("cello_cards").upsert({ user_id: uid, ...next, first_on: data?.first_on ?? today, last_on: today }, { onConflict: "user_id,card_id" });
  }, false);
}

/** Called once a review session ends, so the page counts refresh without re-rendering on every card. */
export async function refreshCello(): Promise<Result> {
  revalidatePath("/cello", "layout");
  return { ok: true };
}

export async function addStamp(f: { piece_id?: string | null; title?: string; by?: string; recording?: string; note?: string; stars?: number; heard_on?: string }): Promise<Result> {
  return run(async ({ db, uid }) => {
    const p = f.piece_id ? piece(f.piece_id) : null;
    const title = p?.title ?? text(f.title, 200, true);
    const stars = f.stars ? Math.max(1, Math.min(5, Math.round(f.stars))) : null;
    return db.from("cello_stamps").insert({
      user_id: uid,
      piece_id: p?.id ?? null,
      title,
      by: p?.by ?? text(f.by, 120),
      recording: text(f.recording, 160),
      note: text(f.note, 400),
      stars,
      heard_on: f.heard_on && isISODate(f.heard_on) ? f.heard_on : todayISO(),
    });
  });
}

export async function deleteStamp(id: string): Promise<Result> {
  return run(async ({ db }) => db.from("cello_stamps").delete().eq("id", uuid(id)));
}

export async function addCompare(f: { piece?: string; a?: string; b?: string; c?: string; pick?: string; why?: string }): Promise<Result> {
  return run(async ({ db, uid }) =>
    db.from("cello_compares").insert({ user_id: uid, piece: text(f.piece, 200, true), a: text(f.a, 120, true), b: text(f.b, 120, true), c: text(f.c, 120), pick: text(f.pick, 120), why: text(f.why, 800) }),
  );
}

export async function deleteCompare(id: string): Promise<Result> {
  return run(async ({ db }) => db.from("cello_compares").delete().eq("id", uuid(id)));
}

export async function saveTelling(storyId: string, path: string, seconds: number): Promise<Result> {
  return run(async ({ db, uid }) => {
    if (!story(storyId)) throw new Error("Unknown story");
    if (typeof path !== "string" || !path.startsWith(`${uid}/cello/`) || path.length > 300) throw new Error("Bad recording path");
    return db.from("cello_tellings").insert({ user_id: uid, story_id: storyId, path, seconds: Math.max(0, Math.min(600, Math.round(seconds))) });
  });
}

export async function deleteTelling(id: string): Promise<Result> {
  return run(async ({ db }) => {
    const { data } = await db.from("cello_tellings").select("path").eq("id", uuid(id)).maybeSingle();
    if (data?.path) await db.storage.from("r42k").remove([String(data.path)]);
    return db.from("cello_tellings").delete().eq("id", id);
  });
}

export async function saveMap(formId: string, pieceName: string, marks: { label: string; t: number }[], total: number): Promise<Result> {
  return run(async ({ db, uid }) => {
    if (!FORMS.some((f) => f.id === formId)) throw new Error("Unknown form");
    const clean = (Array.isArray(marks) ? marks : []).slice(0, 60).map((m) => ({ label: String(m.label).slice(0, 40), t: Math.max(0, Math.round(Number(m.t) || 0)) }));
    return db.from("cello_maps").insert({ user_id: uid, form_id: formId, piece: text(pieceName, 200, true), marks: clean, total: Math.max(0, Math.round(total)) });
  });
}

export async function deleteMap(id: string): Promise<Result> {
  return run(async ({ db }) => db.from("cello_maps").delete().eq("id", uuid(id)));
}

export async function saveEar(drill: string, level: number, right: number, total: number): Promise<Result> {
  return run(async ({ db, uid }) => {
    if (!["interval", "chord", "cadence", "mode", "name"].includes(drill)) throw new Error("Bad drill");
    return db.from("cello_ear").insert({ user_id: uid, drill, level: Math.max(1, Math.min(3, Math.round(level))), right: Math.max(0, Math.min(200, right)), total: Math.max(1, Math.min(200, total)) });
  });
}


// ---------------------------------------------------------------- one bar a day (1 Jan 2027)
/** Today's bar learned (or taken back). Only today — the run is honest. */
export async function learnBar(piece: string, bar: number, learned: boolean): Promise<Result> {
  if (!isMovement(piece)) return { ok: false, error: "Which movement?" };
  const b = Math.round(Number(bar));
  if (!Number.isFinite(b) || b < 1 || b > movement(piece).bars) return { ok: false, error: "That bar isn't in the movement" };
  return run(({ db, uid }) =>
    learned
      ? db.from("cello_bars").upsert({ user_id: uid, piece, bar: b, learned_on: todayISO(), known: false }, { onConflict: "user_id,piece,bar" })
      : db.from("cello_bars").delete().eq("piece", piece).eq("bar", b).eq("learned_on", todayISO()).eq("known", false),
  );
}

/** "I already know up to…": every bar up to there marked known (counts toward the suite, not the run). */
export async function knowUpTo(piece: string, bar: number): Promise<Result> {
  if (!isMovement(piece)) return { ok: false, error: "Which movement?" };
  const bars = knownUpTo(piece, Math.round(Number(bar)) || 0);
  if (!bars.length) return { ok: false, error: "That bar isn't in the movement" };
  return run(async ({ db, uid }) => {
    const have = await db.from("cello_bars").select("piece,bar");
    if (have.error) return have;
    const got = new Set((have.data ?? []).map((r) => `${r.piece}:${r.bar}`));
    const add = bars.filter((x) => !got.has(`${x.piece}:${x.bar}`)).map((x) => ({ user_id: uid, piece: x.piece, bar: x.bar, learned_on: todayISO(), known: true }));
    return add.length ? db.from("cello_bars").insert(add) : undefined;
  });
}
