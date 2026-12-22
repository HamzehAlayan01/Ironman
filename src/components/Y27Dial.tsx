import { areaOf, QUARTER_REVIEWS, yearFrac, type yearDay } from "@/lib/y27";
import type { GoalView } from "@/lib/y27Data";

const C = 210;
const R = 172;
const MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];
const MONTH_DAY = [0, 31, 59, 90, 120, 151, 181, 212, 243, 273, 304, 334];
const at = (frac: number, r: number) => {
  const a = -Math.PI / 2 + frac * Math.PI * 2;
  return [C + Math.cos(a) * r, C + Math.sin(a) * r] as const;
};
const f1 = (n: number) => n.toFixed(1);
/** A four-point star, the shape of every goal on the chart. */
const star = (x: number, y: number, s: number) =>
  `M${f1(x)} ${f1(y - s)} Q${f1(x + s * 0.18)} ${f1(y - s * 0.18)} ${f1(x + s)} ${f1(y)} Q${f1(x + s * 0.18)} ${f1(y + s * 0.18)} ${f1(x)} ${f1(y + s)} Q${f1(x - s * 0.18)} ${f1(y + s * 0.18)} ${f1(x - s)} ${f1(y)} Q${f1(x - s * 0.18)} ${f1(y - s * 0.18)} ${f1(x)} ${f1(y - s)}Z`;

/**
 * The year as a dial: 365 ticks (lit up to today), the months, the four review Saturdays,
 * and every goal as a star at its due date — brighter as it moves. Goals with no date orbit the centre.
 */
export function Y27Dial({ year, goals }: { year: ReturnType<typeof yearDay>; goals: GoalView[] }) {
  const shown = goals.filter((g) => g.status !== "dropped");
  const dated = shown.filter((g) => g.due);
  const loose = shown.filter((g) => !g.due);
  // goals sharing a due date stack inward so none hides another
  const seen = new Map<string, number>();
  const placed = dated.map((g) => {
    const k = seen.get(g.due!) ?? 0;
    seen.set(g.due!, k + 1);
    return { g, frac: yearFrac(g.due!), r: 138 - k * 15 };
  });
  const now = year.phase === "in" ? (year.day - 1) / 365 : year.phase === "after" ? 1 : 0;
  const [nx, ny] = at(now, R);
  const [hx, hy] = at(now, 78);
  const big = now > 0.5 ? 1 : 0;
  const [ax, ay] = at(Math.min(now, 0.9999), R + 9);

  return (
    <svg viewBox="0 0 420 420" className="h-auto w-full max-w-[580px]" role="img" aria-label={`2027 dial, ${shown.length} goals`}>
      <defs>
        <radialGradient id="y-core" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#1b2542" stopOpacity="0.7" />
          <stop offset="100%" stopColor="#04060c" stopOpacity="0" />
        </radialGradient>
        <filter id="y-glow" x="-100%" y="-100%" width="300%" height="300%">
          <feGaussianBlur stdDeviation="3" />
        </filter>
      </defs>
      <circle cx={C} cy={C} r={R + 30} fill="url(#y-core)" />
      <circle cx={C} cy={C} r={R + 18} fill="none" stroke="#d8b46a" strokeOpacity="0.12" />
      <circle cx={C} cy={C} r={150} fill="none" stroke="#d8b46a" strokeOpacity="0.07" strokeDasharray="1 5" />
      <circle cx={C} cy={C} r={64} fill="none" stroke="#d8b46a" strokeOpacity="0.07" />

      {/* days */}
      <g strokeLinecap="round">
        {[...Array(365)].map((_, d) => {
          const month = MONTH_DAY.includes(d);
          const lit = year.phase === "after" || (year.phase === "in" && d < year.day);
          const [x1, y1] = at(d / 365, R - (month ? 9 : 4));
          const [x2, y2] = at(d / 365, R + (month ? 5 : 3));
          return <line key={d} x1={f1(x1)} y1={f1(y1)} x2={f1(x2)} y2={f1(y2)} stroke={lit ? "#d8b46a" : "#8d96b3"} strokeOpacity={lit ? 0.85 : month ? 0.45 : 0.18} strokeWidth={month ? 1.3 : 0.8} />;
        })}
      </g>
      {/* the year so far, drawn once */}
      {now > 0 && (
        <path
          className="y-draw"
          pathLength={1}
          d={`M${C} ${C - R - 9} A${R + 9} ${R + 9} 0 ${big} 1 ${f1(ax)} ${f1(ay)}`}
          fill="none"
          stroke="#d8b46a"
          strokeOpacity="0.7"
          strokeWidth="1.6"
        />
      )}
      {MONTHS.map((m, i) => {
        const [x, y] = at((MONTH_DAY[i] + 15) / 365, R + 27);
        return (
          <text key={m} x={f1(x)} y={f1(y + 3)} textAnchor="middle" fontSize="9.5" letterSpacing="1.5" fill="#8d96b3" fillOpacity="0.75" className="font-mono">
            {m}
          </text>
        );
      })}
      {/* the four review Saturdays */}
      {QUARTER_REVIEWS.map((d) => {
        const [x, y] = at(yearFrac(d), R + 13);
        return <path key={d} d={`M${f1(x)} ${f1(y - 3.5)}l3.5 3.5l-3.5 3.5l-3.5 -3.5z`} fill="#d8b46a" fillOpacity="0.8"><title>{`quarter review · ${d}`}</title></path>;
      })}

      {/* now: the dawn ember and its hand */}
      <line x1={f1(hx)} y1={f1(hy)} x2={f1(nx)} y2={f1(ny)} stroke="#ec8a5e" strokeOpacity="0.35" strokeWidth="1" />
      <circle cx={f1(nx)} cy={f1(ny)} r="7" fill="#ec8a5e" fillOpacity="0.25" filter="url(#y-glow)" />
      <circle cx={f1(nx)} cy={f1(ny)} r="3.4" fill="#ec8a5e" className="y-now" />

      {/* goals as stars */}
      {placed.map(({ g, frac, r }, i) => {
        const [x, y] = at(frac, r);
        return <GoalStar key={g.id} g={g} x={x} y={y} i={i} />;
      })}
      {loose.map((g, i) => {
        const [x, y] = at(i / Math.max(1, loose.length), 64);
        return <GoalStar key={g.id} g={g} x={x} y={y} i={placed.length + i} />;
      })}

      <text x={C} y={C + 8} textAnchor="middle" fontSize="70" fill="#f1e9d6" className="y-title">
        2027<tspan fill="#d8b46a">.</tspan>
      </text>
      <text x={C} y={C + 34} textAnchor="middle" fontSize="10.5" letterSpacing="1" fill="#8d96b3" className="font-mono">
        {year.phase === "before" ? `${year.left} ${year.left === 1 ? "day" : "days"} to the first page` : year.phase === "in" ? `day ${year.day} · ${year.left} to go` : "the year is written"}
      </text>
    </svg>
  );
}

function GoalStar({ g, x, y, i }: { g: GoalView; x: number; y: number; i: number }) {
  const hue = areaOf(g.area).hue;
  const p = g.p ?? 0;
  const done = g.status === "done";
  const s = done ? 9 : 5.5 + p * 3.5;
  return (
    <a href={`/2027/g/${g.id}`} className="y-rise" style={{ animationDelay: `${0.4 + i * 0.05}s` }}>
      <title>{`${g.title}${g.p != null ? ` · ${Math.round(p * 100)}%` : ""}`}</title>
      {(done || p > 0.5) && <circle cx={f1(x)} cy={f1(y)} r={s + 2} fill={hue} fillOpacity={done ? 0.45 : 0.25} filter="url(#y-glow)" />}
      <path d={star(x, y, s)} fill={hue} fillOpacity={done ? 1 : 0.3 + p * 0.7} stroke={hue} strokeOpacity="0.9" strokeWidth="0.8" />
      <circle cx={f1(x)} cy={f1(y)} r="11" fill="transparent" />
    </a>
  );
}
