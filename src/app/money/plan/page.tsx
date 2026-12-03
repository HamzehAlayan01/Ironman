import { CarCheck, DeleteMove, IncomeForm, LineForm, LineRow, MoneySettingsForm } from "@/components/MoneyForms";
import { fmtShort } from "@/lib/dates";
import { GROUPS, jd } from "@/lib/money";
import { getMoney } from "@/lib/moneyData";

export const metadata = { title: "plan · money" };

const GROUP_COLOR: Record<string, string> = {
  bills: "#c9cfd3",
  subscriptions: "#8fae8a",
  transport: "#b6773f",
  food: "#d9773d",
  home: "#e08a4b",
  fitness: "#c2582a",
  other: "#6f8a80",
  casual: "#efe4d2",
  free: "#a9c79a",
};

export default async function MoneyPlan() {
  const { data, month } = await getMoney();
  const { lines, moves, settings, today } = data;
  const commute = lines.filter((l) => l.grp === "transport").reduce((a, l) => a + l.amount / l.every, 0);
  const extra = moves.filter((m) => m.kind === "income").sort((a, b) => (a.date < b.date ? -1 : 1));
  const segs = [
    ...month.byGroup.filter((g) => g.grp !== "income").map((g) => ({ k: g.grp, v: g.total })),
    { k: "casual", v: month.casual },
    ...(month.free > 0 ? [{ k: "free", v: month.free }] : []),
  ];
  const total = Math.max(month.income, segs.reduce((a, s) => a + s.v, 0));

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <div className="space-y-4">
        <section className="m-card p-5">
          <div className="m-label">a month</div>
          <dl className="mt-3 grid grid-cols-2 gap-3 font-mono text-xs sm:grid-cols-4">
            {[
              ["in", month.income],
              ["fixed", month.fixed],
              [`casual (${jd(settings.weekly)}/wk)`, month.casual],
              ["free for jars", month.free],
            ].map(([k, v]) => (
              <div key={k as string}>
                <dt className="text-cream/50">{k}</dt>
                <dd className={`mt-1 text-xl font-bold tabular-nums ${k === "free for jars" ? ((v as number) > 0 ? "text-[#a9c79a]" : "text-leaf") : "text-cream"}`}>{jd(v as number)}</dd>
              </div>
            ))}
          </dl>
          <div className="mt-4 flex h-3 overflow-hidden rounded-full bg-black/30">
            {segs.map((s) => (
              <div key={s.k} style={{ width: `${(s.v / total) * 100}%`, background: GROUP_COLOR[s.k] }} title={`${s.k} ${jd(s.v)}`} />
            ))}
          </div>
          <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-1 font-mono text-[11px] text-cream/60">
            {segs.map((s) => (
              <li key={s.k} className="flex items-center gap-1.5">
                <span className="size-2 rounded-full" style={{ background: GROUP_COLOR[s.k] }} />
                {s.k} {jd(s.v)}
              </li>
            ))}
          </ul>
        </section>

        <section className="m-card p-5">
          <div className="m-label">lines · tap to edit</div>
          {GROUPS.map((g) => {
            const ls = lines.filter((l) => l.grp === g);
            if (!ls.length) return null;
            return (
              <div key={g} className="mt-4">
                <div className="flex items-center gap-2 font-mono text-[11px] text-cream/45">
                  <span className="size-2 rounded-full" style={{ background: GROUP_COLOR[g] ?? "#efe4d2" }} />
                  {g}
                </div>
                <ul className="divide-y divide-cream/[0.06]">
                  {ls.map((l) => (
                    <LineRow key={l.id} line={l} />
                  ))}
                </ul>
              </div>
            );
          })}
          <details className="mt-4 border-t border-cream/[0.06] pt-4">
            <summary className="cursor-pointer list-none font-mono text-sm text-cream/80 hover:text-cream">+ add a line</summary>
            <div className="mt-3">
              <LineForm />
            </div>
          </details>
        </section>
      </div>

      <div className="space-y-4">
        <section className="m-card p-5">
          <div className="m-label">extra income</div>
          <p className="mt-2 font-mono text-[11px] text-cream/50">Future dates count as expected — the jars plan with them. When one arrives, the week page asks where it goes.</p>
          <ul className="mt-3 divide-y divide-cream/[0.06]">
            {extra.map((m) => (
              <li key={m.id} className="flex items-center gap-3 py-2">
                <span className="w-16 font-mono text-[11px] text-cream/50">{fmtShort(m.date)}</span>
                <span className="min-w-0 flex-1 truncate text-sm text-cream/85">{m.note ?? "income"}</span>
                <span className={`rounded-full border px-2 py-0.5 font-mono text-[10px] ${m.date > today ? "border-cream/20 text-cream/55" : "border-[#a9c79a]/40 text-[#a9c79a]"}`}>
                  {m.date > today ? "expected" : "in"}
                </span>
                <span className="font-mono text-sm tabular-nums text-cream">{jd(m.amount)}</span>
                <DeleteMove id={m.id} />
              </li>
            ))}
          </ul>
          <div className="mt-3">
            <IncomeForm today={today} />
          </div>
        </section>

        <section className="m-card p-5">
          <div className="m-label mb-3">rules</div>
          <MoneySettingsForm s={settings} />
        </section>

        <section className="m-card p-5">
          <div className="m-label">car check</div>
          <p className="mb-3 mt-2 font-mono text-[11px] text-cream/50">What a car costs a month against the commute it replaces. Overwrite the guesses with real quotes.</p>
          <CarCheck commute={Math.round(commute)} free={month.free} />
        </section>
      </div>
    </div>
  );
}
