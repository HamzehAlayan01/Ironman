"use client";

import { useEffect, useState } from "react";
import type { Chapter } from "@/lib/plan";
import type { Quote } from "@/lib/quotes";

type Moment = { kind: "chapter" } | { kind: "level" } | { kind: "streak"; n: number } | { kind: "card" };
const MILESTONES = [7, 14, 30, 60, 100];

function get(k: string): string | null {
  try {
    return localStorage.getItem(k);
  } catch {
    return null;
  }
}
function set(k: string, v: string) {
  try {
    localStorage.setItem(k, v);
  } catch {}
}

/** The few full-screen moments: level-up, streak milestones, a card dropped today. Each shows once. */
export function Moments({
  level,
  levelName,
  streak,
  card,
  today,
  chapter,
}: {
  chapter: Chapter;
  level: number;
  levelName: string;
  streak: number;
  card: Quote | null;
  today: string;
}) {
  const [queue, setQueue] = useState<Moment[]>([]);

  useEffect(() => {
    const q: Moment[] = [];
    if (get("r42k-chapter") !== chapter.id) {
      q.push({ kind: "chapter" });
      set("r42k-chapter", chapter.id);
    }
    const seenLevel = Number(get("r42k-level") ?? 0);
    if (seenLevel && level > seenLevel) q.push({ kind: "level" });
    set("r42k-level", String(level));

    const seenM = Number(get("r42k-streak-m") ?? 0);
    const reached = MILESTONES.filter((m) => streak >= m).pop() ?? 0;
    if (reached > seenM) q.push({ kind: "streak", n: reached });
    set("r42k-streak-m", String(reached)); // drops back when a streak breaks, so the next 7 counts again

    if (card && get("r42k-card-seen") !== today) {
      q.push({ kind: "card" });
      set("r42k-card-seen", today);
    }
    setQueue(q);
  }, [level, streak, card, today, chapter.id]);

  const now = queue[0];
  useEffect(() => {
    if (!now) return;
    if (now.kind === "level") window.dispatchEvent(new Event("r42k-flare"));
    try {
      (navigator as Navigator & { userActivation?: { hasBeenActive: boolean } }).userActivation?.hasBeenActive && navigator.vibrate?.(now.kind === "card" ? [15, 60, 15] : [30, 50, 30, 50, 60]);
    } catch {}
    const t = setTimeout(() => setQueue((q) => q.slice(1)), now.kind === "card" ? 6500 : now.kind === "chapter" ? 7000 : 2800);
    return () => clearTimeout(t);
  }, [now]);

  if (!now) return null;
  return (
    <div
      role="dialog"
      aria-live="polite"
      onClick={() => setQueue((q) => q.slice(1))}
      className="moment-bg fixed inset-0 z-[70] grid cursor-pointer place-items-center bg-black/75 px-6 backdrop-blur-sm"
    >
      {now.kind === "chapter" && (
        <div className="w-full max-w-lg">
          <div className="font-mono text-xs uppercase tracking-[0.35em]" style={{ color: chapter.color }}>
            chapter {String(chapter.n).padStart(2, "0")}
          </div>
          <div className="moment-text display mt-3 text-7xl text-white md:text-9xl">
            {chapter.title}
            <span style={{ color: chapter.color }}>.</span>
          </div>
          <ol className="mt-8 space-y-3">
            {chapter.rules.map((r, i) => (
              <li key={r} className="rise flex gap-4 font-mono text-sm text-fog" style={{ animationDelay: `${0.9 + i * 0.25}s` }}>
                <span style={{ color: chapter.color }}>{String(i + 1).padStart(2, "0")}</span>
                {r}
              </li>
            ))}
          </ol>
          <div className="mt-10 font-mono text-[11px] text-mute">tap to begin</div>
        </div>
      )}
      {now.kind === "level" && (
        <div className="text-center">
          <div className="label">level up</div>
          <div className="moment-text display mt-3 text-7xl text-white md:text-9xl">
            level {level}
            <span className="text-xp">.</span>
          </div>
          <div className="mt-4 font-mono text-sm text-fog">{levelName.toLowerCase()}</div>
        </div>
      )}
      {now.kind === "streak" && (
        <div className="text-center">
          <div className="label">streak</div>
          <div className="moment-text display mt-3 text-7xl text-white md:text-9xl">
            {now.n} days<span className="text-fire">.</span>
          </div>
          <div className="mt-4 font-mono text-sm text-fog">green, every one of them. keep it quiet.</div>
        </div>
      )}
      {now.kind === "card" && card && (
        <div className="w-full max-w-sm text-center [perspective:900px]">
          <div className="label mb-4">a card dropped</div>
          <figure className="card-pull night-quote mx-auto rounded-2xl px-6 py-8 text-left text-[#eceef8]">
            <div className="card-flip">
              <blockquote dir={/[؀-ۿ]/.test(card.text) ? "rtl" : "ltr"} className={`${/[؀-ۿ]/.test(card.text) ? "font-arabic leading-relaxed" : "font-mono leading-snug"} text-2xl font-bold`}>
                {card.text}
              </blockquote>
              {card.by && <figcaption className="mt-3 font-mono text-xs text-[#9aa6d8]">— {card.by}</figcaption>}
            </div>
          </figure>
          <div className="mt-5 font-mono text-[11px] text-mute">tap to keep it</div>
        </div>
      )}
    </div>
  );
}
