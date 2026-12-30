"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { IBook, IHeadphones, ILamp, IOwl, IQuote } from "./ReadIcons";

const TABS = [
  { href: "/read", label: "today", icon: ILamp },
  { href: "/read/list", label: "2027", icon: IOwl },
  { href: "/read/shelf", label: "shelf", icon: IBook },
  { href: "/read/vault", label: "vault", icon: IQuote },
  { href: "/read/listen", label: "listen", icon: IHeadphones },
];

/** Lights up on tap, before the page arrives. A book's page counts as the shelf. */
export function ReadTabs() {
  const path = usePathname();
  const [active, setActive] = useState(path);
  useEffect(() => setActive(path.startsWith("/read/book") ? "/read/shelf" : path), [path]);
  return (
    <nav className="flex gap-1 rounded-full border border-lilac/10 bg-black/25 p-1 font-mono text-xs">
      {TABS.map((t) => {
        const on = active === t.href;
        const Icon = t.icon;
        return (
          <Link
            key={t.href}
            href={t.href}
            onClick={() => setActive(t.href)}
            className={`flex items-center gap-1.5 rounded-full px-2.5 py-1.5 transition sm:px-3 ${on ? "bg-snow font-bold text-night" : "text-snow/60 hover:text-snow"}`}
          >
            <Icon className={`size-3.5 ${on ? "" : "hidden sm:block"}`} />
            {t.label}
          </Link>
        );
      })}
    </nav>
  );
}
