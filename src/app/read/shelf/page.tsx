import { Cover, Spine } from "@/components/ReadBits";
import { AddBook, BookActions, DrawBook, FinishCard } from "@/components/ReadForms";
import { fmtShort } from "@/lib/dates";
import { KIND_LABEL, readingYear } from "@/lib/read";
import { getRead } from "@/lib/readData";

export const metadata = { title: "shelf · read" };

export default async function Shelf() {
  const { data, badges, rhythm, candles } = await getRead();
  const { books, settings, today } = data;
  const desk = books.filter((b) => b.status === "reading");
  const pile = books.filter((b) => b.status === "queue");
  const done = books.filter((b) => b.status === "done" && b.finished).sort((a, b) => (a.finished! < b.finished! ? -1 : 1));
  const dropped = books.filter((b) => b.status === "dropped");
  const years = [...new Set(done.map((b) => readingYear(b.finished!)))].sort().reverse();
  if (!years.includes(readingYear(today))) years.unshift(readingYear(today));

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-[1fr_1.3fr]">
      <div className="space-y-4">
        <section className="r-card p-5">
          <div className="r-label mb-3">add a book</div>
          <AddBook />
        </section>

        <section className="r-card p-5">
          <div className="r-label mb-3">draw from the pile</div>
          <DrawBook pile={pile} />
        </section>

        <section className="r-card p-5">
          <div className="flex items-baseline justify-between">
            <div className="r-label">the pile</div>
            <div className="font-mono text-[11px] text-parch/45">
              {pile.length} book{pile.length === 1 ? "" : "s"}
            </div>
          </div>
          <ul className="mt-3 divide-y divide-rose/[0.07]">
            {pile.map((b) => (
              <li key={b.id} className="py-2.5">
                <details>
                  <summary className="flex cursor-pointer list-none items-center gap-3">
                    <Cover book={b} className="h-14 w-9" />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-serif text-base text-parch">{b.title}</span>
                      <span className="block truncate font-mono text-[11px] text-parch/45">
                        {b.author ?? "—"} · {b.pages} {b.kind === "audio" ? "min" : "p"} · {KIND_LABEL[b.kind]}
                      </span>
                    </span>
                  </summary>
                  <div className="mt-3">
                    <BookActions book={b} />
                  </div>
                </details>
              </li>
            ))}
            {pile.length === 0 && <li className="py-2 font-mono text-xs text-parch/50">Nothing waiting.</li>}
          </ul>
        </section>
      </div>

      <div className="space-y-4">
        {desk.length > 0 && (
          <section className="r-card p-5">
            <div className="r-label">on the desk</div>
            <ul className="mt-3 divide-y divide-rose/[0.07]">
              {desk.map((b) => (
                <li key={b.id} className="py-2.5">
                  <details>
                    <summary className="flex cursor-pointer list-none items-center gap-3">
                      <Cover book={b} className="h-14 w-9" />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate font-serif text-base text-parch">{b.title}</span>
                        <span className="block truncate font-mono text-[11px] text-parch/45">
                          {b.current}/{b.pages} · {KIND_LABEL[b.kind]}
                          {b.target ? ` · by ${fmtShort(b.target)}` : ""}
                        </span>
                      </span>
                    </summary>
                    <div className="mt-3">
                      <BookActions book={b} />
                    </div>
                  </details>
                </li>
              ))}
            </ul>
          </section>
        )}

        {years.map((y) => {
          const row = done.filter((b) => readingYear(b.finished!) === y);
          const isNow = y === readingYear(today);
          return (
            <section key={y} className="r-card p-5">
              <div className="flex items-baseline justify-between">
                <div className="r-label">{y === "2027" ? "2027 · from December 2026" : y}</div>
                <div className="font-mono text-[11px] text-parch/45">
                  {row.length}
                  {isNow ? ` / ${settings.year_books}` : ""} books · {row.reduce((a, b) => a + (b.kind === "audio" ? 0 : b.pages), 0).toLocaleString()} pages
                </div>
              </div>
              {/* the shelf itself */}
              <div className="mt-4 flex min-h-40 flex-wrap items-end gap-[3px] border-b-[6px] border-[#3a2226] pb-0 shadow-[0_8px_0_-2px_#1a0d10]">
                {row.map((b) => (
                  <Spine key={b.id} book={b} />
                ))}
                {row.length === 0 && <span className="pb-3 font-serif text-sm italic text-parch/40">The first spine goes here.</span>}
              </div>
              {row.some((b) => b.takeaway || b.change) && (
                <ul className="mt-4 space-y-3">
                  {row
                    .filter((b) => b.takeaway || b.change)
                    .reverse()
                    .map((b) => (
                      <li key={b.id}>
                        <p className="font-serif text-sm italic text-parch/85">{b.title}</p>
                        {b.takeaway && <p className="text-sm text-parch/70">idea · {b.takeaway}</p>}
                        {b.change && <p className="text-sm text-rose/75">change · {b.change}</p>}
                      </li>
                    ))}
                </ul>
              )}
              {row.length > 0 && (
                <details className="mt-3">
                  <summary className="cursor-pointer list-none font-mono text-[11px] text-parch/45 hover:text-parch">notes on a finished book ↓</summary>
                  <div className="mt-3 space-y-3">
                    {row
                      .filter((b) => !b.takeaway && !b.change)
                      .slice(-3)
                      .map((b) => (
                        <FinishCard key={b.id} book={b} />
                      ))}
                  </div>
                </details>
              )}
            </section>
          );
        })}

        <section className="r-card p-5">
          <div className="flex items-baseline justify-between">
            <div className="r-label">marks</div>
            <div className="font-mono text-[11px] text-parch/45">
              chapter {rhythm.chapter.roman} · best day {rhythm.best} pages
            </div>
          </div>
          <ul className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
            {badges.map((b) => (
              <li key={b.id} className={`rounded-xl border p-3 ${b.earned ? "border-crimson/50 bg-wine/30" : "border-rose/10 opacity-50"}`} title={b.desc}>
                <div className={`font-mono text-lg font-bold ${b.earned ? "text-rose" : "text-parch/40"}`}>{b.code}</div>
                <div className="mt-1 text-xs text-parch/85">{b.name}</div>
                <div className="font-mono text-[10px] text-parch/40">{b.desc}</div>
              </li>
            ))}
          </ul>
          <div className="r-label mt-5">candles</div>
          <ul className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-3">
            {candles.map((c) => (
              <li key={c.id} className={`rounded-xl border px-3 py-2 ${c.unlocked ? "border-crimson/40 bg-wine/20" : "border-rose/10 opacity-50"}`}>
                <div className="text-xs text-parch/90">{c.name}</div>
                <div className="font-mono text-[10px] text-parch/45">{c.unlocked ? "lit on today's books" : c.how}</div>
              </li>
            ))}
          </ul>
        </section>

        {dropped.length > 0 && (
          <details className="r-card p-5">
            <summary className="cursor-pointer list-none r-label">let go · {dropped.length}</summary>
            <p className="mt-2 font-mono text-[11px] text-parch/45">Not every book deserves the end. These don't count against anything.</p>
            <ul className="mt-3 space-y-3">
              {dropped.map((b) => (
                <li key={b.id} className="space-y-2">
                  <p className="font-serif text-sm text-parch/70">{b.title}</p>
                  <BookActions book={b} />
                </li>
              ))}
            </ul>
          </details>
        )}
      </div>
    </div>
  );
}
