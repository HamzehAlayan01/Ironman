"use client";

import { useEffect, useState } from "react";

/** Counts down to the 7:00 start in Amman, then counts the race time up. */
export function RaceClock({ startISO }: { startISO: string }) {
  const start = new Date(startISO).getTime();
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    setNow(Date.now());
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);
  if (now == null) return <div className="h-24" />;
  const diff = Math.round((start - now) / 1000);
  const abs = Math.abs(diff);
  const d = Math.floor(abs / 86400);
  const h = Math.floor((abs % 86400) / 3600);
  const m = Math.floor((abs % 3600) / 60);
  const s = abs % 60;
  const pad = (n: number) => String(n).padStart(2, "0");
  return (
    <div>
      <div className="label">{diff > 0 ? "gun goes in" : "on the road for"}</div>
      <div className="display mt-2 text-6xl tabular-nums text-white md:text-8xl">
        {diff > 0 && d > 0 ? `${d}d ${pad(h)}h` : `${pad(h + d * 24)}:${pad(m)}:${pad(s)}`}
      </div>
    </div>
  );
}

const KIT = [
  "Bib + 4 pins",
  "Race shoes (the broken-in pair)",
  "Socks, shorts, shirt you've run long in",
  "Gels × 6 + 1 caffeine",
  "Watch charged",
  "Anti-chafe on everything",
  "Cap / sunglasses",
  "Breakfast done 3 h before",
  "Bathroom, twice",
  "Phone + emergency cash",
];

export function KitList() {
  const [done, setDone] = useState<Record<number, boolean>>({});
  useEffect(() => {
    try {
      setDone(JSON.parse(localStorage.getItem("r42k-kit") ?? "{}"));
    } catch {}
  }, []);
  const toggle = (i: number) => {
    const next = { ...done, [i]: !done[i] };
    setDone(next);
    try {
      localStorage.setItem("r42k-kit", JSON.stringify(next));
      (navigator as Navigator & { userActivation?: { hasBeenActive: boolean } }).userActivation?.hasBeenActive && navigator.vibrate?.(8);
    } catch {}
  };
  const count = KIT.filter((_, i) => done[i]).length;
  return (
    <div>
      <div className="mb-3 flex justify-between">
        <span className="label">kit</span>
        <span className={`font-mono text-[11px] ${count === KIT.length ? "text-go" : "text-mute"}`}>
          {count}/{KIT.length}
        </span>
      </div>
      <ul className="space-y-1">
        {KIT.map((k, i) => (
          <li key={k}>
            <button type="button" onClick={() => toggle(i)} className="flex w-full items-center gap-3 rounded-lg px-2 py-1.5 text-left hover:bg-white/[0.03]">
              <span className={`grid h-5 w-5 place-items-center rounded-full border ${done[i] ? "border-go bg-go text-ink" : "border-white/25"}`}>
                {done[i] && (
                  <svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round">
                    <path className="tick-draw" d="m5 12.5 4.5 4.5L19 7.5" />
                  </svg>
                )}
              </span>
              <span className={`strike text-sm ${done[i] ? "is-done text-mute" : "text-white/90"}`}>{k}</span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
