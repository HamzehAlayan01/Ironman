import Link from "next/link";
import { ownQuotes } from "@/lib/readData";
import { QuickLog } from "@/components/QuickLog";
import { Rings } from "@/components/Rings";
import { QuoteShuffle } from "@/components/QuoteShuffle";
import { QuoteSky } from "@/components/QuoteSky";
import { K42Word } from "@/components/K42Word";
import { LineCard } from "@/components/LineCard";
import { SitCard } from "@/components/SitCard";
import { sitStats } from "@/lib/sit";
import { JAZZ_DAYS, lineStats } from "@/lib/line";
import { SummonHood } from "@/components/HoodSays";
import { RaceMode } from "@/components/RaceMode";
import { TodoList } from "@/components/TodoList";
import { VisionCard } from "@/components/VisionCard";
import { Pill } from "@/components/ui";
import { PHASE_COLOR } from "@/lib/colors";
import { addDays, diffDays, fmtDay, isISODate, TZ } from "@/lib/dates";
import { GREEN_SCORE, STEP_GOAL } from "@/lib/game";
import { StreakFlame } from "@/components/Flame";
import { Hood } from "@/components/Hood";
import { getApp } from "@/lib/load";
import { getPhotos } from "@/lib/photos";
import { clock, getSchedule } from "@/lib/calendar";
import { ReplanButton } from "@/components/Replan";
import { KEY, planWith, TIMELINE } from "@/lib/plan";
import { weeklyReview } from "@/lib/review";
import { ReviewCard } from "@/components/ReviewCard";
import { quoteFor } from "@/lib/quotes";
import { quoteSkip } from "@/lib/quoteSkip";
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
    skip: isToday ? await quoteSkip(date) : 0,
  });

  const yesterdayMissed = date > KEY.start && !game.results[addDays(date, -1)]?.green;
  const lowEnergy = log.energy != null && log.energy <= 2;
  const showWhy = !!data.settings.why_text && (yesterdayMissed || lowEnergy);
  const ghost = isToday ? game.ghost : null;
  // late-day urgency: after 7 PM, say plainly what's left
  const hour = Number(new Intl.DateTimeFormat("en-GB", { timeZone: TZ, hour: "numeric", hour12: false }).format(new Date()));
  const late = isToday && !data.demo && hour >= 19;
  const need = !result?.habits.diet ? "diet decides the day" : `${Math.max(0, GREEN_SCORE - (result?.score ?? 0))} more for green`;

  // the giant word: the day's main thing
  const liftName = plan.lift.split(/ — | · | \(/)[0].replace(/ \+ farmer walks/i, "").toLowerCase();
  const word = plan.isRace ? "race day" : plan.isLongRun ? "long run" : plan.liftPlanned ? liftName : plan.km ? `${plan.km} km` : "rest";
  const liftRest = plan.lift.slice(plan.lift.split(/ — | · | \(/)[0].length).replace(/^\s*(—|·)\s*/, "").replace(/[()]/g, "");
  const under = [
    plan.liftPlanned && word === liftName ? liftRest || "as planned" : plan.liftPlanned ? `then ${liftName}` : null,
    plan.km && word !== `${plan.km} km` ? `${plan.run.split(" · fuel")[0].toLowerCase()}${plan.isLongRun ? ` · ${plan.km} km` : ` · ${plan.km} km`}` : plan.km ? plan.run.split(" · fuel")[0].toLowerCase() : null,
    !plan.liftPlanned && !plan.km ? "walk + mobility · no pressure" : null,
  ].filter(Boolean) as string[];
  const slots = planned.filter((x) => x.date === date);
  const connected = !!data.settings.calendar_script_url;
  const days = Math.max(0, diffDays(KEY.race, date));
  const current = TIMELINE.find((t) => date >= t.from && date <= t.to);
  const total = diffDays(KEY.race, KEY.start) + 1;
  const runnerMood = result?.green ? "high" : yesterdayMissed || late ? "low" : "ok";

  return (
    <>
      {/* the hero is the road itself */}
      <section className="k-hero k-bleed -mt-20 lg:-mt-24">
        <div className="k-pad absolute inset-x-0 top-[84px] flex items-start justify-between gap-4 lg:top-[96px]">
          <div className="min-w-0">
            <p className="k-cap !text-fog">
              {fmtDay(date).toLowerCase()} · w{plan.week} · <span style={{ color: PHASE_COLOR[plan.phase] }}>{plan.phase.toLowerCase()}</span>
            </p>
            {isToday ? (
              <>
                <p className="mt-3 text-[30px] font-extrabold leading-none tracking-[-0.04em] md:text-[44px]">
                  {days} {days === 1 ? "day" : "days"}
                </p>
                <p className="k-cap mt-2">to 42.2 · {fmtDay(KEY.race).toLowerCase()}</p>
              </>
            ) : (
              <p className="mt-3 text-[30px] font-extrabold leading-none tracking-[-0.04em] md:text-[44px]">
                {future ? "later." : "then."}{" "}
                <Link href="/42k" className="align-middle font-mono text-xs font-normal tracking-normal text-white underline decoration-white/30 underline-offset-4">
                  back to today
                </Link>
              </p>
            )}
            {data.settings.identity && (
              <p className="mt-4 max-w-[40ch] font-mono text-xs text-fog">
                <span className="text-mute">i am </span>
                {data.settings.identity.replace(/^i am /i, "")}
              </p>
            )}
          </div>
          <div className="flex shrink-0 flex-col items-end gap-4">
            <div className="flex gap-2">
              <Link href={`/42k?d=${addDays(date, -1)}`} aria-label="Previous day" className="grid h-10 w-10 place-items-center rounded-full border border-white/25 text-xl text-white/80 hover:bg-white/10">
                ‹
              </Link>
              <Link href={`/42k?d=${addDays(date, 1)}`} aria-label="Next day" className="grid h-10 w-10 place-items-center rounded-full border border-white/25 text-xl text-white/80 hover:bg-white/10">
                ›
              </Link>
            </div>
          </div>
        </div>
        <K42Word cap={0.28}>
          {word}
          <i>.</i>
        </K42Word>
        <div className="k-under k-pad">
          <span className="min-w-0 truncate">
            <b>{under[0] ?? ""}</b>
            {under.slice(1).map((u) => (
              <span key={u}> · {u}</span>
            ))}
          </span>
          {slots.length > 0 && (
            <span className="hidden shrink-0 lg:inline">
              calendar{" "}
              {slots.map((x, i) => (
                <span key={x.kind}>
                  {i > 0 && " · "}
                  <b>{clock(x.start)}</b> {x.title.split(" — ")[0].split(" · ")[0]}
                </span>
              ))}
            </span>
          )}
          <span className="hidden shrink-0 md:inline">
            now <b style={{ color: current?.color }}>{(current?.label ?? "").toLowerCase()}</b>
          </span>
        </div>
        {/* the runner jump-ropes on the phase line, where today is */}
        <div
          className="absolute bottom-[3px] z-[4] -translate-x-1/2"
          style={{ left: `clamp(24px, ${Math.min(1, Math.max(0, (diffDays(date, KEY.start) + 0.5) / total)) * 100}%, calc(100% - 24px))` }}
        >
          <SummonHood>
            <Hood pose="rope" mood={runnerMood} size={40} title="The runner — tap for today's line" />
          </SummonHood>
        </div>
        <div
          className="absolute bottom-0 z-[5] h-[9px] w-[2px] -translate-x-1/2 rounded-full bg-white shadow-[0_0_10px_rgba(255,255,255,0.8)]"
          style={{ left: `${Math.min(1, Math.max(0, (diffDays(date, KEY.start) + 0.5) / total)) * 100}%` }}
          aria-hidden
        />
        <div className="k-edge" aria-hidden>
          {TIMELINE.map((t) => {
            const w = (diffDays(t.to, t.from) + 1) / total;
            const state = t.to < date ? "past" : t === current ? "now" : "future";
            return (
              <span
                key={t.label}
                style={{
                  flex: w,
                  background: t.color,
                  opacity: state === "now" ? 1 : state === "past" ? 0.35 : 0.6,
                  boxShadow: state === "now" ? `0 0 16px ${t.color}` : undefined,
                }}
              />
            );
          })}
        </div>
      </section>

      <div className="k-body k-bleed k-pad pb-16">
        {isToday && date === KEY.race && (
          <div className="pt-10">
            <RaceMode paceS={data.settings.goal_pace_s} letterWritten={data.settings.letter_written} />
          </div>
        )}

        {late && (
          <div className={`border-b border-[#22272d] py-4 font-mono text-xs ${result?.green ? "text-go" : "pulse-soft text-warn"}`}>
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

        {showWhy && (
          <section className="k-sec">
            <p className="k-cap">remember why</p>
            <p className="mt-4 max-w-[30ch] text-[24px] font-extrabold leading-[1.1] tracking-[-0.03em] md:text-[36px]">{data.settings.why_text}</p>
            <p className="k-note mt-4">{yesterdayMissed ? "Yesterday slipped. Never miss twice." : "Low energy is allowed. Skipping isn't. Do the small version."}</p>
          </section>
        )}

        {/* the plan */}
        <section className="k-sec">
          <div className="k-head">
            <div>
              <p className="k-cap">{connected ? "from your calendar" : "the day as planned"}</p>
              <h2 className="k-h">
                the plan<i>.</i>
              </h2>
            </div>
            <div className="flex items-center gap-3">
              {connected && isToday && <ReplanButton label="re-plan" />}
              <Pill color={PHASE_COLOR[plan.phase] ?? "#9aa3ad"}>{plan.phase}</Pill>
            </div>
          </div>
          {(() => {
            const at = (kind: string) => slots.find((x) => x.kind === kind || x.title.toLowerCase().includes(kind));
            const liftSlot = slots.find((x) => /lift|gym|upper|legs|arms|push|pull/i.test(x.kind + " " + x.title));
            const runSlot = slots.find((x) => /run/i.test(x.kind + " " + x.title));
            const prepSlot = at("prep");
            const liftText = prepSlot ? plan.lift.replace(/ · meal prep/i, "") : plan.lift;
            const rows = [
              {
                key: "lift",
                at: liftSlot?.start ?? null,
                t: liftSlot ? clock(liftSlot.start) : plan.liftPlanned ? "today" : "—",
                w: plan.lift === "—" ? "No lift" : liftText,
                dim: !plan.liftPlanned,
                d: plan.liftPlanned ? "log your top sets" : "",
                boss: false,
              },
              {
                key: "run",
                at: runSlot?.start ?? null,
                t: runSlot ? clock(runSlot.start) : plan.km ? "today" : "—",
                w: plan.km ? plan.run.split(" · fuel")[0] : "No run",
                dim: !plan.km,
                d: plan.km ? `${plan.km} km${plan.run.includes(" · fuel: ") ? ` · fuel: ${plan.run.split(" · fuel: ")[1]}` : ""}` : "",
                boss: plan.isLongRun || plan.isRace,
              },
              ...(prepSlot ? [{ key: "prep", at: prepSlot.start, t: clock(prepSlot.start), w: "Meal prep", dim: false, d: "the week's boxes", boss: false }] : []),
            ].sort((x, y) => (x.dim !== y.dim ? (x.dim ? 1 : -1) : x.at == null ? 1 : y.at == null ? -1 : x.at < y.at ? -1 : 1));
            return (
              <>
                {rows.map((r) => (
                  <div key={r.key} className="k-plan">
                    <span className="t">{r.t}</span>
                    <span className={`w ${r.dim ? "text-[#4b535c]" : ""}`}>
                      {r.w}
                      {r.boss && <span className="boss-glow ml-3 rounded border border-fire/50 px-1.5 py-0.5 align-middle font-mono text-[10px] tracking-widest text-fire">BOSS</span>}
                    </span>
                    <span className="d">{r.d}</span>
                  </div>
                ))}
                <div className="k-plan">
                  <span className="t">all day</span>
                  <span className="w">{plan.dayType}</span>
                  <span className="d">
                    {plan.macros.kcal.toLocaleString()} kcal · p {plan.macros.protein} · c {plan.keto ? `≤ ${plan.carbCap}` : plan.macros.carbs} · f {plan.macros.fat}
                  </span>
                </div>
              </>
            );
          })()}
          {data.settings.bundle && (plan.km || plan.liftPlanned) && (
            <p className="k-note mt-4 !text-fog">
              <span className="text-mute">only now </span>
              {data.settings.bundle}
            </p>
          )}
          {plan.ramadan && (
            <p className="k-note mt-2 !text-fog">
              <span className="text-mute">ramadan </span>
              two meals + a shake · lift 1–1.5 h after iftar · salt + water before suhoor
            </p>
          )}
        </section>

        {/* vision */}
        <section className="k-sec">
          {vision.length ? (
            <VisionCard pins={vision.map(({ id, url, board, caption }) => ({ id, url, board, caption }))} />
          ) : (
            <Link href="/42k/vision" className="k-head group flex items-end gap-4">
              <span className="flex items-end gap-3">
                <Hood pose="stand" size={34} />
                <span>
                  <span className="k-cap block">vision board</span>
                  <span className="font-mono text-sm text-fog group-hover:text-white">pin the physique, the runner, the ironman →</span>
                </span>
              </span>
            </Link>
          )}
        </section>
        {/* to do + closest */}
        <div className="grid gap-x-[clamp(32px,5vw,90px)] lg:grid-cols-2">
          {(result?.todos ?? []).length > 0 && <TodoList date={date} todos={result?.todos ?? []} readOnly={future} bare />}
          {isToday && game.nextUp.length > 0 && (
            <section className="k-sec">
              <div className="k-head">
                <div>
                  <p className="k-cap">the next things you&apos;ll earn</p>
                  <h2 className="k-h">
                    closest<i>.</i>
                  </h2>
                </div>
              </div>
              {game.nextUp.map((n) => (
                <div key={n.label} className="k-row py-4">
                  <div className="flex items-baseline justify-between gap-3">
                    <span className="text-base font-bold tracking-[-0.02em] md:text-lg">{n.label}</span>
                    <span className="k-note">{n.detail} to go</span>
                  </div>
                  <span className="k-rule mt-3 block">
                    <i style={{ width: `${n.progress * 100}%`, background: "#8b9cff", boxShadow: "0 0 12px #8b9cff" }} />
                  </span>
                </div>
              ))}
            </section>
          )}
        </div>

        <QuickLog
          key={date}
          initial={log}
          plan={plan}
          readOnly={future}
          extra={
            isToday ? (
              <div className="k-pair">
                <SitCard compact s={sitStats(data.settings.sits, data.today)} today={data.today} yesterday={addDays(data.today, -1)} yesterdayMin={data.settings.sits[addDays(data.today, -1)] ?? 0} />
                <LineCard compact s={lineStats(data.settings.slips, data.today)} today={data.today} yesterday={addDays(data.today, -1)} goal={JAZZ_DAYS} />
              </div>
            ) : undefined
          }
        />

        {review && (reviewOpen || review.answered) && <ReviewCard r={review} open={reviewOpen} bare />}

        {/* the quote, full width on 90s night */}
        <figure className="night-quote k-night k-unpad mt-[clamp(64px,8vw,120px)] !rounded-none !border-x-0">
          <QuoteSky where="both" />
          <blockquote
            dir={/[؀-ۿ]/.test(quote.text) ? "rtl" : "ltr"}
            className={`relative font-bold tracking-tight text-[#eceef8] ${/[؀-ۿ]/.test(quote.text) ? "font-arabic" : "font-mono"} ${quote.text.length < 40 ? "uppercase" : ""}`}
          >
            {quote.text}
          </blockquote>
          <figcaption className="relative mt-6 flex flex-col items-center gap-4 font-mono text-xs tracking-[0.16em] text-[#9aa6d8]">
            {quote.by && <span>— {quote.by}</span>}
            {isToday && <QuoteShuffle date={date} />}
          </figcaption>
        </figure>

        {/* you vs you + rings */}
        <section className="k-sec">
          <div className="k-head">
            <div>
              <p className="k-cap">{ghost ? "same days, last week" : "today in three rings"}</p>
              <h2 className="k-h">
                {ghost ? "you vs you" : "rings"}
                <i>.</i>
              </h2>
            </div>
          </div>
          <div className="k-grid grid-cols-3 lg:grid-cols-[1fr_1fr_1fr_1.3fr]">
            {ghost &&
              (
                [
                  ["km", ghost.now.km, ghost.then.km],
                  ["lifts", ghost.now.lifts, ghost.then.lifts],
                  ["green days", ghost.now.green, ghost.then.green],
                ] as const
              ).map(([label, now, then]) => (
                <div key={label}>
                  <p className="k-cap">{label}</p>
                  <p className="k-big mt-3">{now}</p>
                  <p className={`k-note mt-3 ${now > then ? "!text-go" : now < then ? "!text-bad" : ""}`}>
                    {now > then ? "▲" : now < then ? "▼" : "="} {then} last wk
                  </p>
                </div>
              ))}
            <div className={`col-span-3 border-t border-[#16191d] !pl-0 lg:col-span-1 lg:border-t-0 ${ghost ? "lg:!pl-5" : ""}`}>
              <Rings
                rings={[
                  { label: "Move", value: move, color: "#ef4565", detail: `${(log.steps ?? 0).toLocaleString()} / ${STEP_GOAL.toLocaleString()} steps` },
                  { label: "Fuel", value: fuel, color: "#3ddc84", detail: "Protein, calories, window" },
                  { label: "Train", value: train, color: "#5fb4ff", detail: trainLabel },
                ]}
              />
            </div>
          </div>
        </section>

        {/* xp earned */}
        {result && result.breakdown.length > 0 && (
          <section className="k-sec">
            <div className="k-head">
              <div>
                <p className="k-cap">{result.freeze ? "streak freeze used on this day" : "what today paid"}</p>
                <h2 className="k-h">
                  earned<i>.</i>
                </h2>
              </div>
              <span className="k-big !text-[clamp(32px,3.4vw,52px)] text-xp">+{result.points}</span>
            </div>
            <div className="grid gap-x-10 md:grid-cols-2 lg:grid-cols-3">
              {result.breakdown.map((b) => (
                <div key={b.label} className="k-row flex justify-between py-3 text-[15px]">
                  <span className="text-white/75">{b.label}</span>
                  <span className="font-mono tabular-nums text-xp">+{b.pts}</span>
                </div>
              ))}
              {result.streakBonus > 0 && (
                <div className="k-row flex justify-between py-3 text-[15px]">
                  <span className="text-white/75">Streak bonus</span>
                  <span className="font-mono tabular-nums text-fire">+{result.streakBonus}</span>
                </div>
              )}
              {result.drop > 0 && (
                <div className="k-row flex justify-between py-3 text-[15px]">
                  <span className="text-yellow-300">Lucky drop</span>
                  <span className="font-mono font-bold tabular-nums text-yellow-300">+{result.drop}</span>
                </div>
              )}
            </div>
            {result.card && (
              <Link href="/42k/rewards#cards" className="k-link mt-5 inline-block">
                new card unlocked → see it
              </Link>
            )}
          </section>
        )}

      </div>
    </>
  );
}

