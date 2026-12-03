import Link from "next/link";
import type { ReactNode } from "react";
import { MoneyTabs } from "@/components/MoneyTabs";
import { getMoney } from "@/lib/moneyData";

export const dynamic = "force-dynamic";
export const metadata = { title: "money" };

// a handful of leaves, placed by hand so the page looks the same every load
const LEAVES = [
  { l: "8%", d: 26, delay: -3, c: "#d9773d", s: 1 },
  { l: "23%", d: 34, delay: -19, c: "#c2582a", s: 0.8 },
  { l: "41%", d: 29, delay: -9, c: "#e08a4b", s: 1.2 },
  { l: "58%", d: 38, delay: -27, c: "#b6773f", s: 0.9 },
  { l: "72%", d: 31, delay: -14, c: "#d9773d", s: 1.1 },
  { l: "86%", d: 36, delay: -5, c: "#c2582a", s: 0.7 },
  { l: "94%", d: 27, delay: -22, c: "#e08a4b", s: 1 },
];

/** The money room — its own look ("autumn ride"), its own tables; never touches 42k's day or streak. */
export default async function MoneyLayout({ children }: { children: ReactNode }) {
  const { data } = await getMoney();
  return (
    <div className="money-room relative min-h-dvh text-cream">
      <div className="autumn fixed inset-0" aria-hidden />
      <div className="leaves" aria-hidden>
        {LEAVES.map((x, i) => (
          <i key={i} style={{ left: x.l, background: x.c, animationDuration: `${x.d}s`, animationDelay: `${x.delay}s`, scale: String(x.s) }} />
        ))}
      </div>
      <div className="grain" aria-hidden />
      <div className="relative z-10">
        {data.demo && (
          <div className="border-b border-cream/10 bg-black/40 px-4 py-1.5 text-center font-mono text-[11px] tracking-wide text-cream/60">
            demo mode — sample data, nothing is saved
          </div>
        )}
        <header className="mx-auto flex w-full max-w-[1480px] items-end justify-between gap-4 px-4 pt-6 md:px-8 md:pt-10">
          <div>
            <Link href="/" className="font-mono text-[11px] text-cream/50 transition hover:text-cream">
              ← all rooms
            </Link>
            <h1 className="reveal display mt-2 text-6xl text-cream md:text-7xl">
              money<span className="text-rust">.</span>
            </h1>
          </div>
          <MoneyTabs />
        </header>
        <main className="stagger mx-auto w-full max-w-[1480px] space-y-4 px-4 pb-20 pt-6 md:px-8">{children}</main>
      </div>
    </div>
  );
}
