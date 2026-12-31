import { CountUp } from "@/components/CountUp";
import { BeforeAfter } from "@/components/BeforeAfter";
import { ContactSheet } from "@/components/ContactSheet";
import { CheckinForm } from "@/components/forms";
import { PhotoGrid } from "@/components/PhotoGrid";
import { PhotoUploader } from "@/components/PhotoUploader";
import { getPhotos, POSES } from "@/lib/photos";
import { KmChart, StrengthChart, WeightChart, XpChart } from "@/components/charts";
import { Heatmap } from "@/components/Heatmap";
import { Card, CardTitle, PageTitle, Pill, Stat } from "@/components/ui";
import { deltaColor } from "@/lib/colors";
import { fmtDuration, fmtShort } from "@/lib/dates";
import { e1rm } from "@/lib/game";
import { getApp } from "@/lib/load";
import { weekOf } from "@/lib/plan";

export default async function ProgressPage() {
  const [{ data, game }, photos] = await Promise.all([getApp(), getPhotos()]);
  const shots = photos.filter((p) => p.kind === "checkin");
  const pairs = POSES.map((pose) => {
    const list = shots.filter((p) => p.pose === pose);
    return list.length >= 2 && list[0].date !== list[list.length - 1].date
      ? { pose, before: list[0], after: list[list.length - 1] }
      : null;
  }).filter((x): x is NonNullable<typeof x> => !!x);
  const { weight, running } = game;
  const today = data.today;
  const delta = weight.latestAvg != null ? Math.round((weight.latestAvg - game.weight.targetToday) * 10) / 10 : null;
  const lost = weight.latestAvg != null ? Math.round((weight.start - weight.latestAvg) * 10) / 10 : null;
  const toGo = weight.latestAvg != null ? Math.round((weight.latestAvg - weight.goal) * 10) / 10 : null;
  const pct = lost != null ? Math.max(0, Math.min(1, lost / (weight.start - weight.goal))) : 0;
  const curWeek = weekOf(today);

  // strength rows: one row per date, one column per lift
  const lifts = [...new Set(data.strength.map((s) => s.lift))];
  const byDate = new Map<string, Record<string, string | number>>();
  for (const s of data.strength) {
    const row = byDate.get(s.date) ?? { label: fmtShort(s.date), date: s.date };
    row[s.lift] = Math.max(Number(row[s.lift] ?? 0), e1rm(s.lift, s.kg, s.reps));
    byDate.set(s.date, row);
  }
  const strengthRows = [...byDate.values()].sort((a, b) => (String(a.date) < String(b.date) ? -1 : 1));

  const pred = running.prediction;

  return (
    <>
      <PageTitle
        title="progress"
        sub={`${lost != null ? `${lost} kg down` : "no weigh-ins yet"} · ${running.totalKm} km run · ${game.totalPoints.toLocaleString()} xp`}
      />
      <Card>
        <CardTitle
          right={
            <span className="flex gap-2">
              {weight.latestAvg != null && weight.latestAvg === weight.bestAvg && weight.latestAvg < weight.start && (
                <span className="shimmer rounded-full">
                  <Pill color="#facc15">lowest yet</Pill>
                </span>
              )}
              {delta != null && <Pill color={deltaColor(delta)}>{delta <= 0 ? "Ahead" : "Behind"} {Math.abs(delta)} kg</Pill>}
            </span>
          }
        >
          body
        </CardTitle>
        <div className="mb-3">
          <div className="mb-1 flex justify-between text-xs text-mute">
            <span>{weight.start} kg</span>
            <span className="font-bold text-white">{Math.round(pct * 100)}% to goal</span>
            <span>{weight.goal} kg</span>
          </div>
          <div className="h-2 overflow-hidden rounded-full bg-white/[0.06]">
            <div className="h-full rounded-full bg-gradient-to-r from-go to-gem" style={{ width: `${pct * 100}%` }} />
          </div>
        </div>
        <div className="grid grid-cols-3 gap-2 lg:gap-3">
          <Stat label="7-day avg" value={weight.latestAvg != null ? <CountUp value={weight.latestAvg} decimals={1} /> : "—"} sub="kg" color={deltaColor(delta)} />
          <Stat label="Lost" value={lost != null ? <CountUp value={lost} decimals={1} /> : "—"} sub="kg" color="#3ddc84" />
          <Stat label="To go" value={toGo != null ? Math.max(0, toGo) : "—"} sub={`target today ${game.weight.targetToday}`} />
        </div>
        <div className="mt-4">
          <WeightChart data={game.series} color={deltaColor(delta)} />
        </div>
        <p className="mt-1 text-center text-[11px] text-mute">Grey dots = weigh-ins · line = 7-day average · dashed = target path</p>
      </Card>

      {/* two independent columns, so a short card never leaves a hole beside a tall one */}
      <div className="grid gap-4 lg:grid-cols-2 lg:items-start">
        <div className="space-y-4">
      <Card>
        <CardTitle right={<span className="font-mono text-[11px] text-mute">tap a day</span>}>habit heatmap</CardTitle>
        <Heatmap cells={game.series.map((s) => ({ date: s.date, score: s.score, green: s.green, future: s.future }))} today={today} />
      </Card>

      <Card>
        <CardTitle>xp over time</CardTitle>
        <XpChart
          data={game.series.filter((s) => !s.future).map((s) => ({ label: s.label, points: s.points }))}
          thresholds={game.rewards.filter((r) => r.points > 0).map((r) => ({ label: `${(r.points / 1000).toLocaleString()}k`, points: r.points }))}
        />
      </Card>

        </div>
        <div className="space-y-4">
      <Card>
        <CardTitle>running</CardTitle>
        <div className="grid grid-cols-3 gap-2">
          <Stat label="Total" value={<CountUp value={running.totalKm} decimals={1} />} sub="km" color="#5fb4ff" />
          <Stat label="Longest" value={running.longestRun || "—"} sub="km" color={running.longestRun >= 30 ? "#2dd4bf" : undefined} />
          <Stat
            label="Marathon est."
            value={pred ? fmtDuration(pred.seconds, true).slice(0, -3) : "—"}
            sub={pred ? `from ${pred.km} km on ${fmtShort(pred.date)}` : "log a timed run"}
            color={pred && pred.seconds / 42.195 <= data.settings.goal_pace_s ? "#3ddc84" : "#f0a43a"}
          />
        </div>
        {pred && (
          <p className="mt-2 text-xs text-mute">
            Predicted pace {fmtDuration(pred.seconds / 42.195)}/km vs goal {fmtDuration(data.settings.goal_pace_s)}/km.
          </p>
        )}
        <div className="mt-4">
          <KmChart
            data={game.weeks
              .filter((w) => w.week <= Math.max(17, curWeek))
              .map((w) => ({ ...w, past: w.end < today, current: w.week === curWeek }))}
          />
        </div>
        <p className="text-center text-[11px] text-mute">Grey = planned · green ≥ 90% · amber ≥ 60% · red &lt; 60% · blue = this week</p>
      </Card>

      <Card>
        <CardTitle right={game.strength.prCount > 0 && <Pill color="#f0a43a">{game.strength.prCount} PRs</Pill>}>strength · e1rm</CardTitle>
        {strengthRows.length ? (
          <>
            <StrengthChart rows={strengthRows} lifts={lifts} />
            <ul className="mt-3 space-y-1 text-sm">
              {game.strength.liftBests.map((b) => (
                <li key={b.lift} className="flex justify-between">
                  <span>{b.lift}</span>
                  <span className="tabular-nums">
                    {b.best}
                    {b.lift === "Pull-ups" ? " reps-eq" : " kg"}{" "}
                    <span className={b.change > 0 ? "text-go" : b.change < 0 ? "text-bad" : "text-mute"}>
                      ({b.change > 0 ? "+" : ""}
                      {b.change})
                    </span>
                  </span>
                </li>
              ))}
            </ul>
          </>
        ) : (
          <p className="text-sm text-mute">Log your top sets under More → Strength.</p>
        )}
      </Card>

        </div>
      </div>

      <Card>
        <CardTitle>weeks</CardTitle>
        <div className="-mx-1 overflow-x-auto">
          <table className="w-full text-xs tabular-nums">
            <thead className="text-mute">
              <tr className="text-left">
                <th className="px-1 py-1">Wk</th>
                <th className="px-1">Km</th>
                <th className="px-1">Lifts</th>
                <th className="px-1">Green</th>
                <th className="px-1">Avg kg</th>
                <th className="px-1">XP</th>
                <th className="px-1">Prep</th>
              </tr>
            </thead>
            <tbody>
              {game.weeks
                .filter((w) => w.start <= today)
                .reverse()
                .map((w) => (
                  <tr key={w.week} className={`border-t border-line ${w.week === curWeek ? "text-gem" : ""}`}>
                    <td className="px-1 py-1.5 font-bold">{w.label}</td>
                    <td className="px-1">
                      {w.actualKm}/{w.plannedKm}
                    </td>
                    <td className="px-1">
                      {w.liftsDone}/{w.liftsPlanned}
                    </td>
                    <td className="px-1">{w.greenDays}/7</td>
                    <td className="px-1">{w.avgWeight ?? "—"}</td>
                    <td className="px-1 text-xp">{w.points}</td>
                    <td className="px-1">{w.week === 0 ? "" : w.mealPrep ? <span className="text-go">✓</span> : w.end < today ? <span className="text-bad">✕</span> : "·"}</td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      </Card>
      <section id="checkin" className="scroll-mt-24">
        <Card>
          <CardTitle>check-ins</CardTitle>
          <div className="grid gap-6 lg:grid-cols-2">
            <div>
              <CheckinForm today={data.today} checkins={data.checkins} />
            </div>
            <div className="space-y-3">
              <div className="label">photos · front, side, back · same light, same spot</div>
              <PhotoUploader kind="checkin" tags={POSES.map((p) => ({ id: p, label: p }))} date={data.today} demo={data.demo} />
            </div>
          </div>
          {pairs.length > 0 && (
            <div className="mt-6 border-t border-white/[0.06] pt-5">
              <div className="label mb-3">then vs now · drag</div>
              <BeforeAfter pairs={pairs} />
            </div>
          )}
          {shots.length > 0 && (
            <div className="mt-6 border-t border-white/[0.06] pt-5">
              <div className="label mb-3">contact sheet</div>
              <ContactSheet photos={shots} />
              <details className="mt-4">
                <summary className="cursor-pointer font-mono text-[11px] text-mute hover:text-white">edit / delete photos</summary>
                <div className="mt-3">
                  <PhotoGrid photos={[...shots].reverse()} columns="columns-3 sm:columns-4 lg:columns-6" label={(p) => `${p.date.slice(5)} · ${p.pose ?? ""}`} />
                </div>
              </details>
            </div>
          )}
        </Card>
      </section>
    </>
  );
}
