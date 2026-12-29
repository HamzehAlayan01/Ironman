import { OwlSays } from "@/components/OwlSays";
import { AddPlanned, LoadMyList, PlanItemActions } from "@/components/PlanForms";
import { BooksByMonth, PagesByWeek } from "@/components/ReadCharts";
import { fmtDay } from "@/lib/dates";
import { getRead } from "@/lib/readData";
import { byMonth, MONTHS, PACE_LINE, stateOf, weeklyPages, windowOf, type ItemState, type PlanItem } from "@/lib/readPlan";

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
  const { data, list } = await getRead();
  const { progress: p, month, carried, milestones, gear, mood, lines } = list;

  if (!list.has) {
    return (
      <section className="r-card mx-auto max-w-2xl p-6">
        <OwlSays mood="calm" gear={[]} lines={["36 lamps on the canal, all dark. Let's light the first one.", "Load the list and I'll keep watch."]} />
        <h2 className="mt-4 font-serif text-3xl text-snow">The 2027 list</h2>
        <p className="mt-2 text-sm text-snow/70">
          Twelve long books, one a month, and twenty-four short ones, one every two weeks. Every book you finish lights a gas lamp on the canal behind
          this page.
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

  return (
    <div className="space-y-4">
      {/* the year: lamps, the pace, the owl */}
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
                <li key={r.item.id} className={`rounded-xl border p-4 ${r.state === "done" ? "border-gild/30 bg-gild/[0.04]" : r.item.slot === "long" ? "border-lamp/25 bg-black/20" : "border-lilac/10 bg-black/15"}`}>
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="font-mono text-[10px] uppercase tracking-[0.16em] text-snow/45">{slotWord(r.item)}</div>
                      <h3 className="mt-1 font-serif text-xl leading-tight text-snow">{r.item.title}</h3>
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
                  {r.state === "done" && <p className="mt-2 font-mono text-[11px] text-gild">finished{r.book?.finished ? ` ${fmtDay(r.book.finished)}` : ""} · lamp lit</p>}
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
                      {i.title}
                      <span className="font-mono text-[11px] text-snow/40"> · {MONTHS[i.month - 1]}</span>
                    </span>
                    <PlanItemActions id={i.id} state={stateOf(i, data.books).state} month={i.month} slot={i.slot} />
                  </li>
                ))}
              </ul>
            </section>
          )}

          {/* the whole year, month by month */}
          <section className="r-card p-5">
            <div className="r-label">the year</div>
            <div className="mt-3 divide-y divide-lilac/10">
              {MONTHS.map((name, k) => {
                const its = plan.filter((i) => i.month === k + 1).sort((a, b) => (a.slot === b.slot ? a.sort - b.sort : a.slot === "long" ? -1 : 1));
                const doneN = its.filter((i) => stateOf(i, data.books).state === "done").length;
                const isNow = k + 1 === month.month;
                return (
                  <details key={name} open={isNow} className="group py-2.5">
                    <summary className="flex cursor-pointer list-none items-center gap-3">
                      <span className={`w-24 shrink-0 font-mono text-xs ${isNow ? "font-bold text-lamp" : "text-snow/60"}`}>{name}</span>
                      <span className="flex gap-1.5">
                        {its.map((i) => (
                          <span key={i.id} className={`r-lamp ${stateOf(i, data.books).state === "done" ? "on" : ""}`} />
                        ))}
                      </span>
                      <span className="min-w-0 flex-1 truncate font-serif text-sm italic text-snow/70">{its.find((i) => i.slot === "long")?.title ?? ""}</span>
                      <span className="font-mono text-[11px] tabular-nums text-snow/40">
                        {doneN}/{its.length}
                      </span>
                    </summary>
                    <ul className="mt-3 space-y-3 border-l border-lilac/10 pl-3">
                      {its.map((i) => {
                        const s = stateOf(i, data.books);
                        return (
                          <li key={i.id} className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
                            <div className="min-w-0">
                              <span className={`font-serif text-base ${s.state === "done" ? "text-gild" : "text-snow"}`}>{i.title}</span>
                              <span className="block font-mono text-[11px] text-snow/45">
                                {i.author ? `${i.author} · ` : ""}
                                {slotWord(i)} · {STATE_WORD[s.state]}
                                {s.state === "reading" ? ` ${Math.round(s.pct * 100)}%` : ""}
                              </span>
                            </div>
                            <PlanItemActions id={i.id} state={s.state} month={i.month} slot={i.slot} />
                          </li>
                        );
                      })}
                      {its.length === 0 && <li className="font-mono text-[11px] text-snow/40">nothing planned</li>}
                    </ul>
                  </details>
                );
              })}
            </div>
          </section>
        </div>

        <div className="space-y-4">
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

          {/* milestones: they dress the owl and change the canal */}
          <section className="r-card p-5">
            <div className="r-label">milestones · rewards</div>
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
                      {m.earned ? "earned: " : "reward: "}
                      {m.reward}
                    </p>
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
                      <span className={`font-serif text-base ${s.state === "done" ? "text-gild" : "text-snow/90"}`}>{i.title}</span>
                      <span className="block font-mono text-[11px] text-snow/40">
                        {i.author ?? ""} · {STATE_WORD[s.state]}
                      </span>
                    </div>
                    <PlanItemActions id={i.id} state={s.state} month={0} slot="bonus" />
                  </li>
                );
              })}
            </ul>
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
