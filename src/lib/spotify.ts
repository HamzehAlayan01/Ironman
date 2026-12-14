import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { todayISO } from "./dates";
import { audiobookProgress, planBooks, planEpisodes, type SpBook, type SpEpisode } from "./spotifyPlan";
import { courseFor, heardFromChapters } from "./cello/path";

/**
 * Spotify for the reading room. He makes his own app at developer.spotify.com (Development Mode is fine for one
 * person with Premium), and sets SPOTIFY_CLIENT_ID + SPOTIFY_CLIENT_SECRET on Vercel. Tokens live in spotify_links.
 */
// playback scopes (14 Dec) let the cello room's "name that piece" play a clip on his phone; older sign-ins lack them
export const SCOPES = [
  "playlist-read-private",
  "playlist-read-collaborative",
  "user-library-read",
  "user-read-playback-position",
  "user-read-playback-state",
  "user-modify-playback-state",
].join(" ");
const API = "https://api.spotify.com/v1";

export function spotifyConfigured() {
  return !!process.env.SPOTIFY_CLIENT_ID && !!process.env.SPOTIFY_CLIENT_SECRET;
}
export function redirectUri(origin: string) {
  return process.env.SPOTIFY_REDIRECT_URI || `${origin}/api/spotify/callback`;
}

const basic = () => "Basic " + Buffer.from(`${process.env.SPOTIFY_CLIENT_ID}:${process.env.SPOTIFY_CLIENT_SECRET}`).toString("base64");

export async function exchangeCode(code: string, redirect: string) {
  const r = await fetch("https://accounts.spotify.com/api/token", {
    method: "POST",
    headers: { Authorization: basic(), "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ grant_type: "authorization_code", code, redirect_uri: redirect }),
  });
  const j = await r.json();
  if (!r.ok) throw new Error(j.error_description || j.error || "Spotify said no");
  return j as { access_token: string; refresh_token: string; expires_in: number };
}

type Link = {
  access_token: string | null;
  refresh_token: string | null;
  expires_at: string | null;
  display_name: string | null;
  podcast_playlist: string | null;
  podcast_playlist_name: string | null;
  audiobook_playlist: string | null;
  audiobook_playlist_name: string | null;
  synced_at: string | null;
  sync_note: string | null;
};

/** A fresh access token (refreshed when it's within a minute of expiring). */
async function token(db: SupabaseClient, uid: string, link: Link): Promise<string> {
  if (link.access_token && link.expires_at && Date.parse(link.expires_at) > Date.now() + 60_000) return link.access_token;
  if (!link.refresh_token) throw new Error("Spotify isn't connected");
  const r = await fetch("https://accounts.spotify.com/api/token", {
    method: "POST",
    headers: { Authorization: basic(), "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ grant_type: "refresh_token", refresh_token: link.refresh_token }),
  });
  const j = await r.json();
  if (!r.ok) throw new Error("Spotify sign-in expired — connect again");
  const patch = {
    access_token: j.access_token as string,
    expires_at: new Date(Date.now() + Number(j.expires_in) * 1000).toISOString(),
    ...(j.refresh_token ? { refresh_token: j.refresh_token as string } : {}),
  };
  await db.from("spotify_links").update(patch).eq("user_id", uid);
  return patch.access_token;
}

async function get<T>(tok: string, path: string): Promise<T> {
  const r = await fetch(path.startsWith("http") ? path : `${API}${path}`, { headers: { Authorization: `Bearer ${tok}` }, cache: "no-store" });
  if (r.status === 429) throw new Error("Spotify asked to slow down — try again in a minute");
  if (!r.ok) {
    const j = await r.json().catch(() => ({}));
    throw new Error(`Spotify ${r.status}: ${j?.error?.message ?? r.statusText}`);
  }
  return r.json() as Promise<T>;
}

/** All pages of a Spotify paging object. */
async function all<T>(tok: string, first: string, max = 400): Promise<T[]> {
  const out: T[] = [];
  let url: string | null = first;
  while (url && out.length < max) {
    const page: { items?: T[]; next?: string | null } = await get(tok, url);
    out.push(...(page.items ?? []));
    url = page.next ?? null;
  }
  return out;
}

export async function getLink(db: SupabaseClient): Promise<Link | null> {
  const { data } = await db.from("spotify_links").select("*").maybeSingle();
  return (data as Link) ?? null;
}

/** His playlists that Spotify lets the app read (ones he owns or collaborates on). */
export async function myPlaylists(db: SupabaseClient, uid: string, link: Link) {
  const tok = await token(db, uid, link);
  const me = await get<{ id: string }>(tok, "/me");
  const lists = await all<{ id: string; name: string; owner?: { id?: string }; collaborative?: boolean }>(tok, "/me/playlists?limit=50", 200);
  return lists.filter((p) => p.owner?.id === me.id || p.collaborative).map((p) => ({ id: p.id, name: p.name }));
}

/** Keep only the fields that differ from what's stored, so an unchanged row costs no write. */
function diff(row: Record<string, unknown> | undefined, patch: Record<string, unknown>) {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(patch)) {
    const cur = row?.[k] ?? null;
    const next = v ?? null;
    if (cur === next || (cur != null && next != null && String(cur) === String(next))) continue;
    out[k] = v;
  }
  return out;
}

/** Writes in parallel, a few at a time. */
async function inBatches<T>(items: T[], n: number, fn: (x: T) => PromiseLike<unknown>) {
  for (let i = 0; i < items.length; i += n) await Promise.all(items.slice(i, i + n).map(fn));
}

type Img = { url: string }[] | undefined;
const pic = (images: Img) => images?.[1]?.url ?? images?.[0]?.url ?? null;

/** Read both playlists and bring the app in line with them. Returns a short note for the Listen page. */
export async function syncSpotify(db: SupabaseClient, uid: string): Promise<{ note: string; changed: number }> {
  const link = await getLink(db);
  if (!link?.refresh_token) throw new Error("Spotify isn't connected");
  const tok = await token(db, uid, link);
  const today = todayISO();
  const notes: string[] = [];
  let changed = 0;

  // ---- podcasts: the playlist is the queue
  if (link.podcast_playlist) {
    const items = await all<{ item?: Record<string, unknown>; track?: Record<string, unknown> }>(
      tok,
      `/playlists/${link.podcast_playlist}/items?limit=50&additional_types=episode&market=from_token`,
    );
    const eps: SpEpisode[] = [];
    const noResume = new Set<string>();
    items.forEach((it, i) => {
      const o = (it.item ?? it.track) as Record<string, any> | undefined;
      if (!o || o.type !== "episode" || !o.id) return;
      if (!o.resume_point) noResume.add(String(o.id));
      eps.push({
        spotify_id: String(o.id),
        title: String(o.name ?? "Episode"),
        show: o.show?.name ? String(o.show.name) : null,
        cover: pic(o.images ?? o.show?.images),
        url: o.external_urls?.spotify ?? null,
        minutes: Math.round(Number(o.duration_ms ?? 0) / 60000),
        position: i,
        listened: Math.round(Number(o.resume_point?.resume_position_ms ?? 0) / 60000),
        fully_played: !!o.resume_point?.fully_played,
      });
    });
    const { data: ex } = await db
      .from("read_episodes")
      .select("id,spotify_id,status,current,started,today_on,today_min,title,show,cover,url,minutes,position")
      .not("spotify_id", "is", null);
    // Playlist items come back without the play position (resume_point) — that only comes with the episode itself.
    // So ask for each episode that isn't finished yet, a few at a time (7 Dec: podcasts weren't tracking at all).
    const finished = new Set((ex ?? []).filter((e) => e.status === "done").map((e) => String(e.spotify_id)));
    const ask = eps.filter((e) => noResume.has(e.spotify_id) && !finished.has(e.spotify_id)).slice(0, 40);
    await inBatches(ask, 5, async (e) => {
      try {
        const o = await get<Record<string, any>>(tok, `/episodes/${e.spotify_id}?market=from_token`);
        e.listened = Math.round(Number(o.resume_point?.resume_position_ms ?? 0) / 60000);
        e.fully_played = !!o.resume_point?.fully_played;
        if (!e.minutes && o.duration_ms) e.minutes = Math.round(Number(o.duration_ms) / 60000);
      } catch {
        // one episode failing shouldn't stop the sync
      }
    });
    const rows = new Map((ex ?? []).map((e) => [String(e.id), e as Record<string, unknown>]));
    const plan = planEpisodes(
      (ex ?? []).map((e) => ({ ...e, current: Number(e.current), today_min: Number(e.today_min ?? 0), today_on: e.today_on ? String(e.today_on).slice(0, 10) : null })) as never,
      eps,
      today,
    );
    const changes = plan.update.map((u) => ({ id: u.id, patch: diff(rows.get(u.id), u.patch) })).filter((u) => Object.keys(u.patch).length);
    await Promise.all([
      plan.insert.length ? db.from("read_episodes").insert(plan.insert.map((r) => ({ ...r, user_id: uid }))) : null,
      plan.remove.length ? db.from("read_episodes").delete().in("id", plan.remove) : null,
      inBatches(changes, 8, (u) => db.from("read_episodes").update(u.patch).eq("id", u.id)),
    ]);
    changed += plan.insert.length + plan.remove.length + changes.length;
    notes.push(`${eps.length} episode${eps.length === 1 ? "" : "s"}`);
  }

  // ---- audiobooks: a playlist of audiobooks, or his saved audiobooks
  if (link.audiobook_playlist) {
    let ids: string[] = [];
    if (link.audiobook_playlist === "library") {
      const saved = await all<Record<string, any>>(tok, "/me/audiobooks?limit=50", 100);
      ids = saved.map((x) => String((x.audiobook ?? x).id)).filter(Boolean);
    } else {
      const items = await all<{ item?: Record<string, any>; track?: Record<string, any> }>(tok, `/playlists/${link.audiobook_playlist}/items?limit=50&market=from_token`);
      for (const it of items) {
        const o = it.item ?? it.track;
        if (o?.type === "audiobook" && o.id) ids.push(String(o.id));
        else if (o?.type === "chapter" && o.audiobook?.id) ids.push(String(o.audiobook.id));
      }
    }
    ids = [...new Set(ids)].slice(0, 30);
    const books: SpBook[] = [];
    const lectureHits: string[] = [];
    // a few audiobooks at a time instead of one after another
    await inBatches(ids, 5, async (id) => {
      const a = await get<Record<string, any>>(tok, `/audiobooks/${id}?market=from_token`);
      let chapters: Record<string, any>[] = a.chapters?.items ?? [];
      if (a.chapters?.next) chapters = chapters.concat(await all(tok, a.chapters.next, 300));
      const prog = audiobookProgress(chapters as never);
      // a Greenberg course: finished chapters mark lectures heard in the cello room
      const course = courseFor(String(a.name ?? ""));
      if (course) lectureHits.push(...heardFromChapters(course, chapters as never));
      books.push({
        spotify_id: id,
        title: String(a.name ?? "Audiobook"),
        author: a.authors?.map((x: { name: string }) => x.name).join(", ") || null,
        cover: pic(a.images),
        minutes: prog.minutes,
        listened: prog.listened,
      });
    });
    const { data: ex } = await db.from("read_books").select("id,spotify_id,status,current,started,title,author,cover,pages,kind").not("spotify_id", "is", null);
    const rows = new Map((ex ?? []).map((b) => [String(b.id), b as Record<string, unknown>]));
    const plan = planBooks((ex ?? []).map((b) => ({ ...b, current: Number(b.current) })) as never, books, today);
    const changes = plan.update.map((u) => ({ id: u.id, patch: diff(rows.get(u.id), u.patch) })).filter((u) => Object.keys(u.patch).length);
    await Promise.all([
      plan.insert.length ? db.from("read_books").insert(plan.insert.map((r) => ({ ...r, user_id: uid }))) : null,
      plan.remove.length ? db.from("read_books").delete().in("id", plan.remove) : null,
      plan.sessions.length ? db.from("read_sessions").insert(plan.sessions.map((x) => ({ ...x, user_id: uid, date: today }))) : null,
      inBatches(changes, 8, (u) => db.from("read_books").update(u.patch).eq("id", u.id)),
    ]);
    changed += plan.insert.length + plan.remove.length + changes.length + plan.sessions.length;
    notes.push(`${books.length} audiobook${books.length === 1 ? "" : "s"}`);
    if (lectureHits.length) {
      // only lectures not yet heard: one he already marked keeps its date; a row from a pre-quiz or a note
      // (heard_on still empty) gets its date now
      const hits = [...new Set(lectureHits)];
      const { data: have } = await db.from("cello_lectures").select("lecture_id,heard_on").in("lecture_id", hits);
      const known = new Map((have ?? []).map((r) => [String(r.lecture_id), r.heard_on as string | null]));
      const fresh = hits.filter((x) => !known.has(x));
      const open = hits.filter((x) => known.has(x) && !known.get(x));
      const writes = [
        fresh.length ? db.from("cello_lectures").insert(fresh.map((lecture_id) => ({ user_id: uid, lecture_id, heard_on: today, source: "spotify" }))) : null,
        open.length ? db.from("cello_lectures").update({ heard_on: today, source: "spotify" }).in("lecture_id", open).is("heard_on", null) : null,
      ].filter(Boolean);
      const res = await Promise.all(writes);
      if (fresh.length + open.length && res.every((r) => !r!.error)) {
        notes.push(`${fresh.length + open.length} Greenberg lecture${fresh.length + open.length === 1 ? "" : "s"} heard`);
        changed += 1;
      }
    }
    if (!books.length && link.audiobook_playlist !== "library") notes.push("no audiobooks came through that playlist — try “saved audiobooks”");
  }

  const note = notes.length ? `synced ${notes.join(" · ")}` : "pick a playlist to sync";
  await db.from("spotify_links").update({ synced_at: new Date().toISOString(), sync_note: note }).eq("user_id", uid);
  return { note, changed };
}

/** A fresh token for routes outside the sync (the cello room's playback). */
export async function spotifyToken(db: SupabaseClient, uid: string): Promise<string> {
  const link = await getLink(db);
  if (!link?.refresh_token) throw new Error("Spotify isn't connected — connect it in Read → listen");
  return token(db, uid, link);
}

/** Play a clip of a piece on his active Spotify device, from a point in the middle. Returns the track for the reveal. */
export async function playClip(tok: string, q: string, seed: number) {
  const s = await get<{ tracks?: { items?: { uri: string; name: string; duration_ms: number; artists: { name: string }[] }[] } }>(
    tok,
    `/search?type=track&limit=5&market=from_token&q=${encodeURIComponent(q)}`,
  );
  const items = s.tracks?.items ?? [];
  if (!items.length) throw new Error("Spotify found nothing for that piece");
  const t = items[0];
  const frac = 0.2 + ((seed % 1000) / 1000) * 0.45;
  const body = JSON.stringify({ uris: [t.uri], position_ms: Math.floor(t.duration_ms * frac) });
  const put = (device?: string) =>
    fetch(`${API}/me/player/play${device ? `?device_id=${device}` : ""}`, { method: "PUT", headers: { Authorization: `Bearer ${tok}`, "Content-Type": "application/json" }, body });
  let r = await put();
  if (r.status === 404) {
    const d = await get<{ devices: { id: string; is_restricted: boolean }[] }>(tok, "/me/player/devices");
    const dev = d.devices.find((x) => !x.is_restricted);
    if (!dev) throw new Error("No Spotify device awake — open Spotify on your phone, play anything for a second, then try again");
    r = await put(dev.id);
  }
  if (r.status === 401 || r.status === 403) {
    const j = await r.json().catch(() => ({}));
    throw new Error(/scope/i.test(j?.error?.message ?? "") ? "Reconnect Spotify once (Read → listen) to allow playback" : `Spotify ${r.status}: ${j?.error?.message ?? "not allowed"} (Premium needed)`);
  }
  if (!r.ok && r.status !== 204) throw new Error(`Spotify ${r.status}`);
  return { name: t.name, artists: t.artists.map((a) => a.name).join(", ") };
}

export async function pausePlayback(tok: string) {
  await fetch(`${API}/me/player/pause`, { method: "PUT", headers: { Authorization: `Bearer ${tok}` } });
}
