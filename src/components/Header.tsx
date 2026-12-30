import type { Game } from "@/lib/game";
import { RoomSwitch } from "@/components/RoomSwitch";
import { diffDays } from "@/lib/dates";
import { KEY } from "@/lib/plan";
import { MoreLink } from "./BottomNav";
import { CountUp } from "./CountUp";
import { StreakFlame } from "./Flame";

/** Phone/tablet top bar. On desktop the sidebar shows StatusBlock instead. */
export function Header({ game }: { game: Game }) {
  const { level, totalPoints, streak } = game;
  const days = Math.max(0, diffDays(KEY.race, game.today));
  return (
    <header className="sticky top-0 z-20 border-b border-white/5 bg-ink/75 px-4 pb-3 pt-[max(0.75rem,env(safe-area-inset-top))] backdrop-blur-md md:px-6 lg:hidden">
      <div className="mx-auto flex max-w-3xl items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <RoomSwitch variant="icon" />
          <div className="grid h-10 w-10 place-items-center rounded-xl border border-white/10 text-lg font-black text-white">
            {level.level}
          </div>
          <div>
            <div className="text-sm font-bold leading-tight">{level.name}</div>
            <div className="font-mono text-[11px] tabular-nums text-mute">
              <CountUp value={totalPoints} /> xp
            </div>
          </div>
        </div>
        <div className="flex items-center gap-2 text-sm">
          <span
            className={`flex items-center gap-1 rounded-full border border-white/10 px-2.5 py-1 font-mono text-xs font-bold tabular-nums ${streak > 0 ? "text-white" : "text-mute"}`}
          >
            <StreakFlame streak={streak} />
            {streak}
          </span>
          <span className={`rounded-full border px-2.5 py-1 font-mono text-xs font-bold tabular-nums ${days <= 7 ? "pulse-soft border-yellow-300/50 text-yellow-300" : "border-white/10"}`}>
            {days > 0 ? `${days}d` : "race"} → 42k
          </span>
          <MoreLink />
        </div>
      </div>
      <div className="mx-auto mt-2 h-1 max-w-3xl overflow-hidden rounded-full bg-white/5">
        <div className="h-full rounded-full bg-gradient-to-r from-xp to-gem" style={{ width: `${Math.round(level.progress * 100)}%` }} />
      </div>
    </header>
  );
}

export function StatusBlock({ game }: { game: Game }) {
  const { level, totalPoints, streak } = game;
  const days = Math.max(0, diffDays(KEY.race, game.today));
  return (
    <div className="space-y-3">
      <div className="flex items-end justify-between">
        <div>
          <div className="label">level {level.level}</div>
          <div className="text-lg font-bold leading-tight">{level.name}</div>
        </div>
        <div className="font-mono text-xs tabular-nums text-mute">
          <CountUp value={totalPoints} /> xp
        </div>
      </div>
      <div className="h-1 overflow-hidden rounded-full bg-white/5">
        <div className="h-full rounded-full bg-gradient-to-r from-xp to-gem" style={{ width: `${Math.round(level.progress * 100)}%` }} />
      </div>
      <div className="grid grid-cols-2 gap-2">
        <div className="rounded-xl border border-white/5 bg-white/[0.03] p-3">
          <div className="label">streak</div>
          <div className={`flex items-center gap-1.5 text-2xl font-black tabular-nums ${streak ? "text-white" : "text-mute"}`}>{streak}<StreakFlame streak={streak} size={16} /></div>
        </div>
        <div className="rounded-xl border border-white/5 bg-white/[0.03] p-3">
          <div className="label">to 42k</div>
          <div className="text-2xl font-black tabular-nums">{days}d</div>
        </div>
      </div>
    </div>
  );
}
