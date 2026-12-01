"use client";

import { useState } from "react";
import { fmtShort } from "@/lib/dates";

type Shot = { url: string; date: string };

/** Drag to compare the first and latest check-in photo of the same pose. */
export function BeforeAfter({ pairs }: { pairs: { pose: string; before: Shot; after: Shot }[] }) {
  const [pose, setPose] = useState(pairs[0]?.pose);
  const [x, setX] = useState(50);
  const pair = pairs.find((p) => p.pose === pose) ?? pairs[0];
  if (!pair) return null;
  return (
    <div>
      <div className="mb-3 flex gap-1.5">
        {pairs.map((p) => (
          <button
            key={p.pose}
            type="button"
            onClick={() => setPose(p.pose)}
            className={`rounded-full border px-3 py-1 font-mono text-xs ${p.pose === pair.pose ? "border-white/60 bg-white/10" : "border-white/10 text-mute"}`}
          >
            {p.pose}
          </button>
        ))}
      </div>
      <div className="relative mx-auto aspect-[3/4] w-full max-w-md select-none overflow-hidden rounded-md bg-black">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={pair.after.url} alt="latest" className="absolute inset-0 h-full w-full object-cover" draggable={false} />
        <div className="absolute inset-0" style={{ clipPath: `inset(0 ${100 - x}% 0 0)` }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={pair.before.url} alt="first" className="absolute inset-0 h-full w-full object-cover" draggable={false} />
        </div>
        <div className="pointer-events-none absolute inset-y-0 w-[2px] bg-white shadow-[0_0_12px_rgba(255,255,255,0.8)]" style={{ left: `${x}%` }} />
        <span className="absolute left-2 top-2 rounded bg-black/60 px-2 py-0.5 font-mono text-[11px]">{fmtShort(pair.before.date).toLowerCase()}</span>
        <span className="absolute right-2 top-2 rounded bg-black/60 px-2 py-0.5 font-mono text-[11px]">{fmtShort(pair.after.date).toLowerCase()}</span>
        <input
          type="range"
          min={0}
          max={100}
          value={x}
          onChange={(e) => setX(Number(e.target.value))}
          aria-label="Compare first and latest"
          className="absolute inset-0 h-full w-full cursor-ew-resize opacity-0"
        />
      </div>
    </div>
  );
}
