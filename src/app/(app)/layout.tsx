import type { ReactNode } from "react";
import { Backdrop } from "@/components/Backdrop";
import { BottomNav, SideNav } from "@/components/BottomNav";
import { Header, StatusBlock } from "@/components/Header";
import { HoodSays } from "@/components/HoodSays";
import { Moments } from "@/components/Moments";
import { QuoteCard } from "@/components/QuoteCard";
import { addDays, TZ } from "@/lib/dates";
import { hoodLine } from "@/lib/hood";
import { HABIT_COUNT } from "@/lib/game";
import { getApp } from "@/lib/load";
import { chapterFor, KEY, seasonFor } from "@/lib/plan";
import { quoteFor } from "@/lib/quotes";

export const dynamic = "force-dynamic";

export default async function AppLayout({ children }: { children: ReactNode }) {
  const { data, game } = await getApp();
  const today = data.today;
  const yesterday = addDays(today, -1);
  const y = game.results[yesterday];
  const quote = quoteFor(today, { missedYesterday: yesterday >= KEY.start && !y?.green });
  const clarity = (game.results[today]?.score ?? 0) / HABIT_COUNT;
  const hour = Number(new Intl.DateTimeFormat("en-GB", { timeZone: TZ, hour: "numeric", hour12: false }).format(new Date()));
  const line = hoodLine(game, today, data.demo ? 12 : hour);
  const nextStop = game.road.nextIdx >= 0 ? game.road.stations[game.road.nextIdx] : null;

  return (
    <>
      <Backdrop
        clarity={clarity}
        unlocked={game.scenes.filter((x) => x.unlocked).map((x) => x.id)}
        sign={nextStop ? [nextStop.name.toUpperCase(), nextStop.daysAway === 1 ? "TOMORROW" : `${nextStop.daysAway} DAYS`] : undefined}
        drizzle={yesterday >= KEY.start && !y?.green}
        finish={today >= addDays(KEY.race, -6) && today <= KEY.race}
        season={seasonFor(today)}
      />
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
          <main className="stagger mx-auto w-full max-w-xl space-y-4 px-4 pb-28 pt-4 md:max-w-3xl md:px-6 lg:max-w-6xl lg:px-10 lg:pb-14 lg:pt-10">
            {children}
          </main>
        </div>
        <BottomNav />
        <HoodSays line={line} today={today} />
        <Moments
          level={game.level.level}
          levelName={game.level.name}
          streak={game.streak}
          card={game.results[today]?.card ? (game.cards.list[game.cards.collected - 1] ?? null) : null}
          today={today}
          chapter={chapterFor(today)}
        />
      </div>
    </>
  );
}
