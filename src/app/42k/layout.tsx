import type { ReactNode } from "react";
import { Backdrop } from "@/components/Backdrop";
import { BottomNav } from "@/components/BottomNav";
import { K42Top } from "@/components/K42Top";
import { HoodSays } from "@/components/HoodSays";
import { Moments } from "@/components/Moments";
import { addDays, TZ } from "@/lib/dates";
import { hoodLine } from "@/lib/hood";
import { HABIT_COUNT } from "@/lib/game";
import { getApp } from "@/lib/load";
import { chapterFor, KEY, seasonFor } from "@/lib/plan";

export const dynamic = "force-dynamic";
export const metadata = { title: "42k" };
export const maxDuration = 60; // "re-plan" waits for the Apps Script

export default async function AppLayout({ children }: { children: ReactNode }) {
  const { data, game } = await getApp();
  const today = data.today;
  const yesterday = addDays(today, -1);
  const y = game.results[yesterday];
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
      <div className="relative z-10 min-h-dvh overflow-x-clip">
        {data.demo && (
          <div className="relative z-30 border-b border-white/5 bg-black/60 px-4 py-1.5 text-center font-mono text-[11px] tracking-wide text-fog">
            demo mode — sample data, nothing is saved
          </div>
        )}
        {/* unboxed (30 Dec trial): no sidebar — a thin bar over the top of every page; Today's hero sits under it */}
        <div className="relative">
          <K42Top level={game.level.level} name={game.level.name} streak={game.streak} xpPct={game.level.progress} />
          <main className="stagger k-main mx-auto w-full max-w-[1600px] space-y-4 px-4 pb-28 pt-20 md:px-6 lg:px-10 lg:pb-14 lg:pt-24">{children}</main>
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
