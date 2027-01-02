import Link from "next/link";
import { BookTip } from "@/components/LifeBits";
import { EntryCard } from "@/components/LifeLibrary";
import { WeekReview } from "@/components/LifeWeek";
import { WeekStrip } from "@/components/LifePhotos";
import { addDays, isISODate } from "@/lib/dates";
import { daysOnly, resurfaceOne, weekOf } from "@/lib/life";
import { getLife, getLifePhotos } from "@/lib/lifeData";

const fmt = (d: string) => new Date(`${d}T12:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "UTC" }).toLowerCase();

export default async function Week({ searchParams }: { searchParams: Promise<{ w?: string }> }) {
  const { w } = await searchParams;
  const life = await getLife();
  const { today, entries, weeks } = life;
  const wk = weekOf(isISODate(w) && w <= today ? w : today);
  const inWeek = daysOnly(entries).filter((e) => e.date >= wk.start && e.date <= wk.end);
  const saved = weeks.find((x) => x.week === wk.start);
  const back = resurfaceOne(entries.filter((e) => e.date < wk.start), today);
  const backEntry = back ? entries.find((e) => e.id === back.id) : null;
  const prev = addDays(wk.start, -7);
  const next = addDays(wk.start, 7);
  const pics = await getLifePhotos(wk.start, wk.end);
  const past = weeks.filter((x) => x.week < wk.start && x.pick).slice(0, 6);

  return (
    <div className="grid gap-5 lg:grid-cols-[1fr_320px]">
      <div className="space-y-3">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <h2 className="font-literata text-3xl font-semibold tracking-tight text-sheet">
              {fmt(wk.start)} – {fmt(wk.end)}
            </h2>
            <p className="font-literata text-[15px] italic l-on-desk">
              {inWeek.length
                ? `${inWeek.length} moment${inWeek.length > 1 ? "s" : ""} this week. Which one has a five-second moment in it?`
                : "Nothing written this week yet — that's allowed. Anything come back to you now?"}
            </p>
          </div>
          <div className="flex gap-3 font-mono text-[12px]">
            <Link href={`/life/week?w=${prev}`} className="l-on-desk hover:text-sheet">
              ← earlier
            </Link>
            {next <= today && (
              <Link href={`/life/week?w=${next}`} className="l-on-desk hover:text-sheet">
                later →
              </Link>
            )}
          </div>
        </div>
        <WeekStrip days={wk.days} photos={pics.photos} today={today} />
        <WeekReview key={wk.start} week={wk.start} days={wk.days} entries={inWeek} today={today} pick={saved?.pick ?? null} note={saved?.note ?? null} demo={life.demo} />
      </div>

      <aside className="space-y-4">
        {backEntry && (
          <div className="space-y-2">
            <div className="font-mono text-[11px] l-on-desk">one from before — does it look different now?</div>
            <EntryCard e={backEntry} />
          </div>
        )}
        {past.length > 0 && (
          <div className="space-y-2">
            <div className="font-mono text-[11px] l-on-desk">the ones you kept from earlier weeks</div>
            {past.map((x) => {
              const e = entries.find((y) => y.id === x.pick);
              return e ? <EntryCard key={x.week} e={e} /> : null;
            })}
          </div>
        )}
        <div className="sheet sheet-dim px-5 py-4 font-literata text-[14px] text-quill/85">
          <div className="mb-3">
            <BookTip id="five" />
          </div>
          <div className="l-label">how to look back</div>
          <ul className="mt-2 space-y-1.5">
            <li>· Read the week once, quickly.</li>
            <li>· Mark anything that made you feel something as a seed.</li>
            <li>· Keep one as “the one from this week” — not the best, just the one you&apos;d tell.</li>
            <li>· Missed days stay quiet unless something comes back.</li>
          </ul>
        </div>
      </aside>
    </div>
  );
}
