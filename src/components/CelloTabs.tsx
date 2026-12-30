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

/** Spaced capitals, underlined when on; lights up on tap, before the page arrives. */
export function CelloTabs({ className = "" }: { className?: string }) {
  const path = usePathname();
  const [active, setActive] = useState(path);
  useEffect(() => setActive(path), [path]);
  const on = (href: string) => (href === "/cello" ? active === "/cello" || active.startsWith("/cello/l/") : active.startsWith(href));
  return (
    <nav className={`c-tabs ${className}`}>
      {TABS.map((t) => (
        <Link key={t.href} href={t.href} onClick={() => setActive(t.href)} className={on(t.href) ? "on" : ""}>
          {t.label}
        </Link>
      ))}
    </nav>
  );
}
