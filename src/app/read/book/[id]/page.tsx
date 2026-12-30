import Link from "next/link";
import { notFound } from "next/navigation";
import { Notebook, PlanOpen, Takeaways, ToBonus } from "@/components/BookNotebook";
import { ShelfCover } from "@/components/Bookshelf";
import { asShelf, planAsShelf } from "@/lib/shelf";
import { BookActions, ChangeCover, HighlightActions, HighlightForm, LogReading } from "@/components/ReadForms";
import { fmtDay } from "@/lib/dates";
import { bookStats, forLabels, guessMode, phaseOf } from "@/lib/notebook";
import { KIND_LABEL } from "@/lib/read";
import { getBook } from "@/lib/readData";
import { MONTHS } from "@/lib/readPlan";

export const metadata = { title: "book · read" };

const TABS = [
  { t: "notebook", label: "notebook" },
  { t: "notes", label: "notes & quotes" },
  { t: "takeaways", label: "takeaways" },
  { t: "progress", label: "progress" },
] as const;
type Tab = (typeof TABS)[number]["t"];

const hm = (min: number) => `${Math.floor(min / 60)}h ${String(Math.round(min % 60)).padStart(2, "0")}m`;

/** One book: where you're at, and a notebook that fits the kind of book it is. */
export default async function BookPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ t?: string }> }) {
  const [{ id }, { t }] = await Promise.all([params, searchParams]);
  const got = await getBook(id);
  if (!got) notFound();
  const { view, book, item, notebook, sessions, highlights, takeaways, allTakeaways, reading } = got;
  const demo = view.data.demo;
  const title = book?.title ?? item!.title;
  const author = book?.author ?? item?.author ?? null;
  const tab: Tab = TABS.some((x) => x.t === t) ? (t as Tab) : "notebook";
  const slot = item
    ? item.slot === "bonus"
      ? "bonus shelf"
      : `${item.slot === "long" ? "long book" : "short book"} · ${MONTHS[item.month - 1]}`
    : null;
  const mode = notebook.mode ?? guessMode(title, author);

  // a list book that isn't on the shelf yet
  if (!book)
    return (
      <div className="grid gap-8 pt-6 md:grid-cols-[1.1fr_0.9fr] md:gap-[4vw] md:pt-10">
        <div className="space-y-5 self-center">
          <Link href="/read/list" className="p-lbl text-[color:var(--acc)] opacity-80 hover:opacity-100">
            ← THE 2027 LIST
          </Link>
          <div className="p-lbl text-[color:var(--acc)]">{author}</div>
          <h1 className="p-h text-5xl leading-[0.98] md:text-7xl">{title}</h1>
          <div className="p-lbl text-[color:var(--muted)]">
            {slot} / ABOUT {item!.pages} PAGES / NOT STARTED
          </div>
          <p className="max-w-[46ch] font-serif text-lg leading-relaxed">Start it when its turn comes — or open its notebook now and write why you&apos;re reading it.</p>
          <PlanOpen planId={item!.id} demo={demo} />
        </div>
        <div className="order-first mx-auto aspect-[2/3] h-[38svh] md:order-none md:h-[72vh]" style={{ containerType: "inline-size" }}>
          <ShelfCover b={planAsShelf(item!)} className="bs-big" />
        </div>
      </div>
    );

  const audio = book.kind === "audio";
  const st = bookStats(book, sessions, view.data.today, audio);
  const amount = (n: number) => (audio ? hm(n) : `${n} p`);
  const byDay = [...sessions].sort((a, b) => b.date.localeCompare(a.date));
  const quotes = highlights.filter((h) => h.kind === "highlight" || h.kind === "quote");
  const notes = highlights.filter((h) => h.kind === "note" || h.kind === "thought");

  return (
    <div className="space-y-4">
      <Link href={item ? "/read/list" : "/read/shelf"} className="font-mono text-[11px] text-snow/50 hover:text-snow">
        ← {item ? "the 2027 list" : "the shelf"}
      </Link>

      {/* where you're at: the title set big beside its cover, like the shelf's open sheet */}
      <section className="grid gap-8 pt-2 md:grid-cols-[1.1fr_0.9fr] md:gap-[4vw]">
        <div className="space-y-4 self-center">
          <div className="p-lbl text-[color:var(--acc)]">{author ?? ""}</div>
          <h1 className="p-h text-5xl leading-[0.98] md:text-7xl">{title}</h1>
          <div className="p-lbl text-[color:var(--muted)]">
            {slot ? `${book.kind === "audio" ? "audiobook · " : ""}${slot}` : KIND_LABEL[book.kind]} / {audio ? hm(book.pages) : `${book.pages} pages`}
            {book.status === "done" && book.finished ? ` / finished ${fmtDay(book.finished)}` : ""}
            {book.status === "queue" ? " / on the pile" : ""}
            {book.status === "dropped" ? " / let go" : ""}
          </div>
          <div>
            <div className="r-track h-[3px]">
              <div className="r-fill h-full" style={{ width: `${st.pct}%` }} />
            </div>
            <p className="mt-2 font-serif text-lg tabular-nums">
              {audio ? `${hm(book.current)} of ${hm(book.pages)}` : `Page ${book.current} of ${book.pages}`} — {st.pct}%
            </p>
          </div>
        </div>
        <div className="order-first mx-auto aspect-[2/3] h-[38svh] md:order-none md:h-[72vh]" style={{ containerType: "inline-size" }}>
          <ShelfCover b={asShelf(book)} className="bs-big" />
        </div>
      </section>

      <section className="r-card p-5 md:p-6">
        {book.status === "reading" && (
          <div className="mt-5 grid gap-4 md:grid-cols-[1fr_1fr]">
            <div className="rounded-xl bg-black/[0.045] px-4 py-3">
              {reading && reading.today.pages > 0 ? (
                <p className="flex flex-wrap items-baseline gap-x-2">
                  <span className="display text-4xl tabular-nums text-snow">{reading.today.pages}</span>
                  <span className="font-mono text-sm text-snow/60">{audio ? "min" : "pages"} today</span>
                </p>
              ) : (
                <p className="font-serif text-lg italic text-snow/80">Today&apos;s share is read.</p>
              )}
              <p className="mt-1 font-mono text-[11px] text-snow/50">
                {reading ? `${reading.today.slid ? "slid to" : "finishes"} ${fmtDay(reading.today.finish)}` : ""}
                {st.eta ? ` · at your pace ${fmtDay(st.eta)}` : ""}
              </p>
              <p className="mt-1 font-mono text-[11px] text-snow/40">
                {st.daysIn} days in · {st.readingDays} reading days · {audio ? `${Math.round(st.perDay)} min` : `${st.perDay} p`} a day · {amount(st.left)} left
              </p>
            </div>
            <LogReading book={book} />
          </div>
        )}
        <div className="mt-4 flex flex-wrap items-start gap-3">
          <BookActions book={book} />
          <ChangeCover book={book} />
          {!item && <ToBonus bookId={book.id} demo={demo} />}
        </div>
      </section>

      <nav className="flex flex-wrap gap-1 rounded-xl border border-lilac/10 bg-black/[0.045] p-1 font-mono text-[13px]">
        {TABS.map((x) => (
          <Link key={x.t} href={`/read/book/${id}?t=${x.t}`} className={`rounded-lg px-3 py-1.5 transition ${tab === x.t ? "bg-snow text-night" : "text-snow/65 hover:text-snow"}`}>
            {x.label}
            {x.t === "takeaways" && takeaways.length ? ` · ${takeaways.length}` : ""}
            {x.t === "notes" && highlights.length ? ` · ${highlights.length}` : ""}
          </Link>
        ))}
      </nav>

      {tab === "notebook" && (
        <Notebook
          key={book.id}
          bookId={book.id}
          mode={notebook.mode}
          guess={guessMode(title, author)}
          fields={notebook.fields}
          rating={notebook.rating}
          takeaway={book.takeaway}
          change={book.change}
          phase={phaseOf(book.status)}
          demo={demo}
          missing={notebook.missing}
        />
      )}

      {tab === "notes" && (
        <div className="grid gap-4 lg:grid-cols-[1fr_1fr]">
          <div className="r-card space-y-2 p-5">
            <div className="r-label">add while you read</div>
            <p className="font-serif text-sm italic text-snow/60">
              Quotes word for word; notes and thoughts in your own words. The page ({audio ? "or the minute" : "or chapter page"}) helps you find it again.
            </p>
            <HighlightForm books={[{ id: book.id, title: book.title }]} defaultBook={book.id} />
          </div>
          <div className="space-y-4">
            <Stream title="quotes" items={quotes} />
            <Stream title="notes & thoughts" items={notes} />
          </div>
        </div>
      )}

      {tab === "takeaways" && <Takeaways bookId={book.id} items={takeaways} labels={forLabels(allTakeaways)} mode={mode} demo={demo} />}

      {tab === "progress" && (
        <div className="r-card p-5">
          <div className="r-label">every session</div>
          {byDay.length ? (
            <ul className="mt-3 divide-y divide-lilac/10">
              {byDay.map((s) => {
                const n = audio ? s.minutes || s.pages : s.pages;
                const max = Math.max(...byDay.map((x) => (audio ? x.minutes || x.pages : x.pages)), 1);
                return (
                  <li key={s.id} className="flex items-center gap-3 py-2 font-mono text-xs text-snow/75">
                    <span className="w-28 shrink-0">{fmtDay(s.date)}</span>
                    <span className="h-1.5 rounded-full bg-lilac/60" style={{ width: `${Math.max(4, (n / max) * 60)}%` }} />
                    <span className="tabular-nums">{audio ? `${n} min` : `${n} p`}</span>
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="mt-2 font-serif italic text-snow/55">No sessions logged yet.</p>
          )}
          <p className="mt-4 font-mono text-[11px] text-snow/45">
            {book.started ? `started ${fmtDay(book.started)}` : "not started"}
            {book.target && book.status === "reading" ? ` · aiming for ${fmtDay(book.target)}` : ""}
            {` · ${amount(st.logged)} logged here`}
          </p>
        </div>
      )}
    </div>
  );
}

function Stream({ title, items }: { title: string; items: { id: string; text: string; page: number | null; thought: string | null; to_42k: boolean; kind: string }[] }) {
  return (
    <div className="r-card p-5">
      <div className="r-label">
        {title} · {items.length}
      </div>
      {items.length ? (
        <ul className="mt-3 space-y-4">
          {items.map((h) => (
            <li key={h.id} className="space-y-1.5">
              <p className={`font-serif text-[17px] leading-snug text-snow ${h.kind === "quote" || h.kind === "highlight" ? "border-l-2 border-lamp/60 pl-3 italic" : ""}`}>{h.text}</p>
              {h.thought && <p className="font-serif text-sm text-snow/65">— {h.thought}</p>}
              <div className="flex flex-wrap items-center gap-2 font-mono text-[11px] text-snow/40">
                {h.page != null && <span>p. {h.page}</span>}
                <HighlightActions id={h.id} to42k={h.to_42k} />
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-2 font-serif text-sm italic text-snow/45">none yet</p>
      )}
    </div>
  );
}
