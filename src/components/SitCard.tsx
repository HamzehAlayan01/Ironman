"use client";
import { useState, useTransition } from "react";
import { setSit } from "@/app/actions";
import { SIT_GOAL, SIT_STORM, type SitStats } from "@/lib/sit";

const HUE = "#a78bfa";
const LETTER = ["s", "s", "m", "t", "w", "t", "f"]; // Sat → Fri

/** "the sit." on Today (31 Dec, his ask): 30 minutes of meditation a day. One tap for the full sit, one for the week's
 *  storm day (10 min), or any minutes; yesterday can be filled in. No rewards, no red; never touches the green day. */
export function SitCard({ s, today, yesterday, yesterdayMin, compact = false }: { s: SitStats; today: string; yesterday: string; yesterdayMin: number; compact?: boolean }) {
  const [pending, start] = useTransition();
  const [err, setErr] = useState<string | null>(null);
  const [mins, setMins] = useState("");
  const [optimistic, setOptimistic] = useState<number | null>(null);
  const now = optimistic ?? s.today;
  const send = (date: string, m: number) =>
    start(async () => {
      setErr(null);
      if (date === today) setOptimistic(m);
      const r = await setSit(date, m);
      if (!r.ok) {
        setErr(r.error);
        setOptimistic(null);
      } else setOptimistic(null);
      setMins("");
    });
  const doneToday = now >= SIT_GOAL || (now >= SIT_STORM && !s.stormUsed);

  // compact: one cell beside "the line." inside the day's log (2 Jan, his ask: the day on one screen)
  if (compact)
    return (
      <div>
        <div className="flex items-baseline justify-between gap-3">
          <p className="k-cap">
            the sit<span className="text-white">.</span> · {SIT_GOAL} min
          </p>
          <p className="k-note">
            {s.started ? (
              <>
                <span style={{ color: s.current ? HUE : undefined }}>{s.current} in a row</span> · {s.year}/{s.daysIn} this year
              </>
            ) : (
              "from 1 jan"
            )}
          </p>
        </div>
        <div className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-2">
          <span className="flex gap-1" aria-label="this week, saturday to friday">
            {s.weekDays.map((d, i) => (
              <span
                key={d.date}
                title={`${LETTER[i]} · ${d.minutes ? `${d.minutes} min` : "—"}`}
                className="block size-[11px] rounded-full border"
                style={{
                  borderColor: d.kind === "none" ? (d.future ? "#1c2026" : "#2a2f36") : HUE,
                  background: d.kind === "full" ? HUE : d.kind === "storm" ? `linear-gradient(90deg, ${HUE} 50%, transparent 50%)` : "transparent",
                  opacity: d.kind === "short" ? 0.45 : 1,
                  outline: d.date === today ? "1px solid #ffffff55" : undefined,
                  outlineOffset: 2,
                }}
              />
            ))}
          </span>
          {doneToday ? (
            <>
              <span className="font-mono text-[12px]" style={{ color: HUE }}>
                today · {now} min{now < SIT_GOAL ? " · storm" : ""}
              </span>
              <button type="button" disabled={pending} onClick={() => send(today, 0)} className="k-link">
                undo
              </button>
            </>
          ) : (
            <>
              <button type="button" disabled={pending || !s.started} onClick={() => send(today, SIT_GOAL)} className="k-chip !text-[11px]" style={{ color: HUE, borderColor: `${HUE}88` }}>
                done · {SIT_GOAL}
              </button>
              <button type="button" disabled={pending || !s.started} onClick={() => send(today, SIT_STORM)} className="k-chip !text-[11px]">
                {SIT_STORM} · storm
              </button>
              {s.daysIn > 1 && !yesterdayMin && (
                <button type="button" disabled={pending} onClick={() => send(yesterday, SIT_GOAL)} className="k-chip !text-[11px]">
                  yesterday
                </button>
              )}
            </>
          )}
          {err && <span className="font-mono text-[11px] text-bad">{err}</span>}
        </div>
      </div>
    );

  return (
    <section className="k-sec">
      <div className="k-head">
        <div>
          <p className="k-cap">{SIT_GOAL} minutes · waking up · a {SIT_STORM}-minute storm day once a week</p>
          <h2 className="k-h">
            the sit<i>.</i>
          </h2>
        </div>
      </div>
      {!s.started ? (
        <p className="k-note py-5">starts tomorrow, 1 January. same time, same spot, before the phone.</p>
      ) : (
        <>
          <div className="k-grid grid-cols-3">
            <div>
              <p className="k-cap">this week</p>
              <p className="k-big mt-3">
                {s.week}
                <small>/ 7</small>
              </p>
              <div className="mt-4 flex gap-[3px] md:gap-1.5" aria-label="this week, saturday to friday">
                {s.weekDays.map((d, i) => (
                  <span key={d.date} className="flex flex-col items-center gap-1" title={`${d.date}${d.minutes ? ` · ${d.minutes} min` : ""}`}>
                    <span
                      className="block size-[11px] rounded-full border md:size-3.5"
                      style={{
                        borderColor: d.kind === "none" ? (d.future ? "#1c2026" : "#2a2f36") : HUE,
                        background: d.kind === "full" ? HUE : d.kind === "storm" ? `linear-gradient(90deg, ${HUE} 50%, transparent 50%)` : "transparent",
                        boxShadow: d.kind === "full" ? `0 0 8px ${HUE}` : undefined,
                        opacity: d.kind === "short" ? 0.45 : 1,
                        outline: d.date === today ? "1px solid #ffffff55" : undefined,
                        outlineOffset: 2,
                      }}
                    />
                    <span className="font-mono text-[9px] text-mute">{LETTER[i]}</span>
                  </span>
                ))}
              </div>
            </div>
            <div>
              <p className="k-cap">in a row</p>
              <p className="k-big mt-3" style={{ color: s.current ? HUE : undefined }}>
                {s.current}
              </p>
              <p className="k-note mt-3">longest {s.longest}</p>
            </div>
            <div>
              <p className="k-cap">this year</p>
              <p className="k-big mt-3">
                {s.year}
                <small>/ {s.daysIn}</small>
              </p>
              <p className="k-note mt-3">{s.minutes >= 120 ? `${Math.round(s.minutes / 60)} hours` : `${s.minutes} min`} sat</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-x-5 gap-y-3 py-4">
            {doneToday ? (
              <>
                <span className="font-mono text-[12px]" style={{ color: HUE }}>
                  today · {now} min{now < SIT_GOAL ? " · storm day" : ""}
                </span>
                <button type="button" disabled={pending} onClick={() => send(today, 0)} className="k-link">
                  take it back
                </button>
              </>
            ) : (
              <>
                <button type="button" disabled={pending} onClick={() => send(today, SIT_GOAL)} className="td-btn">
                  done · {SIT_GOAL} min
                </button>
                <button type="button" disabled={pending} onClick={() => send(today, SIT_STORM)} className="k-link" title={s.stormUsed ? "this week's storm day is used — it will be logged, not counted" : undefined}>
                  {SIT_STORM} min · {s.stormUsed ? "logged only, storm day used" : "storm day"}
                </button>
                {now > 0 && <span className="k-note">today so far: {now} min</span>}
              </>
            )}
            <form
              className="flex items-center gap-2"
              onSubmit={(e) => {
                e.preventDefault();
                const m = Number(mins);
                if (m > 0) send(today, m);
              }}
            >
              <input className="td-input w-20" inputMode="numeric" placeholder="min" value={mins} onChange={(e) => setMins(e.target.value.replace(/\D/g, "").slice(0, 3))} aria-label="minutes today" />
              <button type="submit" disabled={pending || !mins} className="k-link">
                set
              </button>
            </form>
            {s.daysIn > 1 && !yesterdayMin && (
              <button type="button" disabled={pending} onClick={() => send(yesterday, SIT_GOAL)} className="k-link">
                I sat yesterday
              </button>
            )}
            {err && <span className="font-mono text-[11px] text-bad">{err}</span>}
          </div>
        </>
      )}
    </section>
  );
}
