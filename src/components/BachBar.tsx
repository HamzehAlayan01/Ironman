"use client";

// "one bar a day." on the cello path (1 Jan 2027, his ask): today's bar of Bach's Suite No. 1, a small ritual to tick
// (per phone, not stored), the run in a row, and the whole suite as a strip of seven movements. Kind like the rest of the
// room: a missed day restarts the run, never the bars; no red.
import { useEffect, useState, useTransition } from "react";
import { knowUpTo, learnBar } from "@/app/cello/actions";
import type { BachStats } from "@/lib/cello/bach";

const RITUAL = [
  { id: "slow", line: "Slowly, with the score", how: "five clean times: notes, bowing, fingering" },
  { id: "memory", line: "From memory", how: "three times without looking" },
  { id: "join", line: "Join it", how: "play into it from the bars before, from memory" },
  { id: "tempo", line: "Once more, singing", how: "a little closer to tempo, listen to the line" },
];
const LETTER = ["s", "s", "m", "t", "w", "t", "f"];

function fmt(d: string) {
  return new Date(`${d}T12:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "long", timeZone: "UTC" });
}

export function BachBar({ s, today, missing }: { s: BachStats; today: string; missing: boolean }) {
  const [pending, start] = useTransition();
  const [err, setErr] = useState<string | null>(null);
  const [ticks, setTicks] = useState<string[]>([]);
  const [knowOpen, setKnowOpen] = useState(false);
  const [kp, setKp] = useState<string>("prelude");
  const [kb, setKb] = useState("");
  const store = `bach-ritual:${today}`;
  useEffect(() => {
    try {
      setTicks(JSON.parse(localStorage.getItem(store) ?? "[]"));
    } catch {
      /* private mode — ticks stay in memory */
    }
  }, [store]);
  const tick = (id: string) => {
    const next = ticks.includes(id) ? ticks.filter((t) => t !== id) : [...ticks, id];
    setTicks(next);
    try {
      localStorage.setItem(store, JSON.stringify(next));
    } catch {
      /* ignore */
    }
  };
  const act = (fn: () => Promise<{ ok: boolean; error?: string }>) =>
    start(async () => {
      setErr(null);
      const r = await fn();
      if (!r.ok) setErr(r.error ?? "Didn't save");
    });

  const bar = s.doneToday ? s.today[s.today.length - 1] : s.next;
  const pct = (n: number, of: number) => `${(n / of) * 100}%`;

  return (
    <section className="c-sec">
      <p className="c-eyebrow c-rv">One bar a day · Suite No. 1 in G major, BWV 1007</p>
      <h2 className="c-h2 c-rv">
        {!bar ? (
          <>
            The whole suite, <em>learned.</em>
          </>
        ) : s.doneToday ? (
          <>
            {bar.name}, bar {bar.bar} — <em>learned.</em>
          </>
        ) : (
          <>
            {bar.name}, <em>bar {bar.bar}.</em>
          </>
        )}
      </h2>
      <div className="c-rule" />

      {missing && <p className="c-prose mb-6 text-sm text-gilt">Run the new SQL (cello_bars) in Supabase to save bars.</p>}

      <div className="grid gap-10 lg:grid-cols-[1.1fr_1fr]">
        {/* the day */}
        <div className="c-rv">
          <p className="font-mono text-[10.5px] uppercase tracking-[0.2em] text-bone/55">
            {bar ? `bar ${bar.bar} of ${bar.of} · ${bar.index} of ${s.total} in the suite` : "216 of 216"}
          </p>
          <ul className="mt-4 space-y-2.5">
            {RITUAL.map((r, i) => {
              const on = ticks.includes(r.id) || s.doneToday;
              return (
                <li key={r.id}>
                  <button type="button" onClick={() => tick(r.id)} disabled={s.doneToday} className="group flex w-full items-start gap-3 text-left">
                    <span
                      className="mt-1 grid size-5 shrink-0 place-items-center rounded-full border transition"
                      style={{ borderColor: on ? "#c9a35b" : "rgb(243 234 218 / 0.3)", background: on ? "#c9a35b" : "transparent" }}
                    >
                      {on && (
                        <svg viewBox="0 0 16 16" className="size-3" fill="none" stroke="#0d0806" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                          <path d="M3.5 8.5 6.6 11.4 12.5 4.8" />
                        </svg>
                      )}
                    </span>
                    <span>
                      <span className={`font-garamond text-[19px] leading-tight ${on ? "text-bone/55 line-through decoration-gilt/40" : "text-bone"}`}>
                        {["i", "ii", "iii", "iv"][i]}. {r.line}
                      </span>
                      <span className="block font-mono text-[11px] text-bone/50">{r.how}</span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
          <div className="mt-6 flex flex-wrap items-center gap-3">
            {bar && !s.doneToday && (
              <button type="button" disabled={pending} className="c-btn" onClick={() => act(() => learnBar(bar.piece, bar.bar, true))}>
                bar {bar.bar} learned
              </button>
            )}
            {s.doneToday && bar && (
              <>
                <span className="font-mono text-[12px] text-gilt">see you tomorrow at bar {s.next ? s.next.bar : "—"}{s.next && s.next.piece !== bar.piece ? ` of the ${s.next.name}` : ""}.</span>
                <button type="button" disabled={pending} className="font-mono text-[11px] text-bone/50 underline decoration-bone/20 underline-offset-4 hover:text-bone" onClick={() => act(() => learnBar(bar.piece, bar.bar, false))}>
                  take it back
                </button>
              </>
            )}
            <button type="button" className="font-mono text-[11px] text-bone/50 underline decoration-bone/20 underline-offset-4 hover:text-bone" onClick={() => setKnowOpen(!knowOpen)}>
              I already know some
            </button>
          </div>
          {knowOpen && (
            <form
              className="mt-3 flex flex-wrap items-center gap-2"
              onSubmit={(e) => {
                e.preventDefault();
                if (Number(kb) > 0) act(() => knowUpTo(kp, Number(kb)));
              }}
            >
              <span className="font-mono text-[11px] text-bone/60">up to bar</span>
              <input className="w-16 rounded-full border border-bone/25 bg-transparent px-3 py-1.5 text-sm text-bone outline-none focus:border-gilt" inputMode="numeric" value={kb} onChange={(e) => setKb(e.target.value.replace(/\D/g, "").slice(0, 2))} aria-label="bar" />
              <span className="font-mono text-[11px] text-bone/60">of the</span>
              <select className="rounded-full border border-bone/25 bg-char px-3 py-1.5 text-sm text-bone outline-none" value={kp} onChange={(e) => setKp(e.target.value)} aria-label="movement">
                {s.perMovement.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name}
                  </option>
                ))}
              </select>
              <button type="submit" disabled={pending || !kb} className="c-ghost">
                mark known
              </button>
              <span className="w-full font-mono text-[10.5px] text-bone/45">counts toward the 216, not toward the run</span>
            </form>
          )}
          {err && <p className="mt-3 font-mono text-[11px] text-gilt">{err}</p>}
        </div>

        {/* the numbers */}
        <div className="c-rv">
          <div className="grid grid-cols-3 gap-4">
            <div>
              <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-bone/55">bars</p>
              <p className="font-instrument text-[clamp(44px,5vw,72px)] leading-none text-bone">
                {s.learned}
                <span className="text-[0.45em] text-bone/45"> / {s.total}</span>
              </p>
            </div>
            <div>
              <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-bone/55">in a row</p>
              <p className="font-instrument text-[clamp(44px,5vw,72px)] leading-none text-gilt">{s.current}</p>
              <p className="font-mono text-[10.5px] text-bone/45">longest {s.longest}</p>
            </div>
            <div>
              <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-bone/55">this week</p>
              <p className="font-instrument text-[clamp(44px,5vw,72px)] leading-none text-bone">
                {s.week}
                <span className="text-[0.45em] text-bone/45"> / 7</span>
              </p>
              <div className="mt-2 flex gap-1" aria-label="this week, saturday to friday">
                {s.weekDays.map((d, i) => (
                  <span key={d.date} className="flex flex-col items-center gap-0.5">
                    <span className="block size-2.5 rounded-full border" style={{ borderColor: d.done ? "#c9a35b" : d.future ? "rgb(243 234 218 / 0.12)" : "rgb(243 234 218 / 0.28)", background: d.done ? "#c9a35b" : "transparent", outline: d.date === today ? "1px solid rgb(243 234 218 / 0.5)" : undefined, outlineOffset: 2 }} />
                    <span className="font-mono text-[8.5px] text-bone/40">{LETTER[i]}</span>
                  </span>
                ))}
              </div>
            </div>
          </div>

          {/* the suite as seven movements, sized by their bars */}
          <div className="mt-8 flex h-16 gap-[3px]" aria-label="the suite, movement by movement">
            {s.perMovement.map((m) => (
              <div key={m.id} className="flex min-w-0 flex-col justify-end" style={{ width: pct(m.bars, s.total) }} title={`${m.name}: ${m.learned} of ${m.bars}`}>
                <div className="relative h-9 overflow-hidden rounded-[3px] border border-gilt/30">
                  <span className="absolute inset-y-0 left-0 bg-gilt/80" style={{ width: pct(m.learned, m.bars), boxShadow: "0 0 10px rgb(201 163 91 / 0.5)" }} />
                </div>
                <span className="mt-1.5 truncate font-mono text-[9.5px] text-bone/55">{m.name.replace("Menuet ", "Men. ")}</span>
              </div>
            ))}
          </div>
          <p className="mt-4 font-garamond text-[17px] italic text-bone/70">
            {s.finishOn ? <>At one bar a day, the last bar of the Gigue lands on {fmt(s.finishOn)}.</> : <>All six movements, from memory.</>}
          </p>
        </div>
      </div>
    </section>
  );
}
