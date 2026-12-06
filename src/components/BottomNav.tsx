"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";

const I = (d: ReactNode) => (
  <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
    {d}
  </svg>
);

const VISION = {
  href: "/42k/vision",
  label: "Vision",
  icon: I(<path d="M2.5 12s3.5-6.5 9.5-6.5 9.5 6.5 9.5 6.5-3.5 6.5-9.5 6.5S2.5 12 2.5 12zM12 9.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5z" />),
};

const POSTERS = {
  href: "/42k/poster",
  label: "Posters",
  icon: I(<path d="M6 3h12v18H6zM9 7h6M9 11h6M9 17h3" />),
};

const PREP = {
  href: "/42k/prep",
  label: "Meal prep",
  icon: I(<path d="M4 11h16M5 11a7 7 0 0 0 14 0M9 4c0 2 2 2 2 4M14 4c0 2 2 2 2 4" />),
};

const MORE = { href: "/42k/more", label: "More", icon: I(<path d="M4 7h10M18 7h2M4 17h4M12 17h8M14 5v4M8 15v4" />) };

export const NAV = [
  { href: "/42k", label: "Today", icon: I(<path d="M13 2 4 14h7l-1 8 9-12h-7l1-8z" />) },
  { href: "/42k/progress", label: "Progress", icon: I(<path d="M3 20h18M5 16l4-5 4 3 6-8" />) },
  { href: "/42k/train", label: "Train", icon: I(<path d="M6.5 7v10M17.5 7v10M3.5 9.5v5M20.5 9.5v5M6.5 12h11" />) },
  {
    href: "/42k/rewards",
    label: "Rewards",
    icon: I(<path d="M8 4h8v5a4 4 0 0 1-8 0V4zM8 6H5a3 3 0 0 0 3 4M16 6h3a3 3 0 0 1-3 4M12 13v4M9 21h6M10 17h4" />),
  },
  { href: "/42k/plan", label: "Road", icon: I(<path d="M8 21 10.5 3M16 21 13.5 3M12 7v2M12 13v2M12 18v2" />) },
];

/** Highlights the tapped tab immediately, before the next page has loaded. */
function useActive() {
  const path = usePathname();
  const [pending, setPending] = useState<string | null>(null);
  useEffect(() => setPending(null), [path]);
  const current = pending ?? path;
  return {
    path,
    isActive: (href: string) => (href === "/42k" ? current === "/42k" : current.startsWith(href)),
    tap: (href: string) => href !== path && setPending(href),
  };
}

export function BottomNav() {
  const { isActive, tap } = useActive();
  return (
    <nav className="fixed inset-x-0 bottom-0 z-30 border-t border-white/5 bg-ink/85 backdrop-blur-md lg:hidden">
      <div className="mx-auto grid max-w-xl grid-cols-5 pb-[env(safe-area-inset-bottom)]">
        {NAV.map((it) => {
          const active = isActive(it.href);
          return (
            <Link
              key={it.href}
              href={it.href}
              prefetch={true}
              onClick={() => tap(it.href)}
              className={`flex flex-col items-center gap-1 py-2.5 text-[10px] font-medium uppercase tracking-[0.14em] transition-colors ${
                active ? "text-white" : "text-mute"
              }`}
            >
              {it.icon}
              {it.label}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}

export function SideNav() {
  const { isActive, tap } = useActive();
  return (
    <nav className="side-nav space-y-1">
      {[...NAV, PREP, VISION, POSTERS, MORE].map((it) => {
        const active = isActive(it.href);
        return (
          <Link
            key={it.href}
            href={it.href}
            prefetch={true}
            onClick={() => tap(it.href)}
            title={it.label}
            aria-label={it.label}
            className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition ${
              active ? "bg-white/10 text-white" : "text-mute hover:bg-white/5 hover:text-white"
            }`}
          >
            {it.icon}
            <span className="side-label">{it.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}

export function MoreLink() {
  const path = usePathname();
  return (
    <Link
      href="/42k/more"
      aria-label="More: settings"
      className={`grid h-9 w-9 place-items-center rounded-full border border-white/10 ${path.startsWith("/42k/more") ? "text-white" : "text-mute"}`}
    >
      {MORE.icon}
    </Link>
  );
}
