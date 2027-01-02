"use server";

import { revalidatePath } from "next/cache";
import { isISODate, todayISO } from "@/lib/dates";
import { BEATS, COACH, isStatus, REVIEW_QS, type LifeStatus } from "@/lib/life";
import { createClient, supabaseConfigured } from "@/lib/supabase/server";

export type Res = { ok: true; id?: string; at?: string } | { ok: false; error: string };
const DEMO: Res = { ok: false, error: "Demo mode — connect Supabase to save." };

async function userClient() {
  if (!supabaseConfigured()) return null;
  const db = await createClient();
  const { data } = await db.auth.getClaims();
  const uid = data?.claims?.sub;
  if (!uid) throw new Error("Not signed in");
  return { db, uid: uid as string };
}
type C = NonNullable<Awaited<ReturnType<typeof userClient>>>;

async function run(fn: (c: C) => Promise<Res>, refresh = true): Promise<Res> {
  try {
    const c = await userClient();
    if (!c) return DEMO;
    const r = await fn(c);
    if (r.ok && refresh) {
      revalidatePath("/life", "layout");
      revalidatePath("/");
    }
    return r;
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : String(e) };
  }
}

const uuid = (v: unknown) => {
  if (typeof v !== "string" || !/^[0-9a-f-]{36}$/i.test(v)) throw new Error("Bad id");
  return v;
};
const text = (v: unknown, max: number) => {
  const t = typeof v === "string" ? v.slice(0, max) : "";
  return t.trim() ? t : null;
};
const list = (v: unknown, max = 20) =>
  Array.isArray(v) ? [...new Set(v.map((x) => String(x).trim().slice(0, 60)).filter(Boolean))].slice(0, max) : [];
const fail = (e: { message: string } | null): Res | null => (e ? { ok: false, error: e.message } : null);

/** Everything the capture screen, coach and workshop can change, validated field by field. */
export type EntryPatch = Partial<{
  title: string; happened: string; body: string; time: string; place: string; people: string[]; people_private: boolean; emotions: string[];
  senses: string; tags: string[]; status: LifeStatus; retell: string; coach: Record<string, string>; beats: Record<string, string>;
  story: string; spoken: string;
}>;

function clean(p: EntryPatch) {
  const row: Record<string, unknown> = {};
  if ("title" in p) row.title = text(p.title, 200);
  if ("happened" in p) row.happened = text(p.happened, 120);
  if ("body" in p) row.body = text(p.body, 20000);
  if ("time" in p) row.time = text(p.time, 60);
  if ("place" in p) row.place = text(p.place, 120);
  if ("people" in p) row.people = list(p.people);
  if ("people_private" in p) row.people_private = Boolean(p.people_private);
  if ("emotions" in p) row.emotions = list(p.emotions);
  if ("senses" in p) row.senses = text(p.senses, 2000);
  if ("tags" in p) row.tags = list(p.tags).map((t) => t.toLowerCase());
  if ("status" in p) {
    if (!isStatus(p.status)) throw new Error("Bad status");
    row.status = p.status;
  }
  if ("retell" in p) row.retell = text(p.retell, 4000);
  if ("coach" in p) {
    const keys = new Set<string>(COACH.map((q) => q.key));
    row.coach = Object.fromEntries(Object.entries(p.coach ?? {}).filter(([k, v]) => keys.has(k) && typeof v === "string").map(([k, v]) => [k, v.slice(0, 4000)]));
  }
  if ("beats" in p) {
    const keys = new Set<string>(BEATS.map((b) => b.key));
    row.beats = Object.fromEntries(Object.entries(p.beats ?? {}).filter(([k, v]) => keys.has(k) && typeof v === "string").map(([k, v]) => [k, v.slice(0, 4000)]));
  }
  if ("story" in p) row.story = text(p.story, 30000);
  if ("spoken" in p) row.spoken = text(p.spoken, 30000);
  return row;
}

/**
 * Autosave for one day's moment: creates the day's row on the first keystroke, then patches it.
 * No page refresh (the editor already shows what was typed) — that keeps typing smooth.
 * (Not an upsert: "one row per day" is a partial unique index — days only — which PostgREST can't target.)
 */
export async function saveDay(date: string, patch: EntryPatch, id?: string | null): Promise<Res> {
  return run(async ({ db, uid }) => {
    if (!isISODate(date) || date > todayISO()) throw new Error("Bad date");
    const row = { ...clean(patch), updated_at: new Date().toISOString() };
    let target = id ? uuid(id) : null;
    if (!target) {
      const found = await db.from("life_entries").select("id").eq("kind", "day").eq("date", date).maybeSingle();
      if (found.error) return { ok: false, error: found.error.message };
      target = found.data ? String(found.data.id) : null;
    }
    const q = target
      ? db.from("life_entries").update(row).eq("id", target)
      : db.from("life_entries").insert({ user_id: uid, kind: "day", date, ...row });
    const { data, error } = await q.select("id,updated_at").single();
    return fail(error) ?? { ok: true, id: String(data?.id), at: String(data?.updated_at) };
  }, false);
}

/** A story from any time: created on the first keystroke (dated the day it's written, for sorting), then patched. */
export async function saveMemory(id: string | null, patch: EntryPatch): Promise<Res> {
  return run(async ({ db, uid }) => {
    const row = { ...clean(patch), updated_at: new Date().toISOString() };
    const q = id
      ? db.from("life_entries").update(row).eq("id", uuid(id)).eq("kind", "memory")
      : db.from("life_entries").insert({ user_id: uid, kind: "memory", date: todayISO(), ...row });
    const { data, error } = await q.select("id,updated_at").single();
    return fail(error) ?? { ok: true, id: String(data?.id), at: String(data?.updated_at) };
  }, false);
}

/** Autosave inside the workshop (coach answers, beats, story, spoken, status). */
export async function saveEntry(id: string, patch: EntryPatch, refresh = false): Promise<Res> {
  return run(async ({ db }) => {
    const { data, error } = await db
      .from("life_entries")
      .update({ ...clean(patch), updated_at: new Date().toISOString() })
      .eq("id", uuid(id))
      .select("updated_at")
      .single();
    return fail(error) ?? { ok: true, at: String(data?.updated_at) };
  }, refresh);
}

export async function setStatus(id: string, status: LifeStatus): Promise<Res> {
  return saveEntry(id, { status }, true);
}

/** A day he wants to let go of entirely (asks twice in the UI). */
export async function deleteEntry(id: string): Promise<Res> {
  return run(async ({ db, uid }) => {
    const t = await db.from("life_tellings").select("audio").eq("entry_id", uuid(id));
    const paths = (t.data ?? []).map((x) => x.audio).filter((x): x is string => typeof x === "string" && x.startsWith(`${uid}/`));
    if (paths.length) await db.storage.from("r42k").remove(paths);
    return fail((await db.from("life_entries").delete().eq("id", id)).error) ?? { ok: true };
  });
}

// ---------------------------------------------------------------- versions: every save kept, restore never loses the current text

export async function saveVersion(id: string, label: string | null): Promise<Res> {
  return run(async ({ db }) => {
    const e = await db.from("life_entries").select("story,spoken,beats").eq("id", uuid(id)).single();
    if (e.error) return { ok: false, error: e.error.message };
    if (!e.data.story && !e.data.spoken) return { ok: false, error: "Write a story or spoken version first." };
    const r = await db.from("life_versions").insert({ entry_id: id, label: text(label, 80), story: e.data.story, spoken: e.data.spoken, beats: e.data.beats ?? {} });
    return fail(r.error) ?? { ok: true };
  });
}

export async function restoreVersion(id: string, versionId: string): Promise<Res> {
  return run(async ({ db }) => {
    const [e, v] = await Promise.all([
      db.from("life_entries").select("story,spoken,beats").eq("id", uuid(id)).single(),
      db.from("life_versions").select("story,spoken,beats,label,created_at").eq("id", uuid(versionId)).eq("entry_id", id).single(),
    ]);
    if (e.error || v.error) return { ok: false, error: (e.error ?? v.error)!.message };
    // keep what's there now as its own version first
    if (e.data.story || e.data.spoken) {
      const k = await db.from("life_versions").insert({ entry_id: id, label: "before restoring", story: e.data.story, spoken: e.data.spoken, beats: e.data.beats ?? {} });
      if (k.error) return { ok: false, error: k.error.message };
    }
    const r = await db
      .from("life_entries")
      .update({ story: v.data.story, spoken: v.data.spoken, beats: v.data.beats ?? {}, updated_at: new Date().toISOString() })
      .eq("id", id);
    return fail(r.error) ?? { ok: true };
  });
}

export async function deleteVersion(versionId: string): Promise<Res> {
  return run(async ({ db }) => fail((await db.from("life_versions").delete().eq("id", uuid(versionId))).error) ?? { ok: true });
}

// ---------------------------------------------------------------- rehearsals

export async function saveTelling(input: { entry: string; seconds: number; audio: string | null; review: Record<string, string>; note: string | null; told: boolean }): Promise<Res> {
  return run(async ({ db, uid }) => {
    const id = uuid(input.entry);
    const seconds = Math.max(0, Math.min(7200, Math.round(Number(input.seconds) || 0)));
    if (input.audio && !input.audio.startsWith(`${uid}/life/${id}/`)) throw new Error("Bad recording path");
    const keys = new Set(REVIEW_QS.map((q) => q.key));
    const review = Object.fromEntries(Object.entries(input.review ?? {}).filter(([k, v]) => keys.has(k) && (v === "yes" || v === "not yet")));
    const r = await db.from("life_tellings").insert({ entry_id: id, date: todayISO(), seconds, audio: input.audio, review, note: text(input.note, 2000) });
    if (r.error) return { ok: false, error: r.error.message };
    if (input.told) await db.from("life_entries").update({ status: "told" }).eq("id", id);
    return { ok: true };
  });
}

export async function deleteTelling(tellingId: string): Promise<Res> {
  return run(async ({ db, uid }) => {
    const t = await db.from("life_tellings").select("audio").eq("id", uuid(tellingId)).single();
    if (t.data?.audio && String(t.data.audio).startsWith(`${uid}/`)) await db.storage.from("r42k").remove([String(t.data.audio)]);
    return fail((await db.from("life_tellings").delete().eq("id", tellingId)).error) ?? { ok: true };
  });
}

// ---------------------------------------------------------------- the Saturday look-back

export async function saveWeek(week: string, pick: string | null, note: string | null): Promise<Res> {
  return run(async ({ db, uid }) => {
    if (!isISODate(week)) throw new Error("Bad week");
    const r = await db.from("life_weeks").upsert({ user_id: uid, week, pick: pick ? uuid(pick) : null, note: text(note, 2000) }, { onConflict: "user_id,week" });
    return fail(r.error) ?? { ok: true };
  });
}

// ---------------------------------------------------------------- pictures (2 Jan 2027): a snapshot (or a few) per day
const PHOTO_SQL = "Pictures need the life_photos table — run its block at the end of supabase/schema.sql.";
const pfail = (e: { message: string } | null): Res | null => (e ? { ok: false, error: /life_photos/.test(e.message) ? PHOTO_SQL : e.message } : null);

/** After the browser uploaded the files to <uid>/life/photos/<date>/…, keep the row. Never a future day. */
export async function addLifePhoto(p: { date: string; path: string; thumb: string | null; caption: string | null }): Promise<Res> {
  return run(async ({ db, uid }) => {
    if (!isISODate(p.date) || p.date > todayISO()) throw new Error("Bad day");
    const dir = `${uid}/life/photos/${p.date}/`;
    if (typeof p.path !== "string" || !p.path.startsWith(dir) || (p.thumb != null && (typeof p.thumb !== "string" || !p.thumb.startsWith(dir)))) throw new Error("Bad picture path");
    const r = await db.from("life_photos").insert({ user_id: uid, date: p.date, path: p.path, thumb: p.thumb, caption: text(p.caption, 200) });
    return pfail(r.error) ?? { ok: true };
  });
}

/** The day's picture: star one, the others on that day lose theirs. */
export async function setLifeCover(id: string): Promise<Res> {
  return run(async ({ db }) => {
    const { data, error } = await db.from("life_photos").select("date").eq("id", uuid(id)).maybeSingle();
    if (error || !data) return pfail(error) ?? { ok: false, error: "Not found" };
    const off = await db.from("life_photos").update({ cover: false }).eq("date", data.date);
    if (off.error) return pfail(off.error)!;
    return pfail((await db.from("life_photos").update({ cover: true }).eq("id", id)).error) ?? { ok: true };
  });
}

export async function captionLifePhoto(id: string, caption: string): Promise<Res> {
  return run(async ({ db }) => pfail((await db.from("life_photos").update({ caption: text(caption, 200) }).eq("id", uuid(id))).error) ?? { ok: true });
}

/** Remove a picture and its files. */
export async function deleteLifePhoto(id: string): Promise<Res> {
  return run(async ({ db, uid }) => {
    const { data } = await db.from("life_photos").select("path,thumb").eq("id", uuid(id)).maybeSingle();
    const files = [data?.path, data?.thumb].filter((x): x is string => typeof x === "string" && x.startsWith(`${uid}/`));
    if (files.length) await db.storage.from("r42k").remove(files);
    return pfail((await db.from("life_photos").delete().eq("id", id)).error) ?? { ok: true };
  });
}
