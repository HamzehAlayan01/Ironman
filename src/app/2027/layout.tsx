import Link from "next/link";
import type { ReactNode } from "react";
import { Y27Backdrop, Y27BgToggle } from "@/components/Y27Backdrop";
import { Y27Tabs } from "@/components/Y27Tabs";
import { getY27 } from "@/lib/y27Data";

export const dynamic = "force-dynamic";
export const metadata = { title: "2027" };

/** The 2027 room — "night almanac": the year as a star chart. Its own tables; never touches 42k's day or streak. */
export default async function Y27Layout({ children }: { children: ReactNode }) {
  const { data } = await getY27();
  return (
    <div className="y-room relative min-h-dvh text-ivory">
      <div className="y-sky fixed inset-0" aria-hidden />
      <Y27Backdrop />
      <div className="grain" aria-hidden />
      <div className="relative z-10">
        {data.demo && (
          <div className="border-b border-gilt/10 bg-black/40 px-4 py-1.5 text-center font-mono text-[11px] tracking-wide text-ivory/60">
            demo mode — sample data, nothing is saved
          </div>
        )}
        <header className="mx-auto flex w-full max-w-[1280px] flex-wrap items-end justify-between gap-3 px-4 pt-6 md:px-8 md:pt-10">
          <div>
            <Link href="/" className="font-mono text-[11px] text-ivory/50 transition hover:text-ivory">
              ← all rooms
            </Link>
            <h1 className="reveal y-title mt-2 text-7xl text-ivory md:text-8xl">
              2027<span className="text-gilt">.</span>
            </h1>
          </div>
          <Y27Tabs />
        </header>
        <main className="stagger mx-auto w-full max-w-[1280px] space-y-5 px-4 pb-10 pt-6 md:px-8">{children}</main>
        <footer className="pb-10">
          <Y27BgToggle />
        </footer>
      </div>
    </div>
  );
}
