import Link from "next/link";
import { EpisodeActions, EpisodeLog, PodcastFinder, ReadSettingsForm } from "@/components/ReadForms";
import { fmtShort } from "@/lib/dates";
import { getRead } from "@/lib/readData";
import { getLink, myPlaylists } from "@/lib/spotify";
import { createClient } from "@/lib/supabase/server";
import { SpotifyPanel } from "@/components/SpotifyBits";

export const metadata = { title: "listen · read" };

export default async function Listen({ searchParams }: { searchParams: Promise<{ spotify?: string }> }) {
  const { data, listen } = await getRead();
  const sp = (await searchParams).spotify;
  // his playlists, only when Spotify is linked (one call, skipped in demo mode)
  let playlists: { id: string; name: string }[] = [];
  let spError: string | null =
    sp === "failed" ? "Spotify didn't connect — try again." : sp === "declined" ? "You said no on Spotify's page — nothing was linked." : null;
  if (data.spotify.linked && !data.demo) {
    try {
      const db = await createClient();
      const { data: claims } = await db.auth.getClaims();
      const link = await getLink(db);
      if (link && claims?.claims?.sub) playlists = await myPlaylists(db, claims.claims.sub, link);
    } catch (e) {
      spError = e instanceof Error ? e.message : "Couldn't reach Spotify";
    }
  }
  const { episodes, settings, books } = data;
  const done = episodes.filter((e) => e.status === "done").sort((a, b) => ((a.done_on ?? "") < (b.done_on ?? "") ? 1 : -1));
  const audio = books.filter((b) => b.kind === "audio" && b.status === "reading");

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-[1fr_1.3fr]">
      <div className="space-y-4">
        <section className="r-card p-5">
          <div className="r-label mb-3">spotify</div>
          <SpotifyPanel s={data.spotify} playlists={playlists} error={spError} />
        </section>
        <section className="r-card p-5">
          <div className="r-label">this {settings.podcast_per}</div>
          <div className="mt-3 flex items-end gap-2">
            <span className="display text-6xl tabular-nums text-parch">{listen.done}</span>
            <span className="pb-1.5 font-mono text-sm text-parch/55">
              / {listen.goal} episode{listen.goal === 1 ? "" : "s"}
            </span>
          </div>
          <p className="mt-2 font-mono text-[11px] text-parch/50">
            {listen.met ? "Done for this " + settings.podcast_per + ". The rest is just for fun." : `Since ${fmtShort(listen.start)}. No pressure — it's a rhythm, not a rule.`}
          </p>
          <div className="mt-4">
            <ReadSettingsForm s={settings} />
          </div>
        </section>
        <section className="r-card p-5">
          <div className="r-label mb-3">find an episode</div>
          <PodcastFinder />
        </section>
        {audio.length > 0 && (
          <Link href="/read" className="r-card block p-5">
            <div className="r-label">audiobooks</div>
            <p className="mt-2 text-sm text-parch/80">{audio.map((b) => b.title).join(" · ")} — on the desk, logged by the minute.</p>
          </Link>
        )}
      </div>

      <div className="space-y-4">
        <section className="r-card p-5">
          <div className="r-label">queue</div>
          <p className="mt-1 font-mono text-[11px] text-parch/45">“For a run” episodes come up on Fridays — something to look forward to at km 20.</p>
          <ul className="mt-3 divide-y divide-rose/[0.07]">
            {listen.queue.map((e) => (
              <li key={e.id} className="flex flex-wrap items-center gap-3 py-3">
                {e.cover ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={e.cover} alt="" className="size-11 shrink-0 rounded-md object-cover" />
                ) : (
                  <span className="size-11 shrink-0 rounded-md bg-wine" />
                )}
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm text-parch">{e.title}</span>
                  <span className="block truncate font-mono text-[11px] text-parch/45">
                    {e.show ?? "—"}
                    {e.minutes ? ` · ${e.started ? `${e.current}/${e.minutes}` : e.minutes} min` : ""}
                    {e.target ? ` · by ${fmtShort(e.target)}` : ""}
                  </span>
                </span>
                <EpisodeActions e={e} />
                <div className="w-full pl-14">
                  <EpisodeLog id={e.id} started={!!e.started} minutes={e.minutes} />
                </div>
              </li>
            ))}
            {listen.queue.length === 0 && <li className="py-2 font-mono text-xs text-parch/50">Empty. Find one on the left.</li>}
          </ul>
        </section>
        {done.length > 0 && (
          <section className="r-card p-5">
            <div className="r-label">listened</div>
            <ul className="mt-3 divide-y divide-rose/[0.07]">
              {done.slice(0, 20).map((e) => (
                <li key={e.id} className="flex flex-wrap items-center gap-3 py-2.5">
                  <span className="w-14 font-mono text-[11px] text-parch/40">{e.done_on ? fmtShort(e.done_on) : ""}</span>
                  <span className="min-w-0 flex-1 truncate text-sm text-parch/75">
                    {e.title}
                    {e.show ? <span className="text-parch/40"> · {e.show}</span> : null}
                  </span>
                  <EpisodeActions e={e} />
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>
    </div>
  );
}
