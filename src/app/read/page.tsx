import Link from "next/link";
import { Cover } from "@/components/ReadBits";
import { Candle, DrawBook, EpisodeLog, HighlightForm, LogReading, ReviewButtons } from "@/components/ReadForms";
import { DOW, fmtDay } from "@/lib/dates";
import { KIND_LABEL, roman } from "@/lib/read";
import { getRead } from "@/lib/readData";

export default async function ReadToday() {
  const { data, reading, rhythm, resurfaced, listen, titleOf, candles } = await getRead();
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
                  <h2 className="mt-1 font-serif text-2xl leading-tight text-parch">{b.title}</h2>
                  {b.author && <p className="mt-0.5 font-mono text-xs text-parch/55">{b.author}</p>}
                  <div className="r-track mt-3 h-1.5 overflow-hidden rounded-full">
                    <div className="r-fill h-full rounded-full" style={{ width: `${pct * 100}%` }} />
                  </div>
                  <p className="mt-1.5 font-mono text-[11px] tabular-nums text-parch/50">
                    {b.current} / {b.pages} {unit} · {Math.round(pct * 100)}%
                  </p>
                </div>
              </div>

              <div className="mt-4 rounded-xl bg-black/20 px-4 py-3">
                {t.readingDay && t.pages > 0 && (
                  <p className="flex flex-wrap items-baseline gap-x-2">
                    <span className="display text-5xl tabular-nums text-parch">{t.pages}</span>
                    <span className="font-mono text-sm text-parch/60">
                      {unit} today{t.readToday > 0 ? ` (after the ${t.readToday} you've read)` : ""}
                    </span>
                  </p>
                )}
                {t.readingDay && t.pages === 0 && <p className="font-serif text-lg italic text-parch/85">Today&apos;s pages are read. Anything more is a gift.</p>}
                {!t.readingDay && (
                  <p className="font-serif text-lg italic text-parch/75">
                    {b.kind === "week" ? "The weekend — this one rests. Read it anyway if you like." : "A work day — this one waits for Friday. Ten pages at bedtime still count."}
                  </p>
                )}
                <p className="mt-1 font-mono text-[11px] text-parch/50">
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
            <p className="mt-2 font-serif text-xl italic text-parch/85">Pick something. Ten pages is a start.</p>
            <div className="mt-4">
              <DrawBook pile={pile} />
            </div>
            <Link href="/read/shelf" className="mt-3 inline-block font-mono text-[11px] text-parch/50 hover:text-parch">
              add a book on the shelf →
            </Link>
          </section>
        )}
      </div>

      <div className="space-y-4">
        {/* the rhythm: kind, not a streak */}
        <section className="r-card p-5">
          <div className="flex items-baseline justify-between">
            <div className="r-label">this week</div>
            <div className="font-mono text-[11px] text-parch/45">chapter {rhythm.chapter.roman}</div>
          </div>
          <div className="mt-4 grid grid-cols-7 gap-1.5">
            {rhythm.week.map((d) => (
              <div key={d.date} className="flex flex-col items-center gap-1.5">
                <span
                  className={`size-7 rounded-full border ${d.read ? "border-crimson bg-crimson" : d.pages > 0 || d.minutes > 0 ? "border-crimson/60 bg-crimson/25" : "border-rose/15"}`}
                  title={`${d.pages} pages · ${d.minutes} min`}
                />
                <span className={`font-mono text-[10px] ${d.date === data.today ? "font-bold text-parch" : "text-parch/40"}`}>
                  {DOW[new Date(`${d.date}T12:00:00Z`).getUTCDay()].toLowerCase()}
                </span>
              </div>
            ))}
          </div>
          <dl className="mt-4 grid grid-cols-3 gap-3 font-mono text-xs">
            <div>
              <dt className="text-parch/45">reading days</dt>
              <dd className="mt-1 text-xl font-bold tabular-nums text-parch">{rhythm.readDaysMonth}</dd>
            </div>
            <div>
              <dt className="text-parch/45">pages · month</dt>
              <dd className="mt-1 text-xl font-bold tabular-nums text-parch">{rhythm.pagesMonth.toLocaleString()}</dd>
            </div>
            <div>
              <dt className="text-parch/45">books · {rhythm.year}</dt>
              <dd className="mt-1 text-xl font-bold tabular-nums text-parch">
                {rhythm.booksYear}
                <span className="text-sm text-parch/40">/{data.settings.year_books}</span>
              </dd>
            </div>
          </dl>
          <div className="r-track mt-4 h-1 overflow-hidden rounded-full">
            <div className="r-fill h-full rounded-full" style={{ width: `${(rhythm.chapter.into / 1000) * 100}%` }} />
          </div>
          <p className="mt-1.5 font-mono text-[11px] text-parch/45">
            {rhythm.chapter.toNext} pages to chapter {roman(rhythm.chapter.n + 1)}
            {rhythm.pagesPerHour ? ` · you read about ${rhythm.pagesPerHour} pages an hour` : ""}
          </p>
        </section>

        {/* three old highlights, back for a second look */}
        {resurfaced.length > 0 && (
          <section className="r-card p-5">
            <div className="r-label">from the vault</div>
            <ul className="mt-3 space-y-4">
              {resurfaced.map((h) => {
                const b = h.book_id ? titleOf.get(h.book_id) : null;
                return (
                  <li key={h.id} className="border-l-2 border-crimson/50 pl-3">
                    <p className="font-serif text-lg leading-snug text-parch">{h.kind === "thought" || h.kind === "note" ? h.text : `“${h.text}”`}</p>
                    <p className="mt-1 font-mono text-[11px] text-parch/45">
                      {b ? `${b.title}${b.author ? ` — ${b.author}` : ""}` : h.kind}
                      {h.page ? ` · p. ${h.page}` : ""}
                    </p>
                    {h.thought && <p className="mt-1 text-sm text-rose/80">{h.thought}</p>}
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
            <div className={`font-mono text-xs ${listen.met ? "text-sage" : "text-parch/55"}`}>
              {listen.done}/{listen.goal}
              {listen.met ? " ✓" : ""} →
            </div>
          </Link>
          {listen.plans.map(({ episode: e, today: t }) => (
            <div key={e.id} className="mt-3 space-y-2">
              <p className="text-sm text-parch/85">
                {e.title}
                {e.show ? <span className="text-parch/45"> · {e.show}</span> : null}
              </p>
              <p className="font-mono text-[11px] text-parch/50">
                {t.pages > 0 ? `${t.pages} min today` : "today's minutes are in"} · {e.current}/{e.minutes} min · {t.slid ? `no rush — ${fmtDay(t.finish)}` : `done by ${fmtDay(t.finish)}`}
              </p>
              <EpisodeLog id={e.id} started minutes={e.minutes} spotify={e.spotify} />
            </div>
          ))}
          {listen.plans.length === 0 && listen.next && (
            <div className="mt-3 space-y-2">
              <p className="text-sm text-parch/85">
                <span className="text-parch/45">{listen.longRun && listen.next.for_run ? "for today's long run: " : "next: "}</span>
                {listen.next.title}
                {listen.next.show ? <span className="text-parch/45"> · {listen.next.show}</span> : null}
              </p>
              <EpisodeLog id={listen.next.id} started={!!listen.next.started} minutes={listen.next.minutes} spotify={listen.next.spotify} />
            </div>
          )}
          {!listen.next && <p className="mt-2 text-sm text-parch/60">The queue is empty — find an episode.</p>}
        </section>

        <details className="r-card p-5">
          <summary className="cursor-pointer list-none font-mono text-sm text-parch/80 hover:text-parch">+ a highlight</summary>
          <div className="mt-4">
            <HighlightForm books={desk.map((b) => ({ id: b.id, title: b.title }))} defaultBook={reading[0]?.book.id} />
          </div>
        </details>
      </div>
    </div>
  );
}
