"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useState } from "react";
import { Y27Sky } from "./Y27Sky";

const Y27Night = dynamic(() => import("./Y27Night"), { ssr: false });

type Pref = "on" | "still" | "off";
const KEY = "y27-bg";
const EVENT = "y27-bg";

function read(): Pref {
  try {
    const v = localStorage.getItem(KEY);
    return v === "still" || v === "off" ? v : "on";
  } catch {
    return "on";
  }
}

/** The 3D sky behind the 2027 room; the drawn SVG sky shows before it loads, when it's off, or without WebGL. */
export function Y27Backdrop() {
  const [pref, setPref] = useState<Pref | null>(null);
  const [failed, setFailed] = useState(false);
  const fail = useCallback(() => setFailed(true), []);
  useEffect(() => {
    setPref(read());
    const on = () => setPref(read());
    window.addEventListener(EVENT, on);
    return () => window.removeEventListener(EVENT, on);
  }, []);
  if (!pref || pref === "off" || failed) return <Y27Sky />;
  return <Y27Night mode={pref} onFail={fail} />;
}

/** moving · still · off — per phone, like the other rooms' switches. */
export function Y27BgToggle() {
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
    <div className="flex items-center justify-center gap-1 font-mono text-[11px] text-ivory/40">
      <span className="mr-1">sky</span>
      {(["on", "still", "off"] as const).map((p) => (
        <button key={p} onClick={() => set(p)} className={`rounded-full px-2 py-0.5 transition ${pref === p ? "bg-gilt/15 text-ivory/80" : "hover:text-ivory/70"}`}>
          {p === "on" ? "moving" : p}
        </button>
      ))}
    </div>
  );
}
