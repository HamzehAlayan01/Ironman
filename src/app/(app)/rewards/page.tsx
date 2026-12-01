import { ClaimButton, JarPaid } from "@/components/forms";
import { Bar, Card, CardTitle, Pill } from "@/components/ui";
import { fmtShort } from "@/lib/dates";
import { getApp } from "@/lib/load";

export default async function RewardsPage() {
  const { data, game } = await getApp();
  const { level, rewards, badges, jar } = game;
  const earned = badges.filter((b) => b.earned).length;

  return (
    <>
      <Card className="bg-gradient-to-br from-xp/20 to-panel">
        <div className="flex items-center gap-4">
          <div className="grid h-16 w-16 place-items-center rounded-2xl bg-xp/25 text-3xl font-black text-xp glow-xp">
            {level.level}
          </div>
          <div className="flex-1">
            <div className="text-lg font-black">{level.name}</div>
            <div className="text-xs text-mute">
              {game.totalPoints.toLocaleString()} XP · {(level.to - game.totalPoints).toLocaleString()} to level {level.level + 1}
            </div>
            <div className="mt-2">
              <Bar value={level.progress} color="#a78bfa" height={10} />
            </div>
          </div>
        </div>
      </Card>

      <div className="grid grid-cols-3 gap-2">
        <Card className="p-3 text-center">
          <div className="text-3xl">🔥</div>
          <div className="text-2xl font-black text-fire tabular-nums">{game.streak}</div>
          <div className="text-[11px] text-mute">streak</div>
        </Card>
        <Card className="p-3 text-center">
          <div className="text-3xl">🏔️</div>
          <div className="text-2xl font-black tabular-nums">{game.bestStreak}</div>
          <div className="text-[11px] text-mute">best</div>
        </Card>
        <Card className="p-3 text-center">
          <div className="text-3xl">{game.freezeAvailable ? "🧊" : "💧"}</div>
          <div className="text-sm font-bold">{game.freezeAvailable ? "Ready" : "Used"}</div>
          <div className="text-[11px] text-mute">freeze this week</div>
        </Card>
      </div>
      <p className="-mt-2 px-1 text-xs text-mute">
        A green day is 7+/9. Never miss twice: one miss a week is covered by the freeze, a second miss in a row breaks the streak and costs
        the jar.
      </p>

      <Card>
        <CardTitle>Rewards</CardTitle>
        <div className="space-y-4">
          {rewards.map((r) => (
            <div key={r.id} className={`rounded-xl p-3 ${r.unlocked ? "bg-yellow-400/10 ring-1 ring-yellow-400/60" : "bg-panel2"}`}>
              <div className="flex items-center gap-3">
                <div className={`text-4xl ${r.unlocked ? "" : "opacity-70"}`}>{r.emoji}</div>
                <div className="min-w-0 flex-1">
                  <div className="font-bold leading-tight">{r.title}</div>
                  <div className="text-xs text-mute tabular-nums">
                    {Math.min(game.totalPoints, r.points).toLocaleString()} / {r.points.toLocaleString()} XP
                  </div>
                </div>
                {r.claimedAt ? (
                  <Pill color="#facc15">🎉 {fmtShort(r.claimedAt.slice(0, 10))}</Pill>
                ) : r.unlocked ? (
                  <ClaimButton id={r.id} />
                ) : null}
              </div>
              <div className="mt-2">
                <Bar value={r.pointsProgress} color={r.unlocked ? "#facc15" : "#a78bfa"} />
              </div>
              <ul className="mt-2 space-y-0.5 text-xs">
                {r.conditions.map((c) => (
                  <li key={c.label} className={c.done ? "text-go" : "text-mute"}>
                    {c.done ? "✅" : "⬜"} {c.label}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </Card>

      <Card>
        <CardTitle right={<span className="text-xs text-mute">{earned}/{badges.length}</span>}>Badges</CardTitle>
        <div className="grid grid-cols-3 gap-2">
          {badges.map((b) => (
            <div
              key={b.id}
              className={`rounded-xl p-2 text-center ${b.earned ? "bg-gem/10 ring-1 ring-gem/50" : "bg-panel2 opacity-45"}`}
            >
              <div className={`text-3xl ${b.earned ? "" : "grayscale"}`}>{b.earned ? b.emoji : "🔒"}</div>
              <div className="mt-1 text-xs font-bold leading-tight">{b.name}</div>
              <div className="text-[10px] leading-tight text-mute">{b.earned && b.date ? fmtShort(b.date) : b.desc}</div>
            </div>
          ))}
        </div>
      </Card>

      <Card>
        <CardTitle right={<Pill color={jar.due > 0 ? "#f43f5e" : "#22c55e"}>{jar.due > 0 ? `${jar.due} JD due` : "All clear"}</Pill>}>
          🫙 Penalty jar
        </CardTitle>
        <p className="mb-3 text-xs text-mute">
          Money out, never extra cardio or skipped meals. Missed long run {data.settings.jar_long_run} JD · no meal prep in a week{" "}
          {data.settings.jar_meal_prep} JD · missing twice in a row {data.settings.jar_double_miss} JD. Give it away once a month.
        </p>
        {jar.charges.length ? (
          <ul className="mb-3 max-h-56 space-y-1 overflow-y-auto text-sm">
            {[...jar.charges].reverse().map((c, i) => (
              <li key={i} className="flex justify-between border-b border-line/60 pb-1">
                <span>
                  <span className="text-mute">{fmtShort(c.date)}</span> · {c.reason}
                </span>
                <span className="font-semibold text-bad tabular-nums">{c.amount} JD</span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mb-3 text-sm text-go">Nothing in the jar. Keep it that way. 💪</p>
        )}
        <div className="flex items-center justify-between text-sm">
          <span className="text-mute">
            Owed {jar.owed} JD · paid {jar.paid} JD
          </span>
          <JarPaid owed={jar.owed} paid={jar.paid} />
        </div>
      </Card>
    </>
  );
}
