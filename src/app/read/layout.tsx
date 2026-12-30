import Link from "next/link";
import type { ReactNode } from "react";
import { RoomSwitch } from "@/components/RoomSwitch";
import { ReadTabs } from "@/components/ReadTabs";
import { SpotifyAutoSync } from "@/components/SpotifyBits";
import { getRead } from "@/lib/readData";
import { arabicDigits, wordFor } from "@/lib/readWords";

export const dynamic = "force-dynamic";
export const metadata = { title: "read" };

/**
 * The reading room — "paper" (his pick, 30 Dec): warm paper, ink, bottle green; a thin spaced-out top bar; full width;
 * a giant halftone Arabic word behind it all (one of his "intellect" words a day). Its own tables, forgiving rules;
 * never touches 42k's day or streak.
 */
export default async function ReadLayout({ children }: { children: ReactNode }) {
  const { data } = await getRead();
  const word = wordFor(data.today);
  return (
    <div className="paper paper-bg relative min-h-dvh">
      <div className="paper-fox" aria-hidden />
      <div className="paper-words" aria-hidden>
        <div className="paper-word">{word.ar}</div>
        <div className="paper-en">{word.en}</div>
      </div>
      <div className="paper-word r" aria-hidden>
        {arabicDigits(2027)}
      </div>
      <SpotifyAutoSync s={data.spotify} />
      <div className="relative z-10">
        {data.demo && <div className="p-lbl border-b border-black/10 px-4 py-1.5 text-center text-[9.5px] text-[color:var(--muted)]">demo mode — sample data, nothing is saved</div>}
        <header className="p-top flex h-[58px] items-center justify-between px-4 md:h-[72px] md:px-9">
          <Link href="/" className="p-lbl flex items-center gap-3 md:gap-4">
            <span>HAMZEH</span>
            <i className="block h-px w-5 bg-current md:w-10" />
            <span>READING ROOM</span>
          </Link>
          <div className="flex items-center gap-2 md:gap-6">
            <ReadTabs className="hidden gap-8 md:flex" />
            <RoomSwitch variant="burger" />
          </div>
        </header>
        <ReadTabs className="p-top flex justify-between gap-4 border-b border-black/10 px-4 pb-3 md:hidden" />
        <main className="w-full px-4 pb-16 md:px-9">{children}</main>
      </div>
      <div className="paper-grain" aria-hidden />
    </div>
  );
}
