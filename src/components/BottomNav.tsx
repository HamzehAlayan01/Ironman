"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

const ITEMS = [
  { href: "/", label: "Today", icon: "⚡" },
  { href: "/progress", label: "Progress", icon: "📈" },
  { href: "/rewards", label: "Rewards", icon: "🏆" },
  { href: "/plan", label: "Plan", icon: "🗓️" },
  { href: "/more", label: "More", icon: "⚙️" },
];

export function BottomNav() {
  const path = usePathname();
  const [pending, setPending] = useState<string | null>(null);

  useEffect(() => {
    setPending(null);
  }, [path]);

  const current = pending ?? path;

  return (
    <nav className="fixed inset-x-0 bottom-0 z-20 border-t border-line bg-ink/95 backdrop-blur">
      <div className="mx-auto grid max-w-md grid-cols-5 pb-[env(safe-area-inset-bottom)]">
        {ITEMS.map((it) => {
          const active = it.href === "/" ? current === "/" : current.startsWith(it.href);
          return (
            <Link
              key={it.href}
              href={it.href}
              prefetch={true}
              onClick={() => {
                if (it.href !== path) setPending(it.href);
              }}
              className={`flex flex-col items-center gap-0.5 py-2.5 text-[11px] font-medium transition-colors ${
                active ? "text-gem" : "text-mute"
              }`}
            >
              <span className={`text-xl ${active ? "" : "opacity-60 grayscale"}`}>{it.icon}</span>
              {it.label}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
