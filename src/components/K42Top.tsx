"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { RoomSwitch } from "./RoomSwitch";
import { StreakFlame } from "./Flame";

const TABS = [
  { href: "/42k", label: "today" },
  { href: "/42k/progress", label: "progress" },
  { href: "/42k/train", label: "train" },
  { href: "/42k/plan", label: "road" },
  { href: "/42k/rewards", label: "rewards" },
  { href: "/42k/vision", label: "vision" },
  { href: "/42k/poster", label: "posters" },
  { href: "/42k/more", label: "more" },
];

/** The thin top bar (unboxed 42k, 30 Dec): "42k." · spaced-caps tabs (desktop) · level + streak · Rooms. It floats
 *  over whatever is at the top of the page — on Today, the road. Phones keep the bottom nav for the main tabs. */
export function K42Top({ level, name, streak, xpPct }: { level: number; name: string; streak: number; xpPct: number }) {
  const path = usePathname();
  const [active, setActive] = useState(path);
  useEffect(() => setActive(path), [path]);
  const on = (h: string) => (h === "/42k" ? active === "/42k" : active.startsWith(h));
  return (
    <header className="k-top k-pad">
      <Link href="/42k" className="k-logo" aria-label="42k today">
        42k<i>.</i>
      </Link>
      <nav className="k-tabs hidden lg:flex">
        {TABS.map((t) => (
          <Link key={t.href} href={t.href} prefetch onClick={() => setActive(t.href)} className={on(t.href) ? "on" : ""}>
            {t.label}
          </Link>
        ))}
      </nav>
      <div className="flex items-center gap-3">
        <span className="k-chip hidden md:inline" title={`${Math.round(xpPct * 100)}% to the next level`}>
          level {level} · {name.toLowerCase()}
        </span>
        <span className="k-chip md:hidden" title={name}>
          lv {level}
        </span>
        <span className="k-chip flex items-center gap-1.5 !text-white" title="streak">
          <StreakFlame streak={streak} />
          {streak}
        </span>
        <Link href="/42k/more" aria-label="More: settings" className={`k-chip lg:hidden ${active.startsWith("/42k/more") ? "!text-white" : ""}`}>
          more
        </Link>
        <RoomSwitch variant="pill" className="k-pill" />
      </div>
    </header>
  );
}
