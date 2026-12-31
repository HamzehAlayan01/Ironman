// The 2027 room's bird's-eye charts (31 Dec, his ask: "a cleaner bird view of the year, more graphs, prioritized
// goals, full width"). Server components, plain HTML/SVG — nothing to load. Colours are the night almanac's.
import Link from "next/link";
import type { ReactNode } from "react";
import { areaOf, AREAS, PACE_WORD, QUARTER_REVIEWS, TIERS, yearFrac, YEAR_END, YEAR_START, type Pace } from "@/lib/y27";
import type { GoalView } from "@/lib/y27Data";

const MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];
const pct = (x: number) => `${Math.max(0, Math.min(1, x)) * 100}%`;
export const day = (d: string) => new Date(`${d}T12:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "UTC" }).toLowerCase();
export const PACE_TONE: Record<Pace, string> = {
  done: "#d8b46a",
  ahead: "#d8b46a",
  on: "#f1e9d6",
  nudge: "#ec8a5e",
  early: "#8b93a8",
  unmeasured: "#8b93a8",
  dropped: "#8b93a8",
};

/** A section on the room: a small caps line, a big serif heading with a gilt full stop, a hairline. */
export function YSec({ cap, title, side, children, className = "" }: { cap: string; title: string; side?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={`yy-sec ${className}`}>
      <div className="yy-head">
        <div>
          <p className="yy-cap">{cap}</p>
          <h2 className="yy-h">
            {title}
            <span className="text-gilt">.</span>
          </h2>
        </div>
        {side}
      </div>
      {children}
    </section>
  );
}

/** The year at a glance: every goal as a bar across Jan → Dec, grouped by priority. Progress fills the bar, a thin
 *  ivory tick shows where it "should" be today, diamonds are milestones (filled when done), the dawn line is today. */
export function YearMap({ goals, todayFrac, started }: { goals: GoalView[]; todayFrac: number; started: boolean }) {
  return (
    <div className="ym">
      <div className="ym-over" aria-hidden>
        {MONTHS.map((m, i) => (
          <span key={m} className="ym-month" style={{ left: pct(i / 12), width: pct(1 / 12) }}>
            {m}
          </span>
        ))}
        {QUARTER_REVIEWS.map((d) => (
          <span key={d} className="ym-q" style={{ left: pct(yearFrac(d)) }} title={`quarter review · ${day(d)}`} />
        ))}
        {started && <span className="ym-today" style={{ left: pct(todayFrac) }} />}
      </div>
      {TIERS.map((t) => {
        const rows = goals.filter((g) => g.rank === t.id);
        if (!rows.length) return null;
        return (
          <div key={t.id} className="ym-band">
            <div className="ym-bandhead">
              <span className="yy-cap !text-gilt">
                {t.id === 1 ? "i" : t.id === 2 ? "ii" : "iii"} · {t.label}
                <span className="hidden !text-haze lg:inline"> — {t.line}</span>
              </span>
            </div>
            {rows.map((g) => {
              const a = areaOf(g.area);
              const from = yearFrac(g.created > YEAR_START ? g.created : YEAR_START);
              const to = g.due ? yearFrac(g.due) : yearFrac(YEAR_END);
              const w = Math.max(0.012, to - from);
              return (
                <Link key={g.id} href={`/2027/g/${g.id}`} className="ym-row group">
                  <span className="ym-label">
                    <span className="h-1.5 w-1.5 shrink-0 rounded-full" style={{ background: a.hue, boxShadow: `0 0 8px ${a.hue}` }} />
                    <span className="truncate text-[14px] text-ivory transition group-hover:text-gilt">{g.title}</span>
                    <span className="ml-auto shrink-0 font-mono text-[10.5px]" style={{ color: PACE_TONE[g.pace] }}>
                      {g.p != null && <span className="mr-2 text-ivory/70">{Math.round(g.p * 100)}%</span>}
                      {PACE_WORD[g.pace]}
                    </span>
                  </span>
                  <span className="ym-track">
                    <span
                      className={`ym-bar ${g.due ? "" : "open"}`}
                      style={{ left: pct(from), width: pct(w), ["--hue" as string]: a.hue }}
                      title={g.due ? `${g.title} · by ${day(g.due)}` : `${g.title} · all year`}
                    >
                      {g.p != null && <span className="ym-fill" style={{ width: pct(g.p) }} />}
                      {started && g.e > 0 && g.e < 1 && <span className="ym-exp" style={{ left: pct(g.e) }} />}
                    </span>
                    {g.ms
                      .filter((m) => m.due)
                      .map((m) => (
                        <span key={m.id} className={`ym-ms ${m.done_on ? "done" : ""}`} style={{ left: pct(yearFrac(m.due!)), ["--hue" as string]: a.hue }} title={`${m.title} · ${day(m.due!)}`} />
                      ))}
                  </span>
                </Link>
              );
            })}
          </div>
        );
      })}
    </div>
  );
}

/** Progress against time used: on the diagonal = on pace, above = ahead, below = needs a nudge. */
export function PaceChart({ goals }: { goals: GoalView[] }) {
  const pts = goals.filter((g) => g.p != null);
  // Name the priority-one goals, skipping a label that would sit on top of one already placed.
  const placed: { x: number; y: number }[] = [];
  const named = new Set<string>();
  const W = 420,
    H = 300,
    L = 40,
    B = 34,
    T = 14,
    R = 16;
  const x = (v: number) => L + v * (W - L - R);
  const y = (v: number) => H - B - v * (H - B - T);
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label="Progress against time used, per goal">
      <polygon points={`${x(0)},${y(0.1)} ${x(0.9)},${y(1)} ${x(0)},${y(1)}`} fill="#d8b46a" fillOpacity="0.05" />
      <polygon points={`${x(0.15)},${y(0)} ${x(1)},${y(0)} ${x(1)},${y(0.85)}`} fill="#ec8a5e" fillOpacity="0.05" />
      {[0, 0.25, 0.5, 0.75, 1].map((v) => (
        <g key={v}>
          <line x1={x(0)} x2={x(1)} y1={y(v)} y2={y(v)} stroke="#f1e9d6" strokeOpacity="0.06" />
          <text x={L - 8} y={y(v) + 4} textAnchor="end" fontSize="10" fill="#8b93a8" fontFamily="var(--font-mono)">
            {Math.round(v * 100)}%
          </text>
          <text x={x(v)} y={H - B + 16} textAnchor="middle" fontSize="10" fill="#8b93a8" fontFamily="var(--font-mono)">
            {Math.round(v * 100)}%
          </text>
        </g>
      ))}
      <line x1={x(0)} y1={y(0)} x2={x(1)} y2={y(1)} stroke="#f1e9d6" strokeOpacity="0.35" strokeDasharray="4 5" />
      <text x={x(0.98)} y={y(0.98) + 16} textAnchor="end" fontSize="10" fill="#f1e9d6" fillOpacity="0.5" fontFamily="var(--font-mono)">
        on pace
      </text>
      <text x={x(0.04)} y={y(0.92)} fontSize="10" fill="#d8b46a" fillOpacity="0.7" fontFamily="var(--font-mono)">
        ahead
      </text>
      <text x={x(0.96)} y={y(0.06)} textAnchor="end" fontSize="10" fill="#ec8a5e" fillOpacity="0.8" fontFamily="var(--font-mono)">
        needs a nudge
      </text>
      <text x={(x(0) + x(1)) / 2} y={H - 4} textAnchor="middle" fontSize="10" fill="#8b93a8" fontFamily="var(--font-mono)">
        time used toward the due date →
      </text>
      {pts.map((g) => {
        const hue = areaOf(g.area).hue;
        const r = g.rank === 1 ? 6.5 : g.rank === 2 ? 5 : 4;
        return (
          <g key={g.id}>
            <circle cx={x(g.e)} cy={y(g.p!)} r={r + 5} fill={hue} fillOpacity="0.12" />
            <circle cx={x(g.e)} cy={y(g.p!)} r={r} fill={hue} stroke="#050811" strokeWidth="1.5">
              <title>{`${g.title} · ${Math.round(g.p! * 100)}% done, ${Math.round(g.e * 100)}% of its time used`}</title>
            </circle>
            {g.rank === 1 && labelFree(placed, named, g.id, x(g.e), y(g.p!)) && (
              <text x={x(g.e) + r + 5} y={y(g.p!) + 3.5} fontSize="10.5" fill="#f1e9d6" fillOpacity="0.85">
                {g.title.length > 22 ? g.title.slice(0, 21) + "…" : g.title}
              </text>
            )}
          </g>
        );
      })}
    </svg>
  );
}

function labelFree(placed: { x: number; y: number }[], named: Set<string>, id: string, px: number, py: number) {
  if (placed.some((q) => Math.abs(q.y - py) < 13 && Math.abs(q.x - px) < 120)) return false;
  placed.push({ x: px, y: py });
  named.add(id);
  return true;
}

/** Average progress per area, with a tick at where the area "should" be. */
export function AreaBars({ goals }: { goals: GoalView[] }) {
  const rows = AREAS.map((a) => {
    const gs = goals.filter((g) => g.area === a.id);
    const m = gs.filter((g) => g.p != null);
    return {
      a,
      n: gs.length,
      p: m.length ? m.reduce((s, g) => s + g.p!, 0) / m.length : null,
      e: m.length ? m.reduce((s, g) => s + g.e, 0) / m.length : null,
    };
  }).filter((r) => r.n);
  return (
    <div className="space-y-3.5">
      {rows.map((r) => (
        <div key={r.a.id}>
          <div className="flex items-baseline justify-between gap-3">
            <span className="flex items-center gap-2 text-[13.5px] text-ivory">
              <span className="h-1.5 w-1.5 rounded-full" style={{ background: r.a.hue }} />
              {r.a.label}
              <span className="font-mono text-[10.5px] text-haze">
                {r.n} {r.n === 1 ? "goal" : "goals"}
              </span>
            </span>
            <span className="font-mono text-[11px] tabular-nums text-haze">{r.p == null ? "scored on saturdays" : `${Math.round(r.p * 100)}%`}</span>
          </div>
          <div className="relative mt-1.5 h-2 rounded-full bg-ivory/[0.06]">
            {r.p != null && <span className="absolute inset-y-0 left-0 rounded-full" style={{ width: pct(Math.max(0.015, r.p)), background: r.a.hue, boxShadow: `0 0 10px ${r.a.hue}66` }} />}
            {r.e != null && r.e > 0 && <span className="absolute -top-1 h-4 w-px bg-ivory/60" style={{ left: pct(r.e) }} />}
          </div>
        </div>
      ))}
      <p className="font-mono text-[10.5px] text-haze">bar = how far along · tick = where the calendar says it should be</p>
    </div>
  );
}

/** Milestones due each month: done (gilt) stacked under still open (ivory), this month lit. */
export function MonthBars({ goals, todayMonth }: { goals: GoalView[]; todayMonth: number }) {
  const counts = MONTHS.map((_, i) => {
    const ms = goals.flatMap((g) => g.ms).filter((m) => m.due && Number(m.due.slice(5, 7)) - 1 === i && m.due.startsWith("2027"));
    return { done: ms.filter((m) => m.done_on).length, open: ms.filter((m) => !m.done_on).length };
  });
  const max = Math.max(1, ...counts.map((c) => c.done + c.open));
  const W = 320,
    H = 220,
    B = 26,
    T = 14,
    bw = (W - 20) / 12;
  const h = (n: number) => (n / max) * (H - B - T);
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label="Milestones due by month">
      {counts.map((c, i) => {
        const x0 = 10 + i * bw + 5;
        const w = bw - 10;
        const lit = i === todayMonth;
        return (
          <g key={i}>
            {lit && <rect x={x0 - 4} y={T - 6} width={w + 8} height={H - B - T + 8} rx="4" fill="#ec8a5e" fillOpacity="0.07" />}
            <rect x={x0} y={H - B - h(c.done)} width={w} height={h(c.done)} rx="2" fill="#d8b46a" />
            <rect x={x0} y={H - B - h(c.done) - h(c.open)} width={w} height={h(c.open)} rx="2" fill="#f1e9d6" fillOpacity="0.22" />
            {c.done + c.open > 0 && (
              <text x={x0 + w / 2} y={H - B - h(c.done + c.open) - 5} textAnchor="middle" fontSize="10" fill="#f1e9d6" fillOpacity="0.7" fontFamily="var(--font-mono)">
                {c.done + c.open}
              </text>
            )}
            <text x={x0 + w / 2} y={H - 8} textAnchor="middle" fontSize="10" fill={lit ? "#ec8a5e" : "#8b93a8"} fontFamily="var(--font-mono)">
              {MONTHS[i]}
            </text>
          </g>
        );
      })}
      <line x1="10" x2={W - 10} y1={H - B} y2={H - B} stroke="#f1e9d6" strokeOpacity="0.12" />
    </svg>
  );
}

/** The Saturday scores over time: the average of the goals he scored each week (1–10). */
export function ReviewLine({ points }: { points: { week: string; avg: number; n: number }[] }) {
  const W = 320,
    H = 220,
    L = 28,
    R = 14,
    T = 12,
    B = 26;
  if (points.length < 2)
    return <p className="py-8 font-mono text-[12px] text-haze">Two Saturday reviews and the line starts drawing. Scores are 1–10 per goal; this is their average.</p>;
  const x = (i: number) => L + (i / (points.length - 1)) * (W - L - R);
  const y = (v: number) => H - B - ((v - 1) / 9) * (H - B - T);
  const d = points.map((p, i) => `${i ? "L" : "M"}${x(i).toFixed(1)} ${y(p.avg).toFixed(1)}`).join(" ");
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label="Average weekly review score">
      {[1, 4, 7, 10].map((v) => (
        <g key={v}>
          <line x1={L} x2={W - R} y1={y(v)} y2={y(v)} stroke="#f1e9d6" strokeOpacity="0.06" />
          <text x={L - 8} y={y(v) + 4} textAnchor="end" fontSize="10" fill="#8b93a8" fontFamily="var(--font-mono)">
            {v}
          </text>
        </g>
      ))}
      <path d={`${d} L${x(points.length - 1)} ${H - B} L${x(0)} ${H - B} Z`} fill="#d8b46a" fillOpacity="0.08" />
      <path d={d} fill="none" stroke="#d8b46a" strokeWidth="2" strokeLinejoin="round" />
      {points.map((p, i) => (
        <g key={p.week}>
          <circle cx={x(i)} cy={y(p.avg)} r="3.5" fill="#050811" stroke="#d8b46a" strokeWidth="1.6">
            <title>{`week of ${day(p.week)} · ${p.avg.toFixed(1)} across ${p.n} goals`}</title>
          </circle>
          {(i === 0 || i === points.length - 1 || points.length <= 8) && (
            <text x={x(i)} y={H - 8} textAnchor="middle" fontSize="10" fill="#8b93a8" fontFamily="var(--font-mono)">
              {day(p.week)}
            </text>
          )}
        </g>
      ))}
    </svg>
  );
}
