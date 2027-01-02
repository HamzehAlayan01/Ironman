import Link from "next/link";
import type { ReactNode } from "react";
import { LessonReview } from "@/components/BookNotebook";
import { WeekReview } from "@/components/LifeWeek";
import { WeekStrip } from "@/components/LifePhotos";
import { SplitForm, TransferDone } from "@/components/MoneyForms";
import { ReviewCard } from "@/components/ReviewCard";
import { RoomSwitch } from "@/components/RoomSwitch";
import { ReviewForm } from "@/components/Y27Forms";
import { addDays, dow, fmtShort, TZ, type ISODate } from "@/lib/dates";
import { daysOnly, resurfaceOne, shownPeople } from "@/lib/life";
import { getLife, getLifePhotos } from "@/lib/lifeData";
import { getApp } from "@/lib/load";
import { extraSplit, jd } from "@/lib/money";
import { getMoney } from "@/lib/moneyData";
import { getRead } from "@/lib/readData";
import { PACE_LINE } from "@/lib/readPlan";
import { weeklyReview } from "@/lib/review";
import { EMPTY_ANSWERS, isQuarterWeek } from "@/lib/y27";
import { getY27 } from "@/lib/y27Data";

export const dynamic = "force-dynamic";
export const metadata = { title: "saturday" };

const day = (d: string) => new Date(`${d}T12:00:00Z`).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" }).toLowerCase();

/** The Sat → Fri week that just ended (on Saturday: the one ending yesterday). */
function endedWeek(today: ISODate) {
  const start = addDays(today, -((dow(today) + 1) % 7) - 7);
  return { start, end: addDays(start, 6), days: [...Array(7)].map((_, k) => addDays(start, k)) };
}

/**
 * Saturday (his ask, 30 Dec: "one Saturday ritual instead of four"): the week in ten minutes, one room after another —
 * body (42k's check-in) → money (bank the leftover, payday) → read (the week + lessons) → life (the one from the week)
 * → 2027 (the four questions). Every step is the room's own piece, in the room's own colours; nothing new is stored
 * here. Open any day; Saturday is when it glows on home and in the room switcher.
 */
export default async function Saturday() {
  const [{ data, game }, money, read, life, y27] = await Promise.all([getApp(), getMoney(), getRead(), getLife(), getY27()]);
  const today = data.today;
  const sat = dow(today) === 6;
  const wk = endedWeek(today);

  // body
  const review = weeklyReview(today, data.logs, (x) => game.results[x], data.settings.reviews, data.settings.goal_weight);
  const bodyDays = wk.days.map((d) => game.results[d]);
  const green = bodyDays.filter((r) => r?.green).length;
  const km = wk.days.reduce((a, d) => a + (data.logs.find((l) => l.date === d)?.run_km ?? 0), 0);

  // money
  const { goals, emergency, transfer, cycle, week } = money;
  const open = goals.filter((j) => j.status !== "done");
  const ranked = [...open.filter((j) => j.priority), ...open.filter((j) => !j.priority)];
  const jarOptions = (suggest: Map<string, number>) => [
    ...ranked.map((j) => ({ id: j.id, name: j.name, suggest: suggest.get(j.id) ?? 0, hint: `${j.priority ? "priority · " : ""}${j.due ? `by ${fmtShort(j.due)} · ` : ""}${jd(j.remaining)} to go` })),
    ...emergency.map((e) => ({ id: e.id, name: e.name, suggest: suggest.get(e.id) ?? 0, hint: `${jd(e.balance)} / ${jd(e.target)}` })),
  ];
  const extra = (amount: number) => new Map(extraSplit(amount, goals).map((x) => [x.jar.id, x.amount] as [string, number]));
  const showLeftover = week.last.counts && !week.last.rolled && week.last.left > 0 && open.length + emergency.length > 0;
  const onTrack = open.filter((j) => j.status !== "short").length;

  // life
  const lifeWeek = daysOnly(life.entries).filter((e) => e.date >= wk.start && e.date <= wk.end);
  const lifePics = await getLifePhotos(wk.start, wk.end).catch(() => ({ photos: [], missing: true }));
  const lifeSaved = life.weeks.find((w) => w.week === wk.start);
  const back = resurfaceOne(life.entries.filter((e) => e.date < wk.start), today);
  const backEntry = back ? life.entries.find((e) => e.id === back.id) : null;

  // read
  const readDays = read.rhythm.week.filter((d) => d.read).length;
  const finished = read.data.books.filter((b) => b.status === "done" && b.finished && b.finished >= wk.start && b.finished <= wk.end);

  // 2027
  const warn = y27.active.filter((g) => g.avoid).sort((a, b) => Number(b.pace === "nudge") - Number(a.pace === "nudge")).slice(0, 2);

  const steps: { id: string; name: string; color: string; done: boolean }[] = [
    { id: "body", name: "body", color: "#3ddc84", done: !!review?.answered },
    { id: "money", name: "money", color: "#d9773d", done: !showLeftover && !transfer.pending && cycle.arrivals.length === 0 },
    { id: "read", name: "read", color: "#3f8a64", done: read.lessons.length === 0 },
    { id: "life", name: "life", color: "#c9553f", done: !!(lifeSaved?.pick || lifeSaved?.note) },
    { id: "2027", name: "2027", color: "#d8b46a", done: !!y27.thisReview },
  ];
  const doneCount = steps.filter((s) => s.done).length;
  const when = new Intl.DateTimeFormat("en-GB", { timeZone: TZ, weekday: "long", day: "numeric", month: "long" }).format(new Date(`${today}T12:00:00Z`)).toLowerCase();

  return (
    <div className="sat-room relative min-h-dvh text-white">
      <div aria-hidden className="sat-sky fixed inset-0" />
      <div className="grain" aria-hidden />
      <div className="relative z-10 mx-auto w-full max-w-3xl px-4 pb-20 pt-6 md:px-6 md:pt-10">
        {data.demo && <p className="mb-3 font-mono text-[11px] text-white/50">demo mode — sample data, nothing is saved</p>}
        <RoomSwitch className="font-mono text-[11px] text-white/50" />
        <h1 className="reveal display mt-2 text-6xl text-white md:text-7xl">
          saturday<span className="text-[#ffb36b]">.</span>
        </h1>
        <p className="mt-2 font-mono text-xs text-white/55">
          {when} · the week of {day(wk.start)} – {day(wk.end)} · ten minutes, five rooms
          {!sat ? " · it's not Saturday, but it works any day" : ""}
        </p>

        {/* the five steps, ticked as they're done */}
        <nav className="sticky top-0 z-20 -mx-4 mt-5 border-b border-white/5 bg-[#0b0c14]/80 px-4 py-2.5 backdrop-blur-md md:mx-0 md:rounded-2xl md:border">
          <div className="flex items-center gap-1.5 overflow-x-auto">
            {steps.map((s, i) => (
              <a key={s.id} href={`#${s.id}`} className={`flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1.5 font-mono text-xs transition ${s.done ? "border-white/10 text-white/45" : "border-white/20 text-white"}`}>
                <span className="grid size-4 place-items-center rounded-full text-[9px] font-bold text-black" style={{ background: s.color, opacity: s.done ? 0.55 : 1 }}>
                  {s.done ? "✓" : i + 1}
                </span>
                {s.name}
              </a>
            ))}
            <span className="ml-auto shrink-0 pl-2 font-mono text-[11px] text-white/45">{doneCount}/5</span>
          </div>
          <div className="mt-2 h-1 overflow-hidden rounded-full bg-white/5">
            <div className="h-full rounded-full bg-gradient-to-r from-[#ffb36b] via-[#ff8ab3] to-[#ad94ff] transition-all duration-700" style={{ width: `${(doneCount / 5) * 100}%` }} />
          </div>
        </nav>

        <div className="mt-6 space-y-6">
          {/* 1 · body */}
          <Step id="body" n={1} name="body" color="#3ddc84" title="How the body week went" done={steps[0].done} href="/42k" bg="bg-[linear-gradient(180deg,#0b1015,#05070a)]">
            <p className="mb-3 font-mono text-[11px] text-white/55">
              {green}/7 green days · {km ? `${Math.round(km * 10) / 10} km run` : "no runs logged"} · {game.streak} day streak
            </p>
            {review ? (
              <ReviewCard r={review} open={!review.answered} />
            ) : (
              <p className="text-sm text-white/70">The check-in opens on Saturday.</p>
            )}
          </Step>

          {/* 2 · money */}
          <Step id="money" n={2} name="money" color="#d9773d" title="Bank what's left, give every dinar a job" done={steps[1].done} href="/money" bg="autumn">
            <p className="mb-3 font-mono text-[11px] text-cream/60">
              this week {jd(week.spent)} of {jd(money.data.settings.weekly)} JD · {onTrack} of {open.length} jars on track · payday{" "}
              {cycle.daysLeft === 0 ? "today" : `in ${cycle.daysLeft} days`}
            </p>
            <div className="space-y-3">
              {cycle.arrivals.map((m) => (
                <div key={m.id} className="m-card p-4">
                  <p className="text-sm font-bold text-cream">
                    {jd(m.amount)} JD came in ({m.note ?? "extra income"}). Split it into the jars.
                  </p>
                  <div className="mt-3">
                    <SplitForm tag={`split:${m.id}`} total={m.amount} options={jarOptions(extra(m.amount))} dismissId={m.id} />
                  </div>
                </div>
              ))}
              {showLeftover && (
                <div className="m-card p-4">
                  <p className="text-sm text-cream/85">
                    You left <span className="font-bold text-cream">{jd(week.last.left)} JD</span> of last week&apos;s {jd(money.data.settings.weekly)}. Bank it.
                  </p>
                  <div className="mt-3">
                    <SplitForm tag={`leftover:${week.last.start}`} total={week.last.left} options={jarOptions(extra(week.last.left))} action="bank it" />
                  </div>
                </div>
              )}
              {transfer.pending && (
                <div className="m-card p-4">
                  <p className="text-sm text-cream/85">
                    Payday transfer: <span className="font-bold text-cream">{jd(transfer.total)} JD</span> → savings.
                  </p>
                  <div className="mt-3">
                    <TransferDone tag={`payday:${transfer.date}`} items={transfer.rows.map((x) => ({ jar_id: x.jar.id, amount: x.amount }))} total={transfer.total} />
                  </div>
                </div>
              )}
              {steps[1].done && <p className="font-serif text-lg italic text-cream/85">Nothing waiting. The jars are fed.</p>}
            </div>
          </Step>

          {/* 3 · read */}
          <Step id="read" n={3} name="read" color="#1f4a36" title="The reading week" done={steps[2].done} href="/read" bg="nights">
            <p className="font-mono text-[11px] text-snow/60">
              {readDays}/7 reading days · {finished.length ? `finished ${finished.map((b) => b.title).join(", ")}` : "no book finished this week"}
              {read.list.has ? ` · 2027: ${read.list.progress.done}/${read.list.progress.total}, ${read.list.progress.pace}` : ""}
            </p>
            {read.list.has && <p className="mt-1 font-serif text-lg italic text-snow/80">{PACE_LINE[read.list.progress.pace]}</p>}
            {read.lessons.length > 0 ? (
              <div className="mt-4">
                <div className="r-label">lessons — did you use them this week?</div>
                <ul className="mt-2 space-y-2">
                  {read.lessons.map((t) => (
                    <LessonReview key={t.id} t={t} book={read.titleOf.get(t.book_id)?.title ?? null} />
                  ))}
                </ul>
              </div>
            ) : (
              <p className="mt-3 text-sm text-snow/70">No lessons waiting.</p>
            )}
            {read.list.has && (
              <ul className="mt-4 space-y-1 font-mono text-[11px] text-snow/60">
                <li className="r-label mb-1">next week</li>
                {read.list.month.rows
                  .filter((r) => r.state !== "done")
                  .map((r) => (
                    <li key={r.item.id}>
                      {r.item.title} — about {r.perDay} {r.book?.kind === "audio" ? "min" : "pages"} a day
                    </li>
                  ))}
              </ul>
            )}
          </Step>

          {/* 4 · life */}
          <Step id="life" n={4} name="life" color="#c9553f" title="The one from this week" done={steps[3].done} href="/life" bg="desk">
            {life.missing ? (
              <p className="text-sm text-sheet/80">The life room&apos;s tables aren&apos;t there yet.</p>
            ) : (
              <>
                <WeekStrip days={wk.days} photos={lifePics.photos} today={today} />
                <WeekReview key={wk.start} week={wk.start} days={wk.days} entries={lifeWeek} today={today} pick={lifeSaved?.pick ?? null} note={lifeSaved?.note ?? null} demo={life.demo} />
                {backEntry && (
                  <p className="mt-4 font-literata text-sm italic text-sheet/70">
                    From before: {backEntry.title ?? (backEntry.body ?? "").slice(0, 100)}
                    {shownPeople(backEntry).length ? ` (with ${shownPeople(backEntry).join(", ")})` : ""} —{" "}
                    <Link href={`/life/m/${backEntry.id}`} className="not-italic underline-offset-2 hover:underline">
                      does it look different now?
                    </Link>
                  </p>
                )}
              </>
            )}
          </Step>

          {/* 5 · 2027 */}
          <Step id="2027" n={5} name="2027" color="#d8b46a" title={isQuarterWeek(y27.week) ? "The quarter review" : "Four questions"} done={steps[4].done} href="/2027" bg="y-sky">
            {warn.length > 0 && (
              <div className="mb-4 space-y-2 rounded-2xl border border-dawn/20 bg-dawn/[0.04] p-4">
                <div className="font-mono text-[10.5px] uppercase tracking-[0.2em] text-dawn/80">the other road</div>
                {warn.map((g) => (
                  <p key={g.id} className="text-sm text-ivory/80">
                    <span className="text-ivory">{g.title}:</span> <span className="y-title text-lg italic">{g.avoid}</span>
                  </p>
                ))}
              </div>
            )}
            <ReviewForm
              key={y27.week}
              answers={y27.thisReview?.answers ?? EMPTY_ANSWERS}
              scores={y27.thisReview?.scores ?? {}}
              goals={y27.active.map((g) => ({ id: g.id, title: g.title }))}
              quarter={isQuarterWeek(y27.week)}
            />
          </Step>

          <section className="rounded-3xl border border-white/10 bg-white/[0.03] p-6 text-center">
            <p className="display text-4xl text-white">{doneCount === 5 ? "the week is put away." : `${5 - doneCount} to go.`}</p>
            <p className="mt-2 font-mono text-xs text-white/50">{doneCount === 5 ? "Go have your Saturday." : "Each step saves on its own — come back to the rest any time this weekend."}</p>
          </section>
        </div>
      </div>
    </div>
  );
}

function Step({ id, n, name, color, title, done, href, bg, children }: { id: string; n: number; name: string; color: string; title: string; done: boolean; href: string; bg: string; children: ReactNode }) {
  return (
    <section id={id} className={`sat-step relative scroll-mt-24 overflow-hidden rounded-3xl border border-white/10 ${bg}`}>
      <div className={`relative p-5 md:p-6 ${bg === "nights" ? "" : "bg-black/25"}`}>
        <div className="flex items-baseline justify-between gap-3">
          <span className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.2em]" style={{ color }}>
            <span className="grid size-5 place-items-center rounded-full text-[10px] font-bold text-black" style={{ background: color }}>
              {done ? "✓" : n}
            </span>
            {name}
          </span>
          <Link href={href} className={`font-mono text-[11px] ${bg === "nights" ? "text-black/50 hover:text-black" : "text-white/45 hover:text-white"}`}>
            open the room →
          </Link>
        </div>
        <h2 className={`mt-2 mb-4 text-2xl font-bold leading-tight ${bg === "nights" ? "text-[#191612]" : "text-white"}`}>{title}</h2>
        {children}
      </div>
    </section>
  );
}
