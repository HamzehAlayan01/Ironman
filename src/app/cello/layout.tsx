import Link from "next/link";
import type { ReactNode } from "react";
import { CelloChrome } from "@/components/CelloChrome";
import { CelloTabs } from "@/components/CelloTabs";
import { RoomSwitch } from "@/components/RoomSwitch";
import { getCello } from "@/lib/celloData";

export const dynamic = "force-dynamic";
export const metadata = { title: "cello" };

/** The cello room — "oxblood" dark academia (30 Dec). Its own tables, forgiving rules; never touches 42k's day or streak.
 *  Each page opens with its own oxblood band (the path page with the full hero); the header floats over it. */
export default async function CelloLayout({ children }: { children: ReactNode }) {
  const data = await getCello();
  return (
    <div className="cello relative min-h-dvh">
      <CelloChrome />
      <div className="grain" aria-hidden />
      {data.demo && (
        <div className="relative z-40 bg-black/60 px-4 py-1.5 text-center font-mono text-[11px] tracking-wide text-bone/60">demo mode — sample data, nothing is saved</div>
      )}
      <div className="relative">
        <header className="c-hd">
          <Link href="/" className="c-mark" aria-label="all rooms">
            H<em>/</em>C
          </Link>
          <CelloTabs />
          <RoomSwitch variant="pill" />
        </header>
        <CelloTabs className="c-tabrow" />
        {children}
      </div>
    </div>
  );
}
