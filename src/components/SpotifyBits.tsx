"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import { disconnectSpotify, setSpotifyPlaylists } from "@/app/read/actions";
import type { SpotifyStatus } from "@/lib/readData";
import { rBtn, rInput } from "./ReadForms";

const ghost = "rounded-xl border border-rose/15 px-3 py-2 text-xs font-bold text-parch/80 transition hover:border-rose/40 hover:text-parch disabled:opacity-50";
const STALE = 10 * 60 * 1000;
const ONCE = "read.spotify.synced"; // one background sync per app open, at most every 10 minutes

type SyncResult = { ok: true; text: string; changed: number } | { ok: false; error: string };
/** A plain request (not a server action), so logging never waits behind a sync. */
async function syncNow(): Promise<SyncResult> {
  try {
    const r = await fetch("/api/spotify/sync", { method: "POST" });
    return (await r.json()) as SyncResult;
  } catch {
    return { ok: false, error: "Couldn't reach the app" };
  }
}

/** Quietly re-reads the playlists when the reading room opens and the last sync is old. */
export function SpotifyAutoSync({ s }: { s: SpotifyStatus }) {
  const router = useRouter();
  const started = useRef(false);
  useEffect(() => {
    if (started.current || !s.linked || (!s.podcast && !s.audiobook)) return;
    if (s.synced_at && Date.now() - Date.parse(s.synced_at) < STALE) return;
    try {
      const last = Number(sessionStorage.getItem(ONCE) ?? 0);
      if (Date.now() - last < STALE) return;
      sessionStorage.setItem(ONCE, String(Date.now()));
    } catch {}
    started.current = true;
    // only redraw the page if Spotify actually changed something
    syncNow().then((r) => r.ok && r.changed > 0 && router.refresh());
  }, [s, router]);
  return null;
}

export function SpotifyPanel({ s, error }: { s: SpotifyStatus; error: string | null }) {
  const [playlists, setPlaylists] = useState<{ id: string; name: string }[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [listErr, setListErr] = useState<string | null>(null);
  // his playlists load once, when the panel is shown (not on every page render)
  useEffect(() => {
    if (!s.linked || loaded) return;
    setLoaded(true);
    fetch("/api/spotify/playlists")
      .then((r) => r.json())
      .then((j: { playlists?: { id: string; name: string }[]; error?: string }) => {
        setPlaylists(j.playlists ?? []);
        if (j.error) setListErr(j.error);
      })
      .catch(() => setListErr("Couldn't reach Spotify"));
  }, [s.linked, loaded]);
  const router = useRouter();
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [podcast, setPodcast] = useState(s.podcast?.id ?? "");
  const [book, setBook] = useState(s.audiobook?.id ?? "");
  const [origin, setOrigin] = useState("");
  useEffect(() => setOrigin(window.location.origin), []);
  const name = (id: string) => (id === "library" ? "Saved audiobooks" : (playlists.find((p) => p.id === id)?.name ?? null));

  if (!s.configured)
    return (
      <div className="space-y-2 text-sm text-parch/80">
        <p>Spotify needs a one-time setup on your side (5 minutes):</p>
        <ol className="list-decimal space-y-1 pl-5 font-mono text-[11px] leading-relaxed text-parch/60">
          <li>developer.spotify.com → Dashboard → Create app. Tick “Web API”.</li>
          <li>
            Redirect URI, exactly: <span className="select-all break-all text-parch">{origin || "<your app>"}/api/spotify/callback</span>
          </li>
          <li>In the app's User Management, add the email of your Spotify account.</li>
          <li>Copy the Client ID and Client secret into Vercel → Settings → Environment Variables as SPOTIFY_CLIENT_ID and SPOTIFY_CLIENT_SECRET, then redeploy.</li>
        </ol>
      </div>
    );

  if (!s.linked)
    return (
      <div className="space-y-2">
        <p className="text-sm text-parch/80">Link two playlists: one is your podcast queue, the other holds your audiobooks.</p>
        <a href="/api/spotify/login" className={`${rBtn} inline-block`}>
          connect Spotify
        </a>
      </div>
    );

  const save = () =>
    start(async () => {
      const r = await setSpotifyPlaylists({ podcast: podcast || null, podcastName: name(podcast), audiobook: book || null, audiobookName: name(book) });
      if (!r.ok) return setMsg({ ok: false, text: r.error });
      const sync = await syncNow();
      setMsg(sync.ok ? { ok: true, text: sync.text } : { ok: false, text: sync.error });
      router.refresh();
    });

  return (
    <div className="space-y-3">
      <p className="font-mono text-[11px] text-parch/50">
        connected{s.name ? ` as ${s.name}` : ""}
        {s.synced_at ? ` · synced ${new Date(s.synced_at).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", timeZone: "Asia/Amman" })}` : ""}
        {s.note ? ` · ${s.note}` : ""}
      </p>
      {(error || listErr) && <p className="font-mono text-xs text-rose">{error ?? listErr}</p>}
      <label className="block space-y-1">
        <span className="r-label">podcast queue</span>
        <select className={rInput} value={podcast} onChange={(e) => setPodcast(e.target.value)}>
          <option value="">— none</option>
          {s.podcast && !playlists.some((p) => p.id === s.podcast!.id) && <option value={s.podcast.id}>{s.podcast.name ?? "current playlist"}</option>}
          {playlists.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </select>
      </label>
      <label className="block space-y-1">
        <span className="r-label">audiobooks</span>
        <select className={rInput} value={book} onChange={(e) => setBook(e.target.value)}>
          <option value="">— none</option>
          <option value="library">Saved audiobooks (your library)</option>
          {s.audiobook && s.audiobook.id !== "library" && !playlists.some((p) => p.id === s.audiobook!.id) && (
            <option value={s.audiobook.id}>{s.audiobook.name ?? "current playlist"}</option>
          )}
          {playlists.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </select>
      </label>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <button className={ghost} disabled={pending} onClick={() => start(async () => (await disconnectSpotify(), router.refresh()))}>
          disconnect
        </button>
        <span className="flex gap-2">
          <button
            className={ghost}
            disabled={pending || (!s.podcast && !s.audiobook)}
            onClick={() =>
              start(async () => {
                const r = await syncNow();
                setMsg(r.ok ? { ok: true, text: r.text } : { ok: false, text: r.error });
                router.refresh();
              })
            }
          >
            {pending ? "syncing…" : "sync now"}
          </button>
          <button className={rBtn} disabled={pending || (podcast === (s.podcast?.id ?? "") && book === (s.audiobook?.id ?? ""))} onClick={save}>
            save
          </button>
        </span>
      </div>
      {msg && <p className={`font-mono text-xs ${msg.ok ? "text-sage" : "text-rose"}`}>{msg.text}</p>}
      <p className="font-mono text-[10px] leading-relaxed text-parch/40">
        Add or remove episodes in Spotify and the queue follows. Where you stopped in Spotify moves your minutes forward. Audiobooks land on the pile
        (or on the desk once you&apos;ve started one) and count as reading.
      </p>
    </div>
  );
}
