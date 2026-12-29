import Link from "next/link";
import type { ReactNode } from "react";
import { LifeTabs, VeilToggle } from "@/components/LifeBits";
import { getLife } from "@/lib/lifeData";

export const dynamic = "force-dynamic";
export const metadata = { title: "life" };

/** The life room — "lamp-lit desk": a moment a day and a story workshop. Its own tables; never touches 42k's day or streak. */
export default async function LifeLayout({ children }: { children: ReactNode }) {
  const life = await getLife();
  return (
    <div className="life-room relative min-h-dvh bg-desk text-sheet">
      <div className="desk fixed inset-0" aria-hidden />
      {/* the lamp: one warm pool, top right */}
      <div className="pointer-events-none fixed -right-40 -top-40 size-[640px] rounded-full bg-[radial-gradient(circle,rgb(255_190_110/0.13),transparent_65%)]" aria-hidden />
      <div className="relative z-10">
        {life.demo && (
          <div className="border-b border-sheet/10 bg-black/40 px-4 py-1.5 text-center font-mono text-[11px] tracking-wide text-sheet/60">
            demo mode — sample moments, nothing is saved
          </div>
        )}
        <header className="mx-auto flex w-full max-w-[1180px] flex-wrap items-end justify-between gap-3 px-4 pt-6 md:px-8 md:pt-10">
          <div>
            <Link href="/" className="font-mono text-[11px] text-sheet/50 transition hover:text-sheet">
              ← all rooms
            </Link>
            <h1 className="reveal mt-2 font-literata text-6xl font-semibold tracking-tight text-sheet md:text-7xl">
              life<span className="text-ribbon">.</span>
            </h1>
          </div>
          <LifeTabs />
        </header>
        <main className="stagger mx-auto w-full max-w-[1180px] space-y-4 px-4 pb-10 pt-6 md:px-8">
          {life.missing ? <MissingTables /> : children}
        </main>
        <footer className="flex justify-center pb-10">
          <VeilToggle />
        </footer>
      </div>
    </div>
  );
}

function MissingTables() {
  return (
    <div className="sheet px-6 py-6">
      <p className="font-literata text-lg text-quill">The room is built, but its tables aren&apos;t there yet.</p>
      <p className="mt-1 font-literata text-[15px] text-quill/80">
        Run the “life room” block at the end of <code className="font-mono text-[13px]">supabase/schema.sql</code> in the Supabase SQL editor, then reload.
      </p>
    </div>
  );
}
