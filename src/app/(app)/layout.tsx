import type { ReactNode } from "react";
import { Backdrop } from "@/components/Backdrop";
import { BottomNav, SideNav } from "@/components/BottomNav";
import { Header, StatusBlock } from "@/components/Header";
import { QuoteCard } from "@/components/QuoteCard";
import { addDays } from "@/lib/dates";
import { GREEN_SCORE } from "@/lib/game";
import { getApp } from "@/lib/load";
import { KEY } from "@/lib/plan";
import { quoteFor } from "@/lib/quotes";

export const dynamic = "force-dynamic";

export default async function AppLayout({ children }: { children: ReactNode }) {
  const { data, game } = await getApp();
  const today = data.today;
  const yesterday = addDays(today, -1);
  const y = game.results[yesterday];
  const quote = quoteFor(today, { missedYesterday: yesterday >= KEY.start && (y?.score ?? 0) < GREEN_SCORE });
  const clarity = (game.results[today]?.score ?? 0) / 9;

  return (
    <>
      <Backdrop clarity={clarity} unlocked={game.scenes.filter((x) => x.unlocked).map((x) => x.id)} />
      <div className="relative z-10 min-h-dvh">
        <aside className="fixed inset-y-0 left-0 z-20 hidden w-72 flex-col gap-6 overflow-y-auto border-r border-white/5 bg-ink/55 p-6 backdrop-blur-md lg:flex">
          <div className="display text-5xl text-white">
            42k<span className="text-mute">.</span>
          </div>
          <StatusBlock game={game} />
          <SideNav />
          <div className="mt-auto">
            <QuoteCard quote={quote} compact />
          </div>
        </aside>

        <div className="lg:pl-72">
          {data.demo && (
            <div className="border-b border-white/5 bg-black/60 px-4 py-1.5 text-center font-mono text-[11px] tracking-wide text-fog">
              demo mode — sample data, nothing is saved
            </div>
          )}
          <Header game={game} />
          <main className="mx-auto w-full max-w-xl space-y-4 px-4 pb-28 pt-4 md:max-w-3xl md:px-6 lg:max-w-6xl lg:px-10 lg:pb-14 lg:pt-10">
            {children}
          </main>
        </div>
        <BottomNav />
      </div>
    </>
  );
}
