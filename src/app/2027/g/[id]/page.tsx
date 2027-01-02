import Link from "next/link";
import { BJJ_PLAN, BJJ_TITLE } from "@/lib/y27";
import { notFound } from "next/navigation";
import { Counter, GoalForm, GoalStatus, LoadBjj, Milestones, SideToggle, TierPicker } from "@/components/Y27Forms";
import { diffDays } from "@/lib/dates";
import { areaOf, expected, PACE_WORD, QUEST_WORD, questStage, SOURCES } from "@/lib/y27";
import { getY27 } from "@/lib/y27Data";

const day = (d: string) => new Date(`${d}T12:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "long", timeZone: "UTC" }).toLowerCase();

/** One goal: why it matters, how far along, the milestones, and the knobs. */
export default async function GoalPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const v = await getY27();
  const g = v.all.find((x) => x.id === id);
  if (!g) notFound();
  const today = v.data.today;
  const a = areaOf(g.area);
  // a side quest has no "should be": no even-pace tick, its stage instead of a pace word
  const exp = g.side ? 0 : expected(g, today);
  const left = g.due ? diffDays(g.due, today) : null;
  const src = g.source ? (SOURCES.find((s) => s.id === g.source)?.label ?? (g.source.startsWith("money.jar:") ? "money · its jar" : g.source)) : null;

  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-[1.15fr_1fr]">
      <div className="space-y-5">
        <section className="y-card p-6 md:p-8">
          <Link href="/2027" className="font-mono text-[11px] text-haze transition hover:text-ivory">
            ← the year
          </Link>
          <div className="mt-4 flex items-center gap-2">
            <span className="h-2 w-2 rounded-full" style={{ background: a.hue, boxShadow: `0 0 10px ${a.hue}` }} />
            <span className="y-label !text-ivory/70">{a.label}</span>
            <span className="font-mono text-[11px] text-haze">· {g.side ? `side quest · ${QUEST_WORD[questStage(g, g.ms)]}` : PACE_WORD[g.pace]}</span>
          </div>
          <h2 className="y-title mt-3 text-5xl leading-[1] text-ivory md:text-6xl">{g.title}</h2>
          {g.why && <p className="y-title mt-5 text-2xl italic leading-snug text-gilt/90">“{g.why}”</p>}
          {g.avoid && (
            <div className="mt-5 border-l border-dawn/40 pl-4">
              <div className="font-mono text-[10.5px] uppercase tracking-[0.2em] text-dawn/80">if I don&apos;t</div>
              <p className="y-title mt-1 text-xl italic leading-snug text-ivory/75">{g.avoid}</p>
            </div>
          )}

          <div className="mt-8 space-y-2">
            {g.p != null ? (
              <>
                <div className="y-track relative h-2 overflow-hidden rounded-full">
                  <div className="y-fill h-full rounded-full" style={{ width: `${Math.max(1, Math.round(g.p * 100))}%` }} />
                  {exp > 0 && exp < 1 && g.status === "active" && <div className="absolute top-0 h-full w-px bg-dawn" style={{ left: `${exp * 100}%` }} title="where an even pace would be today" />}
                </div>
                <div className="flex justify-between font-mono text-[11px] text-haze">
                  <span>{Math.round(g.p * 100)}%{g.reading ? ` · ${g.reading.label}` : ""}</span>
                  {exp > 0 && exp < 1 && g.status === "active" && <span className="text-dawn/80">even pace: {Math.round(exp * 100)}%</span>}
                </div>
              </>
            ) : (
              <p className="font-mono text-xs text-haze">{g.side ? "Nothing measures this one yet: give it a few steps below." : "Nothing measures this one yet: tick milestones, or score it 1–10 in the Saturday review."}</p>
            )}
          </div>

          <dl className="mt-6 grid grid-cols-2 gap-4 font-mono text-xs">
            <div>
              <dt className="y-label">by</dt>
              <dd className="mt-1 text-ivory">{g.due ? `${day(g.due)}${left != null && left >= 0 && g.status === "active" ? ` · ${left} days` : ""}` : "all year"}</dd>
            </div>
            <div>
              <dt className="y-label">moves by</dt>
              <dd className="mt-1 text-ivory">{src ?? (g.target ? "a counter" : g.ms.length ? "milestones" : "the weekly score")}</dd>
            </div>
          </dl>
          {g.target != null && !g.source && (
            <div className="mt-6">
              <Counter id={g.id} value={g.value} target={g.target} unit={g.unit} />
            </div>
          )}
        </section>

        <section className="y-card p-5 md:p-6">
          <div className="y-label mb-3">milestones</div>
          <Milestones goalId={g.id} ms={g.ms} today={today} />
          {BJJ_TITLE.test(g.title) && (g.target !== BJJ_PLAN.target || g.ms.length < BJJ_PLAN.milestones.length) && (
            <div className="mt-4 border-t border-gilt/10 pt-4">
              <LoadBjj label={`add the ${BJJ_PLAN.target} classes + skill checklist`} />
            </div>
          )}
        </section>
      </div>

      <div className="space-y-5">
        {g.side ? (
          <section className="y-card p-5 md:p-6">
            <div className="y-label mb-2">side quest</div>
            <p className="mb-4 text-sm text-haze">For the fun of it: no pace, no priority, no Saturday score, not on the year map or the home lists.</p>
            <SideToggle id={g.id} side />
          </section>
        ) : (
          <section className="y-card p-5 md:p-6">
            <div className="y-label mb-3">priority</div>
            <TierPicker id={g.id} tier={g.rank} picked={g.tier != null} />
            <div className="mt-4 border-t border-gilt/10 pt-4">
              <SideToggle id={g.id} side={false} />
            </div>
          </section>
        )}
        <section className="y-card p-5 md:p-6">
          <div className="y-label mb-4">edit</div>
          <GoalForm goal={g} jars={v.jars} />
        </section>
        <section className="y-card p-5 md:p-6">
          <div className="y-label mb-3">status</div>
          <GoalStatus id={g.id} status={g.status} />
        </section>
      </div>
    </div>
  );
}
