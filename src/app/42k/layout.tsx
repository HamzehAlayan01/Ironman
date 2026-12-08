import Link from "next/link";
import type { ReactNode } from "react";
import { Backdrop } from "@/components/Backdrop";
import { BottomNav, SideNav } from "@/components/BottomNav";
import { Header, StatusBlock } from "@/components/Header";
import { HoodSays } from "@/components/HoodSays";
import { Moments } from "@/components/Moments";
import { QuoteCard } from "@/components/QuoteCard";
import { SideToggle } from "@/components/SideToggle";
import { addDays, diffDays, TZ } from "@/lib/dates";
import { hoodLine } from "@/lib/hood";
import { HABIT_COUNT } from "@/lib/game";
import { getApp } from "@/lib/load";
import { chapterFor, KEY, seasonFor } from "@/lib/plan";
import { quoteFor } from "@/lib/quotes";
import { quoteSkip } from "@/lib/quoteSkip";
import { ownQuotes } from "@/lib/readData";

export const dynamic = "force-dynamic";
export const metadata = { title: "42k" };
export const maxDuration = 60; // "re-plan" waits for the Apps Script

export default async function AppLayout({ children }: { children: ReactNode }) {
  const [{ data, game }, own] = await Promise.all([getApp(), ownQuotes()]);
  const today = data.today;
  const skip = await quoteSkip(today);
  const yesterday = addDays(today, -1);
  const y = game.results[yesterday];
  const quote = quoteFor(today, { missedYesterday: yesterday >= KEY.start && !y?.green, own, skip });
  const clarity = (game.results[today]?.score ?? 0) / HABIT_COUNT;
  const hour = Number(new Intl.DateTimeFormat("en-GB", { timeZone: TZ, hour: "numeric", hour12: false }).format(new Date()));
  const line = hoodLine(game, today, data.demo ? 12 : hour);
  const daysToRace = Math.max(0, diffDays(KEY.race, today));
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
        <aside className="side fixed inset-y-0 left-0 z-20 hidden flex-col gap-6 overflow-y-auto overflow-x-hidden border-r border-white/5 bg-ink/55 p-6 backdrop-blur-md lg:flex">
          <div className="side-head flex items-center justify-between">
            <div className="display text-5xl text-white">
              <span className="side-full">42k<span className="text-mute">.</span></span>
              <span className="side-mini text-2xl">42<span className="text-mute">.</span></span>
            </div>
            <SideToggle />
          </div>
          <Link href="/" className="side-full -mt-4 font-mono text-[11px] text-mute transition hover:text-white">
            ← all rooms
          </Link>
          <div className="side-full">
            <StatusBlock game={game} />
          </div>
          <div className="side-mini text-center font-mono text-[11px] leading-tight text-fog" title="days to the marathon">
            <span className="block text-lg font-bold text-white tabular-nums">{daysToRace}</span>
            days
          </div>
          <SideNav />
          <div className="side-full mt-auto">
            <QuoteCard quote={quote} compact live="desktop" shuffle={today} />
          </div>
        </aside>

        <div className="side-main">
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
