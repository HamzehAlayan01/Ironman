"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

const TABS = [
  { href: "/money", label: "week" },
  { href: "/money/jars", label: "jars" },
  { href: "/money/plan", label: "plan" },
];

export function MoneyTabs() {
  const path = usePathname();
  return (
    <nav className="flex gap-1 rounded-full border border-cream/10 bg-black/25 p-1 font-mono text-xs backdrop-blur-sm">
      {TABS.map((t) => {
        const on = path === t.href;
        return (
          <Link
            key={t.href}
            href={t.href}
            className={`rounded-full px-3 py-1.5 transition ${on ? "bg-cream font-bold text-moss2" : "text-cream/60 hover:text-cream"}`}
          >
            {t.label}
          </Link>
        );
      })}
    </nav>
  );
}
