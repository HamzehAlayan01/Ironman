import Link from "next/link";
import { ownQuotes } from "@/lib/readData";
import type { ReactNode } from "react";
import { PhaseTimeline } from "@/components/PhaseTimeline";
import { QuickLog } from "@/components/QuickLog";
import { Rings } from "@/components/Rings";
import { QuoteCard } from "@/components/QuoteCard";
import { RaceMode } from "@/components/RaceMode";
import { TodoList } from "@/components/TodoList";
import { VisionCard } from "@/components/VisionCard";
import { IconEat, IconLift, IconRun } from "@/components/icons";
import { Bar, Card, CardTitle, PageTitle, Pill } from "@/components/ui";
import { PHASE_COLOR } from "@/lib/colors";
import { addDays, fmtDay, isISODate, TZ } from "@/lib/dates";
import { GREEN_SCORE, STEP_GOAL } from "@/lib/game";
import { StreakFlame } from "@/components/Flame";
import { Hood } from "@/components/Hood";
import { getApp } from "@/lib/load";
import { getPhotos } from "@/lib/photos";
import { clock, getSchedule } from "@/lib/calendar";
import { ReplanButton } from "@/components/Replan";
import { KEY, planWith } from "@/lib/plan";
import { weeklyReview } from "@/lib/review";
import { ReviewCard } from "@/components/ReviewCard";
import { quoteFor } from "@/lib/quotes";
import { emptyLog } from "@/lib/types";

export default async function TodayPage({ searchParams }: { searchParams: Promise<{ d?: string }> }) {
  const { d } = await searchParams;
  const [{ data, game }, photos, planned, own] = await Promise.all([getApp(), getPhotos(), getSchedule(), ownQuotes()]);
  const vision = photos.filter((p) => p.kind === "vision");
  const today = data.today;
  let date = isISODate(d) ? d : today;
  if (date < KEY.start) date = KEY.start;
  if (date > KEY.planEnd) date = KEY.planEnd;

  const plan = planWith(date, data.settings.reviews);
  const review = date === today ? weeklyReview(today, data.logs, (x) => game.results[x], data.settings.reviews, data.settings.goal_weight) : null;
  const reviewOpen = !!review && !review.answered && today <= addDays(review.date, 3);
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
    train = log.lift_done ? 1 : 0;
    trainLabel = "Rest day — walk + mobility";
  }

  const quote = quoteFor(date, {
    missedYesterday: date > KEY.start && !game.results[addDays(date, -1)]?.green,
    own,
  });

  const yesterdayMissed = date > KEY.start && !game.results[addDays(date, -1)]?.green;
  const lowEnergy = log.energy != null && log.energy <= 2;
  const showWhy = !!data.settings.why_text && (yesterdayMissed || lowEnergy);
  const ghost = isToday ? game.ghost : null;
  // late-day urgency: after 7 PM, say plainly what's left
  const hour = Number(new Intl.DateTimeFormat("en-GB", { timeZone: TZ, hour: "numeric", hour12: false }).format(new Date()));
  const late = isToday && !data.demo && hour >= 19;
  const need = !result?.habits.diet ? "diet decides the day" : `${Math.max(0, GREEN_SCORE - (result?.score ?? 0))} more for green`;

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
              <Link href="/42k" className="text-white underline decoration-white/30 underline-offset-4">
                back to today
              </Link>
            )}
          </span>
        }
        right={
          <div className="flex gap-2 pb-1">
            <Link href={`/42k?d=${addDays(date, -1)}`} aria-label="Previous day" className="grid h-11 w-11 place-items-center rounded-full border border-white/10 text-xl text-white/80 hover:bg-white/5">
              ‹
            </Link>
            <Link href={`/42k?d=${addDays(date, 1)}`} aria-label="Next day" className="grid h-11 w-11 place-items-center rounded-full border border-white/10 text-xl text-white/80 hover:bg-white/5">
              ›
            </Link>
          </div>
        }
      />

      {isToday && date === KEY.race && (
        <RaceMode paceS={data.settings.goal_pace_s} letterWritten={data.settings.letter_written} />
      )}

      {late && (
        <div
          className={`rounded-xl border px-4 py-3 font-mono text-xs ${result?.green ? "border-go/30 text-go" : "pulse-soft border-warn/40 text-warn"}`}
        >
          {result?.green ? (
            <span className="flex items-center gap-2">
              day secured · streak {game.streak} <StreakFlame streak={game.streak} />
            </span>
          ) : (
            <>
              {24 - hour}h left · {need}
            </>
          )}
        </div>
      )}

      {data.settings.identity && (
        <p className="-mt-1 font-mono text-xs text-fog">
          <span className="text-mute">i am </span>
          {data.settings.identity.replace(/^i am /i, "")}
        </p>
      )}

      <PhaseTimeline today={today} runner={result?.green ? "high" : yesterdayMissed || late ? "low" : "ok"} />

      <div className="lg:hidden">
        <QuoteCard quote={quote} compact live="mobile" />
      </div>

      {/* phone: plan → log → the rest. desktop: plan + rest on the left, log on the right */}
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)] lg:items-start">
        <div className="space-y-4 lg:col-start-1 lg:row-start-1">
          {showWhy && (
            <section className="rise rounded-2xl border border-white/15 bg-black/60 p-5">
              <div className="label mb-2">remember why</div>
              <p className="text-lg font-semibold leading-snug text-white">{data.settings.why_text}</p>
              <p className="mt-3 font-mono text-[11px] text-mute">
                {yesterdayMissed ? "Yesterday slipped. Never miss twice." : "Low energy is allowed. Skipping isn't. Do the small version."}
              </p>
            </section>
          )}

          {review && (reviewOpen || review.answered) && <ReviewCard r={review} open={reviewOpen} />}

          {/* plan */}
          <Card className={plan.isRace ? "!border-white/40" : ""}>
            <CardTitle right={<Pill color={PHASE_COLOR[plan.phase] ?? "#9aa3ad"}>{plan.phase}</Pill>}>the plan</CardTitle>
            <div className="space-y-3.5">
              <PlanRow icon={<IconLift />} title={plan.lift === "—" ? "No lift today" : plan.lift} dim={!plan.liftPlanned} />
              <PlanRow
                icon={<IconRun />}
                title={plan.km ? plan.run : "No run"}
                right={plan.km ? `${plan.km} km` : undefined}
                dim={!plan.km}
                boss={plan.isLongRun || plan.isRace}
              />
              <PlanRow
                icon={<IconEat />}
                title={plan.dayType}
                sub={`${plan.macros.kcal.toLocaleString()} kcal · P ${plan.macros.protein} g · C ${plan.keto ? `≤${plan.carbCap}` : plan.macros.carbs} g · F ${plan.macros.fat} g`}
              />
            </div>
            <div className="mt-4 border-t border-white/[0.06] pt-3 font-mono text-[12px] leading-relaxed text-fog">
              <span className="text-mute">if → then </span>
              {plan.cue}
            </div>
            {(() => {
              const slots = planned.filter((x) => x.date === date);
              const connected = !!data.settings.calendar_script_url;
              if (!slots.length && !connected) return null;
              return (
                <div className="mt-2 flex flex-wrap items-center justify-between gap-2 font-mono text-[12px] text-fog">
                  <span>
                    <span className="text-mute">calendar </span>
                    {slots.length
                      ? slots.map((x, i) => (
                          <span key={x.kind}>
                            {i > 0 && <span className="text-mute"> · </span>}
                            <span className="font-bold text-white">{clock(x.start)}</span> {x.title.split(" — ")[0].split(" · ")[0]}
                          </span>
                        ))
                      : "nothing placed for this day"}
                  </span>
                  {connected && isToday && <ReplanButton label="re-plan" />}
                </div>
              );
            })()}
            {data.settings.bundle && (plan.km || plan.liftPlanned) && (
              <div className="mt-2 font-mono text-[12px] text-fog">
                <span className="text-mute">only now </span>
                {data.settings.bundle}
              </div>
            )}
            {plan.ramadan && (
              <div className="mt-2 font-mono text-[12px] text-fog">
                <span className="text-mute">ramadan </span>
                two meals + a shake · lift 1–1.5 h after iftar · salt + water before suhoor
              </div>
            )}
          </Card>

          <TodoList date={date} todos={result?.todos ?? []} readOnly={future} />
        </div>

        <div className="lg:col-start-2 lg:row-span-2 lg:row-start-1">
          <QuickLog key={date} initial={log} plan={plan} readOnly={future} />
        </div>

        <div className="space-y-4 lg:col-start-1 lg:row-start-2">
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

          {/* vision: why any of this — a fresh pin each app open, rotating every 6 h */}
          {vision.length ? (
            <VisionCard pins={vision.map(({ id, url, board, caption }) => ({ id, url, board, caption }))} />
          ) : (
            <Link href="/42k/vision" className="lit group relative block overflow-hidden rounded-2xl border border-white/[0.06] bg-panel/80">
              <span className="flex items-end gap-3 p-4">
                <Hood pose="stand" size={30} />
                <span className="pb-1.5">
                  <span className="label block">vision board</span>
                  <span className="font-mono text-xs text-fog">pin the physique, the runner, the ironman →</span>
                </span>
              </span>
            </Link>
          )}

          {/* goal gradient: what's closest */}
          {isToday && game.nextUp.length > 0 && (
            <Card>
              <CardTitle>closest</CardTitle>
              <ul className="space-y-3">
                {game.nextUp.map((n) => (
                  <li key={n.label}>
                    <div className="mb-1.5 flex justify-between text-sm">
                      <span className="font-semibold">{n.label}</span>
                      <span className="font-mono text-xs text-mute">{n.detail} to go</span>
                    </div>
                    <Bar value={n.progress} color="#8b9cff" height={4} />
                  </li>
                ))}
              </ul>
            </Card>
          )}

          {/* ghost: you vs you last week */}
          {ghost && (
            <Card>
              <CardTitle right={<span className="font-mono text-[11px] text-mute">same days, last week</span>}>you vs you</CardTitle>
              <div className="grid grid-cols-3 gap-2">
                {(
                  [
                    ["km", ghost.now.km, ghost.then.km],
                    ["lifts", ghost.now.lifts, ghost.then.lifts],
                    ["green days", ghost.now.green, ghost.then.green],
                  ] as const
                ).map(([label, now, then]) => (
                  <div key={label} className="rounded-xl border border-white/[0.05] p-3">
                    <div className="label !text-[10px]">{label}</div>
                    <div className="mt-1 text-2xl font-black tabular-nums">{now}</div>
                    <div className={`font-mono text-[11px] ${now > then ? "text-go" : now < then ? "text-bad" : "text-mute"}`}>
                      {now > then ? "▲" : now < then ? "▼" : "="} {then} last wk
                    </div>
                  </div>
                ))}
              </div>
            </Card>
          )}

          {/* xp breakdown */}
          {result && result.breakdown.length > 0 && (
            <Card>
              <CardTitle right={<span className="font-mono text-lg font-bold text-xp">+{result.points} xp</span>}>earned</CardTitle>
              <ul className="space-y-1.5 text-sm">
                {result.breakdown.map((b) => (
                  <li key={b.label} className="flex justify-between">
                    <span className="text-white/75">{b.label}</span>
                    <span className="font-mono tabular-nums text-xp">+{b.pts}</span>
                  </li>
                ))}
                {result.streakBonus > 0 && (
                  <li className="flex justify-between">
                    <span className="text-white/75">Streak bonus</span>
                    <span className="font-mono tabular-nums text-fire">+{result.streakBonus}</span>
                  </li>
                )}
                {result.drop > 0 && (
                  <li className="flex justify-between">
                    <span className="text-yellow-300">Lucky drop</span>
                    <span className="font-mono font-bold tabular-nums text-yellow-300">+{result.drop}</span>
                  </li>
                )}
                {result.card && (
                  <li className="pt-1">
                    <Link href="/42k/rewards#cards" className="font-mono text-xs text-white underline decoration-white/30 underline-offset-4">
                      new card unlocked → see it
                    </Link>
                  </li>
                )}
                {result.freeze && <li className="font-mono text-xs text-mute">streak freeze used on this day</li>}
              </ul>
            </Card>
          )}
        </div>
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
  icon: ReactNode;
  title: string;
  sub?: string;
  right?: string;
  dim?: boolean;
  boss?: boolean;
}) {
  return (
    <div className={`flex items-start gap-3 ${dim ? "opacity-45" : ""}`}>
      <span className="mt-0.5 text-gem">{icon}</span>
      <div className="min-w-0 flex-1">
        <div className="font-semibold leading-snug">
          {title}
          {boss && <span className="boss-glow ml-2 rounded border border-fire/50 px-1 py-px align-middle font-mono text-[9px] tracking-widest text-fire">BOSS</span>}
        </div>
        {sub && <div className="text-xs text-mute">{sub}</div>}
      </div>
      {right && <span className="shrink-0 rounded-lg border border-white/10 px-2 py-0.5 font-mono text-sm font-bold">{right}</span>}
    </div>
  );
}
