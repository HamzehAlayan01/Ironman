import Link from "next/link";
import { PhaseTimeline } from "@/components/PhaseTimeline";
import { QuickLog } from "@/components/QuickLog";
import { Rings } from "@/components/Rings";
import { Card, CardTitle, Pill } from "@/components/ui";
import { PHASE_COLOR } from "@/lib/colors";
import { addDays, fmtDay, isISODate } from "@/lib/dates";
import { STEP_GOAL } from "@/lib/game";
import { getApp } from "@/lib/load";
import { KEY, planFor } from "@/lib/plan";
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

  return (
    <>
      <PhaseTimeline today={today} />

      {/* date switcher */}
      <div className="flex items-center justify-between">
        <Link href={`/?d=${addDays(date, -1)}`} className="rounded-xl bg-panel2 px-3 py-2 text-lg">
          ‹
        </Link>
        <div className="text-center">
          <div className="text-lg font-bold">{isToday ? "Today" : fmtDay(date)}</div>
          <div className="text-xs text-mute">
            {isToday ? fmtDay(date) : <Link href="/" className="text-gem">Back to today</Link>} · W{plan.week}
          </div>
        </div>
        <Link href={`/?d=${addDays(date, 1)}`} className="rounded-xl bg-panel2 px-3 py-2 text-lg">
          ›
        </Link>
      </div>

      {/* plan */}
      <Card className={plan.isRace ? "border-yellow-400/60 bg-yellow-400/5" : ""}>
        <CardTitle right={<Pill color={PHASE_COLOR[plan.phase] ?? "#8a94a8"}>{plan.phase}</Pill>}>The plan</CardTitle>
        <div className="space-y-2.5">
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
            <div className="rounded-xl bg-xp/10 px-3 py-2 text-xs text-xp">
              🌙 Ramadan: two meals (iftar + suhoor) + a shake. Lift ~1–1.5 h after iftar. Salt + water between iftar and suhoor.
            </div>
          )}
        </div>
      </Card>

      {/* rings */}
      <Card>
        <Rings
          rings={[
            { label: "Move", value: move, color: "#f43f5e", detail: `${(log.steps ?? 0).toLocaleString()} / ${STEP_GOAL.toLocaleString()} steps` },
            { label: "Fuel", value: fuel, color: "#22c55e", detail: "Protein, calories, window" },
            { label: "Train", value: train, color: "#38bdf8", detail: trainLabel },
          ]}
        />
      </Card>

      <QuickLog key={date} initial={log} plan={plan} readOnly={future} />

      {/* xp breakdown */}
      {result && result.breakdown.length > 0 && (
        <Card>
          <CardTitle right={<span className="text-lg font-black text-xp">+{result.points} XP</span>}>XP this day</CardTitle>
          <ul className="space-y-1 text-sm">
            {result.breakdown.map((b) => (
              <li key={b.label} className="flex justify-between">
                <span>{b.label}</span>
                <span className="font-semibold tabular-nums text-xp">+{b.pts}</span>
              </li>
            ))}
            {result.streakBonus > 0 && (
              <li className="flex justify-between">
                <span>🔥 Streak bonus</span>
                <span className="font-semibold tabular-nums text-fire">+{result.streakBonus}</span>
              </li>
            )}
            {result.freeze && <li className="text-xs text-mute">🧊 Streak freeze used on this day</li>}
          </ul>
        </Card>
      )}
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
      {right && <span className="shrink-0 rounded-lg bg-panel2 px-2 py-0.5 text-sm font-bold">{right}</span>}
    </div>
  );
}
