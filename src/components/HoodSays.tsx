"use client";

import { useEffect, useState, type ReactNode } from "react";
import type { HoodLine } from "@/lib/hood";
import { Hood } from "./Hood";

const KEY = "r42k-hood-seen";
export const HOOD_EVENT = "r42k-hood";

/** The runner peeks in from the corner with one line. Once per line per day; tap the runner on the bar to call it back. */
export function HoodSays({ line, today }: { line: HoodLine; today: string }) {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const id = `${today}:${line.key}`;
    let seen: string | null = null;
    try {
      seen = localStorage.getItem(KEY);
    } catch {}
    let show: ReturnType<typeof setTimeout> | undefined;
    if (seen !== id) {
      show = setTimeout(() => {
        setOpen(true);
        try {
          localStorage.setItem(KEY, id);
        } catch {}
      }, 2200);
    }
    const summon = () => setOpen(true);
    window.addEventListener(HOOD_EVENT, summon);
    return () => {
      if (show) clearTimeout(show);
      window.removeEventListener(HOOD_EVENT, summon);
    };
  }, [line.key, today]);

  useEffect(() => {
    if (!open) return;
    const t = setTimeout(() => setOpen(false), 9000);
    return () => clearTimeout(t);
  }, [open]);

  if (!open) return null;
  return (
    <button
      type="button"
      onClick={() => setOpen(false)}
      aria-label="Dismiss"
      className="fixed bottom-[76px] right-3 z-40 flex items-end gap-1 text-left lg:bottom-0 lg:right-8"
    >
      <div className="bubble-in relative mb-6 max-w-[230px] rounded-2xl rounded-br-sm border border-white/15 bg-ink/90 px-4 py-3 shadow-2xl backdrop-blur">
        <p className="typing font-mono text-[13px] font-bold leading-snug text-white" dir={/[؀-ۿ]/.test(line.text) ? "rtl" : "ltr"}>
          {line.text}
        </p>
        {line.by && <p className="mt-1 font-mono text-[10px] text-mute">— {line.by}</p>}
      </div>
      <div className="h-[64px] w-[64px] overflow-hidden">
        <div className="peek-in">
          <Hood pose="peek" mood={line.mood} size={64} />
        </div>
      </div>
    </button>
  );
}

/** Small runner you can tap to hear today's line again. */
export function SummonHood({ children }: { children: ReactNode }) {
  return (
    <button type="button" aria-label="The runner — tap for today's line" onClick={() => window.dispatchEvent(new Event(HOOD_EVENT))}>
      {children}
    </button>
  );
}
