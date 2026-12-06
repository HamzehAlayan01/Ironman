"use client";

import { useEffect, useState } from "react";
import type { ShopItem } from "@/lib/prep";

const GROUPS: { id: ShopItem["group"]; label: string }[] = [
  { id: "meat", label: "butcher" },
  { id: "dairy", label: "dairy + eggs" },
  { id: "veg", label: "veg" },
  { id: "pantry", label: "cupboard" },
];

/** The week's shopping list. Ticks live on this phone only (a per-week convenience, nothing scored). */
export function ShopList({ items, week }: { items: ShopItem[]; week: string }) {
  const key = `r42k-shop-${week}`;
  const [got, setGot] = useState<Record<string, boolean>>({});
  useEffect(() => {
    try {
      setGot(JSON.parse(localStorage.getItem(key) ?? "{}"));
    } catch {}
  }, [key]);
  const toggle = (name: string) => {
    const next = { ...got, [name]: !got[name] };
    setGot(next);
    try {
      localStorage.setItem(key, JSON.stringify(next));
    } catch {}
  };
  const left = items.filter((i) => !got[i.name]).length;
  return (
    <div className="space-y-4">
      <p className="font-mono text-[11px] text-mute">{left ? `${left} to get` : "all in the basket"}</p>
      {GROUPS.map((g) => {
        const list = items.filter((i) => i.group === g.id);
        if (!list.length) return null;
        return (
          <div key={g.id}>
            <div className="label mb-1.5">{g.label}</div>
            <ul className="space-y-0.5">
              {list.map((i) => {
                const done = !!got[i.name];
                return (
                  <li key={i.name}>
                    <button type="button" onClick={() => toggle(i.name)} className="flex w-full items-start gap-3 rounded-lg px-1.5 py-1.5 text-left hover:bg-white/[0.03]">
                      <span className={`mt-0.5 grid h-4 w-4 shrink-0 place-items-center rounded-full border transition ${done ? "border-go bg-go" : "border-white/25"}`} />
                      <span className="flex-1">
                        <span className={`strike text-sm ${done ? "is-done text-mute" : "text-white/90"}`}>{i.name}</span>
                        {i.note && <span className="block font-mono text-[10px] text-mute">{i.note}</span>}
                      </span>
                      <span className={`shrink-0 font-mono text-[12px] tabular-nums ${done ? "text-mute" : "text-white"}`}>{i.qty}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        );
      })}
    </div>
  );
}
