import { PosterStudio, type WeekPoster } from "@/components/PosterStudio";
import { ownQuotes } from "@/lib/readData";
import { PageTitle } from "@/components/ui";
import { diffDays, fmtShort } from "@/lib/dates";
import { getApp } from "@/lib/load";
import { chapterFor, KEY, TIMELINE } from "@/lib/plan";
import { quoteFor } from "@/lib/quotes";

export default async function PosterPage() {
  const [{ data, game }, own] = await Promise.all([getApp(), ownQuotes()]);
  const today = data.today;
  const done = game.weeks.filter((w) => w.end < today);
  const weeks: WeekPoster[] = done
    .map((w, i) => {
      const prev = i > 0 ? done[i - 1] : null;
      const ch = chapterFor(w.end);
      const q = quoteFor(w.end, { own });
      return {
        label: w.label.toLowerCase(),
        dates: `${fmtShort(w.start)} – ${fmtShort(w.end)}`.toLowerCase(),
        chapter: `chapter ${String(ch.n).padStart(2, "0")} · ${ch.title}`,
        color: ch.color,
        km: `${w.actualKm} / ${w.plannedKm}`,
        lifts: `${w.liftsDone} / ${w.liftsPlanned}`,
        green: `${w.greenDays} / 7`,
        weight: w.avgWeight != null ? `${w.avgWeight} kg` : "—",
        delta: w.avgWeight != null && prev?.avgWeight != null ? Math.round((w.avgWeight - prev.avgWeight) * 10) / 10 : null,
        xp: w.points,
        quote: q.text,
        by: q.by ?? null,
        daysLeft: Math.max(0, diffDays(KEY.race, w.end)),
      };
    })
    .reverse();

  const total = diffDays(KEY.race, KEY.start) + 1;
  const current = TIMELINE.find((t) => today >= t.from && today <= t.to);
  const q = quoteFor(today, { own });
  const lock = {
    daysLeft: Math.max(0, diffDays(KEY.race, today)),
    progress: Math.min(1, Math.max(0, (diffDays(today, KEY.start) + 0.5) / total)),
    segments: TIMELINE.map((t) => ({ w: (diffDays(t.to, t.from) + 1) / total, color: t.color, past: t.to < today, now: t === current })),
    phase: (current?.label ?? "summer").toLowerCase(),
    color: current?.color ?? "#ff8a4c",
    quote: q.text,
    by: q.by ?? null,
    streak: game.streak,
    level: game.level.level,
  };

  return (
    <>
      <PageTitle title="posters" sub="your week as a poster every saturday · a lock screen that counts down" />
      <PosterStudio weeks={weeks} lock={lock} />
    </>
  );
}
