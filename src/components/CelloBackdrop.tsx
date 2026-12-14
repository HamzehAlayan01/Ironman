"use client";

import dynamic from "next/dynamic";
import { useEffect, useState } from "react";

const CelloStrings = dynamic(() => import("./CelloStrings"), { ssr: false });

type Pref = "on" | "still" | "off";
const KEY = "cello-bg";
const EVENT = "cello-bg";

function read(): Pref {
  try {
    const v = localStorage.getItem(KEY);
    return v === "still" || v === "off" ? v : "on";
  } catch {
    return "on";
  }
}

/** The strings behind the cello room (the CSS wood stays underneath as the fallback). */
export function CelloBackdrop() {
  const [pref, setPref] = useState<Pref | null>(null);
  useEffect(() => {
    setPref(read());
    const on = () => setPref(read());
    window.addEventListener(EVENT, on);
    return () => window.removeEventListener(EVENT, on);
  }, []);
  if (!pref || pref === "off") return null;
  return <CelloStrings mode={pref} />;
}

/** moving · still · off — per phone, like 42k's background switch. */
export function CelloBgToggle() {
  const [pref, setPref] = useState<Pref>("on");
  useEffect(() => setPref(read()), []);
  const set = (p: Pref) => {
    try {
      localStorage.setItem(KEY, p);
    } catch {}
    setPref(p);
    window.dispatchEvent(new Event(EVENT));
  };
  return (
    <div className="flex items-center justify-center gap-1 text-[11px] text-bone/40">
      <span className="mr-1">strings</span>
      {(["on", "still", "off"] as const).map((p) => (
        <button key={p} onClick={() => set(p)} className={`rounded-full px-2 py-0.5 transition ${pref === p ? "bg-brass/15 text-bone/80" : "hover:text-bone/70"}`}>
          {p === "on" ? "moving" : p}
        </button>
      ))}
    </div>
  );
}
