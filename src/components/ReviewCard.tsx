"use client";

import { useState, useTransition } from "react";
import { answerReview } from "@/app/actions";
import type { WeeklyReview } from "@/lib/review";

const fmt = (n: number | null, d = 2) => (n == null ? "—" : n.toFixed(d));

/** Saturday check-in: real pace vs needed, the habit that slipped, one suggestion → yes / no. */
export function ReviewCard({ r, open, bare }: { r: WeeklyReview; open: boolean; bare?: boolean }) {
  const [answer, setAnswer] = useState<"yes" | "no" | null>(r.answered?.answer ?? null);
  const [err, setErr] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const s = r.suggestion;
  const pace = r.rate != null && r.needed != null ? (r.rate >= r.needed * 0.9 ? "#3ddc84" : r.rate >= r.needed * 0.6 ? "#f0a43a" : "#ef4565") : "#9aa3ad";

  // answered: a quiet line for the rest of the week
  if (answer && !open) {
    const focus = r.answered?.focus ?? (answer === "yes" ? s.focus : null);
    if (!focus && !r.kcalNow) return null;
    return (
      <div className={`${bare ? "mt-12 border-y border-[#22272d] py-4" : "rounded-xl border border-white/[0.08] bg-panel/70 px-4 py-3"} font-mono text-[12px] leading-relaxed text-fog`}>
        <span className="text-mute">this week </span>
        {focus ?? ""}
        {r.kcalNow ? (
          <span className="text-mute">
            {focus ? " · " : ""}
            calories {r.kcalNow > 0 ? "+" : "−"}
            {Math.abs(r.kcalNow)} a day
          </span>
        ) : null}
      </div>
    );
  }

  const send = (a: "yes" | "no") => {
    setErr(null);
    setAnswer(a);
    start(async () => {
      const res = await answerReview(r.date, a);
      if (!res.ok) {
        setAnswer(null);
        setErr(res.error);
      }
    });
  };

  if (bare)
    return (
      <section className="k-sec">
        <div className="k-head">
          <div>
            <p className="k-cap">
              saturday check-in · w{r.week} · {r.green}/7 green · {r.weighIns} weigh-ins
            </p>
            <h2 className="k-h">
              last week<i>.</i>
            </h2>
          </div>
        </div>
        <div className="k-grid grid-cols-2 lg:grid-cols-[1fr_1fr_1.4fr]">
          <div>
            <p className="k-cap">lost</p>
            <p className="k-big mt-3" style={{ color: pace }}>
              {r.rate == null ? "—" : `${r.rate > 0 ? "" : "+"}${fmt(Math.abs(r.rate))}`}
              <small>kg</small>
            </p>
            {r.avg != null && (
              <p className="k-note mt-3">
                7-day avg {r.prevAvg ?? "—"} → {r.avg}
              </p>
            )}
          </div>
          <div className="k-r0">
            <p className="k-cap">the goal needs</p>
            <p className="k-big mt-3">
              {fmt(r.needed)}
              <small>kg / wk</small>
            </p>
            {r.slipped && (
              <p className="k-note mt-3">
                slipped most: {r.slipped.label.toLowerCase()}, {r.slipped.missed} of {r.slipped.days}
              </p>
            )}
          </div>
          <div className="col-span-2 border-t border-[#16191d] !pl-0 lg:col-span-1 lg:border-t-0 lg:!pl-5">
            <p className="k-cap">one suggestion</p>
            <p className="mt-3 text-[26px] font-extrabold leading-[1.05] tracking-[-0.035em] md:text-[38px]">{s.title}</p>
            <p className="mt-3 max-w-[48ch] text-[15px] text-fog">{s.why}</p>
            {s.focus && <p className="k-note mt-2 !text-fog">{s.focus}</p>}
            {answer ? (
              <p className="mt-4 font-mono text-[12px] text-go">{answer === "yes" ? `done · ${s.yes.toLowerCase()}` : "noted · plan unchanged"}</p>
            ) : (
              <div className="mt-5 flex flex-wrap gap-2">
                <button type="button" disabled={pending} onClick={() => send("yes")} className="rounded-full bg-white px-6 py-2.5 text-sm font-bold text-ink transition hover:bg-white/90 disabled:opacity-50">
                  yes — {s.yes.toLowerCase()}
                </button>
                <button type="button" disabled={pending} onClick={() => send("no")} className="rounded-full border border-white/40 px-6 py-2.5 text-sm text-white/85 transition hover:bg-white/5 disabled:opacity-50">
                  no
                </button>
              </div>
            )}
            {err && <p className="mt-2 font-mono text-[11px] text-bad">{err}</p>}
          </div>
        </div>
      </section>
    );

  return (
    <section className="rise rounded-2xl border border-white/15 bg-black/60 p-5">
      <div className="mb-3 flex items-center justify-between">
        <h2 className="label">saturday check-in · W{r.week}</h2>
        <span className="font-mono text-[11px] text-mute">
          {r.green}/7 green · {r.weighIns} weigh-ins
        </span>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <div className="font-mono text-[10px] uppercase tracking-wider text-mute">lost last week</div>
          <div className="text-2xl font-bold tabular-nums" style={{ color: pace }}>
            {r.rate == null ? "—" : `${r.rate > 0 ? "" : "+"}${fmt(Math.abs(r.rate))}`}
            <span className="ml-1 text-xs font-normal text-mute">kg</span>
          </div>
        </div>
        <div>
          <div className="font-mono text-[10px] uppercase tracking-wider text-mute">needed a week</div>
          <div className="text-2xl font-bold tabular-nums text-white">
            {fmt(r.needed)}
            <span className="ml-1 text-xs font-normal text-mute">kg</span>
          </div>
        </div>
      </div>
      {r.avg != null && (
        <p className="mt-1 font-mono text-[11px] text-mute">
          7-day avg {r.prevAvg ?? "—"} → {r.avg} kg
        </p>
      )}
      {r.slipped && (
        <p className="mt-2 font-mono text-[12px] text-fog">
          <span className="text-mute">slipped most </span>
          {r.slipped.label} · missed {r.slipped.missed} of {r.slipped.days}
        </p>
      )}
      <div className="mt-4 border-t border-white/[0.08] pt-4">
        <p className="text-lg font-semibold leading-snug text-white">{s.title}</p>
        <p className="mt-1 text-sm text-fog">{s.why}</p>
        {s.focus && <p className="mt-2 font-mono text-[12px] text-fog">{s.focus}</p>}
        {answer ? (
          <p className="mt-3 font-mono text-[12px] text-go">{answer === "yes" ? `done · ${s.yes.toLowerCase()}` : "noted · plan unchanged"}</p>
        ) : (
          <div className="mt-4 flex gap-2">
            <button
              type="button"
              disabled={pending}
              onClick={() => send("yes")}
              className="flex-1 rounded-full bg-white px-4 py-2.5 text-sm font-bold text-ink transition hover:bg-white/90 disabled:opacity-50"
            >
              yes
            </button>
            <button
              type="button"
              disabled={pending}
              onClick={() => send("no")}
              className="flex-1 rounded-full border border-white/15 px-4 py-2.5 text-sm text-white/80 transition hover:bg-white/5 disabled:opacity-50"
            >
              no
            </button>
          </div>
        )}
        {!answer && <p className="mt-2 font-mono text-[10px] text-mute">yes: {s.yes.toLowerCase()}</p>}
        {err && <p className="mt-2 font-mono text-[11px] text-bad">{err}</p>}
      </div>
    </section>
  );
}
