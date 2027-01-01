import Link from "next/link";
import { LessonReview, PlanOpen } from "@/components/BookNotebook";
import { Cover } from "@/components/ReadBits";
import { Bookshelf } from "@/components/Bookshelf";
import { todayShelf } from "@/lib/shelf";
import { OwlSays } from "@/components/OwlSays";
import { EpisodeLog, HighlightForm, LogReading, PickEpisode, ReviewButtons } from "@/components/ReadForms";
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
  const rest = [...reading].sort((a, b) => (a.book.id === heroBook?.id ? -1 : b.book.id === heroBook?.id ? 1 : 0));
  const heroDays = longRow
    ? (() => {
        const read = new Set(data.sessions.filter((x) => x.book_id === heroBook?.id && (x.pages > 0 || x.minutes > 0)).map((x) => x.date));
        const out: { date: string; read: boolean }[] = [];
        for (let d = longRow.window.start; d <= longRow.window.end; d = addDays(d, 1)) out.push({ date: d, read: read.has(d) });
        return out;
      })()
    : [];

  // the shelf: finished lately · in hand (the month's long book in front) · next on the list
  const shares = new Map(reading.map((r) => [r.book.id, r.today.pages] as [string, number]));
  const { shelf, start } = todayShelf({ books: data.books, plan: data.plan, heroId: heroBook?.id ?? null, shares, today: data.today });
  const front = heroBook && heroToday ? { b: heroBook, t: heroToday } : reading[0] ? { b: reading[0].book, t: reading[0].today } : null;
  const ears = listen.one
    ? `${listen.one.episode.title} — ${Math.max(0, (listen.one.episode.minutes ?? 0) - listen.one.episode.current)} min left`
    : (() => {
        const a = reading.find((r) => r.book.kind === "audio");
        if (!a) return listen.next ? `picked: ${listen.next.title}` : listen.needsPick ? "pick this week's podcast" : "nothing queued";
        const left = Math.max(0, a.book.pages - a.book.current);
        return `${a.book.title} — ${Math.floor(left / 60)}h ${left % 60}m left`;
      })();
  const status = (
    <>
      <div>
        <div className="k">today</div>
        <div className="v">
          {front ? (
            front.t.pages > 0 ? (
              <>
                {front.t.readToday > 0 ? (
                  <>
                    <b>{front.t.readToday}</b> of {front.t.readToday + front.t.pages}
                  </>
                ) : (
                  <b>{front.t.pages}</b>
                )}{" "}
                {front.b.kind === "audio" ? "min" : "pages"} today · {front.b.title.replace(/^The /, "")}
              </>
            ) : (
              <>
                <b>Today&apos;s share is in</b> · {front.b.title.replace(/^The /, "")}
              </>
            )
          ) : (
            "Nothing in hand — pick one off the shelf"
          )}
        </div>
      </div>
      <div>
        <div className="k">this week · chapter {rhythm.chapter.roman}</div>
        <div className="p-dots" aria-label={`${rhythm.week.filter((d) => d.read).length} reading days this week`}>
          {rhythm.week.map((d) => (
            <i key={d.date} className={`${d.read ? "f" : ""} ${d.date === data.today ? "t" : ""}`} title={d.date} />
          ))}
        </div>
      </div>
      <div>
        <div className="k">2027</div>
        <div className="v">
          {list.has ? (
            <>
              <b>{list.progress.done}</b> of {list.progress.total} · {list.progress.pace}
            </>
          ) : (
            "the list isn't loaded yet"
          )}
        </div>
      </div>
      <div>
        <div className="k">in your ears</div>
        <div className="v">{ears}</div>
      </div>
    </>
  );

  return (
    <>
      {shelf.length > 0 ? (
        <Bookshelf books={shelf} start={start} ruler="pages" status={status} />
      ) : (
        <section className="grid min-h-[60svh] place-content-center text-center">
          <p className="p-h text-4xl">The shelf is empty.</p>
          <p className="mt-3 font-serif text-lg text-[color:var(--muted)]">Load the 2027 list, or add a book to the shelf.</p>
          <div className="p-lbl mt-6 flex justify-center gap-6 text-[color:var(--acc)]">
            <Link href="/read/list">THE 2027 LIST →</Link>
            <Link href="/read/shelf">THE SHELF →</Link>
          </div>
        </section>
      )}

      <div className="mt-10 grid grid-cols-1 gap-x-10 gap-y-6 border-t border-black/15 pt-8 lg:grid-cols-[1.3fr_1fr]">
      <div className="space-y-4">
        <div className="p-lbl text-[color:var(--acc)]">ON THE DESK — LOG TODAY&apos;S PAGES</div>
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
                <div className="rounded-xl bg-black/[0.045] px-4 py-3">
                  {t.pages > 0 ? (
                    <p className="flex flex-wrap items-baseline gap-x-2">
                      <span className="display text-4xl tabular-nums text-snow">{t.pages}</span>
                      <span className="font-mono text-sm text-snow/60">{unit} today</span>
                    </p>
                  ) : !t.readingDay && !t.readToday ? (
                    <p className="font-serif text-lg italic text-snow/85">Rests today — Sunday to Thursday.</p>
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

        {reading.length === 0 && (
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
            <p className="mt-3 font-mono text-xs text-snow/60">Load the 2027 list → 36 books on the shelf.</p>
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
                  + {listen.plans.length - 1} more picked — on the listen page →
                </Link>
              )}
            </div>
          )}
          {!listen.one && listen.next && (
            <div className="mt-3 space-y-2">
              <p className="text-sm text-snow/85">
                <span className="text-snow/45">this {data.settings.podcast_per}: </span>
                {listen.next.title}
                {listen.next.show ? <span className="text-snow/45"> · {listen.next.show}</span> : null}
              </p>
              <EpisodeLog id={listen.next.id} started={!!listen.next.started} minutes={listen.next.minutes} spotify={listen.next.spotify} />
            </div>
          )}
          {listen.needsPick && (
            <div className="mt-3">
              <p className="font-serif text-lg italic text-snow/85">Pick this {data.settings.podcast_per}&apos;s podcast.</p>
              {listen.queue.length ? (
                <ul className="mt-2 divide-y divide-lilac/[0.07]">
                  {listen.queue.slice(0, 4).map((e) => (
                    <li key={e.id} className="flex items-center justify-between gap-3 py-2">
                      <span className="min-w-0">
                        <span className="block truncate text-sm text-snow/85">{e.title}</span>
                        <span className="block truncate font-mono text-[11px] text-snow/45">
                          {e.show ?? "—"}
                          {e.minutes ? ` · ${e.minutes} min` : ""}
                        </span>
                      </span>
                      <PickEpisode id={e.id} picked={false} />
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-2 text-sm text-snow/60">The queue is empty — find an episode.</p>
              )}
              {listen.queue.length > 4 && (
                <Link href="/read/listen" className="mt-1 block font-mono text-[11px] text-snow/40 hover:text-snow">
                  the whole queue →
                </Link>
              )}
            </div>
          )}
          {!listen.needsPick && !listen.one && !listen.next && <p className="mt-2 text-sm text-snow/60">This {data.settings.podcast_per}&apos;s pick is heard.</p>}
        </section>

        <details className="r-card p-5">
          <summary className="cursor-pointer list-none font-mono text-sm text-snow/80 hover:text-snow">+ a highlight</summary>
          <div className="mt-4">
            <HighlightForm books={desk.map((b) => ({ id: b.id, title: b.title }))} defaultBook={reading[0]?.book.id} />
          </div>
        </details>
      </div>
    </div>
    </>
  );
}
