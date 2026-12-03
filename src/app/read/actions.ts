"use server";

import { revalidatePath } from "next/cache";
import { isISODate, todayISO } from "@/lib/dates";
import { defaultTarget, review, type BookKind } from "@/lib/read";
import { createClient, supabaseConfigured } from "@/lib/supabase/server";

type Result = { ok: true } | { ok: false; error: string };
type Done = { error: { message: string } | null } | void;
const DEMO: Result = { ok: false, error: "Demo mode — connect Supabase to save." };
const KINDS: BookKind[] = ["week", "long", "audio"];

async function userClient() {
  if (!supabaseConfigured()) return null;
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const id = data?.claims?.sub;
  if (!id) throw new Error("Not signed in");
  return { db: supabase, uid: id as string };
}
type C = NonNullable<Awaited<ReturnType<typeof userClient>>>;

/** Validation errors thrown while building a row come back as a message instead of crashing the form. */
async function safe(build: () => Promise<Result>): Promise<Result> {
  try {
    return await build();
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : String(e) };
  }
}

async function run(fn: (c: C) => PromiseLike<Done> | Promise<Done>, also42k = false): Promise<Result> {
  try {
    const c = await userClient();
    if (!c) return DEMO;
    const r = await fn(c);
    if (r && r.error) return { ok: false, error: r.error.message };
    revalidatePath("/read", "layout");
    revalidatePath("/");
    if (also42k) revalidatePath("/42k", "layout");
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : String(e) };
  }
}

const uuid = (v: unknown) => {
  if (typeof v !== "string" || !/^[0-9a-f-]{36}$/i.test(v)) throw new Error("Bad id");
  return v;
};
const text = (v: unknown, max: number) => {
  const t = typeof v === "string" ? v.trim().slice(0, max) : "";
  return t || null;
};
const int = (v: unknown, min: number, max: number) => {
  const x = Math.round(Number(v));
  if (!Number.isFinite(x) || x < min || x > max) throw new Error(`Number out of range: ${v}`);
  return x;
};
const kind = (v: unknown): BookKind => (KINDS.includes(v as BookKind) ? (v as BookKind) : "week");
const httpsOrNull = (v: unknown) => {
  const t = text(v, 500);
  return t && /^https:\/\//.test(t) ? t : null;
};

// ------------------------------------------------------------------ books

export async function addBook(form: FormData) {
  return safe(async () => {
    const k = kind(form.get("kind"));
    const start = form.get("start") === "on";
    const today = todayISO();
    const pages = int(form.get("pages"), 1, 20000);
    const row = {
      title: text(form.get("title"), 200) ?? "Untitled",
      author: text(form.get("author"), 120),
      pages,
      cover: httpsOrNull(form.get("cover")),
      isbn: text(form.get("isbn"), 20),
      kind: k,
      status: start ? "reading" : "queue",
      started: start ? today : null,
      target: start ? defaultTarget(today, k, pages) : null,
    };
    return run(({ db, uid }) => db.from("read_books").insert({ ...row, user_id: uid }));
  });
}

export async function startBook(id: string) {
  return run(async ({ db }) => {
    const { data, error } = await db.from("read_books").select("kind,pages").eq("id", uuid(id)).single();
    if (error) return { error };
    const today = todayISO();
    return db.from("read_books").update({ status: "reading", started: today, target: defaultTarget(today, kind(data.kind), Number(data.pages)) }).eq("id", id);
  });
}

export async function updateBook(form: FormData) {
  return safe(async () => {
    const id = uuid(form.get("id"));
    const target = form.get("target");
    const row: Record<string, unknown> = {
      title: text(form.get("title"), 200) ?? "Untitled",
      author: text(form.get("author"), 120),
      pages: int(form.get("pages"), 1, 20000),
      kind: kind(form.get("kind")),
      target: target ? (isISODate(target) ? target : null) : null,
    };
    return run(({ db }) => db.from("read_books").update(row).eq("id", id));
  });
}

export async function setBookStatus(id: string, status: "queue" | "dropped" | "reading") {
  if (!["queue", "dropped", "reading"].includes(status)) return { ok: false, error: "Bad status" } as Result;
  return run(({ db }) => db.from("read_books").update({ status, ...(status === "queue" ? { started: null, target: null } : {}) }).eq("id", uuid(id)));
}

export async function deleteBook(id: string) {
  return run(({ db }) => db.from("read_books").delete().eq("id", uuid(id)));
}

/**
 * Log reading: the page he's on now (or pages read), and minutes if the timer ran.
 * Reaching the last page finishes the book.
 */
export async function logReading(bookId: string, p: { page?: number; pages?: number; minutes?: number; yesterday?: boolean }) {
  return run(async ({ db, uid }) => {
    const id = uuid(bookId);
    const { data: b, error } = await db.from("read_books").select("pages,current,status").eq("id", id).single();
    if (error) return { error };
    const total = Number(b.pages);
    const cur = Number(b.current);
    let now = cur;
    if (p.page != null) now = int(p.page, 0, total);
    else if (p.pages != null) now = Math.min(total, cur + int(p.pages, 0, 5000));
    const minutes = p.minutes != null ? int(p.minutes, 0, 1440) : 0;
    const read = Math.max(0, now - cur);
    if (read === 0 && minutes === 0 && now === cur) throw new Error("Nothing to log");
    const date = p.yesterday ? new Date(Date.now() + 3 * 3600_000 - 86_400_000).toISOString().slice(0, 10) : todayISO();
    if (read > 0 || minutes > 0) {
      const r = await db.from("read_sessions").insert({ user_id: uid, book_id: id, date, pages: read, minutes });
      if (r.error) return r;
    }
    const done = now >= total;
    return db
      .from("read_books")
      .update({ current: now, ...(done ? { status: "done", finished: date } : b.status !== "reading" ? { status: "reading", started: date } : {}) })
      .eq("id", id);
  });
}

export async function finishNotes(bookId: string, takeaway: string, change: string) {
  return run(({ db }) => db.from("read_books").update({ takeaway: text(takeaway, 280), change: text(change, 280) }).eq("id", uuid(bookId)));
}

export async function deleteSession(id: string) {
  return run(({ db }) => db.from("read_sessions").delete().eq("id", uuid(id)));
}

// ------------------------------------------------------------------ the vault

export async function addHighlight(form: FormData) {
  return safe(async () => {
    const book = form.get("book_id");
    const k = String(form.get("kind") ?? "highlight");
    const page = form.get("page");
    const row = {
      book_id: book ? uuid(book) : null,
      kind: ["highlight", "quote", "note", "thought"].includes(k) ? k : "highlight",
      text: text(form.get("text"), 2000),
      page: page ? int(page, 0, 20000) : null,
      thought: text(form.get("thought"), 1000),
      to_42k: form.get("to_42k") === "on",
      next_review: todayISO(),
    };
    if (!row.text) return { ok: false, error: "Write the highlight first" } as Result;
    return run(({ db, uid }) => db.from("read_highlights").insert({ ...row, user_id: uid }), row.to_42k);
  });
}

export async function toggle42k(id: string, on: boolean) {
  return run(({ db }) => db.from("read_highlights").update({ to_42k: on }).eq("id", uuid(id)), true);
}

export async function reviewHighlight(id: string, interval: number, keep: boolean) {
  const r = review({ interval: Math.max(1, Math.round(interval)) }, keep, todayISO());
  return run(({ db }) => db.from("read_highlights").update(r).eq("id", uuid(id)));
}

export async function deleteHighlight(id: string) {
  return run(({ db }) => db.from("read_highlights").delete().eq("id", uuid(id)), true);
}

// ------------------------------------------------------------------ listening

export async function addEpisode(e: { show?: string | null; title: string; cover?: string | null; url?: string | null; minutes?: number | null; for_run?: boolean }) {
  return safe(async () => {
    const row = {
      show: text(e.show, 200),
      title: text(e.title, 300) ?? "Episode",
      cover: httpsOrNull(e.cover),
      url: httpsOrNull(e.url),
      minutes: e.minutes ? int(e.minutes, 1, 2000) : null,
      for_run: !!e.for_run,
    };
    return run(({ db, uid }) => db.from("read_episodes").insert({ ...row, user_id: uid }));
  });
}

export async function episodeDone(id: string, done: boolean) {
  return run(async ({ db }) => {
    const { data, error } = await db.from("read_episodes").select("minutes").eq("id", uuid(id)).single();
    if (error) return { error };
    return db
      .from("read_episodes")
      .update({ status: done ? "done" : "queue", done_on: done ? todayISO() : null, ...(done && data.minutes ? { current: data.minutes } : {}) })
      .eq("id", id);
  });
}

/** Start an episode: its length is split over the next 7 days. */
export async function startEpisode(id: string) {
  const today = todayISO();
  return run(({ db }) => db.from("read_episodes").update({ started: today, target: defaultTarget(today, "audio") }).eq("id", uuid(id)));
}

/** Minutes listened today; reaching the end marks it listened. Starts the 7-day window if it wasn't running. */
export async function logEpisode(id: string, minutes: number) {
  return run(async ({ db }) => {
    const { data: e, error } = await db.from("read_episodes").select("minutes,current,started,today_on,today_min").eq("id", uuid(id)).single();
    if (error) return { error };
    const today = todayISO();
    const add = int(minutes, 1, 1000);
    const total = e.minutes ? Number(e.minutes) : null;
    const now = total ? Math.min(total, Number(e.current) + add) : Number(e.current) + add;
    const done = total != null && now >= total;
    return db
      .from("read_episodes")
      .update({
        current: now,
        today_on: today,
        today_min: (String(e.today_on) === today ? Number(e.today_min) : 0) + (now - Number(e.current)),
        ...(e.started ? {} : { started: today, target: defaultTarget(today, "audio") }),
        ...(done ? { status: "done", done_on: today } : {}),
      })
      .eq("id", id);
  });
}

export async function episodeForRun(id: string, on: boolean) {
  return run(({ db }) => db.from("read_episodes").update({ for_run: on }).eq("id", uuid(id)));
}

export async function deleteEpisode(id: string) {
  return run(({ db }) => db.from("read_episodes").delete().eq("id", uuid(id)));
}

export async function saveReadSettings(form: FormData) {
  return safe(async () => {
    const row = {
      podcast_goal: int(form.get("podcast_goal"), 0, 20),
      podcast_per: form.get("podcast_per") === "month" ? "month" : "week",
      year_books: int(form.get("year_books"), 0, 500),
    };
    return run(({ db, uid }) => db.from("read_settings").upsert({ user_id: uid, ...row }));
  });
}

// ------------------------------------------------------------------ Spotify

export async function setSpotifyPlaylists(p: { podcast: string | null; podcastName: string | null; audiobook: string | null; audiobookName: string | null }) {
  const id = (v: string | null) => (v && /^(library|[A-Za-z0-9]{10,40})$/.test(v) ? v : null);
  return run(({ db, uid }) =>
    db
      .from("spotify_links")
      .update({
        podcast_playlist: id(p.podcast),
        podcast_playlist_name: id(p.podcast) ? text(p.podcastName, 200) : null,
        audiobook_playlist: id(p.audiobook),
        audiobook_playlist_name: id(p.audiobook) ? text(p.audiobookName, 200) : null,
        synced_at: null,
      })
      .eq("user_id", uid),
  );
}

export async function syncSpotifyNow(): Promise<{ ok: true; text: string } | { ok: false; error: string }> {
  try {
    const c = await userClient();
    if (!c) return { ok: false, error: "Demo mode — connect Supabase to save." };
    const { syncSpotify } = await import("@/lib/spotify");
    const note = await syncSpotify(c.db, c.uid);
    revalidatePath("/read", "layout");
    revalidatePath("/");
    return { ok: true, text: note };
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    try {
      const c = await userClient();
      await c?.db.from("spotify_links").update({ sync_note: msg }).eq("user_id", c.uid);
    } catch {}
    return { ok: false, error: msg };
  }
}

export async function disconnectSpotify() {
  return run(({ db, uid }) => db.from("spotify_links").delete().eq("user_id", uid));
}
