import Link from "next/link";
import type { ReactNode } from "react";
import { CelloBackdrop, CelloBgToggle } from "@/components/CelloBackdrop";
import { CelloTabs } from "@/components/CelloTabs";
import { getCello } from "@/lib/celloData";

export const dynamic = "force-dynamic";
export const metadata = { title: "cello" };

/** Five faint brass staff lines across the top — the room's one motif. */
function Staff() {
  return (
    <svg aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-40 w-full" viewBox="0 0 1600 160" preserveAspectRatio="none">
      <g stroke="#c4a46c" strokeOpacity="0.07" strokeWidth="1">
        {[44, 60, 76, 92, 108].map((y) => (
          <line key={y} x1="0" x2="1600" y1={y} y2={y} />
        ))}
      </g>
    </svg>
  );
}

/** The cello room — "burnt wood". Its own tables, forgiving rules; never touches 42k's day or streak. */
export default async function CelloLayout({ children }: { children: ReactNode }) {
  const data = await getCello();
  return (
    <div className="relative min-h-dvh text-bone">
      <div className="wood fixed inset-0" aria-hidden />
      <CelloBackdrop />
      <div className="grain" aria-hidden />
      <div className="relative z-10">
        {data.demo && (
          <div className="border-b border-brass/10 bg-black/40 px-4 py-1.5 text-center font-mono text-[11px] tracking-wide text-bone/60">demo mode — sample data, nothing is saved</div>
        )}
        <header className="relative mx-auto flex w-full max-w-[1480px] flex-wrap items-end justify-between gap-3 px-4 pt-6 md:px-8 md:pt-10">
          <Staff />
          <div className="relative">
            <Link href="/" className="text-[12px] tracking-wide text-bone/50 transition hover:text-bone">
              ← all rooms
            </Link>
            <h1 className="reveal c-title mt-1 text-6xl italic text-bone md:text-7xl">
              cello<span className="not-italic text-amber">.</span>
            </h1>
          </div>
          <div className="relative w-full sm:w-auto">
            <CelloTabs />
          </div>
        </header>
        <main className="stagger mx-auto w-full max-w-[1480px] space-y-4 px-4 pb-10 pt-6 md:px-8">{children}</main>
        <footer className="pb-10">
          <CelloBgToggle />
        </footer>
      </div>
    </div>
  );
}
