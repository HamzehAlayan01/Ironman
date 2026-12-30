"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

const TABS = [
  { href: "/read", label: "today" },
  { href: "/read/list", label: "2027" },
  { href: "/read/shelf", label: "shelf" },
  { href: "/read/vault", label: "vault" },
  { href: "/read/listen", label: "listen" },
];

/** Spaced capitals, an underline on the room you're in; lights up on tap, before the page arrives. A book's page counts as the shelf. */
export function ReadTabs({ className = "" }: { className?: string }) {
  const path = usePathname();
  const [active, setActive] = useState(path);
  useEffect(() => setActive(path.startsWith("/read/book") ? "/read/shelf" : path), [path]);
  return (
    <nav className={`p-lbl items-center ${className}`}>
      {TABS.map((t) => (
        <Link key={t.href} href={t.href} onClick={() => setActive(t.href)} className={`transition hover:opacity-100 ${active === t.href ? "on opacity-100" : "opacity-80"}`}>
          {t.label.toUpperCase()}
        </Link>
      ))}
    </nav>
  );
}
