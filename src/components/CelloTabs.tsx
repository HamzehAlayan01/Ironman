"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

const TABS = [
  { href: "/cello", label: "path" },
  { href: "/cello/cards", label: "cards" },
  { href: "/cello/listen", label: "listen" },
  { href: "/cello/forms", label: "forms" },
  { href: "/cello/stories", label: "stories" },
  { href: "/cello/ear", label: "ear" },
];

/** Lights up on tap, before the page arrives; scrolls sideways on a phone. */
export function CelloTabs() {
  const path = usePathname();
  const [active, setActive] = useState(path);
  useEffect(() => setActive(path), [path]);
  const on = (href: string) => (href === "/cello" ? active === "/cello" || active.startsWith("/cello/l/") : active.startsWith(href));
  return (
    <nav className="-mx-1 flex max-w-full gap-1 overflow-x-auto rounded-full border border-brass/15 bg-black/30 p-1 text-[13px] [scrollbar-width:none]">
      {TABS.map((t) => (
        <Link
          key={t.href}
          href={t.href}
          onClick={() => setActive(t.href)}
          className={`shrink-0 rounded-full px-3 py-1.5 font-medium tracking-wide transition ${on(t.href) ? "bg-amber text-char" : "text-bone/60 hover:text-bone"}`}
        >
          {t.label}
        </Link>
      ))}
    </nav>
  );
}
