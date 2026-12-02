import { StrengthList } from "@/components/forms";
import { Hood } from "@/components/Hood";
import { LiftCard } from "@/components/LiftCard";
import { Card, CardTitle, PageTitle, Stat } from "@/components/ui";
import { addDays, fmtDuration, fmtShort } from "@/lib/dates";
import { getApp } from "@/lib/load";
import { planFor } from "@/lib/plan";

export default async function TrainPage() {
  const { data, game } = await getApp();
  const { lifts, prEvents, runRecords } = game.strength;
  const today = data.today;
  let nextLift = "";
  for (let i = 0; i < 8 && !nextLift; i++) {
    const p = planFor(addDays(today, i));
    if (p.liftPlanned) nextLift = `${i === 0 ? "today" : p.dayName.toLowerCase()} · ${p.lift.split(" ·")[0].split(" (")[0].toLowerCase()}`;
  }
  const pace = (x: { pace: number; date: string; km: number } | null) =>
    x ? { v: `${fmtDuration(x.pace)}`, sub: `${x.km} km · ${fmtShort(x.date).toLowerCase()}` } : { v: "—", sub: "log a timed run" };
  const p5 = pace(runRecords.pace5);
  const p10 = pace(runRecords.pace10);
  const p21 = pace(runRecords.pace21);
  const pred = game.running.prediction;

  return (
    <>
      <PageTitle
        title="train"
        sub={`${prEvents.length} records${nextLift ? ` · next lift ${nextLift}` : ""} · top sets only, the rest lives in MacroFactor`}
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {lifts.map((l) => (
          <LiftCard key={l.lift} {...l} today={today} />
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-[1.4fr_1fr] lg:items-start">
        <Card>
          <CardTitle>running records</CardTitle>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            <Stat
              label="Longest"
              value={runRecords.longest ? runRecords.longest.km : "—"}
              sub={runRecords.longest ? `km · ${fmtShort(runRecords.longest.date).toLowerCase()}` : "km"}
              color="#5fb4ff"
            />
            <Stat label="Best 5k+ pace" value={p5.v} sub={p5.sub} />
            <Stat label="Best 10k+ pace" value={p10.v} sub={p10.sub} />
            <Stat label="Best 21k+ pace" value={p21.v} sub={p21.sub} />
          </div>
          <div className="mt-3 flex items-center justify-between rounded-xl border border-white/[0.05] p-3">
            <span className="label">marathon estimate</span>
            <span className="font-mono text-lg font-bold" style={{ color: pred && pred.seconds / 42.195 <= data.settings.goal_pace_s ? "#3ddc84" : "#f0a43a" }}>
              {pred ? fmtDuration(pred.seconds, true).slice(0, -3) : "—"}
            </span>
          </div>
        </Card>

        <Card>
          <CardTitle right={<span className="font-mono text-[11px] text-mute">{prEvents.length}</span>}>record timeline</CardTitle>
          {prEvents.length ? (
            <ol className="relative max-h-80 space-y-3 overflow-y-auto border-l border-white/10 pl-4">
              {prEvents.slice(0, 30).map((e, i) => (
                <li key={i} className="relative">
                  <span className="absolute -left-[21px] top-1.5 h-2 w-2 rounded-full bg-fire" />
                  <div className="flex justify-between text-sm">
                    <span className="font-semibold">{e.lift}</span>
                    <span className="font-mono text-xs text-go">+{e.delta}</span>
                  </div>
                  <div className="font-mono text-[11px] text-mute">
                    {e.set} · {fmtShort(e.date).toLowerCase()}
                  </div>
                </li>
              ))}
            </ol>
          ) : (
            <p className="text-sm text-mute">Beat a top set and it lands here.</p>
          )}
        </Card>
      </div>

      <Card>
        <CardTitle>history</CardTitle>
        <StrengthList logs={data.strength} />
        {!data.strength.length && (
          <div className="flex items-end gap-3">
            <Hood pose="stand" size={34} />
            <p className="pb-2 font-mono text-xs text-fog">No sets yet. One honest top set is a baseline.</p>
          </div>
        )}
      </Card>
    </>
  );
}
