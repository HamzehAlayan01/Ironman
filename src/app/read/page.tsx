import Link from "next/link";
import { LessonReview } from "@/components/BookNotebook";
import { Cover } from "@/components/ReadBits";
import { OwlSays } from "@/components/OwlSays";
import { Candle, DrawBook, EpisodeLog, HighlightForm, LogReading, ReviewButtons } from "@/components/ReadForms";
import { DOW, fmtDay } from "@/lib/dates";
import { KIND_LABEL, roman } from "@/lib/read";
import { getRead } from "@/lib/readData";
import { PACE_LINE } from "@/lib/readPlan";

export default async function ReadToday() {
  const { data, reading, rhythm, resurfaced, listen, titleOf, candles, list, lessons } = await getRead();
  const pile = data.books.filter((b) => b.status === "queue");
  const desk = data.books.filter((b) => b.status !== "done" && b.status !== "dropped");

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-[1.3fr_1fr]">
      <div className="space-y-4">
        {reading.map(({ book: b, today: t }) => {
          const unit = b.kind === "audio" ? "min" : "pages";
          const pct = Math.min(1, b.current / b.pages);
          return (
            <section key={b.id} className="r-card p-5">
              <div className="flex gap-4">
                <Cover book={b} />
                <div className="min-w-0 flex-1">
                  <div className="r-label">{KIND_LABEL[b.kind]}</div>
                  <h2 className="mt-1 font-serif text-2xl leading-tight text-snow">
                    <Link href={`/read/book/${b.id}`} className="underline-offset-4 hover:underline">
                      {b.title}
                    </Link>
                  </h2>
                  {b.author && <p className="mt-0.5 font-mono text-xs text-snow/55">{b.author}</p>}
                  <div className="r-track mt-3 h-1.5 overflow-hidden rounded-full">
                    <div className="r-fill h-full rounded-full" style={{ width: `${pct * 100}%` }} />
                  </div>
                  <p className="mt-1.5 font-mono text-[11px] tabular-nums text-snow/50">
                    {b.current} / {b.pages} {unit} · {Math.round(pct * 100)}%
                  </p>
                </div>
              </div>

              <div className="mt-4 rounded-xl bg-black/20 px-4 py-3">
                {t.readingDay && t.pages > 0 && (
                  <p className="flex flex-wrap items-baseline gap-x-2">
                    <span className="display text-5xl tabular-nums text-snow">{t.pages}</span>
                    <span className="font-mono text-sm text-snow/60">
                      {unit} today{t.readToday > 0 ? ` (after the ${t.readToday} you've read)` : ""}
                    </span>
                  </p>
                )}
                {t.readingDay && t.pages === 0 && <p className="font-serif text-lg italic text-snow/85">Today&apos;s pages are read. Anything more is a gift.</p>}
                {!t.readingDay && (
                  <p className="font-serif text-lg italic text-snow/75">
                    {b.kind === "week" ? "The weekend — this one rests. Read it anyway if you like." : "A work day — this one waits for Friday. Ten pages at bedtime still count."}
                  </p>
                )}
                <p className="mt-1 font-mono text-[11px] text-snow/50">
                  {t.slid ? `finish moved to ${fmtDay(t.finish)} — no rush` : `finishes ${fmtDay(t.finish)}`}
                  {rhythm.pagesPerHour && b.kind !== "audio" ? ` · about ${Math.max(1, Math.round(((b.pages - b.current) / rhythm.pagesPerHour) * 10) / 10)} h left at your pace` : ""}
                </p>
              </div>

              <div className="mt-4 grid gap-4 md:grid-cols-[1fr_auto]">
                <LogReading book={b} />
                <Candle book={b} themes={candles} />
              </div>
            </section>
          );
        })}

        {reading.length === 0 && (
          <section className="r-card p-5">
            <div className="r-label">the desk is empty</div>
            <p className="mt-2 font-serif text-xl italic text-snow/85">Pick something. Ten pages is a start.</p>
            <div className="mt-4">
              <DrawBook pile={pile} />
            </div>
            <Link href="/read/shelf" className="mt-3 inline-block font-mono text-[11px] text-snow/50 hover:text-snow">
              add a book on the shelf →
            </Link>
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
            <div className="r-label">this week</div>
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
              <div className="r-label">lessons to use</div>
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
            <div className="r-label">from the vault</div>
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
            <div className="r-label">listen · this {data.settings.podcast_per}</div>
            <div className={`font-mono text-xs ${listen.met ? "text-gild" : "text-snow/55"}`}>
              {listen.done}/{listen.goal}
              {listen.met ? " ✓" : ""} →
            </div>
          </Link>
          {listen.plans.map(({ episode: e, today: t }) => (
            <div key={e.id} className="mt-3 space-y-2">
              <p className="text-sm text-snow/85">
                {e.title}
                {e.show ? <span className="text-snow/45"> · {e.show}</span> : null}
              </p>
              <p className="font-mono text-[11px] text-snow/50">
                {t.pages > 0 ? `${t.pages} min today` : "today's minutes are in"} · {e.current}/{e.minutes} min · {t.slid ? `no rush — ${fmtDay(t.finish)}` : `done by ${fmtDay(t.finish)}`}
              </p>
              <EpisodeLog id={e.id} started minutes={e.minutes} spotify={e.spotify} />
            </div>
          ))}
          {listen.plans.length === 0 && listen.next && (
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
