"use client";

import { useState } from "react";
import type { OwlGear, OwlMood } from "@/lib/readPlan";
import { Owl } from "./Owl";

/** The owl with today's line; tap it for the next one. */
export function OwlSays({ mood, gear, lines, size = "h-36 w-28", compact = false }: { mood: OwlMood; gear: OwlGear[]; lines: string[]; size?: string; compact?: boolean }) {
  const [k, setK] = useState(0);
  const line = lines[k % lines.length];
  return (
    <div className={`flex items-end gap-3 ${compact ? "" : "sm:gap-4"}`}>
      <button type="button" onClick={() => setK((x) => x + 1)} aria-label="the owl — tap for another line" className="shrink-0 transition active:scale-95">
        <Owl mood={mood} gear={gear} className={size} />
      </button>
      <div className="relative mb-6 min-w-0 rounded-2xl rounded-bl-sm border border-lilac/20 bg-night/70 px-3.5 py-2.5">
        <p className={`font-serif italic leading-snug text-snow/90 ${compact ? "text-sm" : "text-base"}`}>{line}</p>
      </div>
    </div>
  );
}
