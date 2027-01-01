import Link from "next/link";
import { EpisodeActions, EpisodeLog, PickEpisode, PodcastFinder, ReadSettingsForm } from "@/components/ReadForms";
import { fmtShort } from "@/lib/dates";
import { getRead } from "@/lib/readData";
import { SpotifyPanel } from "@/components/SpotifyBits";

export const metadata = { title: "listen · read" };

export default async function Listen({ searchParams }: { searchParams: Promise<{ spotify?: string }> }) {
  const { data, listen } = await getRead();
  const sp = (await searchParams).spotify;
  const spError =
    sp === "failed" ? "Spotify didn't connect — try again." : sp === "declined" ? "You said no on Spotify's page — nothing was linked." : null;
  const { episodes, settings, books } = data;
  const done = episodes.filter((e) => e.status === "done").sort((a, b) => ((a.done_on ?? "") < (b.done_on ?? "") ? 1 : -1));
  const audio = books.filter((b) => b.kind === "audio" && b.status === "reading");

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-[1fr_1.3fr]">
      <div className="space-y-4">
        <section className="r-card p-5">
          <div className="r-label mb-3">spotify</div>
          <SpotifyPanel s={data.spotify} error={spError} />
        </section>
        <section className="r-card p-5">
          <div className="r-label">this {settings.podcast_per}</div>
          <div className="mt-3 flex items-end gap-2">
            <span className="display text-6xl tabular-nums text-snow">{listen.done}</span>
            <span className="pb-1.5 font-mono text-sm text-snow/55">
              / {listen.goal} episode{listen.goal === 1 ? "" : "s"}
            </span>
          </div>
          <p className="mt-2 font-mono text-[11px] text-snow/50">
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
            <p className="mt-2 text-sm text-snow/80">{audio.map((b) => b.title).join(" · ")} — on the desk, logged by the minute.</p>
          </Link>
        )}
      </div>

      <div className="space-y-4">
        <section className="r-card p-5">
          <div className="r-label">queue</div>
          <p className="mt-1 font-mono text-[11px] text-snow/45">Pick this {settings.podcast_per}&apos;s podcast yourself — only picked episodes come up on Today and on the home lists.</p>
          <ul className="mt-3 divide-y divide-lilac/[0.07]">
            {listen.queue.map((e) => (
              <li key={e.id} className="flex flex-wrap items-center gap-3 py-3">
                {e.cover ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={e.cover} alt="" className="size-11 shrink-0 rounded-md object-cover" />
                ) : (
                  <span className="size-11 shrink-0 rounded-md bg-bridge" />
                )}
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm text-snow">{e.title}</span>
                  <span className="block truncate font-mono text-[11px] text-snow/45">
                    {e.show ?? "—"}
                    {e.minutes ? ` · ${e.started ? `${e.current}/${e.minutes}` : e.minutes} min` : ""}
                    {e.target ? ` · by ${fmtShort(e.target)}` : ""}
                  </span>
                </span>
                <PickEpisode id={e.id} picked={e.pick_week === listen.start} />
                <EpisodeActions e={e} />
                <div className="w-full pl-14">
                  <EpisodeLog id={e.id} started={!!e.started} minutes={e.minutes} spotify={e.spotify} />
                </div>
              </li>
            ))}
            {listen.queue.length === 0 && <li className="py-2 font-mono text-xs text-snow/50">Empty. Find one on the left.</li>}
          </ul>
        </section>
        {done.length > 0 && (
          <section className="r-card p-5">
            <div className="r-label">listened</div>
            <ul className="mt-3 divide-y divide-lilac/[0.07]">
              {done.slice(0, 20).map((e) => (
                <li key={e.id} className="flex flex-wrap items-center gap-3 py-2.5">
                  <span className="w-14 font-mono text-[11px] text-snow/40">{e.done_on ? fmtShort(e.done_on) : ""}</span>
                  <span className="min-w-0 flex-1 truncate text-sm text-snow/75">
                    {e.title}
                    {e.show ? <span className="text-snow/40"> · {e.show}</span> : null}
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
