"use client";
import { useState, useTransition } from "react";
import { setSlip } from "@/app/actions";
import type { LineStats } from "@/lib/line";

/** "the line." on Today (31 Dec): the private 2027 goal, worded so a glance at the screen gives nothing away.
 *  Two numbers that never reset (clean days, longest) + the run toward the Jazzmaster. A slip is logged with two taps,
 *  can be taken back (today or yesterday only), and brings up the slip protocol — no red, no shame. */
export function LineCard({ s, today, yesterday, goal, compact = false }: { s: LineStats; today: string; yesterday: string; goal: number; compact?: boolean }) {
  const [armed, setArmed] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const [err, setErr] = useState<string | null>(null);
  const yesterdaySlipped = s.slips.includes(yesterday);
  const send = (date: string, slipped: boolean) =>
    start(async () => {
      setErr(null);
      const r = await setSlip(date, slipped);
      if (!r.ok) setErr(r.error);
      setArmed(null);
    });
  const tap = (date: string) => (armed === date ? send(date, true) : setArmed(date));

  // compact: one cell beside "the sit." inside the day's log (2 Jan) — still discreet
  if (compact)
    return (
      <div>
        <div className="flex items-baseline justify-between gap-3">
          <p className="k-cap">
            the line<span className="text-white">.</span>
          </p>
          <p className="k-note">{s.started ? `${s.clean}/${s.daysIn} clean · longest ${s.longest}` : "from 1 jan"}</p>
        </div>
        <div className="mt-2 flex items-center gap-3">
          <span className="text-[26px] font-extrabold leading-none tracking-[-0.04em] tabular-nums" style={{ color: s.current >= goal ? "#facc15" : "#2dd4bf" }}>
            {s.current}
            <span className="text-[0.45em] text-[#4b535c]"> / {goal}</span>
          </span>
          <span className="k-rule block flex-1">
            <i style={{ width: `${Math.min(1, s.current / goal) * 100}%`, background: "#2dd4bf", boxShadow: "0 0 12px #2dd4bf" }} />
          </span>
        </div>
        {s.started && (
          <div className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1.5">
            {s.slippedToday ? (
              <button type="button" disabled={pending} onClick={() => send(today, false)} className="k-link">
                take back today
              </button>
            ) : (
              <button type="button" disabled={pending} onClick={() => tap(today)} className="k-link">
                {armed === today ? "tap again — today" : "log a slip"}
              </button>
            )}
            {s.daysIn > 0 &&
              (yesterdaySlipped ? (
                <button type="button" disabled={pending} onClick={() => send(yesterday, false)} className="k-link">
                  take back yesterday
                </button>
              ) : (
                <button type="button" disabled={pending} onClick={() => tap(yesterday)} className="k-link">
                  {armed === yesterday ? "tap again — yesterday" : "yesterday"}
                </button>
              ))}
            {armed && (
              <button type="button" onClick={() => setArmed(null)} className="k-note">
                cancel
              </button>
            )}
            {err && <span className="font-mono text-[11px] text-bad">{err}</span>}
          </div>
        )}
        {(s.slippedToday || yesterdaySlipped) && <p className="k-note mt-2 !text-fog">a slip is data, not a verdict: what happened, what came right before, one change — then the smallest version of the day.</p>}
      </div>
    );

  return (
    <section className="k-sec">
      <div className="k-head">
        <div>
          <p className="k-cap">private · counts from 1 jan · a slip restarts the run, never the year</p>
          <h2 className="k-h">
            the line<i>.</i>
          </h2>
        </div>
      </div>
      {!s.started ? (
        <p className="k-note py-5">starts tomorrow, 1 January. the phone sleeps outside the bedroom tonight.</p>
      ) : (
        <>
          <div className="k-grid grid-cols-3">
            <div>
              <p className="k-cap">in a row</p>
              <p className="k-big mt-3" style={{ color: s.current >= goal ? "#facc15" : "#2dd4bf" }}>
                {s.current}
                <small>/ {goal}</small>
              </p>
              <span className="k-rule mt-4 block">
                <i style={{ width: `${Math.min(1, s.current / goal) * 100}%`, background: "#2dd4bf", boxShadow: "0 0 12px #2dd4bf" }} />
              </span>
              <p className="k-note mt-2.5">{s.longest >= goal ? "the Jazzmaster is earned" : `${goal - s.current} to the Jazzmaster`}</p>
            </div>
            <div>
              <p className="k-cap">clean days</p>
              <p className="k-big mt-3">
                {s.clean}
                <small>/ {s.daysIn}</small>
              </p>
              <p className="k-note mt-3">this year, through yesterday</p>
            </div>
            <div>
              <p className="k-cap">longest</p>
              <p className="k-big mt-3">{s.longest}</p>
              <p className="k-note mt-3">days in a row</p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2 py-4">
            {s.slippedToday ? (
              <button type="button" disabled={pending} onClick={() => send(today, false)} className="k-link">
                take back today&apos;s slip
              </button>
            ) : (
              <button type="button" disabled={pending} onClick={() => tap(today)} className="k-link">
                {armed === today ? "tap again to log a slip today" : "log a slip today"}
              </button>
            )}
            {s.daysIn > 0 &&
              (yesterdaySlipped ? (
                <button type="button" disabled={pending} onClick={() => send(yesterday, false)} className="k-link">
                  take back yesterday&apos;s
                </button>
              ) : (
                <button type="button" disabled={pending} onClick={() => tap(yesterday)} className="k-link">
                  {armed === yesterday ? "tap again — yesterday" : "it was yesterday"}
                </button>
              ))}
            {armed && (
              <button type="button" onClick={() => setArmed(null)} className="k-note">
                cancel
              </button>
            )}
            {err && <span className="font-mono text-[11px] text-bad">{err}</span>}
          </div>
          {(s.slippedToday || yesterdaySlipped) && (
            <p className="k-note border-t border-[#16191d] py-4 !text-fog">
              a slip is data, not a verdict. three lines: what happened, what came right before, one change. make the change today,
              then do the smallest version of the day. the only real miss is the second one.
            </p>
          )}
        </>
      )}
    </section>
  );
}
