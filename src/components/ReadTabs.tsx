"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

const TABS = [
  { href: "/read", label: "today" },
  { href: "/read/shelf", label: "shelf" },
  { href: "/read/vault", label: "vault" },
  { href: "/read/listen", label: "listen" },
];

/** Lights up on tap, before the page arrives. */
export function ReadTabs() {
  const path = usePathname();
  const [active, setActive] = useState(path);
  useEffect(() => setActive(path), [path]);
  return (
    <nav className="flex gap-1 rounded-full border border-rose/10 bg-black/25 p-1 font-mono text-xs">
      {TABS.map((t) => (
        <Link
          key={t.href}
          href={t.href}
          onClick={() => setActive(t.href)}
          className={`rounded-full px-2.5 py-1.5 transition sm:px-3 ${active === t.href ? "bg-parch font-bold text-dusk" : "text-parch/60 hover:text-parch"}`}
        >
          {t.label}
        </Link>
      ))}
    </nav>
  );
}
