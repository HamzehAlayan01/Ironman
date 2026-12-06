"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { saveDay, saveSettings } from "@/app/actions";
import type { Todo } from "@/lib/game";

/** Situational to-dos: cross them off. Bonus XP, never part of the score or streak. */
export function TodoList({ date, todos, readOnly }: { date: string; todos: Todo[]; readOnly: boolean }) {
  const [local, setLocal] = useState<Record<string, boolean>>({});
  const [, start] = useTransition();
  if (!todos.length) return null;
  return (
    <section className="rounded-2xl border border-white/[0.06] bg-panel/80 p-4 md:p-5">
      <div className="mb-3 flex items-center justify-between">
        <h2 className="label">to do</h2>
        <span className="font-mono text-[11px] text-mute">bonus xp · not scored</span>
      </div>
      <ul className="space-y-1">
        {todos.map((t) => {
          const done = local[t.id] ?? t.done;
          const box = (
            <span
              className={`grid h-5 w-5 shrink-0 place-items-center rounded-full border transition ${done ? "border-xp bg-xp text-ink" : "border-white/25"}`}
            >
              {done && (
                <svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round">
                  <path className="tick-draw" d="m5 12.5 4.5 4.5L19 7.5" />
                </svg>
              )}
            </span>
          );
          const body = (
            <>
              {box}
              <span className={`strike flex-1 text-sm ${done ? "is-done text-mute" : "text-white/90"}`}>{t.label}</span>
              {t.xp > 0 && <span className={`font-mono text-[11px] ${done ? "text-xp" : "text-mute"}`}>+{t.xp}</span>}
            </>
          );
          const cls = "flex w-full items-center gap-3 rounded-lg px-2 py-2 text-left hover:bg-white/[0.03]";
          if (t.id === "meal_prep" || t.id === "letter") {
            return (
              <li key={t.id} className="flex items-center gap-1">
                <button
                  type="button"
                  disabled={readOnly}
                  className={cls}
                  onClick={() => {
                    const v = !done;
                    setLocal((l) => ({ ...l, [t.id]: v }));
                    try {
                      (navigator as Navigator & { userActivation?: { hasBeenActive: boolean } }).userActivation?.hasBeenActive && navigator.vibrate?.(10);
                    } catch {}
                    start(async () => {
                      const r = t.id === "letter" ? await saveSettings({ letter_written: v }) : await saveDay(date, { meal_prep: v });
                      if (!r.ok) setLocal((l) => ({ ...l, [t.id]: !v }));
                    });
                  }}
                >
                  {body}
                </button>
                {t.href && (
                  <Link href={t.href} className="shrink-0 rounded-full border border-white/10 px-3 py-1.5 font-mono text-[11px] text-fog hover:bg-white/5 hover:text-white">
                    menu →
                  </Link>
                )}
              </li>
            );
          }
          return (
            <li key={t.id}>
              <Link href={t.href ?? "#"} className={cls}>
                {body}
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
