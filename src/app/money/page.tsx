import Link from "next/link";
import { CountUp } from "@/components/CountUp";
import { BillBucket, CasualLog, DeleteMove, SplitForm, TransferDone } from "@/components/MoneyForms";
import { DOW, fmtShort } from "@/lib/dates";
import { extraSplit, GROUPS, jd } from "@/lib/money";
import { GROUP_COLOR } from "@/lib/moneyLook";
import { getMoney } from "@/lib/moneyData";

export default async function MoneyWeek() {
  const { data, month, week, goals, cycle, emergency, transfer } = await getMoney();
  const { settings, today } = data;
  const over = week.left < 0;
  const ratio = Math.max(0, Math.min(1, week.spent / Math.max(1, settings.weekly)));
  const peak = Math.max(settings.weekly / 4, ...week.days.map((d) => d.spent));
  const open = goals.filter((j) => j.status !== "done");

  // money that's waiting to go into jars
  const ranked = [...open.filter((j) => j.priority), ...open.filter((j) => !j.priority)];
  const jarOptions = (suggest: Map<string, number>) => [
    ...ranked.map((j) => ({
      id: j.id,
      name: j.name,
      suggest: suggest.get(j.id) ?? 0,
      hint: `${j.priority ? "priority · " : ""}${j.due ? `by ${fmtShort(j.due)} · ` : ""}${jd(j.remaining)} to go`,
    })),
    ...emergency.map((e) => ({ id: e.id, name: e.name, suggest: suggest.get(e.id) ?? 0, hint: `${jd(e.balance)} / ${jd(e.target)}` })),
  ];
  const showLeftover = week.last.counts && !week.last.rolled && week.last.left > 0 && open.length + emergency.length > 0;
  const extra = (amount: number) => new Map(extraSplit(amount, goals).map((x) => [x.jar.id, x.amount] as [string, number]));
  const buckets = GROUPS.filter((g) => g !== "income")
    .map((g) => ({ g, rows: cycle.bills.filter((b) => b.line.grp === g) }))
    .filter((b) => b.rows.length > 0);

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-[1.25fr_1fr]">
      <div className="space-y-4">
        {/* the meter */}
        <section className="m-card p-5">
          <div className="flex items-start justify-between gap-3">
            <div className="m-label">casual · this week</div>
            <div className="font-mono text-[11px] text-cream/45">
              {fmtShort(week.start)} – {fmtShort(week.end)}
            </div>
          </div>
          <div className="mt-3 flex items-end gap-3">
            <span className={`display text-7xl tabular-nums md:text-8xl ${over ? "text-leaf" : "text-cream"}`}>
              <CountUp value={Math.abs(week.left)} decimals={Number.isInteger(week.left) ? 0 : 1} />
            </span>
            <span className="pb-2 font-mono text-sm text-cream/60">
              {over ? (
                <>
                  JD <span className="text-leaf">over</span> the {jd(settings.weekly)}
                </>
              ) : (
                <>
                  / {jd(settings.weekly)} JD <span className="text-cream/45">left</span>
                </>
              )}
            </span>
          </div>
          <div className="wicker mt-4 h-2.5 overflow-hidden rounded-full">
            <div className={`m-fill h-full rounded-full ${over ? "" : ""}`} style={{ width: `${ratio * 100}%` }} />
          </div>

          {/* the week, day by day */}
          <div className="mt-5 grid grid-cols-7 gap-1.5">
            {week.days.map((d) => {
              const isToday = d.date === today;
              const h = d.spent > 0 ? Math.max(8, (d.spent / peak) * 56) : 3;
              return (
                <div key={d.date} className={`flex flex-col items-center gap-1.5 ${d.future ? "opacity-35" : ""}`}>
                  <div className="flex h-14 w-full items-end justify-center">
                    <div
                      className={`w-full max-w-7 rounded-t-md ${d.spent > 0 ? "bg-gradient-to-t from-ember to-leaf" : "bg-cream/15"}`}
                      style={{ height: h }}
                      title={`${jd(d.spent)} JD`}
                    />
                  </div>
                  <span className={`font-mono text-[10px] ${isToday ? "font-bold text-cream" : "text-cream/45"}`}>{DOW[Number(new Date(`${d.date}T12:00:00Z`).getUTCDay())].toLowerCase()}</span>
                  <span className="h-3 font-mono text-[10px] tabular-nums text-cream/55">{d.spent > 0 ? jd(d.spent) : ""}</span>
                </div>
              );
            })}
          </div>

          <p className="mt-4 font-mono text-xs text-cream/55">
            {week.streak > 0 ? (
              <>
                <span className="text-leaf">{week.streak}</span> week{week.streak === 1 ? "" : "s"} in a row under {jd(settings.weekly)}.{" "}
              </>
            ) : null}
            {over
              ? "Over this week. Not a crisis — the limit starts fresh on " + DOW[settings.week_start].toLowerCase() + "."
              : week.spent === 0
                ? "Nothing spent yet this week."
                : `${jd(week.spent)} JD spent so far.`}
          </p>
        </section>

        <section className="m-card p-5">
          <div className="m-label mb-3">spent something</div>
          <CasualLog left={week.left} />
        </section>

        {week.spends.length > 0 && (
          <section className="m-card p-5">
            <div className="m-label mb-2">this week</div>
            <ul className="divide-y divide-cream/[0.06]">
              {week.spends.map((m) => (
                <li key={m.id} className="flex items-center gap-3 py-2">
                  <span className="w-14 font-mono text-[11px] text-cream/45">{DOW[new Date(`${m.date}T12:00:00Z`).getUTCDay()].toLowerCase()}</span>
                  <span className="min-w-0 flex-1 truncate text-sm text-cream/85">{m.note ?? "casual"}</span>
                  <span className="font-mono text-sm tabular-nums text-cream">{jd(m.amount)}</span>
                  <DeleteMove id={m.id} />
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>

      <div className="space-y-4">
        {/* money waiting to go into jars */}
        {cycle.arrivals.map((m) => (
          <section key={m.id} className="m-card border-rust/40 p-5">
            <div className="m-label !text-leaf">{m.note ?? "extra income"} · {fmtShort(m.date)}</div>
            <p className="mt-2 text-lg font-bold text-cream">{jd(m.amount)} JD came in. Move it to savings and give every dinar a job.</p>
            <div className="mt-3">
              <SplitForm tag={`split:${m.id}`} total={m.amount} options={jarOptions(extra(m.amount))} dismissId={m.id} />
            </div>
          </section>
        ))}

        {/* the payday transfer: one number to move into the savings account */}
        {transfer.rows.length > 0 && (
          <section className={`m-card p-5 ${transfer.pending ? "!border-rust/50" : ""}`}>
            <div className="flex items-baseline justify-between gap-3">
              <div className={`m-label ${transfer.pending ? "!text-leaf" : ""}`}>
                {transfer.pending ? "payday · transfer now" : transfer.doneNow ? "transferred ✓ · next payday" : "next payday"}
              </div>
              <div className="font-mono text-[11px] text-cream/45">{fmtShort(transfer.date)}</div>
            </div>
            <div className="mt-3 flex items-end gap-2">
              <span className="display text-6xl tabular-nums text-cream">{jd(transfer.total)}</span>
              <span className="pb-1.5 font-mono text-sm text-cream/55">JD → savings</span>
            </div>
            <ul className="mt-4 divide-y divide-cream/[0.06]">
              {transfer.rows.map(({ jar, amount }) => (
                <li key={jar.id} className="flex items-baseline gap-3 py-1.5">
                  <span className="min-w-0 flex-1 truncate text-sm text-cream/85">
                    {jar.name}
                    {jar.priority && <span className="ml-2 font-mono text-[10px] uppercase tracking-widest text-leaf">priority</span>}
                    {jar.priority && transfer.spare > 0 && <span className="ml-2 font-mono text-[10px] text-cream/40">incl. {jd(transfer.spare)} spare</span>}
                  </span>
                  <span className="font-mono text-[11px] text-cream/40">{jar.due ? `by ${fmtShort(jar.due)}` : ""}</span>
                  <span className="w-14 text-right font-mono text-sm tabular-nums text-cream">{jd(amount)}</span>
                </li>
              ))}
            </ul>
            {/* the "if": every jar's full share on this payday */}
            <div className="mt-3 rounded-xl border border-cream/10 bg-black/20 px-3 py-2.5">
              <div className="flex items-baseline justify-between gap-3">
                <span className="font-mono text-[11px] text-cream/55">if you paid every jar its full share on {fmtShort(transfer.date)}</span>
                <span className="font-mono text-lg font-bold tabular-nums text-cream">{jd(transfer.wanted)}</span>
              </div>
              <div className="mt-1 flex items-baseline justify-between gap-3">
                <span className="font-mono text-[11px] text-cream/40">to fill every jar completely</span>
                <span className="font-mono text-xs tabular-nums text-cream/60">{jd(transfer.toFill)}</span>
              </div>
            </div>
            <p className="mt-3 font-mono text-[11px] leading-relaxed text-cream/50">
              Savings should hold <span className="text-cream">{jd(transfer.inSavings)} JD</span> right now — check it against the bank app.
            </p>
            {transfer.pending && (
              <div className="mt-3">
                <TransferDone
                  tag={`payday:${transfer.date}`}
                  items={transfer.rows.map((x) => ({ jar_id: x.jar.id, amount: x.amount }))}
                  total={transfer.total}
                />
              </div>
            )}
          </section>
        )}

        {showLeftover && (
          <section className="m-card p-5">
            <div className="m-label">last week</div>
            <p className="mt-2 text-sm text-cream/85">
              You left <span className="font-bold text-cream">{jd(week.last.left)} JD</span> of the {jd(settings.weekly)}. Bank it before it melts into this week.
            </p>
            <div className="mt-3">
              <SplitForm
                tag={`leftover:${week.last.start}`}
                total={week.last.left}
                options={jarOptions(extra(week.last.left))}
                action="bank it"
              />
            </div>
          </section>
        )}

        {/* the pay cycle */}
        <section className="m-card p-5">
          <div className="flex items-baseline justify-between gap-3">
            <div className="m-label">this month</div>
            <div className="font-mono text-[11px] text-cream/45">
              payday {fmtShort(cycle.next)} · {cycle.daysLeft} day{cycle.daysLeft === 1 ? "" : "s"}
            </div>
          </div>
          <p className="mt-2 font-mono text-xs text-cream/60">
            {cycle.toPay > 0 ? (
              <>
                <span className="text-cream">{jd(cycle.toPay)} JD</span> still to pay or set aside this cycle.
              </>
            ) : (
              "Everything monthly is paid or set aside."
            )}
          </p>
          <ul className="mt-2 divide-y divide-cream/[0.06]">
            {buckets.map(({ g, rows }) => (
              <BillBucket
                key={g}
                name={g}
                color={GROUP_COLOR[g]}
                items={rows.map(({ line, paid }) => ({ id: line.id, name: line.name, amount: line.amount, every: line.every, paidId: paid?.id ?? null }))}
              />
            ))}
          </ul>
          {cycle.bills.length === 0 && (
            <p className="mt-3 text-sm text-cream/60">
              No budget lines yet — add them on <Link href="/money/plan" className="text-leaf underline-offset-4 hover:underline">plan</Link>.
            </p>
          )}
        </section>

        <Link href="/money/jars" className="m-card block p-5 transition hover:border-cream/25">
          <div className="m-label">jars</div>
          <div className="mt-2 flex items-end justify-between gap-3">
            <span className="text-sm text-cream/80">
              {open.filter((j) => j.status === "on track" || j.status === "funded").length} of {open.length} goals on track
              {emergency[0] ? ` · emergency ${jd(emergency[0].balance)} JD` : ""}
            </span>
            <span className="font-mono text-xs text-cream/45">open →</span>
          </div>
        </Link>
      </div>
    </div>
  );
}
