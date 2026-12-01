"use client";

import { useState, useTransition } from "react";
import { addStrength } from "@/app/actions";
import { fmtShort } from "@/lib/dates";
import type { StrengthLog } from "@/lib/types";
import { CountUp } from "./CountUp";

type Props = {
  lift: string;
  unit: string;
  best: number | null;
  bestSet: StrengthLog | null;
  last: StrengthLog | null;
  history: { date: string; v: number }[];
  next: string;
  prThisWeek: boolean;
  today: string;
};

function Spark({ data }: { data: { v: number }[] }) {
  if (data.length < 2) return <div className="h-10" />;
  const w = 160;
  const h = 40;
  const vs = data.map((d) => d.v);
  const lo = Math.min(...vs);
  const hi = Math.max(...vs);
  const x = (i: number) => (i / (data.length - 1)) * (w - 6) + 3;
  const y = (v: number) => h - 4 - ((v - lo) / (hi - lo || 1)) * (h - 8);
  const d = data.map((p, i) => `${i ? "L" : "M"}${x(i).toFixed(1)} ${y(p.v).toFixed(1)}`).join(" ");
  const last = data[data.length - 1];
  return (
    <svg viewBox={`0 0 ${w} ${h}`} className="h-10 w-full" preserveAspectRatio="none" aria-hidden>
      <path d={d} fill="none" stroke="#8b9cff" strokeWidth="1.6" className="line-draw" vectorEffect="non-scaling-stroke" />
      <circle cx={x(data.length - 1)} cy={y(last.v)} r="2.5" fill="#8b9cff" />
    </svg>
  );
}

export function LiftCard(p: Props) {
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  return (
    <section className={`lit rounded-2xl border bg-panel/80 p-4 transition md:p-5 ${p.prThisWeek ? "border-fire/40" : "border-white/[0.06]"}`}>
      <div className="flex items-start justify-between gap-2">
        <h3 className="label">{p.lift}</h3>
        {p.prThisWeek && <span className="shimmer rounded-full border border-fire/40 px-2 py-0.5 font-mono text-[10px] font-bold text-fire">NEW PR</span>}
      </div>
      <div className="mt-2 flex items-end gap-2">
        <div className="text-4xl font-black tabular-nums tracking-tight">{p.best != null ? <CountUp value={p.best} decimals={1} /> : "—"}</div>
        <div className="pb-1 font-mono text-xs text-mute">{p.unit === "kg" ? (/DB/.test(p.lift) ? "kg/hand e1rm" : "kg e1rm") : "reps-eq"}</div>
      </div>
      <div className="font-mono text-[11px] text-mute">
        {p.bestSet ? `best ${p.bestSet.kg ? `${p.bestSet.kg} × ` : ""}${p.bestSet.reps} · ${fmtShort(p.bestSet.date).toLowerCase()}` : "no sets yet"}
      </div>
      <div className="my-3">
        <Spark data={p.history} />
      </div>
      <div className="flex items-center justify-between gap-2 border-t border-white/[0.06] pt-3">
        <div>
          <div className="label !text-[10px]">next</div>
          <div className="font-semibold text-xp">{p.next}</div>
        </div>
        <button
          type="button"
          onClick={() => setOpen((o) => !o)}
          className="rounded-xl border border-white/15 px-3 py-2 text-sm font-bold hover:border-white/40"
        >
          {open ? "close" : "log set"}
        </button>
      </div>
      {open && (
        <form
          className="rise mt-3 grid grid-cols-[1fr_1fr_auto] gap-2"
          action={(fd) => {
            fd.set("lift", p.lift);
            fd.set("date", p.today);
            start(async () => {
              const r = await addStrength(fd);
              setMsg(r.ok ? "logged" : r.error);
              if (r.ok) {
                setOpen(false);
                try {
                  (navigator as Navigator & { userActivation?: { hasBeenActive: boolean } }).userActivation?.hasBeenActive && navigator.vibrate?.(12);
                } catch {}
              }
            });
          }}
        >
          <input
            name="kg"
            inputMode="decimal"
            defaultValue={p.last?.kg || ""}
            placeholder={p.unit === "kg" ? "kg" : "+kg"}
            className="w-full rounded-xl border border-white/[0.08] bg-black/30 px-3 py-2 font-bold outline-none focus:border-white/40"
          />
          <input
            name="reps"
            inputMode="numeric"
            required
            placeholder="reps"
            className="w-full rounded-xl border border-white/[0.08] bg-black/30 px-3 py-2 font-bold outline-none focus:border-white/40"
          />
          <button disabled={pending} className="rounded-xl bg-white px-3 py-2 text-sm font-bold text-ink disabled:opacity-50">
            save
          </button>
        </form>
      )}
      {msg && !open && <p className="mt-2 font-mono text-[11px] text-go">{msg}</p>}
      {p.last && !open && (
        <p className="mt-2 font-mono text-[11px] text-mute">
          last {p.last.kg ? `${p.last.kg} × ` : ""}
          {p.last.reps} · {fmtShort(p.last.date).toLowerCase()}
        </p>
      )}
    </section>
  );
}
