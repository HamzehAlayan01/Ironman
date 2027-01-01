"use server";

import { revalidatePath } from "next/cache";
import { addDays, isISODate, todayISO } from "@/lib/dates";
import { defaultTarget, review, type BookKind } from "@/lib/read";
import { kindFor, MY_2027, norm, planTarget, type PlanItem, type PlanSlot } from "@/lib/readPlan";
import { isMode, isTakeawayStatus, reviewTakeaway, SECTION_IDS, type TakeawayStatus } from "@/lib/notebook";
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

/** A cover he picked (https only), or null for the plain typeset cover. */
export async function setCover(id: string, url: string | null) {
  return run(({ db }) => db.from("read_books").update({ cover: url ? httpsOrNull(url) : null }).eq("id", uuid(id)));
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
    const done = now >= total;
    // the session and the book's new page go in together (one round trip instead of two)
    const [r1, r2] = await Promise.all([
      read > 0 || minutes > 0 ? db.from("read_sessions").insert({ user_id: uid, book_id: id, date, pages: read, minutes }) : Promise.resolve({ error: null }),
      db
        .from("read_books")
        .update({ current: now, ...(done ? { status: "done", finished: date } : b.status !== "reading" ? { status: "reading", started: date } : {}) })
        .eq("id", id),
    ]);
    return r1.error ? r1 : r2;
  });
}

/** Undo today's pages for a book (the home list's untick, 1 Jan 2027): today's sessions go, the page goes back. */
export async function undoToday(bookId: string) {
  return run(async ({ db }) => {
    const id = uuid(bookId);
    const today = todayISO();
    const [{ data: b, error }, { data: ss, error: e2 }] = await Promise.all([
      db.from("read_books").select("current,status,finished").eq("id", id).single(),
      db.from("read_sessions").select("id,pages").eq("book_id", id).eq("date", today),
    ]);
    if (error) return { error };
    if (e2) return { error: e2 };
    const read = (ss ?? []).reduce((a, x) => a + Number(x.pages), 0);
    if (!ss?.length) return { error: null };
    const back = b.status === "done" && String(b.finished).slice(0, 10) === today ? { status: "reading", finished: null } : {};
    const [r1, r2] = await Promise.all([
      db.from("read_sessions").delete().eq("book_id", id).eq("date", today),
      db.from("read_books").update({ current: Math.max(0, Number(b.current) - read), ...back }).eq("id", id),
    ]);
    return r1.error ? r1 : r2;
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
  return run(({ db }) => db.from("read_episodes").update({ started: today, target: addDays(today, 6) }).eq("id", uuid(id)));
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
        ...(e.started ? {} : { started: today, target: addDays(today, 6) }),
        ...(done ? { status: "done", done_on: today } : {}),
      })
      .eq("id", id);
  });
}

/** He picks the week's podcast himself (1 Jan 2027). Picking stamps the current week (Sat → Fri) or month; unpick clears it. */
export async function pickEpisode(id: string, on: boolean) {
  return run(async ({ db }) => {
    const { data: st } = await db.from("read_settings").select("podcast_per").maybeSingle();
    const today = todayISO();
    const start = st?.podcast_per === "month" ? `${today.slice(0, 7)}-01` : addDays(today, -((new Date(`${today}T12:00:00Z`).getUTCDay() + 1) % 7));
    return db.from("read_episodes").update({ pick_week: on ? start : null }).eq("id", uuid(id));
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

// ------------------------------------------------------------------ the 2027 list

const SLOTS: PlanSlot[] = ["long", "short", "bonus"];
const NO_TABLE = "The 2027 list needs its table — run the read_plan part of supabase/schema.sql in Supabase.";

/** Loads his 29 Dec list into an empty year, links books already on the shelf by title, and sets the goal to 36. */
export async function loadMy2027() {
  return run(async ({ db, uid }) => {
    const { count, error } = await db.from("read_plan").select("id", { count: "exact", head: true }).eq("year", 2027);
    if (error) throw new Error(NO_TABLE);
    if ((count ?? 0) > 0) throw new Error("The 2027 list is already loaded.");
    const { data: books } = await db.from("read_books").select("id,title,status");
    const byTitle = new Map((books ?? []).filter((b) => b.status !== "dropped").map((b) => [norm(String(b.title)), String(b.id)]));
    const rows = MY_2027.map((p) => ({ ...p, user_id: uid, year: 2027, book_id: byTitle.get(norm(p.title)) ?? null }));
    const ins = await db.from("read_plan").insert(rows);
    if (ins.error) return ins;
    return db.from("read_settings").upsert({ user_id: uid, year_books: 36 });
  });
}

async function planRow(c: C, id: string): Promise<PlanItem> {
  const { data, error } = await c.db.from("read_plan").select("*").eq("id", uuid(id)).single();
  if (error || !data) throw new Error("That book isn't on the list any more.");
  return { ...(data as PlanItem), month: Number(data.month), pages: Number(data.pages), sort: Number(data.sort), year: Number(data.year) };
}

/** The shelf book behind a plan item: linked, or found by title, or made now. Links it either way. */
async function ensureBook(c: C, p: PlanItem, start: boolean): Promise<{ id: string; status: string; pages: number }> {
  if (p.book_id) {
    const { data } = await c.db.from("read_books").select("id,status,pages").eq("id", p.book_id).maybeSingle();
    if (data) return { id: String(data.id), status: String(data.status), pages: Number(data.pages) };
  }
  const { data: all } = await c.db.from("read_books").select("id,title,status,pages");
  const same = (all ?? []).find((b) => norm(String(b.title)) === norm(p.title) && b.status !== "dropped");
  let found = same ? { id: String(same.id), status: String(same.status), pages: Number(same.pages) } : null;
  if (!found) {
    const today = todayISO();
    const { data, error } = await c.db
      .from("read_books")
      .insert({
        user_id: c.uid, title: p.title, author: p.author, pages: p.pages, kind: kindFor(p.slot),
        status: start ? "reading" : "queue", started: start ? today : null, target: start ? planTarget(p, today) : null,
      })
      .select("id,status,pages")
      .single();
    if (error) throw new Error(error.message);
    found = { id: String(data.id), status: String(data.status), pages: Number(data.pages) };
  }
  await c.db.from("read_plan").update({ book_id: found.id }).eq("id", p.id);
  return found;
}

/** Start a book from the list: on the desk today, due at the end of its slot. */
export async function startPlanned(id: string) {
  return run(async (c) => {
    const p = await planRow(c, id);
    const b = await ensureBook(c, p, true);
    if (b.status === "reading" || b.status === "done") return;
    const today = todayISO();
    return c.db.from("read_books").update({ status: "reading", started: today, target: planTarget(p, today) }).eq("id", b.id);
  });
}

/** Mark a list book finished (read elsewhere, or on paper without logging): the lamp lights today. */
export async function finishPlanned(id: string) {
  return run(async (c) => {
    const p = await planRow(c, id);
    const b = await ensureBook(c, p, false);
    if (b.status === "done") return;
    const today = todayISO();
    return c.db.from("read_books").update({ status: "done", current: b.pages, finished: today }).eq("id", b.id);
  });
}

/** Move a book to another month (and slot), or onto the bonus shelf (month 0). */
export async function movePlanned(id: string, month: number, slot?: PlanSlot) {
  return run(async (c) => {
    const p = await planRow(c, id);
    const m = int(month, 0, 12);
    const sl = slot && SLOTS.includes(slot) ? slot : m === 0 ? "bonus" : p.slot === "bonus" ? "short" : p.slot;
    // a short book takes the free half of its new month
    let sort = p.sort;
    if (sl === "short") {
      const { data } = await c.db.from("read_plan").select("sort").eq("year", p.year).eq("month", m).eq("slot", "short").neq("id", p.id);
      const used = new Set((data ?? []).map((r) => Number(r.sort) % 2));
      sort = used.has(0) && !used.has(1) ? 1 : 0;
    }
    return c.db.from("read_plan").update({ month: m, slot: m === 0 ? "bonus" : sl, sort }).eq("id", p.id);
  });
}

/**
 * Drag and drop: the long books in reading order take January → December, the short books two a month (1st–15th, then
 * 16th–end). Dragging a book between the two lists makes it long or short.
 */
export async function reorderPlan(longIds: string[], shortIds: string[]) {
  return run(async ({ db }) => {
    if (longIds.length + shortIds.length > 80) throw new Error("Too many books");
    const rows = [
      ...longIds.map((id, i) => ({ id: uuid(id), slot: "long", month: Math.min(12, i + 1), sort: 0 })),
      ...shortIds.map((id, i) => ({ id: uuid(id), slot: "short", month: Math.min(12, Math.floor(i / 2) + 1), sort: i % 2 })),
    ];
    const res = await Promise.all(rows.map(({ id, ...r }) => db.from("read_plan").update(r).eq("id", id)));
    return res.find((r) => r.error) ?? res[0];
  });
}

/** Books bought at the October book fair: +1 / −1. */
export async function fairBought(delta: 1 | -1) {
  return run(async ({ db, uid }) => {
    const { data } = await db.from("read_settings").select("fair_bought").eq("user_id", uid).maybeSingle();
    const now = Math.max(0, Math.min(500, Number(data?.fair_bought ?? 0) + (delta === 1 ? 1 : -1)));
    return db.from("read_settings").upsert({ user_id: uid, fair_bought: now });
  });
}

/** Tick (or untick) a milestone's real-life treat. */
export async function setTreat(id: string, had: boolean) {
  return run(async ({ db, uid }) => {
    if (!/^[a-z]{2,12}$/.test(id)) throw new Error("Bad milestone");
    const { data } = await db.from("read_settings").select("treats").eq("user_id", uid).maybeSingle();
    const now = new Set<string>(Array.isArray(data?.treats) ? data.treats.map(String) : []);
    if (had) now.add(id);
    else now.delete(id);
    return db.from("read_settings").upsert({ user_id: uid, treats: [...now] });
  });
}

export async function removePlanned(id: string) {
  return run(({ db }) => db.from("read_plan").delete().eq("id", uuid(id)));
}

export async function addPlanned(form: FormData) {
  return safe(async () => {
    const month = int(form.get("month"), 0, 12);
    const slot = (SLOTS.includes(form.get("slot") as PlanSlot) ? form.get("slot") : "short") as PlanSlot;
    const row = {
      year: 2027,
      month,
      slot: month === 0 ? "bonus" : slot,
      title: text(form.get("title"), 200) ?? "Untitled",
      author: text(form.get("author"), 120),
      pages: int(form.get("pages") || 300, 1, 20000),
      sort: Number(form.get("sort") ?? 0) === 1 ? 1 : 0,
    };
    return run(({ db, uid }) => db.from("read_plan").insert({ ...row, user_id: uid }));
  });
}

// ------------------------------------------------------------------ bonus books + a notebook per book

export type IdResult = { ok: true; id: string; at?: string } | { ok: false; error: string };

/**
 * A bonus book (beyond the 36): on the bonus shelf, linked to a shelf book — an existing one with the same title
 * (e.g. an audiobook Spotify already brought in), or a new one. "start now" puts it in "reading".
 */
export async function addBonus(form: FormData): Promise<Result> {
  return safe(async () => {
    const title = text(form.get("title"), 200);
    if (!title) return { ok: false, error: "Give it a title" } as Result;
    const audio = form.get("kind") === "audio";
    const amount = Number(form.get("amount") || (audio ? 6 : 300));
    const pages = audio ? int(Math.round(amount * 60), 1, 20000) : int(amount, 1, 20000);
    const start = form.get("start") === "on";
    const author = text(form.get("author"), 120);
    return run(async ({ db, uid }) => {
      const today = todayISO();
      const k: BookKind = audio ? "audio" : pages > 500 ? "long" : "week";
      const { data: all } = await db.from("read_books").select("id,title,status");
      const same = (all ?? []).find((b) => norm(String(b.title)) === norm(title) && b.status !== "dropped");
      let bookId = same ? String(same.id) : null;
      if (!bookId) {
        const ins = await db
          .from("read_books")
          .insert({ user_id: uid, title, author, pages, kind: k, status: start ? "reading" : "queue", started: start ? today : null, target: start ? defaultTarget(today, k, pages) : null })
          .select("id")
          .single();
        if (ins.error) return { error: ins.error };
        bookId = String(ins.data.id);
      } else if (start && same?.status === "queue") {
        await db.from("read_books").update({ status: "reading", started: today, target: defaultTarget(today, k, pages) }).eq("id", bookId);
      }
      const onList = await db.from("read_plan").select("id").eq("book_id", bookId).maybeSingle();
      if (onList.data) return;
      return db.from("read_plan").insert({ user_id: uid, year: 2027, month: 0, slot: "bonus", title, author, pages, book_id: bookId, sort: 0 });
    });
  });
}

/** A shelf book that isn't on the 2027 list → onto the bonus shelf. */
export async function bookToBonus(bookId: string): Promise<Result> {
  return run(async ({ db, uid }) => {
    const { data: b, error } = await db.from("read_books").select("id,title,author,pages").eq("id", uuid(bookId)).single();
    if (error) return { error };
    const onList = await db.from("read_plan").select("id").eq("book_id", b.id).maybeSingle();
    if (onList.data) return;
    return db.from("read_plan").insert({ user_id: uid, year: 2027, month: 0, slot: "bonus", title: b.title, author: b.author, pages: b.pages, book_id: b.id, sort: 0 });
  });
}

/** A list book with no shelf row yet gets one (queued), so its notebook can be written. Returns the shelf id. */
export async function openPlanned(planId: string): Promise<IdResult> {
  try {
    const c = await userClient();
    if (!c) return DEMO as IdResult;
    const p = await planRow(c, planId);
    const b = await ensureBook(c, p, false);
    return { ok: true, id: b.id };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : String(e) };
  }
}

/**
 * Notebook autosave: mode, sections, rating — and the two fields that live on the book (takeaway, change).
 * No page refresh, so typing stays smooth.
 */
export async function saveNotebook(
  bookId: string,
  patch: { mode?: string; fields?: Record<string, string>; rating?: number | null; takeaway?: string; change?: string },
): Promise<IdResult> {
  try {
    const c = await userClient();
    if (!c) return DEMO as IdResult;
    const id = uuid(bookId);
    const row: Record<string, unknown> = { user_id: c.uid, book_id: id, updated_at: new Date().toISOString() };
    if (patch.mode !== undefined) {
      if (!isMode(patch.mode)) throw new Error("Bad mode");
      row.mode = patch.mode;
    }
    if (patch.fields) row.fields = Object.fromEntries(Object.entries(patch.fields).filter(([k, v]) => SECTION_IDS.has(k) && typeof v === "string").map(([k, v]) => [k, v.slice(0, 8000)]));
    if (patch.rating !== undefined) row.rating = patch.rating == null ? null : int(patch.rating, 0, 5);
    if (patch.mode !== undefined || patch.fields || patch.rating !== undefined) {
      if (!row.mode) {
        const cur = await c.db.from("read_notebooks").select("mode").eq("book_id", id).maybeSingle();
        if (!cur.data) row.mode = "ideas";
      }
      const { error } = await c.db.from("read_notebooks").upsert(row, { onConflict: "user_id,book_id" });
      if (error) return { ok: false, error: error.message };
    }
    const bookPatch: Record<string, unknown> = {};
    if (patch.takeaway !== undefined) bookPatch.takeaway = text(patch.takeaway, 280);
    if (patch.change !== undefined) bookPatch.change = text(patch.change, 280);
    if (Object.keys(bookPatch).length) {
      const { error } = await c.db.from("read_books").update(bookPatch).eq("id", id);
      if (error) return { ok: false, error: error.message };
    }
    return { ok: true, id, at: new Date().toISOString() };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : String(e) };
  }
}

export async function addTakeaway(bookId: string, t: string, useFor: string | null): Promise<Result> {
  return safe(async () => {
    const body = text(t, 600);
    if (!body) return { ok: false, error: "Write the takeaway first" } as Result;
    return run(({ db, uid }) => db.from("read_takeaways").insert({ user_id: uid, book_id: uuid(bookId), text: body, use_for: text(useFor, 60), next_review: todayISO() }));
  });
}

export async function updateTakeaway(id: string, p: { text?: string; use_for?: string | null; status?: TakeawayStatus }): Promise<Result> {
  return safe(async () => {
    const row: Record<string, unknown> = {};
    if (p.text !== undefined) row.text = text(p.text, 600) ?? "…";
    if (p.use_for !== undefined) row.use_for = text(p.use_for, 60);
    if (p.status !== undefined) {
      if (!isTakeawayStatus(p.status)) throw new Error("Bad status");
      row.status = p.status;
    }
    return run(({ db }) => db.from("read_takeaways").update(row).eq("id", uuid(id)));
  });
}

export async function reviewTakeawayAction(id: string, outcome: "used" | "notyet" | "habit"): Promise<Result> {
  return run(async ({ db }) => {
    const { data, error } = await db.from("read_takeaways").select("interval,status").eq("id", uuid(id)).single();
    if (error) return { error };
    const st = isTakeawayStatus(data.status) ? data.status : "idea";
    return db.from("read_takeaways").update(reviewTakeaway({ interval: Number(data.interval) || 1, status: st }, outcome, todayISO())).eq("id", id);
  });
}

export async function deleteTakeaway(id: string): Promise<Result> {
  return run(({ db }) => db.from("read_takeaways").delete().eq("id", uuid(id)));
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

export async function disconnectSpotify() {
  return run(({ db, uid }) => db.from("spotify_links").delete().eq("user_id", uid));
}
