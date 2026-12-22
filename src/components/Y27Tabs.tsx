"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

const TABS = [
  { href: "/2027", label: "the year" },
  { href: "/2027/review", label: "review" },
];

/** Lights up on tap, before the page arrives. Goal pages count as "the year". */
export function Y27Tabs() {
  const path = usePathname();
  const norm = (p: string) => (p.startsWith("/2027/review") ? "/2027/review" : "/2027");
  const [active, setActive] = useState(norm(path));
  useEffect(() => setActive(norm(path)), [path]);
  return (
    <nav className="flex gap-1 rounded-full border border-gilt/15 bg-abyss/60 p-1 font-mono text-xs">
      {TABS.map((t) => (
        <Link
          key={t.href}
          href={t.href}
          onClick={() => setActive(t.href)}
          className={`rounded-full px-3 py-1.5 transition ${active === t.href ? "bg-gilt font-bold text-abyss" : "text-ivory/60 hover:text-ivory"}`}
        >
          {t.label}
        </Link>
      ))}
    </nav>
  );
}
