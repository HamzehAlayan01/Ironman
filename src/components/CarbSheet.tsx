"use client";

import { useMemo, useState } from "react";
import { searchFoods, type Food } from "@/lib/foods";

/** Carb cheat sheet: what a usual portion costs in net carbs, traps flagged. Tap + to add it to today's carbs. */
export function CarbSheet({ onAdd, cap, disabled }: { onAdd: (g: number) => void; cap: number | null; disabled: boolean }) {
  const [q, setQ] = useState("");
  const [added, setAdded] = useState<{ name: string; g: number }[]>([]);
  const list = useMemo(() => searchFoods(q).filter((f) => q || f.group !== "protein" || f.net > 0), [q]);
  const add = (f: Food) => {
    onAdd(f.net);
    setAdded((a) => [...a, { name: f.name.replace(/ \(.*\)$/, ""), g: f.net }].slice(-6));
  };
  const tone = (f: Food) => (f.group === "trap" ? "text-bad" : cap != null && f.net >= cap / 4 ? "text-warn" : f.net >= 3 ? "text-fog" : "text-go");

  return (
    <details className="group rounded-2xl border border-white/[0.06] bg-panel/80">
      <summary className="flex cursor-pointer list-none items-center justify-between p-3 md:px-4">
        <span className="label">carb lookup</span>
        <span className="font-mono text-[11px] text-mute group-open:hidden">what has carbs? tap to add</span>
        <span className="hidden font-mono text-[11px] text-mute group-open:inline">close</span>
      </summary>
      <div className="border-t border-white/[0.06] p-3 md:px-4">
        <input
          type="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="labneh, onion, hummus…"
          className="mb-2 w-full rounded-xl border border-white/10 bg-black/30 px-3 py-2 text-sm text-white placeholder:text-mute focus:border-white/30 focus:outline-none"
        />
        {added.length > 0 && (
          <p className="mb-2 font-mono text-[11px] text-fog">
            <span className="text-mute">added </span>
            {added.map((a, i) => (
              <span key={i}>
                {i > 0 && " · "}
                {a.name} +{a.g}
              </span>
            ))}
          </p>
        )}
        <ul className="max-h-72 space-y-0.5 overflow-y-auto pr-1">
          {list.map((f) => (
            <li key={f.id} className="flex items-center gap-3 rounded-lg px-1.5 py-1.5 hover:bg-white/[0.03]">
              <span className="min-w-0 flex-1">
                <span className="text-sm text-white/90">{f.name}</span>
                <span className="ml-1.5 font-mono text-[10px] text-mute">{f.portion}</span>
                {f.note && <span className={`block font-mono text-[10px] ${f.group === "trap" ? "text-bad/80" : "text-mute"}`}>{f.note}</span>}
              </span>
              <span className={`shrink-0 font-mono text-[12px] tabular-nums ${tone(f)}`}>{f.net} g</span>
              <button
                type="button"
                disabled={disabled}
                onClick={() => add(f)}
                aria-label={`Add ${f.net} g carbs for ${f.name}`}
                className="grid h-8 w-8 shrink-0 place-items-center rounded-full border border-white/10 text-white/80 transition hover:bg-white/10 active:scale-95 disabled:opacity-40"
              >
                +
              </button>
            </li>
          ))}
          {!list.length && <li className="px-1.5 py-2 text-sm text-mute">Not in the list — MacroFactor has it.</li>}
        </ul>
        <p className="mt-2 font-mono text-[10px] text-mute">net carbs per usual portion · approximate · green = free, amber = counts, red = trap</p>
      </div>
    </details>
  );
}
