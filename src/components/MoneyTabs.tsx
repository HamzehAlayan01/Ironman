"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

const TABS = [
  { href: "/money", label: "week" },
  { href: "/money/jars", label: "jars" },
  { href: "/money/plan", label: "plan" },
];

/** The tab lights up on tap, before the page arrives. */
export function MoneyTabs() {
  const path = usePathname();
  const [active, setActive] = useState(path);
  useEffect(() => setActive(path), [path]);
  return (
    <nav className="flex gap-1 rounded-full border border-cream/10 bg-black/25 p-1 font-mono text-xs">
      {TABS.map((t) => {
        const on = active === t.href;
        return (
          <Link
            key={t.href}
            href={t.href}
            onClick={() => setActive(t.href)}
            className={`rounded-full px-3 py-1.5 transition ${on ? "bg-cream font-bold text-moss2" : "text-cream/60 hover:text-cream"}`}
          >
            {t.label}
          </Link>
        );
      })}
    </nav>
  );
}
