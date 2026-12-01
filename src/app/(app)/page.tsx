import Link from "next/link";
import { PhaseTimeline } from "@/components/PhaseTimeline";
import { QuickLog } from "@/components/QuickLog";
import { Rings } from "@/components/Rings";
import { QuoteCard } from "@/components/QuoteCard";
import { Card, CardTitle, PageTitle, Pill } from "@/components/ui";
import { PHASE_COLOR } from "@/lib/colors";
import { addDays, fmtDay, isISODate } from "@/lib/dates";
import { GREEN_SCORE, STEP_GOAL } from "@/lib/game";
import { getApp } from "@/lib/load";
import { KEY, planFor } from "@/lib/plan";
import { quoteFor } from "@/lib/quotes";
import { emptyLog } from "@/lib/types";

export default async function TodayPage({ searchParams }: { searchParams: Promise<{ d?: string }> }) {
  const { d } = await searchParams;
  const { data, game } = await getApp();
  const today = data.today;
  let date = isISODate(d) ? d : today;
  if (date < KEY.start) date = KEY.start;
  if (date > KEY.planEnd) date = KEY.planEnd;

  const plan = planFor(date);
  const log = data.logs.find((l) => l.date === date) ?? emptyLog(date);
  const result = game.results[date];
  const isToday = date === today;
  const future = date > today;

  // rings
  const move = Math.min(1, (log.steps ?? 0) / STEP_GOAL);
  const proteinPart = Math.min(1, (log.protein ?? 0) / plan.macros.protein);
  const fuel = proteinPart * 0.5 + (result?.habits.diet ? 0.3 : 0) + (log.window_kept ? 0.2 : 0);
  let train: number;
  let trainLabel: string;
  if (plan.liftPlanned && plan.km) {
    train = (log.lift_done ? 0.5 : 0) + Math.min(1, (log.run_km ?? 0) / plan.km) * 0.5;
    trainLabel = "Lift + run";
  } else if (plan.liftPlanned) {
    train = log.lift_done ? 1 : 0;
    trainLabel = plan.lift.split(" · ")[0];
  } else if (plan.km) {
    train = Math.min(1, (log.run_km ?? 0) / plan.km);
    trainLabel = `${log.run_km ?? 0} / ${plan.km} km`;
  } else {
    train = Math.min(1, (log.sleep_h ?? 0) / 7);
    trainLabel = "Rest day — recover (sleep 7h)";
  }

  const quote = quoteFor(date, {
    missedYesterday: date > KEY.start && (game.results[addDays(date, -1)]?.score ?? 0) < GREEN_SCORE,
  });

  return (
    <>
      <PageTitle
        title={isToday ? "today" : future ? "later" : "then"}
        sub={
          <span className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <span>{fmtDay(date).toLowerCase()}</span>
            <span>w{plan.week}</span>
            <span style={{ color: PHASE_COLOR[plan.phase] }}>{plan.phase.toLowerCase()}</span>
            {!isToday && (
              <Link href="/" className="text-white underline decoration-white/30 underline-offset-4">
                back to today
              </Link>
            )}
          </span>
        }
        right={
          <div className="flex gap-2 pb-1">
            <Link href={`/?d=${addDays(date, -1)}`} aria-label="Previous day" className="grid h-11 w-11 place-items-center rounded-full border border-white/10 bg-white/[0.04] text-xl hover:bg-white/10">
              ‹
            </Link>
            <Link href={`/?d=${addDays(date, 1)}`} aria-label="Next day" className="grid h-11 w-11 place-items-center rounded-full border border-white/10 bg-white/[0.04] text-xl hover:bg-white/10">
              ›
            </Link>
          </div>
        }
      />

      <PhaseTimeline today={today} />

      <div className="lg:hidden">
        <QuoteCard quote={quote} compact />
      </div>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)] lg:items-start">
        <div className="space-y-4">
          {/* plan */}
          <Card className={plan.isRace ? "!border-yellow-300/40" : ""}>
            <CardTitle right={<Pill color={PHASE_COLOR[plan.phase] ?? "#7c8693"}>{plan.phase}</Pill>}>the plan</CardTitle>
            <div className="space-y-3">
              <PlanRow icon="🏋️" title={plan.lift === "—" ? "No lift today" : plan.lift} dim={!plan.liftPlanned} />
              <PlanRow
                icon="🏃"
                title={plan.km ? plan.run : "No run"}
                right={plan.km ? `${plan.km} km` : undefined}
                dim={!plan.km}
                boss={plan.isLongRun || plan.isRace}
              />
              <PlanRow
                icon="🍽️"
                title={plan.dayType}
                sub={`${plan.macros.kcal.toLocaleString()} kcal · P ${plan.macros.protein} g · C ${plan.keto ? "≤30" : plan.macros.carbs} g · F ${plan.macros.fat} g`}
              />
              {plan.ramadan && (
                <div className="rounded-xl border border-xp/20 bg-xp/[0.06] px-3 py-2 text-xs text-xp">
                  🌙 Ramadan: two meals (iftar + suhoor) + a shake. Lift ~1–1.5 h after iftar. Salt + water between iftar and suhoor.
                </div>
              )}
            </div>
          </Card>

          {/* rings */}
          <Card>
            <Rings
              rings={[
                { label: "Move", value: move, color: "#ef4565", detail: `${(log.steps ?? 0).toLocaleString()} / ${STEP_GOAL.toLocaleString()} steps` },
                { label: "Fuel", value: fuel, color: "#3ddc84", detail: "Protein, calories, window" },
                { label: "Train", value: train, color: "#5fb4ff", detail: trainLabel },
              ]}
            />
          </Card>

          {/* xp breakdown */}
          {result && result.breakdown.length > 0 && (
            <Card>
              <CardTitle right={<span className="text-xl font-black text-xp">+{result.points} xp</span>}>earned</CardTitle>
              <ul className="space-y-1.5 text-sm">
                {result.breakdown.map((b) => (
                  <li key={b.label} className="flex justify-between">
                    <span className="text-white/85">{b.label}</span>
                    <span className="font-mono font-bold tabular-nums text-xp">+{b.pts}</span>
                  </li>
                ))}
                {result.streakBonus > 0 && (
                  <li className="flex justify-between">
                    <span className="text-white/85">🔥 Streak bonus</span>
                    <span className="font-mono font-bold tabular-nums text-fire">+{result.streakBonus}</span>
                  </li>
                )}
                {result.freeze && <li className="font-mono text-xs text-mute">🧊 streak freeze used on this day</li>}
              </ul>
            </Card>
          )}
        </div>

        <QuickLog key={date} initial={log} plan={plan} readOnly={future} />
      </div>
    </>
  );
}

function PlanRow({
  icon,
  title,
  sub,
  right,
  dim,
  boss,
}: {
  icon: string;
  title: string;
  sub?: string;
  right?: string;
  dim?: boolean;
  boss?: boolean;
}) {
  return (
    <div className={`flex items-start gap-3 ${dim ? "opacity-50" : ""}`}>
      <span className="text-xl">{icon}</span>
      <div className="min-w-0 flex-1">
        <div className="font-semibold leading-snug">
          {boss && <span className="mr-1">🐉</span>}
          {title}
        </div>
        {sub && <div className="text-xs text-mute">{sub}</div>}
      </div>
      {right && <span className="shrink-0 rounded-lg border border-white/10 px-2 py-0.5 font-mono text-sm font-bold">{right}</span>}
    </div>
  );
}
