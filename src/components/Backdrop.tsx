"use client";

import dynamic from "next/dynamic";
import { useEffect, useState } from "react";

const FogRoad = dynamic(() => import("./FogRoad"), { ssr: false });

export type MotionPref = "on" | "still" | "off";
export const MOTION_KEY = "r42k-motion";

export function readMotion(): MotionPref {
  try {
    const v = localStorage.getItem(MOTION_KEY);
    if (v === "on" || v === "still" || v === "off") return v;
  } catch {}
  return "on";
}

/** Fixed background: 3D fog road (or a static fog gradient), vignette and film grain. */
export function Backdrop({ clarity }: { clarity: number }) {
  const [pref, setPref] = useState<MotionPref | null>(null);
  const [reduced, setReduced] = useState(false);

  useEffect(() => {
    setPref(readMotion());
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReduced(mq.matches);
    const onPref = () => setPref(readMotion());
    window.addEventListener(MOTION_KEY, onPref);
    window.addEventListener("storage", onPref);
    return () => {
      window.removeEventListener(MOTION_KEY, onPref);
      window.removeEventListener("storage", onPref);
    };
  }, []);

  const mode = pref === "off" ? "off" : reduced || pref === "still" ? "still" : pref;

  return (
    <>
      <div
        aria-hidden
        className="fixed inset-0 z-0"
        style={{
          background:
            "radial-gradient(ellipse at 60% 20%, #1a2430 0%, #0b1017 45%, #06080b 80%), #06080b",
        }}
      />
      {mode && mode !== "off" && <FogRoad clarity={clarity} still={mode === "still"} />}
      <div className="vignette" aria-hidden />
      <div className="grain" aria-hidden />
    </>
  );
}
