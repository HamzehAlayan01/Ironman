import Link from "next/link";
import { AlbumMonth } from "@/components/LifePhotos";
import { byDay, coverOf, daysWithPictures, firstOf, isMonth, lastOf, monthOf, monthWeeks, shiftMonth, WEEKDAYS } from "@/lib/lifePhotos";
import { getLife, getLifePhotos } from "@/lib/lifeData";

const monthName = (m: string) => new Date(`${m}-15T12:00:00Z`).toLocaleDateString("en-GB", { month: "long", timeZone: "UTC" }).toLowerCase();

/** The album (2 Jan 2027, his ask): the day's pictures as a month calendar, or the whole year at a glance. */
export default async function Album({ searchParams }: { searchParams: Promise<{ m?: string; y?: string }> }) {
  const { m, y } = await searchParams;
  const { today } = await getLife();
  const yearView = !!y && /^\d{4}$/.test(y);

  if (yearView) {
    const year = y!;
    const { photos, missing } = await getLifePhotos(`${year}-01-01`, `${year}-12-31`);
    const groups = byDay(photos);
    const months = Array.from({ length: 12 }, (_, i) => `${year}-${String(i + 1).padStart(2, "0")}`);
    const n = daysWithPictures(photos, `${year}-01-01`, `${year}-12-31`);
    return (
      <div className="space-y-6">
        <Head
          title={year}
          line={missing ? "Run the life_photos block in schema.sql to start the album." : n ? `${n} day${n === 1 ? "" : "s"} with a picture this year.` : "No pictures yet this year — the first one starts the album."}
          prev={`/life/album?y=${Number(year) - 1}`}
          next={Number(year) < Number(today.slice(0, 4)) ? `/life/album?y=${Number(year) + 1}` : null}
          mode="year"
          month={year === today.slice(0, 4) ? monthOf(today) : `${year}-01`}
          year={year}
        />
        <div className="grid grid-cols-2 gap-x-5 gap-y-7 sm:grid-cols-3 lg:grid-cols-4">
          {months.map((mo) => {
            const k = daysWithPictures(photos, firstOf(mo), lastOf(mo));
            return (
              <Link key={mo} href={`/life/album?m=${mo}`} className="group block" aria-label={`${monthName(mo)} — ${k} days with a picture`}>
                <div className="mb-1.5 flex items-baseline justify-between">
                  <span className="font-literata text-[17px] font-semibold text-sheet transition group-hover:text-ribbon">{monthName(mo)}</span>
                  <span className="font-mono text-[10.5px] l-on-desk">{k || ""}</span>
                </div>
                <div className="grid grid-cols-7 gap-[3px]">
                  {monthWeeks(mo)
                    .flat()
                    .map((d, i) => {
                      if (!d) return <span key={i} />;
                      const c = groups.get(d) ? coverOf(groups.get(d)!) : null;
                      return c ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img key={d} src={c.thumb} alt="" loading="lazy" className="l-veil aspect-square w-full rounded-[2px] object-cover" />
                      ) : (
                        <span key={d} className={`aspect-square rounded-[2px] ${d > today ? "bg-sheet/[0.03]" : "bg-sheet/[0.07]"}`} />
                      );
                    })}
                </div>
              </Link>
            );
          })}
        </div>
      </div>
    );
  }

  const month = isMonth(m) && firstOf(m) <= today ? m : monthOf(today);
  const { photos, missing } = await getLifePhotos(firstOf(month), lastOf(month));
  const n = daysWithPictures(photos, firstOf(month), lastOf(month));
  const next = shiftMonth(month, 1);
  return (
    <div className="space-y-5">
      <Head
        title={`${monthName(month)} ${month.slice(0, 4)}`}
        line={missing ? "Run the life_photos block in schema.sql to start the album." : n ? `${n} day${n === 1 ? "" : "s"} with a picture. Tap one to step through the month; an empty day opens its page.` : "No pictures this month yet. Add one from today's page — or tap a day to fill it in."}
        prev={`/life/album?m=${shiftMonth(month, -1)}`}
        next={firstOf(next) <= today ? `/life/album?m=${next}` : null}
        mode="month"
        month={month}
        year={month.slice(0, 4)}
      />
      <AlbumMonth weeks={monthWeeks(month)} photos={photos} today={today} labels={WEEKDAYS} />
    </div>
  );
}

function Head({ title, line, prev, next, mode, month, year }: { title: string; line: string; prev: string; next: string | null; mode: "month" | "year"; month: string; year: string }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-3">
      <div>
        <h2 className="font-literata text-3xl font-semibold tracking-tight text-sheet md:text-4xl">
          {title}
          <span className="text-ribbon">.</span>
        </h2>
        <p className="mt-1 max-w-xl font-literata text-[15px] italic l-on-desk">{line}</p>
      </div>
      <div className="flex items-center gap-4 font-mono text-[12px]">
        <Link href={prev} className="l-on-desk hover:text-sheet">
          ← earlier
        </Link>
        {next && (
          <Link href={next} className="l-on-desk hover:text-sheet">
            later →
          </Link>
        )}
        <span className="flex gap-1 rounded-md border border-sheet/10 bg-black/25 p-1">
          <Link href={`/life/album?m=${month}`} className={`rounded px-2.5 py-1 ${mode === "month" ? "bg-sheet text-quill" : "text-sheet/65 hover:text-sheet"}`}>
            month
          </Link>
          <Link href={`/life/album?y=${year}`} className={`rounded px-2.5 py-1 ${mode === "year" ? "bg-sheet text-quill" : "text-sheet/65 hover:text-sheet"}`}>
            year
          </Link>
        </span>
      </div>
    </div>
  );
}
