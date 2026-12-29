"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useState } from "react";

const ReadCanal = dynamic(() => import("./ReadCanal"), { ssr: false });

type Pref = "on" | "still" | "off";
const KEY = "read-bg";
const EVENT = "read-bg";

function read(): Pref {
  try {
    const v = localStorage.getItem(KEY);
    return v === "still" || v === "off" ? v : "on";
  } catch {
    return "on";
  }
}

/** The canal behind the reading room; the CSS dusk (.nights) shows before it loads, when it's off, or without WebGL. */
export function ReadBackdrop({ lit }: { lit: number }) {
  const [pref, setPref] = useState<Pref | null>(null);
  const [failed, setFailed] = useState(false);
  const fail = useCallback(() => setFailed(true), []);
  useEffect(() => {
    setPref(read());
    const on = () => setPref(read());
    window.addEventListener(EVENT, on);
    return () => window.removeEventListener(EVENT, on);
  }, []);
  if (!pref || pref === "off" || failed) return null;
  return <ReadCanal mode={pref} lit={lit} onFail={fail} />;
}

/** moving · still · off — per phone, like the other rooms' switches. */
export function ReadBgToggle() {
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
    <div className="flex items-center justify-center gap-1 font-mono text-[11px] text-snow/40">
      <span className="mr-1">canal</span>
      {(["on", "still", "off"] as const).map((p) => (
        <button key={p} onClick={() => set(p)} className={`rounded-full px-2 py-0.5 transition ${pref === p ? "bg-lilac/15 text-snow/80" : "hover:text-snow/70"}`}>
          {p === "on" ? "moving" : p}
        </button>
      ))}
    </div>
  );
}
