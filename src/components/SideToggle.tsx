"use client";
import { useEffect, useState } from "react";

import { SIDE_KEY as KEY } from "@/lib/sidebar";

/** Collapses the desktop sidebar to an icon rail. Remembered per browser; "[" toggles it too. */
export function SideToggle() {
  const [min, setMin] = useState(false);

  useEffect(() => {
    setMin(document.documentElement.dataset.side === "min");
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      if (e.key !== "[" || e.metaKey || e.ctrlKey || e.altKey) return;
      if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) return;
      toggle();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  function toggle() {
    const root = document.documentElement;
    const next = root.dataset.side !== "min";
    if (next) root.dataset.side = "min";
    else delete root.dataset.side;
    try {
      if (next) localStorage.setItem(KEY, "min");
      else localStorage.removeItem(KEY);
    } catch {}
    setMin(next);
  }

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={min ? "Expand sidebar" : "Minimize sidebar"}
      aria-expanded={!min}
      title={min ? "Expand  [" : "Minimize  ["}
      className="grid h-9 w-9 shrink-0 place-items-center rounded-full border border-white/10 text-mute transition hover:border-white/25 hover:text-white"
    >
      <svg
        viewBox="0 0 24 24"
        width="18"
        height="18"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="side-chev transition-transform duration-300"
      >
        <path d="M4 4v16M15 7l-5 5 5 5" />
      </svg>
    </button>
  );
}
