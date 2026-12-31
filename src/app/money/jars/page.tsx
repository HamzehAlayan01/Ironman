import { Suspense } from "react";
import { JarActions, JarForm } from "@/components/MoneyForms";
import { fmtShort } from "@/lib/dates";
import { getApp } from "@/lib/load";
import { jd, type JarView } from "@/lib/money";
import { getMoney } from "@/lib/moneyData";

export const metadata = { title: "jars · money" };

const STATUS: Record<JarView["status"], { label: string; cls: string }> = {
  "on track": { label: "on track", cls: "border-[#a9c79a]/40 text-[#a9c79a]" },
  funded: { label: "funded", cls: "border-cream/40 bg-cream text-moss2" },
  short: { label: "short", cls: "border-leaf/50 text-leaf" },
  open: { label: "no date", cls: "border-cream/20 text-cream/55" },
  done: { label: "bought", cls: "border-cream/15 text-cream/40" },
};

export default async function Jars() {
  const { month, goals, emergency, transfer } = await getMoney();
  const plan = new Map(transfer.plans.map((x) => [x.id, x]));
  const open = [...goals.filter((j) => j.status !== "done" && j.priority), ...goals.filter((j) => j.status !== "done" && !j.priority)];
  const others = (id: string) => [...open, ...emergency].filter((j) => j.id !== id).map((j) => ({ id: j.id, name: j.name }));
  const done = goals.filter((j) => j.status === "done");
  const inGoals = open.reduce((a, j) => a + Math.max(0, j.balance), 0);
  const toGo = open.reduce((a, j) => a + j.remaining, 0);
  const short = open.filter((j) => j.status === "short");


  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-[1fr_1.4fr]">
      <div className="space-y-4">
        {emergency.map((e) => (
          <section key={e.id} className="m-card p-5">
            <div className="m-label">{e.name.toLowerCase()} · don&apos;t touch</div>
            <div className="mt-3 flex items-end gap-2">
              <span className="display text-6xl tabular-nums text-cream">{jd(e.balance)}</span>
              <span className="pb-1.5 font-mono text-sm text-cream/55">/ {jd(e.target)} JD</span>
            </div>
            <div className="wicker mt-4 h-2.5 overflow-hidden rounded-full">
              <div className={`m-fill h-full rounded-full ${e.progress >= 1 ? "full" : ""}`} style={{ width: `${e.progress * 100}%` }} />
            </div>
            <p className="mt-3 font-mono text-xs text-cream/55">
              covers <span className="text-cream">{e.months.toFixed(1)} months</span> of fixed costs
              {e.progress < 1 ? ` · ${jd(e.target - e.balance)} JD to go` : " · full"}
            </p>
            <div className="mt-4">
              <JarActions jar={e} balance={e.balance} others={others(e.id)} />
            </div>
          </section>
        ))}

        <section className="m-card p-5">
          <div className="m-label">the plan</div>
          <dl className="mt-3 grid grid-cols-2 gap-3 font-mono text-xs">
            <div>
              <dt className="text-cream/50">in goal jars</dt>
              <dd className="mt-1 text-xl font-bold tabular-nums text-cream">{jd(inGoals)}</dd>
            </div>
            <div>
              <dt className="text-cream/50">still to save</dt>
              <dd className="mt-1 text-xl font-bold tabular-nums text-cream">{jd(toGo)}</dd>
            </div>
            <div>
              <dt className="text-cream/50">free a month</dt>
              <dd className="mt-1 text-xl font-bold tabular-nums text-cream">{jd(month.free)}</dd>
            </div>
            <div>
              <dt className="text-cream/50">on track</dt>
              <dd className="mt-1 text-xl font-bold tabular-nums text-cream">
                {open.length - short.length}/{open.length}
              </dd>
            </div>
          </dl>
          <p className="mt-3 font-mono text-[11px] leading-relaxed text-cream/50">
            Each goal is checked against everything due before it: what&apos;s in the jars + {jd(month.free)} JD every payday + extra income you&apos;ve marked as
            expected.
            {short.length > 0 ? ` First one that falls short: ${short[0].name}, by ${jd(short[0].short)} JD — move its date or lower a target.` : ""}
          </p>
        </section>

        <details className="m-card p-5">
          <summary className="cursor-pointer list-none font-mono text-sm text-cream/80 hover:text-cream">+ new jar</summary>
          <div className="mt-4">
            <JarForm />
          </div>
        </details>
      </div>

      <div className="space-y-3">
        {open.map((j) => {
          const st = STATUS[j.status];
          return (
            <section key={j.id} className={`m-card p-5 ${j.priority ? "!border-rust/45" : ""}`}>
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <h2 className="truncate text-lg font-bold text-cream">
                    {j.priority && <span className="mr-2 align-middle font-mono text-[10px] font-normal uppercase tracking-widest text-leaf">priority</span>}
                    {j.name}
                  </h2>
                  <div className="mt-0.5 font-mono text-[11px] text-cream/50">
                    {j.due ? `by ${fmtShort(j.due)} ${j.due.slice(0, 4)}` : "no date"}
                    {(() => {
                      const p = plan.get(j.id);
                      if (!p) return "";
                      if (!j.due) return j.priority ? " · gets the spare" : " · no date yet — after the priority";
                      const each = p.paydays > 0 ? ` · ${p.paydays} payday${p.paydays === 1 ? "" : "s"} · ${jd(p.share)} each` : ` · ${jd(p.share)} due now`;
                      return each;
                    })()}
                  </div>
                  {(() => {
                    const p = plan.get(j.id);
                    if (!p || !j.due) return null;
                    return (
                      <div className="mt-0.5 font-mono text-[11px] text-cream/40">
                        {p.gets >= p.share
                          ? `${fmtShort(transfer.date)}: ${jd(p.gets)} in the transfer`
                          : p.gets > 0
                            ? `${fmtShort(transfer.date)}: ${jd(p.gets)} of ${jd(p.share)} — sooner jars first`
                            : `${fmtShort(transfer.date)}: waits — sooner jars take this payday`}
                      </div>
                    );
                  })()}
                </div>
                <span className={`shrink-0 rounded-full border px-2.5 py-0.5 font-mono text-[11px] ${st.cls}`}>
                  {st.label}
                  {j.status === "short" ? ` ${jd(j.short)}` : ""}
                </span>
              </div>
              <div className="mt-3 flex items-baseline justify-between font-mono text-xs">
                <span className="tabular-nums text-cream">
                  <span className="text-lg font-bold">{jd(j.balance)}</span> <span className="text-cream/50">/ {jd(j.target)} JD</span>
                </span>
                <span className="text-cream/45">{Math.round(j.progress * 100)}%</span>
              </div>
              <div className="wicker mt-2 h-2 overflow-hidden rounded-full">
                <div className={`m-fill h-full rounded-full ${j.progress >= 1 ? "full" : ""}`} style={{ width: `${j.progress * 100}%` }} />
              </div>
              {j.reward && (
                <Suspense fallback={<p className="mt-2 h-4" />}>
                  <RewardLine id={j.reward} />
                </Suspense>
              )}
              {j.note && <p className="mt-2 text-xs text-cream/55">{j.note}</p>}
              <details className="mt-3">
                <summary className="cursor-pointer list-none font-mono text-[11px] text-cream/45 hover:text-cream">manage ↓</summary>
                <div className="mt-3">
                  <Suspense fallback={<JarActions jar={j} balance={j.balance} others={others(j.id)} />}>
                    <Manage jar={j} others={others(j.id)} />
                  </Suspense>
                </div>
              </details>
            </section>
          );
        })}
        {open.length === 0 && <p className="m-card p-5 text-sm text-cream/70">No goal jars yet — add one on the left.</p>}

        {done.length > 0 && (
          <details className="m-card p-5">
            <summary className="cursor-pointer list-none m-label">bought · {done.length}</summary>
            <ul className="mt-3 space-y-3">
              {done.map((j) => (
                <li key={j.id} className="space-y-1">
                  <div className="flex justify-between text-sm text-cream/70">
                    <span>{j.name}</span>
                    <span className="font-mono tabular-nums">{jd(j.target)}</span>
                  </div>
                  <JarActions jar={j} balance={j.balance} />
                </li>
              ))}
            </ul>
          </details>
        )}
      </div>
    </div>
  );
}

// 42k rewards stream in after the jars (42k's data is the heavy part of this page)
async function reward(id: string) {
  const { game } = await getApp();
  const r = game.rewards.find((x) => x.id === id);
  if (!r) return null;
  if (r.claimedAt) return { line: "42k · claimed", warn: null };
  if (r.unlocked) return { line: "42k · earned — go get it", warn: null };
  const left = r.conditions.filter((c) => !c.done).map((c) => c.label);
  return {
    line: r.meter
      ? `${r.meter.value} of ${r.meter.goal} ${r.meter.unit}`
      : `42k · ${Math.round(r.pointsProgress * 100)}% of ${r.points.toLocaleString()} xp${left.length ? ` · ${left.join(" · ")}` : ""}`,
    warn: "Not earned in 42k yet. The money can wait for you — that's the deal.",
  };
}

async function RewardLine({ id }: { id: string }) {
  const rb = await reward(id);
  if (!rb) return null;
  return <p className={`mt-2 font-mono text-[11px] ${rb.warn ? "text-cream/50" : "text-[#a9c79a]"}`}>{rb.line}</p>;
}

async function Manage({ jar, others }: { jar: JarView; others: { id: string; name: string }[] }) {
  const rb = jar.reward ? await reward(jar.reward) : null;
  return <JarActions jar={jar} balance={jar.balance} others={others} rewardNote={rb?.warn ?? null} />;
}
