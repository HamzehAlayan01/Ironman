"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import type { Photo } from "@/lib/photos";

type Pin = Pick<Photo, "id" | "url" | "board" | "caption">;

const STORE = "r42k.vision"; // { id, at, seen[] } — survives app restarts
const OPENED = "r42k.vision.open"; // set once per app open (tab session)
const EVERY = 6 * 60 * 60 * 1000;

type Saved = { id: string; at: number; seen: string[] };

function read(): Saved | null {
  try {
    const v = JSON.parse(localStorage.getItem(STORE) ?? "null");
    return v && typeof v.id === "string" ? { id: v.id, at: Number(v.at) || 0, seen: Array.isArray(v.seen) ? v.seen : [] } : null;
  } catch {
    return null;
  }
}

/** Shuffle-bag: every pin shows once before any repeats, and never the same one twice in a row. */
function draw(ids: string[], prev: Saved | null): Saved {
  const seen = (prev?.seen ?? []).filter((x) => ids.includes(x));
  let bag = ids.filter((x) => !seen.includes(x));
  if (!bag.length) bag = ids.filter((x) => x !== prev?.id);
  if (!bag.length) bag = ids;
  const id = bag[Math.floor(Math.random() * bag.length)];
  const nextSeen = seen.length >= ids.length - 1 ? [id] : [...seen, id];
  return { id, at: Date.now(), seen: nextSeen };
}

/**
 * One vision pin on Today. A fresh one each time the app is opened, and again after 6 hours if it stays open;
 * switching tabs inside the app keeps the same one.
 */
export function VisionCard({ pins }: { pins: Pin[] }) {
  const [pick, setPick] = useState<Pin | null>(null);

  useEffect(() => {
    if (!pins.length) return;
    const ids = pins.map((p) => p.id);
    const choose = (force: boolean) => {
      const prev = read();
      let openedNow = false;
      try {
        openedNow = !sessionStorage.getItem(OPENED);
        sessionStorage.setItem(OPENED, "1");
      } catch {}
      const keep = !force && !openedNow && prev && ids.includes(prev.id) && Date.now() - prev.at < EVERY;
      const next = keep ? prev! : draw(ids, prev);
      try {
        localStorage.setItem(STORE, JSON.stringify(next));
      } catch {}
      setPick(pins.find((p) => p.id === next.id) ?? pins[0]);
    };
    choose(false);
    const onShow = () => {
      if (document.visibilityState !== "visible") return;
      const prev = read();
      if (!prev || Date.now() - prev.at >= EVERY) choose(true);
    };
    document.addEventListener("visibilitychange", onShow);
    return () => document.removeEventListener("visibilitychange", onShow);
  }, [pins]);

  return (
    <Link href="/42k/vision" className="lit group relative block overflow-hidden rounded-2xl border border-white/[0.06] bg-panel/80">
      <div className="relative h-56 w-full">
        {pick && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            key={pick.id}
            src={pick.url}
            alt={pick.caption ?? "vision"}
            className="vision-in h-56 w-full object-cover opacity-80 transition duration-700 group-hover:scale-[1.03] group-hover:opacity-100"
            style={{ filter: "contrast(1.05) saturate(0.8)" }}
          />
        )}
        <span aria-hidden className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/20 to-transparent" />
        <span className="absolute inset-x-4 bottom-3">
          <span className="label !text-white/70">vision{pick?.board ? ` · ${pick.board}` : ""}</span>
          <span className="mt-1 block font-mono text-sm font-bold text-white">{pick?.caption ?? "remember what this is for."}</span>
        </span>
        {pins.length > 1 && (
          <span className="absolute right-3 top-3 rounded-full bg-black/50 px-2 py-0.5 font-mono text-[10px] text-white/60 backdrop-blur-sm">
            {pins.length} pinned
          </span>
        )}
      </div>
    </Link>
  );
}
