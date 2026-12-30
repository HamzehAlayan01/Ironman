import Link from "next/link";
import { Bookshelf } from "@/components/Bookshelf";
import { yearShelf, yearStart } from "@/lib/shelf";
import { OwlSays } from "@/components/OwlSays";
import { PlanBoard, type BoardItem } from "@/components/PlanBoard";
import { BonusForm } from "@/components/BookNotebook";
import { AddPlanned, FairButtons, LoadMyList, PlanItemActions, TreatTick } from "@/components/PlanForms";
import { BooksByMonth, PagesByWeek } from "@/components/ReadChartsLazy";
import { fmtDay } from "@/lib/dates";
import { getRead } from "@/lib/readData";
import { byMonth, fair, MONTHS, PACE_LINE, stateOf, weeklyPages, windowOf, type ItemState, type PlanItem } from "@/lib/readPlan";

export const metadata = { title: "read · 2027" };

const STATE_WORD: Record<ItemState, string> = { done: "finished", reading: "reading", waiting: "on the pile", dropped: "let go", none: "not started" };

function Lamps({ total, lit, now }: { total: number; lit: number; now?: number }) {
  return (
    <div className="flex flex-wrap gap-[7px]" aria-label={`${lit} of ${total} lamps lit`}>
      {[...Array(total)].map((_, i) => (
        <span key={i} className={`r-lamp ${i < lit ? "on" : ""} ${now != null && i === lit && lit < total ? "now" : ""}`} />
      ))}
    </div>
  );
}

function slotWord(i: PlanItem) {
  const w = windowOf(i);
  if (!w) return "bonus";
  if (i.slot === "long") return `the long one · all of ${MONTHS[i.month - 1]}`;
  return `short · ${Number(w.start.slice(8))}–${Number(w.end.slice(8))} ${MONTHS[i.month - 1].slice(0, 3)}`;
}

export default async function ReadList() {
  const { data, list, rhythm } = await getRead();
  const { progress: p, month, carried, milestones, gear, mood, lines } = list;

  if (!list.has) {
    return (
      <section className="r-card mx-auto max-w-2xl p-6">
        <OwlSays mood="calm" gear={[]} lines={["Thirty-six proof copies, all blank. Let's colour the first one.", "Load the list and I'll keep watch."]} />
        <h2 className="mt-4 font-serif text-3xl text-snow">The 2027 list</h2>
        <p className="mt-2 text-sm text-snow/70">
          Twelve long books, one a month, and twenty-four short ones, one every two weeks. Every book you finish takes its real colours on the shelf.
        </p>
        <div className="mt-5">
          {data.planMissing ? (
            <p className="font-mono text-xs text-lilac">
              One step first: run the new read_plan part of supabase/schema.sql in Supabase (SQL editor), then come back.
            </p>
          ) : (
            <LoadMyList />
          )}
        </div>
      </section>
    );
  }

  const plan = data.plan;
  const months = byMonth(plan, data.books);
  const weeks = weeklyPages(data.sessions, data.today, 12);
  const bonus = plan.filter((i) => i.slot === "bonus");
  const pct = (x: number) => `${Math.min(100, (x / Math.max(1, p.total)) * 100)}%`;
  const board = (slot: "long" | "short"): BoardItem[] =>
    plan
      .filter((i) => i.slot === slot)
      .sort((a, b) => a.month - b.month || a.sort - b.sort)
      .map((i) => {
        const st = stateOf(i, data.books);
        return { id: i.id, title: i.title, author: i.author, state: st.state, pct: st.pct };
      });
  const treats = new Set(data.settings.treats ?? []);
  const bookFair = fair(rhythm.booksYear, data.settings.fair_bought ?? 0);

  const shelf = yearShelf(plan, data.books);
  // where today sits on the year ruler: 0 before 2027 (December counts toward it), else month + how far into it
  const todayAt =
    data.today < "2027-01-01" ? 0 : (Number(data.today.slice(5, 7)) - 1 + (Number(data.today.slice(8)) - 1) / new Date(Date.UTC(2027, Number(data.today.slice(5, 7)), 0)).getUTCDate()) / 12;
  const status = (
    <>
      <div>
        <div className="k">books in 2027</div>
        <div className="v">
          <b>{p.done}</b> of {p.total} finished{p.reading > 0 ? ` · ${p.reading} under way` : ""}
        </div>
      </div>
      <div>
        <div className="k">{month.name}</div>
        <div className="v">{month.rows.map((r) => r.item.title.replace(/^The /, "")).join(", ")}</div>
      </div>
      <div>
        <div className="k">pace</div>
        <div className="v">
          <b>{p.pace.charAt(0).toUpperCase() + p.pace.slice(1)}</b>
          {Math.round(p.expected) > 0 ? ` — the list expects ${Math.round(p.expected)} by today` : p.expected > 0 ? " — the first book is due soon" : " — the year starts on 1 January"}
        </div>
      </div>
      <div>
        <div className="k">the book fair</div>
        <div className="v">
          {bookFair.left > 0 ? `${bookFair.left} book${bookFair.left === 1 ? "" : "s"} to buy in October` : bookFair.earned > 0 ? "all bought — read on" : "every book finished earns one"}
        </div>
      </div>
    </>
  );

  return (
    <div className="space-y-4">
      <Bookshelf books={shelf} start={yearStart(shelf)} ruler="year" status={status} todayAt={todayAt} />
      {/* the year: the pace, the owl */}
      <section className="r-card p-5 md:p-6">
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)] lg:items-center">
          <OwlSays mood={mood} gear={gear} lines={lines} />
          <div>
            <div className="r-label">the 2027 list</div>
            <p className="mt-1 flex flex-wrap items-baseline gap-x-3">
              <span className="display text-6xl tabular-nums text-snow">{p.done}</span>
              <span className="font-serif text-2xl text-snow/60">of {p.total} books</span>
              {p.reading > 0 && <span className="font-mono text-xs text-snow/50">· {p.reading} on the desk</span>}
            </p>
            <div className="mt-4">
              <Lamps total={p.total} lit={p.lamps} now={p.lamps} />
            </div>
            <div className="relative mt-4">
              <div className="r-track h-2 overflow-hidden rounded-full">
                <div className="r-fill h-full rounded-full" style={{ width: pct(p.done) }} />
              </div>
              {p.expected > 0 && (
                <span className="absolute -top-1 h-4 w-0.5 rounded bg-lamp" style={{ left: pct(p.expected) }} title={`the list expects ${p.expected} by today`} />
              )}
            </div>
            <p className="mt-2 font-mono text-[11px] text-snow/55">
              {PACE_LINE[p.pace]}
              {p.expected > 0 ? ` · the list expects ${p.expected} by today` : " · the list starts on 1 January"}
              {p.pages > 0 ? ` · ${p.pages.toLocaleString()} pages finished` : ""}
            </p>
          </div>
        </div>
      </section>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[1.25fr_1fr]">
        <div className="space-y-4">
          {/* this month's three */}
          <section className="r-card p-5">
            <div className="flex items-baseline justify-between">
              <div className="r-label">this month · {month.name}</div>
              <div className="font-mono text-[11px] text-snow/45">
                {month.rows.filter((r) => r.state === "done").length}/{month.rows.length} finished
              </div>
            </div>
            <ul className="mt-4 space-y-4">
              {month.rows.map((r) => (
                <li key={r.item.id} className={`rounded-xl border p-4 ${r.state === "done" ? "border-gild/30 bg-gild/[0.04]" : r.item.slot === "long" ? "border-lamp/25 bg-black/[0.045]" : "border-lilac/10 bg-black/[0.045]"}`}>
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="font-mono text-[10px] uppercase tracking-[0.16em] text-snow/45">{slotWord(r.item)}</div>
                      <h3 className="mt-1 font-serif text-xl leading-tight text-snow">
                        <Link href={`/read/book/${r.item.id}`} className="underline-offset-4 hover:underline">
                          {r.item.title}
                        </Link>
                      </h3>
                      {r.item.author && <p className="mt-0.5 font-mono text-[11px] text-snow/50">{r.item.author}</p>}
                    </div>
                    <span className={`r-lamp mt-1 shrink-0 ${r.state === "done" ? "on" : ""}`} />
                  </div>
                  {r.state === "reading" && (
                    <>
                      <div className="r-track mt-3 h-1.5 overflow-hidden rounded-full">
                        <div className="r-fill h-full rounded-full" style={{ width: `${r.pct * 100}%` }} />
                      </div>
                      <p className="mt-1.5 font-mono text-[11px] text-snow/55">
                        {Math.round(r.pct * 100)}% · {r.late ? `its slot ended ${fmtDay(r.window.end)} — finish it when you can` : `${r.perDay} pages a day finishes it by ${fmtDay(r.window.end)}`}
                      </p>
                    </>
                  )}
                  {r.state === "done" && <p className="mt-2 font-mono text-[11px] text-gild">finished{r.book?.finished ? ` ${fmtDay(r.book.finished)}` : ""} · on the shelf</p>}
                  {(r.state === "none" || r.state === "waiting") && (
                    <p className="mt-2 font-mono text-[11px] text-snow/50">
                      {data.today < r.window.start ? `starts ${fmtDay(r.window.start)}` : `${r.perDay} pages a day from today finishes it by ${fmtDay(r.window.end)}`}
                    </p>
                  )}
                  <div className="mt-3">
                    <PlanItemActions id={r.item.id} state={r.state} month={r.item.month} slot={r.item.slot} />
                  </div>
                </li>
              ))}
            </ul>
          </section>

          {carried.length > 0 && (
            <section className="r-card p-5">
              <div className="r-label">carried over · no rush</div>
              <ul className="mt-3 space-y-3">
                {carried.map((i) => (
                  <li key={i.id} className="flex flex-wrap items-center justify-between gap-2">
                    <span className="min-w-0 text-sm text-snow/85">
                      <Link href={`/read/book/${i.id}`} className="underline-offset-4 hover:underline">
                        {i.title}
                      </Link>
                      <span className="font-mono text-[11px] text-snow/40"> · {MONTHS[i.month - 1]}</span>
                    </span>
                    <PlanItemActions id={i.id} state={stateOf(i, data.books).state} month={i.month} slot={i.slot} />
                  </li>
                ))}
              </ul>
            </section>
          )}

          {/* the reading order: drag and drop */}
          <section className="r-card p-5">
            <PlanBoard long={board("long")} short={board("short")} now={month.month} />
          </section>
        </div>

        <div className="space-y-4">
          {/* the October book fair: every book read earns one book */}
          <section className="r-card relative overflow-hidden p-5">
            <div aria-hidden className="pointer-events-none absolute -right-10 -top-10 size-40 rounded-full bg-lamp/15 blur-2xl" />
            <div className="r-label">amman book fair · october</div>
            <p className="mt-2 flex flex-wrap items-baseline gap-x-2">
              <span className="display text-5xl tabular-nums text-lamp">{bookFair.left}</span>
              <span className="font-serif text-xl text-snow/80">book{bookFair.left === 1 ? "" : "s"} to buy</span>
            </p>
            <p className="mt-1 font-mono text-[11px] text-snow/55">
              every book you finish earns one · {bookFair.earned} earned · {bookFair.bought} bought
            </p>
            <div className="mt-3 flex flex-wrap gap-1.5" aria-hidden>
              {[...Array(Math.min(40, bookFair.earned))].map((_, i) => (
                <span key={i} className={`h-5 w-3 rounded-[2px] ${i < bookFair.bought ? "bg-snow/15" : "bg-gradient-to-b from-lamp to-[#ff7a59]"}`} />
              ))}
            </div>
            <div className="mt-4">
              <FairButtons left={bookFair.left} bought={bookFair.bought} />
            </div>
          </section>

          <section className="r-card p-5">
            <div className="flex items-baseline justify-between">
              <div className="r-label">books by month</div>
              <div className="font-mono text-[11px] text-snow/40">lit of 3</div>
            </div>
            <div className="mt-3">
              <BooksByMonth data={months} current={month.month} />
            </div>
          </section>

          <section className="r-card p-5">
            <div className="flex items-baseline justify-between">
              <div className="r-label">pages a week</div>
              <div className="font-mono text-[11px] text-snow/40">last 12 weeks · Sat–Fri</div>
            </div>
            <div className="mt-3">
              <PagesByWeek data={weeks} />
            </div>
          </section>

          {/* milestones: they dress the owl */}
          <section className="r-card p-5">
            <div className="r-label">milestones · the coffee and reading corner</div>
            <ul className="mt-4 space-y-3">
              {milestones.map((m) => (
                <li key={m.id} className="flex items-start gap-3">
                  <span
                    className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full border font-mono text-[10px] font-bold ${
                      m.earned ? "border-gild bg-gild/15 text-gild shadow-[0_0_18px_-4px_#e8c77a]" : "border-lilac/15 text-snow/40"
                    }`}
                  >
                    {m.code}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-baseline justify-between gap-2">
                      <span className={`text-sm font-semibold ${m.earned ? "text-snow" : "text-snow/75"}`}>{m.name}</span>
                      <span className="font-mono text-[10px] tabular-nums text-snow/40">
                        {m.have}/{m.need}
                      </span>
                    </div>
                    <p className="font-mono text-[11px] text-snow/45">{m.desc}</p>
                    <div className="r-track mt-1.5 h-1 overflow-hidden rounded-full">
                      <div className={`${m.earned ? "r-gold" : "r-fill"} h-full rounded-full`} style={{ width: `${(m.have / m.need) * 100}%` }} />
                    </div>
                    <p className={`mt-1 text-xs ${m.earned ? "text-gild" : "text-lilac/70"}`}>
                      {m.earned ? "earned: " : "in the room: "}
                      {m.reward}
                    </p>
                    <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1">
                      <p className={`text-xs ${m.earned ? "text-lamp" : "text-snow/50"}`}>
                        <span className="font-mono text-[10px] uppercase tracking-wider opacity-70">for the corner · </span>
                        {m.treat}
                      </p>
                      {m.earned && <TreatTick id={m.id} had={treats.has(m.id)} />}
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          </section>

          <section className="r-card p-5">
            <div className="r-label">bonus shelf · when you&apos;re ahead</div>
            <ul className="mt-3 space-y-3">
              {bonus.map((i) => {
                const s = stateOf(i, data.books);
                return (
                  <li key={i.id} className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
                    <div className="min-w-0">
                      <Link href={`/read/book/${i.id}`} className={`font-serif text-base underline-offset-4 hover:underline ${s.state === "done" ? "text-gild" : "text-snow/90"}`}>
                        {i.title}
                      </Link>
                      <span className="block font-mono text-[11px] text-snow/40">
                        {i.author ?? ""} · {STATE_WORD[s.state]}
                      </span>
                    </div>
                    <PlanItemActions id={i.id} state={s.state} month={0} slot="bonus" />
                  </li>
                );
              })}
            </ul>
            {bonus.length === 0 && <p className="font-serif text-sm italic text-snow/50">Books beyond the 36 live here — they still light your way.</p>}
            <details className="mt-4 border-t border-lilac/10 pt-3" open={bonus.length === 0}>
              <summary className="cursor-pointer list-none font-mono text-sm text-lamp hover:text-snow">+ add a bonus book</summary>
              <div className="mt-3">
                <BonusForm />
              </div>
            </details>
          </section>

          <details className="r-card p-5">
            <summary className="cursor-pointer list-none font-mono text-sm text-snow/80 hover:text-snow">+ a book on the list</summary>
            <div className="mt-4">
              <AddPlanned month={month.month} />
            </div>
          </details>
        </div>
      </div>
    </div>
  );
}
