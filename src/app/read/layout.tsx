import Link from "next/link";
import type { ReactNode } from "react";
import { ReadBackdrop, ReadBgToggle } from "@/components/ReadBackdrop";
import { ReadTabs } from "@/components/ReadTabs";
import { SpotifyAutoSync } from "@/components/SpotifyBits";
import { getRead } from "@/lib/readData";

export const dynamic = "force-dynamic";
export const metadata = { title: "read" };

/** The reading room — "white nights" look (a canal at dusk, one lamp per finished book), its own tables, forgiving rules; never touches 42k's day or streak. */
export default async function ReadLayout({ children }: { children: ReactNode }) {
  const { data, list } = await getRead();
  return (
    <div className="nights-room relative min-h-dvh text-snow">
      <div className="nights fixed inset-0" aria-hidden />
      <ReadBackdrop lit={list.progress.lamps} />
      {/* a veil so the cards read over the canal */}
      <div className="pointer-events-none fixed inset-0 bg-[linear-gradient(180deg,rgb(15_18_32/0.35),rgb(15_18_32/0.15)_30%,rgb(15_18_32/0.55))]" aria-hidden />
      <div className="grain" aria-hidden />
      <SpotifyAutoSync s={data.spotify} />
      <div className="relative z-10">
        {data.demo && (
          <div className="border-b border-lilac/10 bg-black/40 px-4 py-1.5 text-center font-mono text-[11px] tracking-wide text-snow/60">
            demo mode — sample data, nothing is saved
          </div>
        )}
        <header className="mx-auto flex w-full max-w-[1480px] flex-wrap items-end justify-between gap-3 px-4 pt-6 md:px-8 md:pt-10">
          <div>
            <Link href="/" className="font-mono text-[11px] text-snow/50 transition hover:text-snow">
              ← all rooms
            </Link>
            <h1 className="reveal display mt-2 text-6xl text-snow md:text-7xl">
              read<span className="text-lamp">.</span>
            </h1>
          </div>
          <ReadTabs />
        </header>
        <main className="stagger mx-auto w-full max-w-[1480px] space-y-4 px-4 pb-10 pt-6 md:px-8">{children}</main>
        <footer className="pb-10">
          <ReadBgToggle />
        </footer>
      </div>
    </div>
  );
}
