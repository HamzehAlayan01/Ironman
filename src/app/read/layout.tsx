import Link from "next/link";
import type { ReactNode } from "react";
import { ReadTabs } from "@/components/ReadTabs";
import { SpotifyAutoSync } from "@/components/SpotifyBits";
import { getRead } from "@/lib/readData";

export const dynamic = "force-dynamic";
export const metadata = { title: "read" };

/** Wing veins: a few long curves fanning from two corners, drawn once, faint. */
function Veins() {
  const fan = (cx: number, cy: number, from: number, to: number, len: number, k: number) =>
    [...Array(k)].map((_, i) => {
      const a = ((from + ((to - from) * i) / (k - 1)) * Math.PI) / 180;
      const x = cx + Math.cos(a) * len;
      const y = cy + Math.sin(a) * len;
      const bx = cx + Math.cos(a + 0.18) * len * 0.5;
      const by = cy + Math.sin(a + 0.18) * len * 0.5;
      return `M${cx},${cy} Q${bx.toFixed(1)},${by.toFixed(1)} ${x.toFixed(1)},${y.toFixed(1)}`;
    });
  const paths = [...fan(-40, -60, 8, 82, 1500, 14), ...fan(1640, 1060, 188, 262, 1100, 9)];
  return (
    <svg aria-hidden className="pointer-events-none fixed inset-0 h-full w-full" viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMid slice">
      <g fill="none" stroke="#c7a5aa" strokeOpacity="0.05" strokeWidth="1">
        {paths.map((d, i) => (
          <path key={i} d={d} />
        ))}
      </g>
      {/* cross veins, like the cells of a wing */}
      <g fill="none" stroke="#c7a5aa" strokeOpacity="0.03" strokeWidth="1">
        {[260, 420, 600, 800, 1020].map((r) => (
          <path key={r} d={`M${-40 + r * Math.cos(0.14)},${-60 + r * Math.sin(0.14)} A${r},${r} 0 0 1 ${-40 + r * Math.cos(1.43)},${-60 + r * Math.sin(1.43)}`} />
        ))}
      </g>
    </svg>
  );
}

/** The reading room — "dried wing" look, its own tables, forgiving rules; never touches 42k's day or streak. */
export default async function ReadLayout({ children }: { children: ReactNode }) {
  const { data } = await getRead();
  return (
    <div className="wing-room relative min-h-dvh text-parch">
      <div className="wing fixed inset-0" aria-hidden />
      <Veins />
      <div className="grain" aria-hidden />
      <SpotifyAutoSync s={data.spotify} />
      <div className="relative z-10">
        {data.demo && (
          <div className="border-b border-rose/10 bg-black/40 px-4 py-1.5 text-center font-mono text-[11px] tracking-wide text-parch/60">
            demo mode — sample data, nothing is saved
          </div>
        )}
        <header className="mx-auto flex w-full max-w-[1480px] flex-wrap items-end justify-between gap-3 px-4 pt-6 md:px-8 md:pt-10">
          <div>
            <Link href="/" className="font-mono text-[11px] text-parch/50 transition hover:text-parch">
              ← all rooms
            </Link>
            <h1 className="reveal display mt-2 text-6xl text-parch md:text-7xl">
              read<span className="text-crimson">.</span>
            </h1>
          </div>
          <ReadTabs />
        </header>
        <main className="stagger mx-auto w-full max-w-[1480px] space-y-4 px-4 pb-20 pt-6 md:px-8">{children}</main>
      </div>
    </div>
  );
}
