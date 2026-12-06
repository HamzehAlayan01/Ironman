import Link from "next/link";
import { PrepPlanner } from "@/components/PrepBits";
import { PageTitle } from "@/components/ui";
import { addDays, dow, fmtShort } from "@/lib/dates";
import { getApp } from "@/lib/load";
import { KEY, weekOf, weekStart } from "@/lib/plan";
import { cleanPicks } from "@/lib/prep";

export const metadata = { title: "meal prep · 42k" };

export default async function PrepPage({ searchParams }: { searchParams: Promise<{ w?: string }> }) {
  const { w } = await searchParams;
  const { data } = await getApp();
  const today = data.today;
  // Friday is shopping day for tomorrow's prep: show next week by default
  const cur = Math.max(1, weekOf(today) + (dow(today) === 5 ? 1 : 0));
  const last = weekOf(KEY.race);
  const week = Math.min(last, Math.max(1, w && Number.isInteger(Number(w)) ? Number(w) : cur));
  const start = weekStart(week);
  const picks = cleanPicks(data.settings.prep_picks[start], week);

  return (
    <>
      <PageTitle
        title="meal prep"
        sub={`W${week} · ${fmtShort(start)} → ${fmtShort(addDays(start, 6))} · pick two mains and a side`}
        right={
          <span className="flex gap-1">
            {week > 1 && (
              <Link href={`/42k/prep?w=${week - 1}`} aria-label="Previous week" className="grid h-10 w-10 place-items-center rounded-full border border-white/10 text-white/80 hover:bg-white/5">
                ‹
              </Link>
            )}
            {week < last && (
              <Link href={`/42k/prep?w=${week + 1}`} aria-label="Next week" className="grid h-10 w-10 place-items-center rounded-full border border-white/10 text-white/80 hover:bg-white/5">
                ›
              </Link>
            )}
          </span>
        }
      />
      <PrepPlanner key={start} start={start} week={week} today={today} initial={picks} steps={data.settings.reviews} demo={data.demo} />
    </>
  );
}
