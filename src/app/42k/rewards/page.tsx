import { ClaimButton, JarPaid } from "@/components/forms";
import { CountUp } from "@/components/CountUp";
import { StreakFlame } from "@/components/Flame";
import { Hood } from "@/components/Hood";
import { IconCheck, IconLock } from "@/components/icons";
import { Bar, Card, CardTitle, PageTitle } from "@/components/ui";
import { diffDays, fmtShort } from "@/lib/dates";
import { XP_FINES } from "@/lib/game";
import { getApp } from "@/lib/load";

export default async function RewardsPage() {
  const { data, game } = await getApp();
  const { level, rewards, badges, jar, cards, scenes } = game;
  const earned = badges.filter((b) => b.earned).length;
  const xpJar = jar.mode === "xp";

  return (
    <>
      <PageTitle
        title="rewards"
        sub={`level ${level.level} · ${earned}/${badges.length} badges · ${cards.collected}/${cards.total} cards`}
      />

      <div className="grid gap-4 lg:grid-cols-[1.3fr_1fr]">
        <Card>
          <div className="flex items-center gap-5">
            <div className="display text-7xl text-xp">
              <CountUp value={level.level} duration={1200} />
            </div>
            <div className="flex-1">
              <div className="label">level</div>
              <div className="text-lg font-bold">{level.name}</div>
              <div className="mt-2">
                <Bar value={level.progress} color="#8b9cff" height={4} />
              </div>
              <div className="mt-1.5 font-mono text-[11px] text-mute">
                {game.totalPoints.toLocaleString()} xp · {(level.to - game.totalPoints).toLocaleString()} to level {level.level + 1}
              </div>
            </div>
          </div>
        </Card>
        <div className="grid grid-cols-3 gap-2 lg:gap-3">
          <Card className="flex flex-col justify-center p-3">
            <div className="label !text-[10px]">streak</div>
            <div className="mt-1 flex items-center gap-1.5 text-3xl font-black tabular-nums">
              {game.streak}
              <StreakFlame streak={game.streak} size={18} />
            </div>
          </Card>
          <Card className="flex flex-col justify-center p-3">
            <div className="label !text-[10px]">best</div>
            <div className="mt-1 text-3xl font-black tabular-nums">{game.bestStreak}</div>
          </Card>
          <Card className="flex flex-col justify-center p-3">
            <div className="label !text-[10px]">freeze</div>
            <div className="mt-1 text-lg font-bold">{game.freezeAvailable ? "ready" : "used"}</div>
          </Card>
        </div>
      </div>
      <p className="-mt-1 px-1 font-mono text-[11px] leading-relaxed text-mute">
        green day = 5+ of 7 habits, diet included · one miss a week is covered by the freeze · a second miss in a row breaks the streak · green days can
        drop bonus xp and quote cards, at random
      </p>

      <div className="grid gap-4 lg:grid-cols-2 lg:items-start">
        <Card>
          <CardTitle>earned, not bought</CardTitle>
          <p className="-mt-2 mb-4 text-xs text-mute">Free unlocks: new scenes for the background. Switch in More → Background.</p>
          <ul className="space-y-2">
            {scenes.map((sc) => (
              <li
                key={sc.id}
                className={`flex items-center gap-3 rounded-xl border p-3 ${sc.unlocked ? "border-white/20" : "border-white/[0.05] opacity-50"}`}
              >
                <span className={sc.unlocked ? "text-go" : "text-mute"}>{sc.unlocked ? <IconCheck /> : <IconLock />}</span>
                <span className="flex-1 font-semibold">{sc.name}</span>
                <span className="font-mono text-[11px] text-mute">{sc.how}</span>
              </li>
            ))}
          </ul>
        </Card>

        <Card>
          <CardTitle>the big ones</CardTitle>
          <div className="space-y-3">
            {rewards.map((r, i) => (
              <div key={r.id} className={`rounded-xl border p-3 ${r.unlocked ? "border-yellow-300/60" : "border-white/[0.05]"} ${r.unlocked && !r.claimedAt ? "shimmer" : ""}`}>
                <div className="flex items-center gap-3">
                  <div className="font-mono text-xs text-mute">0{i + 1}</div>
                  <div className="min-w-0 flex-1">
                    <div className="font-bold leading-tight">{r.title}</div>
                    <div className="font-mono text-[11px] tabular-nums text-mute">
                      {r.meter
                        ? `${r.meter.value} / ${r.meter.goal} ${r.meter.unit}`
                        : `${Math.min(game.totalPoints, r.points).toLocaleString()} / ${r.points.toLocaleString()} xp`}
                    </div>
                  </div>
                  {r.claimedAt ? (
                    <span className="font-mono text-[11px] text-white">claimed {fmtShort(r.claimedAt.slice(0, 10)).toLowerCase()}</span>
                  ) : r.unlocked ? (
                    <ClaimButton id={r.id} />
                  ) : null}
                </div>
                <div className="mt-2">
                  <Bar value={r.pointsProgress} color={r.unlocked ? "#facc15" : "#8b9cff"} height={3} />
                </div>
                <ul className="mt-2 space-y-0.5 font-mono text-[11px]">
                  {r.conditions.map((c) => (
                    <li key={c.label} className={c.done ? "text-go" : "text-mute"}>
                      {c.done ? "✓" : "○"} {c.label}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </Card>
      </div>

      <section id="cards" className="scroll-mt-24">
        <Card>
          <CardTitle right={<span className="font-mono text-[11px] text-mute">{cards.collected}/{cards.total}</span>}>cards</CardTitle>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {Array.from({ length: cards.total }).map((_, i) => {
              const q = cards.list[i];
              return q ? (
                <figure key={i} className="paper flex min-h-28 flex-col justify-between rounded-[3px] p-3">
                  <blockquote
                    dir={/[؀-ۿ]/.test(q.text) ? "rtl" : "ltr"}
                    className="font-mono text-[13px] font-bold leading-snug"
                  >
                    {q.text}
                  </blockquote>
                  {q.by && <figcaption className="mt-2 font-mono text-[10px] text-black/50">— {q.by}</figcaption>}
                </figure>
              ) : (
                <div key={i} className="grid min-h-28 place-items-center rounded-[3px] border border-dashed border-white/10 font-mono text-[11px] text-white/20">
                  {String(i + 1).padStart(2, "0")}
                </div>
              );
            })}
          </div>
        </Card>
      </section>

      <Card>
        <CardTitle right={<span className="font-mono text-[11px] text-mute">{earned}/{badges.length}</span>}>badges</CardTitle>
        <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
          {badges.map((b) => (
            <div key={b.id} className={`rounded-xl border p-3 text-center ${b.earned ? "border-gem/30 bg-gem/[0.04]" : "border-white/[0.04] opacity-35"}`}>
              <div
                className={`relative mx-auto grid h-12 w-12 place-items-center rounded-full border font-mono text-[11px] font-bold ${
                  b.earned ? "border-gem/80 text-gem" : "border-dashed border-white/30 text-white/50"
                }`}
              >
                {b.code}
                {b.earned && b.date && diffDays(data.today, b.date) <= 3 && (
                  <svg viewBox="0 0 56 56" className="pointer-events-none absolute -inset-1.5 h-[60px] w-[60px] -rotate-90" aria-hidden>
                    <circle cx="28" cy="28" r="25.5" fill="none" stroke="#facc15" strokeWidth="1.5" className="badge-ring" />
                  </svg>
                )}
              </div>
              <div className="mt-2 text-xs font-semibold leading-tight">{b.name}</div>
              <div className="font-mono text-[10px] leading-tight text-mute">{b.earned && b.date ? fmtShort(b.date).toLowerCase() : b.desc}</div>
            </div>
          ))}
        </div>
      </Card>

      <Card>
        <CardTitle
          right={
            <span className={`font-mono text-xs font-bold ${(xpJar ? jar.xpFined : jar.due) > 0 ? "text-bad" : "text-go"}`}>
              {xpJar ? `−${jar.xpFined.toLocaleString()} xp` : jar.due > 0 ? `${jar.due} jd due` : "clear"}
            </span>
          }
        >
          the jar
        </CardTitle>
        <p className="mb-3 text-xs text-mute">
          {xpJar
            ? `Paid in XP, not money: missed long run −${XP_FINES.longRun} · no meal prep in a week −${XP_FINES.mealPrep} · missing twice in a row −${XP_FINES.doubleMiss}. Switch to money in More → Settings.`
            : `Money out, never extra cardio or skipped meals: missed long run ${data.settings.jar_long_run} JD · no meal prep ${data.settings.jar_meal_prep} JD · missing twice ${data.settings.jar_double_miss} JD.`}
        </p>
        {jar.charges.length ? (
          <ul className="mb-3 max-h-56 space-y-1 overflow-y-auto text-sm">
            {[...jar.charges].reverse().map((c, i) => (
              <li key={i} className="flex justify-between border-b border-white/[0.05] pb-1">
                <span>
                  <span className="font-mono text-xs text-mute">{fmtShort(c.date).toLowerCase()}</span> · {c.reason}
                </span>
                <span className="font-mono text-bad tabular-nums">{xpJar ? `−${c.xp} xp` : `${c.amount} jd`}</span>
              </li>
            ))}
          </ul>
        ) : (
          <div className="mb-3 flex items-end gap-3">
            <Hood pose="stand" mood="high" size={30} />
            <p className="pb-2 font-mono text-xs text-white/80">Empty. Keep it that way.</p>
          </div>
        )}
        {!xpJar && (
          <div className="flex items-center justify-between text-sm">
            <span className="font-mono text-xs text-mute">
              owed {jar.owed} · paid {jar.paid}
            </span>
            <JarPaid owed={jar.owed} paid={jar.paid} />
          </div>
        )}
      </Card>
    </>
  );
}
