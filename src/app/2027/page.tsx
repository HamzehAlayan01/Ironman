import Link from "next/link";
import { AddGoal, AddQuest, Counter, LoadBjj, LoadMyList, QuestSteps, ReadyQuest } from "@/components/Y27Forms";
import { AreaBars, day, MonthBars, PACE_TONE, PaceChart, ReviewLine, YearMap, YSec } from "@/components/Y27Charts";
import { addDays, diffDays } from "@/lib/dates";
import { areaOf, BJJ_PLAN, BJJ_TITLE, hasQuest, isQuarterWeek, MY_LIST, PACE_WORD, QUARTER_REVIEWS, QUEST_WORD, QUESTS, weekOf, YEAR_END, YEAR_START } from "@/lib/y27";
import { getY27, type GoalView, type QuestView } from "@/lib/y27Data";

/** The 2027 room, redone 31 Dec at his ask: "a cleaner bird view of the year, not just bordered cards for each goal,
 *  more graphs, prioritized goals, full width". Unboxed sections on the night sky, split by hairlines. */
export default async function YearPage() {
  const v = await getY27();
  const { year, active, count, next, data } = v;
  const today = data.today;
  const empty = !v.goals.length;
  const reviewed = !!v.thisReview;
  const started = year.phase !== "before";
  const first = active.filter((g) => g.rank === 1);
  const ideas = QUESTS.filter((q) => !hasQuest(q, v.all));

  const sentence = !started
    ? `${active.length} goals waiting for the first page. Nothing is behind yet.`
    : [
        count.ahead ? `${count.ahead} ahead` : null,
        count.on ? `${count.on} on pace` : null,
        count.nudge ? `${count.nudge} ${count.nudge === 1 ? "needs" : "need"} a nudge` : null,
        count.done ? `${count.done} done` : null,
      ]
        .filter(Boolean)
        .join(" · ") || "Score your goals in the Saturday review to see where they stand.";

  // The 53 Saturday weeks that touch 2027, for the review ribbon.
  const reviewedWeeks = new Set(v.reviews.map((r) => r.week));
  const weeks: string[] = [];
  for (let w = weekOf(YEAR_START); w <= YEAR_END; w = addDays(w, 7)) weeks.push(w);
  const thisWeek = weekOf(today);

  const reviewPoints = [...v.reviews]
    .reverse()
    .map((r) => {
      const s = Object.values(r.scores).filter((x) => Number.isFinite(x));
      return { week: r.week, n: s.length, avg: s.length ? s.reduce((a, b) => a + b, 0) / s.length : 0 };
    })
    .filter((p) => p.n);

  return (
    <>
      {/* ---------------------------------------------------------------- the year in one glance */}
      <section className="yy-hero">
        <div className="yy-hero-top">
          <div>
            <p className="yy-cap">{started ? "the year so far" : "before the first page"}</p>
            <p className="y-title yy-num">
              {started ? (
                <>
                  day {year.day}
                  <span className="text-haze"> / 365</span>
                </>
              ) : (
                <>
                  {year.left} <span className="text-haze">{year.left === 1 ? "day" : "days"} to go</span>
                </>
              )}
            </p>
            <p className="y-title mt-3 max-w-[30ch] text-[clamp(22px,2.2vw,32px)] leading-tight text-ivory/90">{sentence}</p>
          </div>
          <dl className="yy-stats">
            <Stat k="in the sky" v={active.length} sub={`${first.length} first`} />
            <Stat k="on pace or ahead" v={count.on + count.ahead} sub={count.nudge ? `${count.nudge} need a nudge` : "none behind"} tone={count.nudge ? undefined : "gilt"} />
            <Stat k="milestones" v={`${count.milestones}/${count.milestonesAll}`} sub={next[0] ? `next: ${next[0].due ? day(next[0].due) : "anytime"}` : "none open"} />
            <Stat k="reviews" v={v.reviews.length} sub={reviewed ? "this week ✓" : "this week open"} tone={reviewed ? "gilt" : undefined} />
          </dl>
        </div>

        {/* the 53 weeks: reviewed ones gilt, the quarter reviews ringed, this week in ember */}
        <div className="yy-weeks" aria-label="The weeks of 2027 — reviewed weeks are lit">
          {weeks.map((w) => {
            const q = QUARTER_REVIEWS.includes(w) || isQuarterWeek(w);
            const cls = [
              "yy-wk",
              reviewedWeeks.has(w) ? "done" : w < thisWeek ? "past" : "",
              w === thisWeek ? "now" : "",
              q ? "q" : "",
            ].join(" ");
            return <span key={w} className={cls} title={`week of ${day(w)}${q ? " · quarter review" : ""}${reviewedWeeks.has(w) ? " · reviewed" : ""}`} />;
          })}
        </div>
        <div className="yy-weeklabels" aria-hidden>
          {["jan", "apr", "jul", "oct", "dec"].map((m) => (
            <span key={m}>{m}</span>
          ))}
        </div>
      </section>

      {empty ? (
        <YSec cap="an empty sky" title="start here">
          <p className="y-title max-w-2xl text-4xl text-ivory">Every goal becomes a line across the year. Start with the list you wrote, then cut it down to what matters.</p>
          <p className="mt-4 max-w-2xl text-sm text-haze">
            Loads the {MY_LIST.length} goals from 22 Dec with suggested milestones. Money goals link to their jars by name, the marathon and the physique read from 42k, reading from the read room. Change or delete anything after.
          </p>
          <div className="mt-5">
            <LoadMyList />
          </div>
        </YSec>
      ) : (
        <>
          {/* ---------------------------------------------------------------- first */}
          {first.length > 0 && (
            <YSec cap="priority i · the year is judged on these" title="first" side={<span className="yy-cap hidden md:block">change a goal&apos;s priority on its page</span>}>
              <div className="yy-first">
                {first.map((g) => (
                  <FirstGoal key={g.id} g={g} today={today} started={started} />
                ))}
              </div>
            </YSec>
          )}

          {/* ---------------------------------------------------------------- the year map */}
          <YSec
            cap="every goal, january to december"
            title="the year"
            side={
              <span className="yy-legend">
                <span>
                  <i className="yy-lg-fill" /> done so far
                </span>
                <span>
                  <i className="yy-lg-tick" /> where it should be
                </span>
                <span>
                  <i className="yy-lg-ms" /> milestone
                </span>
                <span>
                  <i className="yy-lg-now" /> today
                </span>
              </span>
            }
          >
            <YearMap goals={active} todayFrac={year.frac} started={started} />
          </YSec>

          {/* ---------------------------------------------------------------- the shape of it */}
          <YSec cap="the shape of it" title="graphs">
            <div className="yy-charts">
              <div className="yy-chart">
                <p className="yy-cap">pace · done vs time used</p>
                <PaceChart goals={active} />
              </div>
              <div className="yy-chart">
                <p className="yy-cap mb-4">by area</p>
                <AreaBars goals={active} />
              </div>
              <div className="yy-chart">
                <p className="yy-cap">milestones by month</p>
                <MonthBars goals={v.goals} todayMonth={started && year.phase === "in" ? Number(today.slice(5, 7)) - 1 : -1} />
                <p className="font-mono text-[10.5px] text-haze">
                  <span className="text-gilt">■</span> ticked · <span className="text-ivory/40">■</span> still open
                </p>
              </div>
              <div className="yy-chart">
                <p className="yy-cap">saturday scores · average, 1–10</p>
                <ReviewLine points={reviewPoints} />
              </div>
            </div>
          </YSec>

          {/* ---------------------------------------------------------------- next + review */}
          <div className="yy-two">
            <YSec cap="what's coming" title="next stops">
              {next.length ? (
                <ul className="divide-y divide-gilt/[0.08]">
                  {next.map((m) => {
                    const g = v.goals.find((x) => x.id === m.goal_id);
                    const hue = g ? areaOf(g.area).hue : undefined;
                    return (
                      <li key={m.id}>
                        <Link href={`/2027/g/${m.goal_id}`} className="group flex items-baseline justify-between gap-4 py-3">
                          <span className="flex min-w-0 items-baseline gap-2.5">
                            <span className="h-1.5 w-1.5 shrink-0 translate-y-[-2px] rotate-45" style={{ background: hue }} />
                            <span className="min-w-0">
                              <span className="block truncate text-[15px] text-ivory transition group-hover:text-gilt">{m.title}</span>
                              <span className="block truncate font-mono text-[11px] text-haze">{g?.title}</span>
                            </span>
                          </span>
                          <span className={`shrink-0 font-mono text-[11.5px] ${m.overdue ? "text-dawn" : "text-haze"}`}>
                            {m.due ? (m.overdue ? `was ${day(m.due)}` : m.days === 0 ? "today" : `${day(m.due)} · ${m.days} d`) : "anytime"}
                          </span>
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              ) : (
                <p className="font-mono text-xs text-haze">No open milestones. Add the next stop on a goal.</p>
              )}
            </YSec>

            <YSec cap={isQuarterWeek(v.week) ? "quarter review" : "this week's review"} title="saturday">
              <Link href="/2027/review" className="group block">
                <p className="y-title text-[clamp(26px,2.4vw,38px)] leading-tight text-ivory transition group-hover:text-gilt">
                  {reviewed && v.thisReview!.answers.win ? `“${v.thisReview!.answers.win}”` : reviewed ? "Reviewed. Have a good week." : "Twenty minutes: what worked, what slipped, one win for next week."}
                </p>
                <span className="mt-4 inline-block font-mono text-[11.5px] text-haze transition group-hover:text-ivory">{reviewed ? "open the review →" : "four questions →"}</span>
              </Link>
              {(v.done.length > 0 || v.dropped.length > 0) && (
                <div className="mt-8">
                  <p className="yy-cap">lit for good · and let go</p>
                  <ul className="mt-3 flex flex-wrap gap-2">
                    {[...v.done, ...v.dropped].map((g) => (
                      <li key={g.id}>
                        <Link href={`/2027/g/${g.id}`} className={`inline-block rounded-full border px-3 py-1.5 text-sm transition hover:border-gilt/60 ${g.status === "done" ? "border-gilt/40 text-gilt" : "border-haze/20 text-haze line-through"}`}>
                          {g.title}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </YSec>
          </div>
        </>
      )}

      {/* ---------------------------------------------------------------- side quests */}
      <YSec
        cap="for the fun of it · no pace, no score"
        title="side quests"
        side={
          <span className="yy-cap hidden md:block">
            {count.quests ? `${count.quests} open` : "none yet"}
            {count.questsDone ? ` · ${count.questsDone} done` : ""}
          </span>
        }
      >
        {v.quests.length > 0 && (
          <div className="yy-quests">
            {v.quests.map((q) => (
              <QuestTile key={q.id} q={q} today={today} />
            ))}
          </div>
        )}
        <div className={`grid gap-10 lg:grid-cols-[1fr_1.3fr] ${v.quests.length ? "mt-10 border-t border-gilt/10 pt-8" : ""}`}>
          <div>
            <p className="yy-cap mb-3">a new one</p>
            <AddQuest />
          </div>
          {ideas.length > 0 && (
            <details className="yy-ideas" open={!v.quests.length}>
              <summary className="yy-cap cursor-pointer list-none">
                ideas · {ideas.length} ready-made, with their steps <span className="text-gilt">↓</span>
              </summary>
              <ul className="mt-3 divide-y divide-gilt/[0.08]">
                {ideas.map((q) => (
                  <li key={q.key} className="flex items-start justify-between gap-4 py-3">
                    <span className="min-w-0">
                      <span className="flex items-center gap-2 text-[15px] text-ivory">
                        <span className="h-1.5 w-1.5 shrink-0 rotate-45" style={{ background: areaOf(q.area).hue }} />
                        {q.title}
                      </span>
                      <span className="mt-0.5 block text-[13px] leading-snug text-haze">{q.pitch}</span>
                      <span className="mt-1 block font-mono text-[10.5px] text-haze/70">
                        {q.milestones?.length ? `${q.milestones.length} steps` : `a counter: ${q.target} ${q.unit}`}
                        {q.due ? ` · by ${day(q.due)}` : ""}
                      </span>
                    </span>
                    <ReadyQuest id={q.key} />
                  </li>
                ))}
              </ul>
            </details>
          )}
        </div>
      </YSec>

      {!empty && !v.goals.some((g) => BJJ_TITLE.test(g.title) && g.target === BJJ_PLAN.target) && (
        <section className="yy-sec">
          <p className="yy-cap">ready-made</p>
          <p className="y-title mt-2 text-[clamp(22px,2vw,30px)] text-ivory">The jiu-jitsu year: {BJJ_PLAN.target} classes and a skill checklist.</p>
          <p className="mt-1 max-w-2xl text-sm text-haze">One class a week to June, two a week after. Counts on the goal; escapes, a sweep, a pass, two submissions and a takedown as milestones. No belts, no competitions.</p>
          <div className="mt-4">
            <LoadBjj />
          </div>
        </section>
      )}

      <section className="yy-sec">
        <AddGoal jars={v.jars} />
      </section>
    </>
  );
}

function Stat({ k, v, sub, tone }: { k: string; v: number | string; sub: string; tone?: "gilt" }) {
  return (
    <div className="yy-stat">
      <dt className="yy-cap">{k}</dt>
      <dd className={`y-title yy-statv ${tone === "gilt" ? "text-gilt" : "text-ivory"}`}>{v}</dd>
      <dd className="truncate font-mono text-[11px] text-haze">{sub}</dd>
    </div>
  );
}

/** A priority-one goal, big: how far, where it should be, the next stop, the time left. */
function FirstGoal({ g, today, started }: { g: GoalView; today: string; started: boolean }) {
  const a = areaOf(g.area);
  const left = g.due ? diffDays(g.due, today) : null;
  const nextMs = g.ms.filter((m) => !m.done_on).sort((x, y) => (x.due ?? "9999").localeCompare(y.due ?? "9999"))[0];
  const doneMs = g.ms.filter((m) => m.done_on).length;
  const line = g.reading
    ? g.reading.label
    : g.target
      ? `${g.value} / ${g.target} ${g.unit ?? ""}`
      : g.ms.length
        ? `${doneMs} / ${g.ms.length} milestones`
        : g.score != null
          ? `last score ${g.score}/10`
          : "scored on saturdays";
  return (
    <Link href={`/2027/g/${g.id}`} className="yy-fg group">
      <span className="flex items-center justify-between gap-3">
        <span className="flex items-center gap-2 font-mono text-[10.5px] uppercase tracking-[0.2em] text-haze">
          <span className="h-1.5 w-1.5 rounded-full" style={{ background: a.hue, boxShadow: `0 0 8px ${a.hue}` }} />
          {a.label}
        </span>
        <span className="font-mono text-[11px]" style={{ color: PACE_TONE[g.pace] }}>
          {PACE_WORD[g.pace]}
        </span>
      </span>
      <span className="y-title mt-4 block text-[clamp(28px,2.4vw,40px)] leading-[1] text-ivory transition group-hover:text-gilt">{g.title}</span>
      <span className="mt-6 flex items-end justify-between gap-3">
        <span className="y-title text-[clamp(48px,4.6vw,72px)] leading-[0.8] text-ivory">
          {g.p != null ? Math.round(g.p * 100) : "—"}
          {g.p != null && <span className="text-[0.45em] text-haze">%</span>}
        </span>
        <span className="text-right font-mono text-[11px] leading-relaxed text-haze">
          {g.due ? (left! < 0 ? `was ${day(g.due)}` : `${left} days · ${day(g.due)}`) : "all year"}
          <br />
          {started && g.p != null ? `should be ~${Math.round(g.e * 100)}%` : line}
        </span>
      </span>
      <span className="relative mt-3 block h-[3px] rounded-full bg-ivory/[0.08]">
        {g.p != null && <span className="absolute inset-y-0 left-0 rounded-full" style={{ width: `${Math.max(1.5, g.p * 100)}%`, background: a.hue, boxShadow: `0 0 12px ${a.hue}` }} />}
        {started && g.e > 0 && <span className="absolute -top-1.5 h-[15px] w-px bg-ivory/70" style={{ left: `${Math.min(100, g.e * 100)}%` }} />}
      </span>
      <span className="mt-4 block truncate font-mono text-[11px] text-haze">
        {nextMs ? (
          <>
            next: <span className="text-ivory/80">{nextMs.title}</span>
            {nextMs.due ? ` · ${day(nextMs.due)}` : ""}
          </>
        ) : (
          line
        )}
      </span>
    </Link>
  );
}

/** A side quest: where it stands, the next steps to tick, a counter if it counts. No pace, no "should be". */
function QuestTile({ q, today }: { q: QuestView; today: string }) {
  const a = areaOf(q.area);
  const done = q.ms.filter((m) => m.done_on).length;
  const closed = q.stage === "done" || q.stage === "dropped";
  return (
    <div className={`yy-q ${closed ? "closed" : ""}`}>
      <span className="flex items-center justify-between gap-3">
        <span className="flex items-center gap-2 font-mono text-[10.5px] uppercase tracking-[0.2em] text-haze">
          <span className="h-1.5 w-1.5 rotate-45" style={{ background: a.hue, boxShadow: `0 0 8px ${a.hue}` }} />
          {a.label}
        </span>
        <span className={`font-mono text-[11px] ${q.stage === "on" ? "text-gilt" : q.stage === "done" ? "text-gilt" : "text-haze"}`}>{QUEST_WORD[q.stage]}</span>
      </span>
      <Link href={`/2027/g/${q.id}`} className={`y-title mt-3 block text-[clamp(24px,2vw,32px)] leading-[1.02] transition hover:text-gilt ${q.stage === "dropped" ? "text-haze line-through" : "text-ivory"}`}>
        {q.title}
      </Link>
      {q.why && !closed && <p className="mt-2 text-[13px] italic leading-snug text-ivory/60">{q.why}</p>}
      {q.ms.length > 0 && (
        <span className="mt-4 flex items-center gap-[3px]" aria-label={`${done} of ${q.ms.length} steps`}>
          {q.ms.map((m) => (
            <span key={m.id} className={`h-[3px] flex-1 rounded-full ${m.done_on ? "" : "bg-ivory/[0.09]"}`} style={m.done_on ? { background: a.hue } : undefined} />
          ))}
          <span className="ml-2 font-mono text-[10.5px] text-haze">
            {done}/{q.ms.length}
          </span>
        </span>
      )}
      {!closed && q.target != null && !q.source && (
        <div className="mt-4">
          <Counter id={q.id} value={q.value} target={q.target} unit={q.unit} />
        </div>
      )}
      {!closed && <QuestSteps ms={q.ms} today={today} />}
      {!closed && !q.ms.length && q.target == null && (
        <Link href={`/2027/g/${q.id}`} className="mt-4 inline-block font-mono text-[11px] text-haze transition hover:text-ivory">
          add its first step →
        </Link>
      )}
      {q.done_on && q.stage === "done" && <p className="mt-2 font-mono text-[11px] text-haze">done {day(q.done_on)}</p>}
    </div>
  );
}
