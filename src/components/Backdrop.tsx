"use client";

import dynamic from "next/dynamic";
import { useEffect, useState } from "react";
import type { SceneId, Season } from "./FogRoad";

const FogRoad = dynamic(() => import("./FogRoad"), { ssr: false });

export type MotionPref = "on" | "still" | "off";
export const MOTION_KEY = "r42k-motion";
export const SCENE_KEY = "r42k-scene";
export const PREFS_EVENT = "r42k-prefs";

function read(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

export function readMotion(): MotionPref {
  const v = read(MOTION_KEY);
  return v === "on" || v === "still" || v === "off" ? v : "on";
}

export function readScene(): SceneId {
  const v = read(SCENE_KEY);
  return v === "dawn" || v === "rain" || v === "desert" ? v : "night";
}

export function savePref(key: string, value: string) {
  try {
    localStorage.setItem(key, value);
  } catch {}
  window.dispatchEvent(new Event(PREFS_EVENT));
}

/** Fixed background: 3D fog road (or a static gradient), vignette and film grain. */
export function Backdrop({
  clarity,
  unlocked = ["night"],
  sign,
  drizzle,
  finish,
  season,
}: {
  clarity: number;
  unlocked?: string[];
  sign?: string[];
  drizzle?: boolean;
  finish?: boolean;
  season?: Season;
}) {
  const [motion, setMotion] = useState<MotionPref | null>(null);
  const [scene, setScene] = useState<SceneId>("night");
  const [reduced, setReduced] = useState(false);

  useEffect(() => {
    const sync = () => {
      setMotion(readMotion());
      setScene(readScene());
    };
    sync();
    setReduced(window.matchMedia("(prefers-reduced-motion: reduce)").matches);
    window.addEventListener(PREFS_EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(PREFS_EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

  const mode = motion === "off" ? "off" : reduced || motion === "still" ? "still" : motion;
  const activeScene: SceneId = unlocked.includes(scene) ? scene : "night";

  return (
    <>
      <div
        aria-hidden
        className="fixed inset-0 z-0"
        style={{ background: "radial-gradient(ellipse at 60% 25%, #10161d 0%, #05070a 55%, #020304 85%), #020304" }}
      />
      {mode && mode !== "off" && (
        <FogRoad clarity={clarity} still={mode === "still"} scene={activeScene} sign={sign} drizzle={drizzle} finish={finish} season={season} />
      )}
      <div className="vignette" aria-hidden />
      <div className="grain" aria-hidden />
    </>
  );
}
