// Pure: what the app should change after reading his Spotify playlists. The playlist is the source of truth for
// what's queued; Spotify's play position is the source of truth for how far he's listened (only ever moves forward).

import { addDays, type ISODate } from "./dates.ts";

export type SpEpisode = {
  spotify_id: string;
  title: string;
  show: string | null;
  cover: string | null;
  url: string | null;
  minutes: number;
  position: number;
  listened: number; // minutes, from Spotify's resume point
  fully_played: boolean;
};
export type SpBook = { spotify_id: string; title: string; author: string | null; cover: string | null; minutes: number; listened: number };

type ExEpisode = { id: string; spotify_id: string | null; status: "queue" | "done"; current: number; started: ISODate | null; today_on: ISODate | null; today_min: number };
type ExBook = { id: string; spotify_id: string | null; status: string; current: number; started: ISODate | null };

export function planEpisodes(existing: ExEpisode[], incoming: SpEpisode[], today: ISODate) {
  const byId = new Map(existing.filter((e) => e.spotify_id).map((e) => [e.spotify_id!, e]));
  const seen = new Set(incoming.map((e) => e.spotify_id));
  const insert: Record<string, unknown>[] = [];
  const update: { id: string; patch: Record<string, unknown> }[] = [];
  for (const e of incoming) {
    const meta = { title: e.title, show: e.show, cover: e.cover, url: e.url, minutes: e.minutes || null, position: e.position };
    const listened = Math.min(e.minutes || e.listened, e.listened);
    // within a minute of the end counts as finished (people stop at the outro; Spotify rounds)
    const done = e.fully_played || (e.minutes > 0 && listened >= Math.max(1, e.minutes - 1));
    const ex = byId.get(e.spotify_id);
    if (!ex) {
      insert.push({
        spotify_id: e.spotify_id,
        ...meta,
        current: done ? e.minutes : listened,
        status: done ? "done" : "queue",
        done_on: done ? today : null,
        started: listened > 0 && !done ? today : null,
        target: listened > 0 && !done ? addDays(today, 6) : null,
      });
      continue;
    }
    const patch: Record<string, unknown> = { ...meta };
    const now = done ? Math.max(ex.current, e.minutes) : Math.max(ex.current, listened);
    const delta = now - ex.current;
    if (delta > 0) {
      patch.current = now;
      patch.today_on = today;
      patch.today_min = (ex.today_on === today ? ex.today_min : 0) + delta;
      if (!ex.started) {
        patch.started = today;
        patch.target = addDays(today, 6);
      }
    }
    if (done && ex.status !== "done") {
      patch.status = "done";
      patch.done_on = today;
    }
    update.push({ id: ex.id, patch });
  }
  // taken off the playlist: leaves the queue (what he finished stays in history)
  const remove = existing.filter((e) => e.spotify_id && !seen.has(e.spotify_id) && e.status === "queue").map((e) => e.id);
  return { insert, update, remove };
}

export function planBooks(existing: ExBook[], incoming: SpBook[], today: ISODate) {
  const byId = new Map(existing.filter((b) => b.spotify_id).map((b) => [b.spotify_id!, b]));
  const seen = new Set(incoming.map((b) => b.spotify_id));
  const insert: Record<string, unknown>[] = [];
  const update: { id: string; patch: Record<string, unknown> }[] = [];
  const sessions: { book_id: string; pages: number; minutes: number }[] = [];
  for (const b of incoming) {
    const minutes = Math.max(1, b.minutes);
    const listened = Math.min(minutes, b.listened);
    const ex = byId.get(b.spotify_id);
    const meta = { title: b.title, author: b.author, cover: b.cover, pages: minutes, kind: "audio" };
    if (!ex) {
      const started = listened > 0;
      const done = listened >= minutes;
      insert.push({
        spotify_id: b.spotify_id,
        ...meta,
        current: listened,
        status: done ? "done" : started ? "reading" : "queue",
        started: started ? today : null,
        target: started && !done ? addDays(today, 6) : null,
        finished: done ? today : null,
      });
      continue;
    }
    const patch: Record<string, unknown> = { ...meta };
    const delta = listened - ex.current;
    if (delta > 0 && ex.status !== "done" && ex.status !== "dropped") {
      patch.current = listened;
      sessions.push({ book_id: ex.id, pages: delta, minutes: delta });
      if (ex.status === "queue") {
        patch.status = "reading";
        if (!ex.started) {
          patch.started = today;
          patch.target = addDays(today, 6);
        }
      }
      if (listened >= minutes) {
        patch.status = "done";
        patch.finished = today;
      }
    }
    update.push({ id: ex.id, patch });
  }
  // off the playlist and never started: off the pile. Started ones stay — his reading is his.
  const remove = existing.filter((b) => b.spotify_id && !seen.has(b.spotify_id) && b.status === "queue" && b.current === 0).map((b) => b.id);
  return { insert, update, remove, sessions };
}

/** Minutes listened in an audiobook: finished chapters in full, plus where he is in the others. */
export function audiobookProgress(chapters: { duration_ms: number; resume_point?: { fully_played?: boolean; resume_position_ms?: number } | null }[]) {
  let total = 0;
  let listened = 0;
  for (const c of chapters) {
    total += c.duration_ms;
    if (c.resume_point?.fully_played) listened += c.duration_ms;
    else listened += Math.min(c.duration_ms, c.resume_point?.resume_position_ms ?? 0);
  }
  return { minutes: Math.round(total / 60000), listened: Math.round(listened / 60000) };
}
