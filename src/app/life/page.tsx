import Link from "next/link";
import { EntryCard } from "@/components/LifeLibrary";
import { LifeCapture } from "@/components/LifeCapture";
import { ReminderCard } from "@/components/LifeBits";
import { DayPhotos } from "@/components/LifePhotos";
import { isISODate } from "@/lib/dates";
import { daysOnly, gapBefore, promptsFor, resurfaceOne, strip, weekOf } from "@/lib/life";
import { getLife, getLifePhotos } from "@/lib/lifeData";

const long = (d: string) => new Date(`${d}T12:00:00Z`).toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" }).toLowerCase();
const short = (d: string) => new Date(`${d}T12:00:00Z`).toLocaleDateString("en-GB", { weekday: "narrow", timeZone: "UTC" });

export default async function LifeToday({ searchParams }: { searchParams: Promise<{ d?: string }> }) {
  const { d } = await searchParams;
  const life = await getLife();
  const { today, entries } = life;
  const days_ = daysOnly(entries);
  const date = isISODate(d) && d <= today ? d : today;
  const entry = days_.find((e) => e.date === date) ?? null;
  const pics = await getLifePhotos(date, date);
  const dates = days_.map((e) => e.date);
  const days = strip(new Set(dates), today, 21);
  const gap = gapBefore(dates, today);
  const hasToday = dates.includes(today);
  const week = weekOf(today);
  const thisWeek = days_.filter((e) => e.date >= week.start && e.date <= week.end).length;
  const seeds = entries.filter((e) => e.status === "seed" || e.status === "progress" || e.status === "ready");
  const back = resurfaceOne(entries, today);
  const backEntry = back ? entries.find((e) => e.id === back.id) : null;
  const saturday = new Date(`${today}T12:00:00Z`).getUTCDay() === 6;

  const hello =
    date !== today
      ? `Filling in ${long(date)}. Late is fine — the page doesn't mind.`
      : !entries.length
        ? "The first page. A single sentence is a whole entry."
        : !hasToday && gap != null && gap >= 3
          ? `Welcome back. It's been ${gap} days — the page kept your place. Today is enough; the missed days can stay quiet or be filled in below.`
          : null;

  return (
    <div className="grid gap-5 lg:grid-cols-[1fr_320px]">
      <div className="space-y-4">
        {hello && <p className="l-on-desk max-w-2xl font-literata text-[16px] italic">{hello}</p>}
        <LifeCapture key={date} date={date} dayLabel={date === today ? `today · ${long(date)}` : long(date)} entry={entry} prompts={promptsFor(date)} demo={life.demo} />
        <DayPhotos key={`p${date}`} date={date} photos={pics.photos} demo={life.demo} missing={pics.missing} />

        <section aria-label="the last three weeks" className="pt-1">
          <div className="mb-2 flex items-baseline justify-between font-mono text-[11px] l-on-desk">
            <span>tap a day to add or open it</span>
            <Link href="/life/memory" className="text-sheet/80 underline-offset-2 hover:text-sheet hover:underline">
              + a story from any time
            </Link>
            {date !== today && (
              <Link href="/life" className="underline-offset-2 hover:underline">
                back to today
              </Link>
            )}
          </div>
          <div className="grid grid-cols-[repeat(14,minmax(0,1fr))] gap-1 md:grid-cols-[repeat(21,minmax(0,1fr))]">
            {days.map((x, k) => (
              <Link
                key={x.date}
                href={x.date === today ? "/life" : `/life?d=${x.date}`}
                title={long(x.date)}
                className={`${k < 7 ? "hidden md:flex" : "flex"} aspect-[3/4] flex-col items-center justify-end rounded-[3px] pb-1 font-mono text-[9px] transition hover:-translate-y-px ${
                  x.has ? "bg-sheet text-quill" : "border border-dashed border-sheet/20 text-sheet/40"
                } ${x.date === date ? "ring-2 ring-ribbon ring-offset-2 ring-offset-desk" : ""}`}
              >
                {short(x.date)}
              </Link>
            ))}
          </div>
        </section>
      </div>

      <aside className="space-y-4">
        <div className="sheet sheet-dim px-5 py-4">
          <div className="l-label">this week (sat → fri)</div>
          <p className="mt-1 font-literata text-[16px] text-quill">
            {thisWeek ? `${thisWeek} moment${thisWeek > 1 ? "s" : ""} kept so far.` : "A fresh week."} {entries.length > 0 && <span className="text-pencil">{entries.length} in all.</span>}
          </p>
          <Link href={saturday ? "/saturday#life" : "/life/week"} className={`mt-3 inline-block ${saturday ? "l-btn" : "l-ghost"}`}>
            {saturday ? "it's saturday — look back at the week →" : "look back at the week"}
          </Link>
        </div>

        <Link href="/life/memory" className="sheet sheet-dim group block px-5 py-4 transition hover:-translate-y-px">
          <div className="l-label">a story from any time</div>
          <p className="mt-1 font-literata text-[15px] text-quill">
            An old memory that keeps coming back? Write it here — it won&apos;t take a day&apos;s place. <span className="font-mono text-[12px] text-ribbon">+ new</span>
          </p>
        </Link>

        {seeds.length > 0 && (
          <div className="space-y-2">
            <div className="flex items-baseline justify-between font-mono text-[11px] l-on-desk">
              <span>story seeds waiting · {seeds.length}</span>
              <Link href="/life/library?v=seeds" className="underline-offset-2 hover:underline">
                all →
              </Link>
            </div>
            {seeds.slice(0, 3).map((e) => (
              <EntryCard key={e.id} e={e} />
            ))}
          </div>
        )}

        {backEntry && (
          <div className="space-y-2">
            <div className="font-mono text-[11px] l-on-desk">from before</div>
            <EntryCard e={backEntry} />
          </div>
        )}

        <div className="sheet sheet-dim px-5 py-4">
          <ReminderCard today={today} />
        </div>
      </aside>
    </div>
  );
}
