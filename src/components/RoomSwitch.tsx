"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

/** Every room, with its own accent. The switcher hops between them without going home first (his ask, 30 Dec). */
const ROOMS = [
  { href: "/", name: "home", line: "today across the house", color: "#9aa3ad" },
  { href: "/saturday", name: "saturday", line: "the week in ten minutes", color: "#ffb36b" },
  { href: "/42k", name: "42k", line: "the cut, the lifts, the marathon", color: "#3ddc84" },
  { href: "/money", name: "money", line: "the week, the jars, payday", color: "#d9773d" },
  { href: "/read", name: "read", line: "the shelf, the 2027 list, the vault", color: "#3f8a64" },
  { href: "/life", name: "life", line: "a moment a day, stories", color: "#a8382a" },
  { href: "/cello", name: "cello", line: "lectures, cards, the ear", color: "#c9a35b" },
  { href: "/2027", name: "2027", line: "goals, milestones, reviews", color: "#d8b46a" },
];

const roomOf = (path: string) => (path === "/" ? "/" : ROOMS.find((r) => r.href !== "/" && path.startsWith(r.href))?.href ?? "/");

/**
 * `link`: "← all rooms · ⇄" (home link + switcher) for room headers. `icon`: a square button (the 42k phone bar).
 * Colour comes from the room it sits in (currentColor); the sheet itself is neutral so it reads over any room.
 */
export function RoomSwitch({ variant = "link", className = "" }: { variant?: "link" | "icon" | "burger" | "pill"; className?: string }) {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const here = roomOf(path);
  useEffect(() => setOpen(false), [path]);
  useEffect(() => {
    if (!open) return;
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, [open]);
  const saturday = typeof window !== "undefined" && new Date().getDay() === 6;

  return (
    <>
      {variant === "pill" ? (
        <button type="button" onClick={() => setOpen(true)} aria-label="switch room" className={`c-pill ${className}`}>
          <span>Rooms</span>
          <i>
            <svg width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.4" aria-hidden>
              <path d="M2 10L10 2M4 2h6v6" />
            </svg>
          </i>
        </button>
      ) : variant === "burger" ? (
        <button type="button" onClick={() => setOpen(true)} aria-label="switch room" className={`grid h-9 w-9 place-items-center ${className}`}>
          <span className="p-burger" />
        </button>
      ) : variant === "link" ? (
        <span className={`inline-flex items-center gap-2 ${className}`}>
          <Link href="/" className="transition hover:opacity-100">
            ← all rooms
          </Link>
          <button type="button" onClick={() => setOpen(true)} className="rounded-full border border-current/30 px-2 py-0.5 transition hover:opacity-100" aria-label="switch room">
            ⇄ rooms
          </button>
        </span>
      ) : (
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label="switch room"
          className={`grid h-10 w-10 place-items-center rounded-xl border border-white/10 text-white/80 transition hover:text-white ${className}`}
        >
          <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" aria-hidden>
            <rect x="4" y="4" width="6.5" height="6.5" rx="1.5" />
            <rect x="13.5" y="4" width="6.5" height="6.5" rx="1.5" />
            <rect x="4" y="13.5" width="6.5" height="6.5" rx="1.5" />
            <rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.5" />
          </svg>
        </button>
      )}

      {open && (
        <div className="fixed inset-0 z-[100] flex items-end justify-center bg-black/60 backdrop-blur-sm sm:items-center" onClick={() => setOpen(false)} role="dialog" aria-label="rooms">
          <div
            className="room-sheet w-full max-w-md rounded-t-3xl border border-white/10 bg-[#0b0d12]/95 p-3 pb-[max(1rem,env(safe-area-inset-bottom))] font-sans shadow-2xl sm:rounded-3xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mx-auto mb-2 h-1 w-10 rounded-full bg-white/15 sm:hidden" />
            <ul className="grid grid-cols-2 gap-2">
              {ROOMS.map((r) => {
                const on = here === r.href;
                const glow = r.href === "/saturday" && saturday;
                return (
                  <li key={r.href} className={r.href === "/" || r.href === "/saturday" ? "" : ""}>
                    <Link
                      href={r.href}
                      onClick={() => setOpen(false)}
                      className={`block rounded-2xl border p-3 transition active:scale-[0.98] ${on ? "border-white/40 bg-white/[0.07]" : glow ? "border-[#ffb36b]/60 bg-[#ffb36b]/10" : "border-white/[0.07] hover:border-white/25"}`}
                    >
                      <span className="flex items-center gap-2">
                        <span className="size-2 rounded-full" style={{ background: r.color, boxShadow: `0 0 10px ${r.color}` }} />
                        <span className="text-base font-bold text-white">{r.name}</span>
                        {on && <span className="ml-auto font-mono text-[10px] text-white/40">here</span>}
                      </span>
                      <span className="mt-1 block font-mono text-[10.5px] leading-snug text-white/45">{r.line}</span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        </div>
      )}
    </>
  );
}
