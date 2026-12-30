import Link from "next/link";
import { LessonReview, PlanOpen } from "@/components/BookNotebook";
import { Cover } from "@/components/ReadBits";
import { OwlSays } from "@/components/OwlSays";
import { EpisodeLog, HighlightForm, LogReading, ReviewButtons } from "@/components/ReadForms";
import { IBook, IBulb, ICalendar, IHeadphones, IQuote, RLabel } from "@/components/ReadIcons";
import { CountUp } from "@/components/CountUp";
import { addDays, DOW, fmtDay } from "@/lib/dates";
import { KIND_LABEL, roman } from "@/lib/read";
import { getRead } from "@/lib/readData";
import { PACE_LINE } from "@/lib/readPlan";

export default async function ReadToday() {
  const { data, reading, rhythm, resurfaced, listen, titleOf, list, lessons } = await getRead();
  const desk = data.books.filter((b) => b.status !== "done" && b.status !== "dropped");
  // the month's long book is the hero; everything else on the desk sits below it
  const longRow = list.has ? list.month.rows.find((r) => r.item.slot === "long") ?? null : null;
  const heroBook = longRow?.book ?? null;
  const heroToday = heroBook ? reading.find((r) => r.book.id === heroBook.id)?.today ?? null : null;
  const rest = reading.filter((r) => r.book.id !== heroBook?.id);
  const heroDays = longRow
    ? (() => {
        const read = new Set(data.sessions.filter((x) => x.book_id === heroBook?.id && (x.pages > 0 || x.minutes > 0)).map((x) => x.date));
        const out: { date: string; read: boolean }[] = [];
        for (let d = longRow.window.start; d <= longRow.window.end; d = addDays(d, 1)) out.push({ date: d, read: read.has(d) });
        return out;
      })()
    : [];

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-[1.3fr_1fr]">
      <div className="space-y-4">
        {longRow && (
          <section className="r-hero r-rise p-5 md:p-7">
            <RLabel icon={<IBook className="size-4" />}>
              the long book · {list.month.name}
            </RLabel>
            <div className="mt-4 flex flex-col gap-6 sm:flex-row">
              <Link href={`/read/book/${longRow.item.id}`} className="r-hero-cover relative block w-fit shrink-0 self-center rounded-md sm:self-start">
                <Cover book={heroBook ?? { title: longRow.item.title, author: longRow.item.author, cover: null, pages: longRow.item.pages, kind: "long" }} className="h-56 w-[9.5rem]" large />
              </Link>
              <div className="min-w-0 flex-1">
                <h2 className="r-rise r-rise-2 font-serif text-4xl leading-[1.05] text-snow md:text-5xl">
                  <Link href={`/read/book/${longRow.item.id}`} className="underline-offset-4 hover:underline">
                    {longRow.item.title}
                  </Link>
                </h2>
                {longRow.item.author && <p className="mt-1.5 font-mono text-xs text-snow/60">{longRow.item.author}</p>}

                {longRow.state === "done" ? (
                  <p className="mt-5 font-serif text-2xl italic text-gild">Finished — its lamp is lit on the canal.</p>
                ) : longRow.state === "reading" && heroBook ? (
                  <div className="r-rise r-rise-3 mt-5">
                    {heroToday && heroToday.pages > 0 ? (
                      <p className="flex flex-wrap items-baseline gap-x-2">
                        <span className="display text-6xl tabular-nums text-snow">
                          <CountUp value={heroToday.pages} />
                        </span>
                        <span className="font-mono text-sm text-snow/60">{heroBook.kind === "audio" ? "min" : "pages"} today</span>
                      </p>
                    ) : (
                      <p className="font-serif text-2xl italic text-snow/85">Today&apos;s pages are read.</p>
                    )}
                    <p className="mt-1 font-mono text-[11px] text-snow/55">
                      {heroToday ? `${heroToday.slid ? "slid to" : "finishes"} ${fmtDay(heroToday.finish)}` : ""} · about {longRow.perDay} a day keeps you on it
                    </p>
                  </div>
                ) : (
                  <div className="r-rise r-rise-3 mt-5 space-y-3">
                    <p className="font-serif text-xl italic text-snow/85">
                      {list.month.name}&apos;s long one. About {longRow.perDay} pages a day takes it to the end of the month.
                    </p>
                    <PlanOpen planId={longRow.item.id} demo={data.demo} startOnly />
                  </div>
                )}

                {/* the book as a road: a bar with a glowing head */}
                <div className="mt-5">
                  <div className="r-track relative h-2 rounded-full">
                    <div className="r-fill r-grow absolute inset-y-0 left-0 rounded-full" style={{ width: `${Math.max(1.5, longRow.pct * 100)}%` }} />
                    {longRow.state !== "done" && (
                      <span className="r-head absolute top-1/2 size-3 -translate-x-1/2 -translate-y-1/2 rounded-full bg-lamp" style={{ left: `${Math.max(1.5, longRow.pct * 100)}%` }} />
                    )}
                  </div>
                  <p className="mt-1.5 font-mono text-[11px] tabular-nums text-snow/50">
                    {heroBook ? `page ${heroBook.current} of ${heroBook.pages}` : `${longRow.item.pages} pages`} · {Math.round(longRow.pct * 100)}%
                  </p>
                </div>

                {/* the month, one cell a day: lit when you read it */}
                <div className="mt-4">
                  <div className="grid gap-[3px]" style={{ gridTemplateColumns: `repeat(${heroDays.length}, minmax(0, 1fr))` }}>
                    {heroDays.map((d) => (
                      <span key={d.date} className={`r-day ${d.read ? "read" : ""} ${d.date === data.today ? "today" : ""}`} title={fmtDay(d.date)} />
                    ))}
                  </div>
                  <p className="mt-1 font-mono text-[10px] text-snow/40">
                    {fmtDay(longRow.window.start)} → {fmtDay(longRow.window.end)}
                  </p>
                </div>
              </div>
            </div>
            {longRow.state === "reading" && heroBook && (
              <div className="mt-5 grid gap-4 border-t border-lilac/10 pt-4 md:grid-cols-[1fr_auto]">
                <LogReading book={heroBook} />
                <Link href={`/read/book/${heroBook.id}`} className="self-start font-mono text-xs text-lamp underline-offset-4 hover:underline">
                  notebook · quotes · takeaways →
                </Link>
              </div>
            )}
          </section>
        )}

        {rest.map(({ book: b, today: t }) => {
          const unit = b.kind === "audio" ? "min" : "pages";
          const pct = Math.min(1, b.current / b.pages);
          return (
            <section key={b.id} className="r-card r-rise p-5">
              <div className="flex gap-4">
                <Link href={`/read/book/${b.id}`} className="shrink-0">
                  <Cover book={b} />
                </Link>
                <div className="min-w-0 flex-1">
                  <RLabel icon={b.kind === "audio" ? <IHeadphones className="size-3.5" playing /> : <IBook className="size-3.5" />}>{KIND_LABEL[b.kind]}</RLabel>
                  <h2 className="mt-1 font-serif text-2xl leading-tight text-snow">
                    <Link href={`/read/book/${b.id}`} className="underline-offset-4 hover:underline">
                      {b.title}
                    </Link>
                  </h2>
                  {b.author && <p className="mt-0.5 font-mono text-xs text-snow/55">{b.author}</p>}
                  <div className="r-track mt-3 h-1.5 overflow-hidden rounded-full">
                    <div className="r-fill r-grow h-full rounded-full" style={{ width: `${pct * 100}%` }} />
                  </div>
                  <p className="mt-1.5 font-mono text-[11px] tabular-nums text-snow/50">
                    {b.current} / {b.pages} {unit} · {Math.round(pct * 100)}%
                  </p>
                </div>
              </div>
              <div className="mt-4 grid gap-4 md:grid-cols-[auto_1fr] md:items-start">
                <div className="rounded-xl bg-black/20 px-4 py-3">
                  {t.pages > 0 ? (
                    <p className="flex flex-wrap items-baseline gap-x-2">
                      <span className="display text-4xl tabular-nums text-snow">{t.pages}</span>
                      <span className="font-mono text-sm text-snow/60">{unit} today</span>
                    </p>
                  ) : (
                    <p className="font-serif text-lg italic text-snow/85">Today&apos;s share is in.</p>
                  )}
                  <p className="mt-1 font-mono text-[11px] text-snow/50">{t.slid ? `slid to ${fmtDay(t.finish)} — no rush` : `finishes ${fmtDay(t.finish)}`}</p>
                </div>
                <LogReading book={b} />
              </div>
            </section>
          );
        })}

        {reading.length === 0 && !longRow && (
          <section className="r-card p-5">
            <RLabel icon={<IBook className="size-4" />}>the desk is empty</RLabel>
            <p className="mt-2 font-serif text-xl italic text-snow/85">Pick something. Ten pages is a start.</p>
            <div className="mt-3 flex gap-4 font-mono text-[11px]">
              <Link href="/read/list" className="text-lamp hover:underline">
                the 2027 list →
              </Link>
              <Link href="/read/shelf" className="text-snow/50 hover:text-snow">
                the shelf →
              </Link>
            </div>
          </section>
        )}
      </div>

      <div className="space-y-4">
        {/* the 2027 list at a glance: the owl, the lamps, this month's three */}
        <Link href="/read/list" className="r-card block p-5 transition hover:border-lilac/30">
          <OwlSays mood={list.mood} gear={list.gear} lines={list.lines} size="h-24 w-[4.7rem]" compact />
          {list.has ? (
            <>
              <div className="mt-3 flex items-baseline justify-between">
                <div className="r-label">2027 · {list.progress.done} of {list.progress.total}</div>
                <div className="font-mono text-[11px] text-snow/45">{list.progress.pace} →</div>
              </div>
              <div className="mt-2.5 flex flex-wrap gap-[6px]">
                {[...Array(list.progress.total)].map((_, i) => (
                  <span key={i} className={`r-lamp ${i < list.progress.lamps ? "on" : ""}`} />
                ))}
              </div>
              <ul className="mt-3 space-y-1.5">
                {list.month.rows.map((r) => (
                  <li key={r.item.id} className="flex items-baseline justify-between gap-2 text-sm">
                    <span className={`min-w-0 truncate font-serif ${r.state === "done" ? "text-gild" : "text-snow/85"}`}>{r.item.title}</span>
                    <span className="shrink-0 font-mono text-[10px] text-snow/45">
                      {r.state === "done" ? "lit" : r.state === "reading" ? `${Math.round(r.pct * 100)}%` : r.item.slot === "long" ? "the month" : "two weeks"}
                    </span>
                  </li>
                ))}
              </ul>
              <p className="mt-2 font-mono text-[11px] text-snow/45">{PACE_LINE[list.progress.pace]}</p>
            </>
          ) : (
            <p className="mt-3 font-mono text-xs text-snow/60">Load the 2027 list → 36 lamps on the canal.</p>
          )}
        </Link>

        {/* the rhythm: kind, not a streak */}
        <section className="r-card p-5">
          <div className="flex items-baseline justify-between">
            <RLabel icon={<ICalendar className="size-3.5" />}>this week</RLabel>
            <div className="font-mono text-[11px] text-snow/45">chapter {rhythm.chapter.roman}</div>
          </div>
          <div className="mt-4 grid grid-cols-7 gap-1.5">
            {rhythm.week.map((d) => (
              <div key={d.date} className="flex flex-col items-center gap-1.5">
                <span
                  className={`size-7 rounded-full border ${d.read ? "border-lamp bg-lamp" : d.pages > 0 || d.minutes > 0 ? "border-lamp/60 bg-lamp/25" : "border-lilac/15"}`}
                  title={`${d.pages} pages · ${d.minutes} min`}
                />
                <span className={`font-mono text-[10px] ${d.date === data.today ? "font-bold text-snow" : "text-snow/40"}`}>
                  {DOW[new Date(`${d.date}T12:00:00Z`).getUTCDay()].toLowerCase()}
                </span>
              </div>
            ))}
          </div>
          <dl className="mt-4 grid grid-cols-3 gap-3 font-mono text-xs">
            <div>
              <dt className="text-snow/45">reading days</dt>
              <dd className="mt-1 text-xl font-bold tabular-nums text-snow">{rhythm.readDaysMonth}</dd>
            </div>
            <div>
              <dt className="text-snow/45">pages · month</dt>
              <dd className="mt-1 text-xl font-bold tabular-nums text-snow">{rhythm.pagesMonth.toLocaleString()}</dd>
            </div>
            <div>
              <dt className="text-snow/45">books · {rhythm.year}</dt>
              <dd className="mt-1 text-xl font-bold tabular-nums text-snow">
                {rhythm.booksYear}
                <span className="text-sm text-snow/40">/{data.settings.year_books}</span>
              </dd>
            </div>
          </dl>
          <div className="r-track mt-4 h-1 overflow-hidden rounded-full">
            <div className="r-fill h-full rounded-full" style={{ width: `${(rhythm.chapter.into / 1000) * 100}%` }} />
          </div>
          <p className="mt-1.5 font-mono text-[11px] text-snow/45">
            {rhythm.chapter.toNext} pages to chapter {roman(rhythm.chapter.n + 1)}
            {rhythm.pagesPerHour ? ` · you read about ${rhythm.pagesPerHour} pages an hour` : ""}
          </p>
        </section>

        {/* lessons he meant to use, back for a check */}
        {lessons.length > 0 && (
          <section className="r-card p-5">
            <div className="flex items-baseline justify-between">
              <RLabel icon={<IBulb className="size-3.5" />}>lessons to use</RLabel>
              <Link href="/read/vault#lessons" className="font-mono text-[11px] text-snow/45 hover:text-snow">
                all →
              </Link>
            </div>
            <ul className="mt-3 space-y-3">
              {lessons.map((t) => (
                <LessonReview key={t.id} t={t} book={titleOf.get(t.book_id)?.title ?? null} />
              ))}
            </ul>
          </section>
        )}

        {/* three old highlights, back for a second look */}
        {resurfaced.length > 0 && (
          <section className="r-card p-5">
            <RLabel icon={<IQuote className="size-3.5" />}>from the vault</RLabel>
            <ul className="mt-3 space-y-4">
              {resurfaced.map((h) => {
                const b = h.book_id ? titleOf.get(h.book_id) : null;
                return (
                  <li key={h.id} className="border-l-2 border-lamp/50 pl-3">
                    <p className="font-serif text-lg leading-snug text-snow">{h.kind === "thought" || h.kind === "note" ? h.text : `“${h.text}”`}</p>
                    <p className="mt-1 font-mono text-[11px] text-snow/45">
                      {b ? `${b.title}${b.author ? ` — ${b.author}` : ""}` : h.kind}
                      {h.page ? ` · p. ${h.page}` : ""}
                    </p>
                    {h.thought && <p className="mt-1 text-sm text-lilac/80">{h.thought}</p>}
                    <div className="mt-2">
                      <ReviewButtons id={h.id} interval={h.interval} />
                    </div>
                  </li>
                );
              })}
            </ul>
          </section>
        )}

        {/* listening: each started episode is split over its 7 days */}
        <section className="r-card p-5">
          <Link href="/read/listen" className="flex items-baseline justify-between">
            <RLabel icon={<IHeadphones className="size-3.5" playing={!!listen.one} />}>listen · this {data.settings.podcast_per}</RLabel>
            <div className={`font-mono text-xs ${listen.met ? "text-gild" : "text-snow/55"}`}>
              {listen.done}/{listen.goal}
              {listen.met ? " ✓" : ""} →
            </div>
          </Link>
          {listen.one && (
            <div className="mt-3 space-y-2">
              <p className="text-sm text-snow/85">
                {listen.one.episode.title}
                {listen.one.episode.show ? <span className="text-snow/45"> · {listen.one.episode.show}</span> : null}
              </p>
              <div className="r-track h-1 overflow-hidden rounded-full">
                <div className="r-fill r-grow h-full rounded-full" style={{ width: `${Math.min(100, (listen.one.episode.current / (listen.one.episode.minutes || 1)) * 100)}%` }} />
              </div>
              <p className="font-mono text-[11px] text-snow/50">
                {listen.one.today.pages > 0 ? `${listen.one.today.pages} min today` : "today's minutes are in"} · {listen.one.episode.current}/{listen.one.episode.minutes} min ·{" "}
                {listen.one.today.slid ? `no rush — ${fmtDay(listen.one.today.finish)}` : `done by ${fmtDay(listen.one.today.finish)}`}
              </p>
              <EpisodeLog id={listen.one.episode.id} started minutes={listen.one.episode.minutes} spotify={listen.one.episode.spotify} />
              {listen.plans.length > 1 && (
                <Link href="/read/listen" className="block font-mono text-[11px] text-snow/40 hover:text-snow">
                  + {listen.plans.length - 1} more started — on the listen page →
                </Link>
              )}
            </div>
          )}
          {!listen.one && listen.next && (
            <div className="mt-3 space-y-2">
              <p className="text-sm text-snow/85">
                <span className="text-snow/45">{listen.longRun && listen.next.for_run ? "for today's long run: " : "next: "}</span>
                {listen.next.title}
                {listen.next.show ? <span className="text-snow/45"> · {listen.next.show}</span> : null}
              </p>
              <EpisodeLog id={listen.next.id} started={!!listen.next.started} minutes={listen.next.minutes} spotify={listen.next.spotify} />
            </div>
          )}
          {!listen.next && <p className="mt-2 text-sm text-snow/60">The queue is empty — find an episode.</p>}
        </section>

        <details className="r-card p-5">
          <summary className="cursor-pointer list-none font-mono text-sm text-snow/80 hover:text-snow">+ a highlight</summary>
          <div className="mt-4">
            <HighlightForm books={desk.map((b) => ({ id: b.id, title: b.title }))} defaultBook={reading[0]?.book.id} />
          </div>
        </details>
      </div>
    </div>
  );
}
