import Link from "next/link";
import { AddGoal, LoadMyList } from "@/components/Y27Forms";
import { Y27Dial } from "@/components/Y27Dial";
import { diffDays } from "@/lib/dates";
import { AREAS, areaOf, isQuarterWeek, MY_LIST, PACE_WORD, type Pace } from "@/lib/y27";
import { getY27, type GoalView } from "@/lib/y27Data";

const PACE_CLASS: Record<Pace, string> = {
  done: "border-gilt bg-gilt text-abyss",
  ahead: "border-gilt/50 text-gilt",
  on: "border-ivory/20 text-ivory/80",
  nudge: "border-dawn/50 text-dawn",
  early: "border-haze/25 text-haze",
  unmeasured: "border-haze/25 text-haze",
  dropped: "border-haze/20 text-haze/70",
};
const day = (d: string) => new Date(`${d}T12:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "UTC" }).toLowerCase();

export default async function YearPage() {
  const v = await getY27();
  const { year, active, count, next, data } = v;
  const today = data.today;
  const empty = !v.goals.length;
  const reviewed = !!v.thisReview;

  const sentence =
    year.phase === "before"
      ? `${active.length} goals waiting for the first page. Nothing is behind yet.`
      : [
          count.ahead ? `${count.ahead} ahead` : null,
          count.on ? `${count.on} on pace` : null,
          count.nudge ? `${count.nudge} ${count.nudge === 1 ? "needs" : "need"} a nudge` : null,
          count.done ? `${count.done} done` : null,
        ]
          .filter(Boolean)
          .join(" · ") || "Score your goals in the Saturday review to see where they stand.";

  return (
    <>
      <section className="grid grid-cols-1 gap-5 lg:grid-cols-[1.1fr_1fr]">
        <div className="y-card grid place-items-center p-4 md:p-6">
          <Y27Dial year={year} goals={v.goals} />
        </div>

        <div className="space-y-5">
          <div className="y-card p-5">
            <div className="y-label">the state of the year</div>
            <p className="y-title mt-3 text-3xl leading-tight text-ivory md:text-4xl">{sentence}</p>
            {!empty && (
              <p className="mt-3 font-mono text-xs text-haze">
                {active.length} in the sky · {count.milestones}/{count.milestonesAll} milestones ticked
              </p>
            )}
          </div>

          <div className="y-card p-5">
            <div className="y-label">next stops</div>
            {next.length ? (
              <ul className="mt-3 divide-y divide-gilt/[0.07]">
                {next.map((m) => {
                  const g = v.goals.find((x) => x.id === m.goal_id);
                  return (
                    <li key={m.id}>
                      <Link href={`/2027/g/${m.goal_id}`} className="flex items-baseline justify-between gap-3 py-2.5 transition hover:text-gilt">
                        <span className="min-w-0">
                          <span className="block truncate text-sm text-ivory">{m.title}</span>
                          <span className="block truncate font-mono text-[11px] text-haze">{g?.title}</span>
                        </span>
                        <span className={`shrink-0 font-mono text-[11px] ${m.overdue ? "text-dawn" : "text-haze"}`}>
                          {m.due ? (m.overdue ? `was ${day(m.due)}` : m.days === 0 ? "today" : day(m.due)) : "anytime"}
                        </span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <p className="mt-3 font-mono text-xs text-haze">No open milestones. Add the next stop on a goal.</p>
            )}
          </div>

          <Link href="/2027/review" className="y-card group block p-5 transition hover:border-gilt/40">
            <div className="flex items-center justify-between">
              <span className="y-label">{isQuarterWeek(v.week) ? "quarter review" : "this week's review"}</span>
              <span className="font-mono text-[11px] text-haze transition group-hover:text-ivory">{reviewed ? "open →" : "4 questions →"}</span>
            </div>
            <p className="y-title mt-2 text-2xl text-ivory">
              {reviewed && v.thisReview!.answers.win ? `“${v.thisReview!.answers.win}”` : reviewed ? "Reviewed. Have a good week." : "Saturday, 20 minutes: what worked, what slipped, one win for next week."}
            </p>
          </Link>
        </div>
      </section>

      {empty ? (
        <section className="y-card space-y-4 p-6 md:p-8">
          <div className="y-label">an empty sky</div>
          <p className="y-title max-w-2xl text-4xl text-ivory">Every goal becomes a star on the dial. Start with the list you wrote, then cut it down to what matters.</p>
          <p className="max-w-2xl text-sm text-haze">
            Loads the {MY_LIST.length} goals from 22 Dec with suggested milestones. Money goals link to their jars by name, the marathon and the physique read from 42k, reading from the read room. Change or delete anything after.
          </p>
          <LoadMyList />
        </section>
      ) : (
        <section className="space-y-3">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
            <span className="y-label">in the sky</span>
            {AREAS.filter((a) => active.some((g) => g.area === a.id)).map((a) => (
              <span key={a.id} className="flex items-center gap-1.5 font-mono text-[11px] text-haze">
                <span className="h-1.5 w-1.5 rounded-full" style={{ background: a.hue, boxShadow: `0 0 8px ${a.hue}` }} />
                {a.label}
              </span>
            ))}
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {AREAS.flatMap((a) => active.filter((g) => g.area === a.id)).map((g) => (
              <GoalCard key={g.id} g={g} today={today} />
            ))}
          </div>
        </section>
      )}

      {(v.done.length > 0 || v.dropped.length > 0) && (
        <section className="y-card p-5">
          <div className="y-label">lit for good · and let go</div>
          <ul className="mt-3 flex flex-wrap gap-2">
            {[...v.done, ...v.dropped].map((g) => (
              <li key={g.id}>
                <Link href={`/2027/g/${g.id}`} className={`inline-block rounded-full border px-3 py-1.5 text-sm transition hover:border-gilt/60 ${g.status === "done" ? "border-gilt/40 text-gilt" : "border-haze/20 text-haze line-through"}`}>
                  {g.title}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      <AddGoal jars={v.jars} />
    </>
  );
}

function GoalCard({ g, today }: { g: GoalView; today: string }) {
  const hue = areaOf(g.area).hue;
  const doneMs = g.ms.filter((m) => m.done_on).length;
  const line = g.reading
    ? g.reading.label
    : g.target
      ? `${g.value} / ${g.target} ${g.unit ?? ""}`
      : g.ms.length
        ? `${doneMs} / ${g.ms.length} milestones`
        : g.score != null
          ? `last score ${g.score}/10`
          : "a habit · score it on Saturdays";
  const left = g.due ? diffDays(g.due, today) : null;
  return (
    <Link href={`/2027/g/${g.id}`} className="y-card group flex min-h-40 flex-col justify-between p-5 transition hover:-translate-y-0.5 hover:border-gilt/35">
      <span className="block">
        <span className="flex items-center justify-between gap-3">
          <span className="flex items-center gap-1.5 font-mono text-[10.5px] uppercase tracking-[0.18em] text-haze">
            <span className="h-1.5 w-1.5 rounded-full" style={{ background: hue, boxShadow: `0 0 8px ${hue}` }} />
            {areaOf(g.area).label}
          </span>
          <span className={`shrink-0 rounded-full border px-2.5 py-1 font-mono text-[10.5px] ${PACE_CLASS[g.pace]}`}>{PACE_WORD[g.pace]}</span>
        </span>
        <span className="y-title mt-3 block text-[1.8rem] leading-[1.05] text-ivory">{g.title}</span>
      </span>
      <span className="mt-5 block space-y-2">
        {g.p != null && (
          <span className="y-track block h-1.5 overflow-hidden rounded-full">
            <span className="y-fill block h-full rounded-full" style={{ width: `${Math.max(2, Math.round(g.p * 100))}%`, background: g.p > 0 ? undefined : "transparent" }} />
          </span>
        )}
        <span className="flex items-center justify-between gap-3 font-mono text-[11px] text-haze">
          <span className="truncate">{line}</span>
          <span className="shrink-0" style={{ color: left != null && left < 0 ? undefined : hue, opacity: 0.85 }}>
            {g.due ? (left! < 0 ? `was ${day(g.due)}` : `by ${day(g.due)}`) : "all year"}
          </span>
        </span>
      </span>
    </Link>
  );
}
