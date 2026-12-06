import Link from "next/link";
import { Elevation, NextStop, Stations } from "@/components/Road";
import { Card, CardTitle, PageTitle, Pill } from "@/components/ui";
import { PHASE_COLOR, scoreColor } from "@/lib/colors";
import { dateRange, fmtShort } from "@/lib/dates";
import { getApp } from "@/lib/load";
import { planFor, RUN_NOTES, weekOf, weekPhase } from "@/lib/plan";

export default async function PlanPage() {
  const { data, game } = await getApp();
  const cur = weekOf(data.today);
  const weeks = game.weeks.filter((w) => w.week <= Math.max(17, cur + 1));

  return (
    <>
      <PageTitle title="the road" sub="1 dec → 2 apr · 17 weeks · 3 runs a week" />

      <div className="grid gap-4 lg:grid-cols-[1fr_1.2fr] lg:items-start">
        <div className="space-y-4">
          <NextStop road={game.road} />
          <Card>
            <CardTitle right={<span className="font-mono text-[11px] text-mute">dots = what you ran</span>}>long runs, as a climb</CardTitle>
            <Elevation road={game.road} />
          </Card>
        </div>
        <Card>
          <CardTitle>stations</CardTitle>
          <Stations road={game.road} />
        </Card>
      </div>

      <h2 className="label pt-4">week by week</h2>
      <div className="grid grid-cols-3 gap-2 text-center text-xs">
        <div className="rounded-xl border border-white/[0.06] bg-panel/80 p-2">
          <div className="text-mute">Mon</div>
          <div className="font-bold">Short run</div>
        </div>
        <div className="rounded-xl border border-white/[0.06] bg-panel/80 p-2">
          <div className="text-mute">Wed</div>
          <div className="font-bold">Run home</div>
        </div>
        <div className="rounded-xl border border-white/[0.06] bg-panel/80 p-2">
          <div className="text-mute">Fri</div>
          <div className="font-bold">Long run</div>
        </div>
      </div>

      {(() => {
        const info = (w: (typeof weeks)[number]) => {
          const days = dateRange(w.start, w.end).map(planFor);
          const phase = weekPhase(w.week);
          const color = PHASE_COLOR[phase.split(" ")[0]] ?? PHASE_COLOR[days[0].phase] ?? "#8a94a8";
          return { days, phase, color, past: w.end < data.today };
        };
        const head = (w: (typeof weeks)[number], i: ReturnType<typeof info>) => (
          <>
            <div className="w-10 font-mono text-sm font-bold" style={{ color: i.color }}>
              {w.label}
            </div>
            <div className="min-w-0 flex-1">
              <div className="text-sm font-semibold">
                {fmtShort(w.start)} – {fmtShort(w.end)}
              </div>
              <div className="text-xs text-mute">
                {w.plannedKm} km · long run {i.days.find((d) => d.isLongRun || d.isRace)?.km ?? "—"} km
              </div>
            </div>
            <Pill color={i.color}>{i.phase}</Pill>
          </>
        );
        const body = (w: (typeof weeks)[number], i: ReturnType<typeof info>) => (
          <div className="space-y-1 px-3 pb-3">
            {RUN_NOTES[w.week] && <p className="mb-2 rounded-lg bg-white/[0.03] p-2 font-mono text-[11px] text-mute">{RUN_NOTES[w.week]}</p>}
            {i.days.map((d) => {
              const r = game.results[d.date];
              return (
                <Link
                  key={d.date}
                  href={`/42k?d=${d.date}`}
                  className={`flex items-start gap-2 rounded-lg px-2 py-1.5 text-sm ${d.date === data.today ? "bg-white/10" : "hover:bg-white/[0.04]"} ${d.isRace ? "border border-white/20" : ""}`}
                >
                  <span className="mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: r?.logged ? scoreColor(r.score, r.green) : "rgba(255,255,255,0.08)" }} />
                  <span className="w-16 shrink-0 text-mute">
                    {d.dayName} {fmtShort(d.date).split(" ")[0]}
                  </span>
                  <span className="min-w-0 flex-1 leading-snug">
                    <span className={d.liftPlanned ? "" : "text-mute"}>{d.lift}</span>
                    {d.km ? (
                      <span className="block text-xs text-fog">
                        {d.run} · {d.km} km{d.isLongRun || d.isRace ? " · boss" : ""}
                      </span>
                    ) : null}
                  </span>
                </Link>
              );
            })}
          </div>
        );
        const now = weeks.find((w) => w.week === cur) ?? null;
        return (
          // this week stays open on the left (and in view on desktop); every week is a neat closed row on the right
          <div className="grid gap-4 lg:grid-cols-2 lg:items-start">
            {now && (
              <div className="lg:sticky lg:top-6">
                <div className="label mb-2">this week</div>
                <div className="rounded-2xl border border-gem/60 bg-panel/80">
                  <div className="flex items-center gap-3 p-3">{head(now, info(now))}</div>
                  {body(now, info(now))}
                </div>
              </div>
            )}
            <div className="space-y-2">
              <div className="label mb-2">all weeks</div>
              {weeks.map((w) => {
                const i = info(w);
                return (
                  <details
                    key={w.week}
                    className={`group rounded-2xl border bg-panel/80 ${w.week === cur ? "border-gem/60" : "border-white/[0.06]"} ${i.past ? "opacity-70" : ""}`}
                  >
                    <summary className="flex cursor-pointer list-none items-center gap-3 p-3">
                      {head(w, i)}
                      <svg viewBox="0 0 16 16" className="size-3.5 shrink-0 text-mute transition group-open:rotate-180" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
                        <path d="m4 6 4 4 4-4" />
                      </svg>
                    </summary>
                    {body(w, i)}
                  </details>
                );
              })}
            </div>
          </div>
        );
      })()}
    </>
  );
}
