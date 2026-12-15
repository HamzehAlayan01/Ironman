"use client";

import { useState } from "react";

export function SantaLinks({ links }: { links: { name: string; url: string; opened: boolean }[] }) {
  const [copied, setCopied] = useState<string | null>(null);
  const copy = async (name: string, url: string) => {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(name);
      setTimeout(() => setCopied((c) => (c === name ? null : c)), 1600);
    } catch {
      setCopied(null);
    }
  };
  const message = (name: string, url: string) =>
    `${name}, your Secret Santa link — it's yours only, don't forward it:\n${url}`;
  return (
    <ul className="mt-8 space-y-2">
      {links.map((l) => (
        <li key={l.name} className="santa-card flex flex-wrap items-center gap-3 px-4 py-3">
          <span className="min-w-0 flex-1">
            <span className="font-serif text-xl font-semibold">{l.name}</span>
            <span className="ml-2 text-[12px] text-[var(--s-ink)]/50">{l.opened ? "opened" : "not opened yet"}</span>
          </span>
          <a href={`https://wa.me/?text=${encodeURIComponent(message(l.name, l.url))}`} className="santa-btn grid place-items-center">
            WhatsApp
          </a>
          <button onClick={() => copy(l.name, l.url)} className="santa-btn santa-btn--ghost">
            {copied === l.name ? "copied ✓" : "copy link"}
          </button>
        </li>
      ))}
    </ul>
  );
}
