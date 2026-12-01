import type { Game } from "@/lib/game";
import { diffDays } from "@/lib/dates";
import { KEY } from "@/lib/plan";

export function Header({ game }: { game: Game }) {
  const { level, totalPoints, streak } = game;
  const days = Math.max(0, diffDays(KEY.race, game.today));
  return (
    <header className="sticky top-0 z-10 border-b border-line bg-ink/90 px-4 pb-3 pt-[max(0.75rem,env(safe-area-inset-top))] backdrop-blur">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <div className="grid h-10 w-10 place-items-center rounded-xl bg-xp/20 text-lg font-black text-xp glow-xp">
            {level.level}
          </div>
          <div>
            <div className="text-sm font-bold leading-tight">{level.name}</div>
            <div className="text-xs tabular-nums text-mute">{totalPoints.toLocaleString()} XP</div>
          </div>
        </div>
        <div className="flex items-center gap-2 text-sm">
          <span
            className={`rounded-full px-2.5 py-1 font-bold tabular-nums ${streak > 0 ? "bg-fire/15 text-fire" : "bg-panel2 text-mute"}`}
          >
            🔥 {streak}
          </span>
          <span className="rounded-full bg-panel2 px-2.5 py-1 font-bold tabular-nums">
            {days > 0 ? `${days}d to 🏁` : "🏁"}
          </span>
        </div>
      </div>
      <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-panel2">
        <div
          className="h-full rounded-full bg-gradient-to-r from-xp to-gem"
          style={{ width: `${Math.round(level.progress * 100)}%` }}
        />
      </div>
    </header>
  );
}
