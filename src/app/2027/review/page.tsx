import { ReviewForm } from "@/components/Y27Forms";
import { addDays } from "@/lib/dates";
import { EMPTY_ANSWERS, isQuarterWeek, QUARTER_REVIEWS, REVIEW_QUESTIONS } from "@/lib/y27";
import { getY27 } from "@/lib/y27Data";

const day = (d: string) => new Date(`${d}T12:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "UTC" }).toLowerCase();

/** Saturday: four questions, twenty minutes. The quarter Saturdays add a 1–10 per goal. */
export default async function ReviewPage() {
  const v = await getY27();
  const quarter = isQuarterWeek(v.week);
  const nextQuarter = QUARTER_REVIEWS.find((d) => d >= v.data.today);
  const past = v.reviews.filter((r) => r.week !== v.week);
  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-[1.2fr_1fr]">
      <section className="y-card p-6 md:p-8">
        <div className="y-label">
          {quarter ? "quarter review" : "weekly review"} · week of {day(v.week)} – {day(addDays(v.week, 6))}
        </div>
        <p className="mt-2 mb-6 font-mono text-xs text-haze">
          {quarter ? "Score every goal 1–10 today, then change what isn't working." : nextQuarter ? `Next quarter review: ${day(nextQuarter)}.` : "The year's reviews are done."}
        </p>
        <ReviewForm
          key={v.week}
          answers={v.thisReview?.answers ?? EMPTY_ANSWERS}
          scores={v.thisReview?.scores ?? {}}
          goals={v.active.map((g) => ({ id: g.id, title: g.title }))}
          quarter={quarter}
        />
      </section>

      <section className="space-y-3">
        <div className="y-label">past weeks</div>
        {past.length ? (
          past.map((r) => (
            <details key={r.week} className="y-card group p-5">
              <summary className="flex cursor-pointer list-none items-center justify-between">
                <span className="y-title text-2xl text-ivory">week of {day(r.week)}</span>
                <span className="font-mono text-[11px] text-haze">{isQuarterWeek(r.week) ? "quarter" : ""} ▾</span>
              </summary>
              <dl className="mt-4 space-y-3">
                {REVIEW_QUESTIONS.filter(({ key }) => r.answers[key]).map(({ key, q }) => (
                  <div key={key}>
                    <dt className="font-mono text-[11px] text-haze">{q}</dt>
                    <dd className="mt-1 whitespace-pre-line text-sm text-ivory">{r.answers[key]}</dd>
                  </div>
                ))}
              </dl>
            </details>
          ))
        ) : (
          <p className="y-card p-5 font-mono text-xs text-haze">Your Saturdays will stack up here.</p>
        )}
      </section>
    </div>
  );
}
