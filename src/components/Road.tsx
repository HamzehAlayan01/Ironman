import { Fragment } from "react";
import type { Game } from "@/lib/game";
import { fmtShort } from "@/lib/dates";
import { Hood } from "./Hood";
import { IconCheck } from "./icons";

type Road = Game["road"];

export function NextStop({ road }: { road: Road }) {
  const n = road.nextIdx >= 0 ? road.stations[road.nextIdx] : null;
  if (!n) {
    return (
      <section className="rise rounded-2xl border border-yellow-300/40 bg-panel/80 p-5">
        <div className="label">the road</div>
        <div className="display mt-2 text-5xl text-white">done.</div>
      </section>
    );
  }
  return (
    <section className="rise lit relative overflow-hidden rounded-2xl border border-white/[0.08] bg-panel/80 p-5 md:p-6">
      <div className="label">next stop</div>
      <div className="mt-2 flex flex-wrap items-end justify-between gap-3">
        <div className="display text-5xl md:text-6xl" style={{ color: n.phaseColor }}>
          {n.name.toLowerCase()}
          <span className="text-mute">.</span>
        </div>
        <div className="text-right">
          <div className="text-4xl font-black tabular-nums">{n.daysAway}</div>
          <div className="font-mono text-[11px] text-mute">days</div>
        </div>
      </div>
      <div className="mt-1 font-mono text-xs text-fog">
        {fmtShort(n.date).toLowerCase()} · {n.note} · target {n.target} kg
      </div>
      <div className="mt-4 h-1.5 overflow-hidden rounded-full bg-white/[0.06]">
        <div
          className="bar-grow h-full rounded-full"
          style={{ width: `${Math.round(road.legProgress * 100)}%`, background: n.phaseColor, boxShadow: `0 0 12px -2px ${n.phaseColor}` }}
        />
      </div>
      <div className="mt-1.5 font-mono text-[11px] text-mute">{Math.round(road.legProgress * 100)}% of this leg done</div>
    </section>
  );
}

export function Stations({ road }: { road: Road }) {
  return (
    <ol className="relative">
      {/* the road itself: a dashed centre line */}
      <li aria-hidden className="pointer-events-none absolute bottom-3 left-[15px] top-3 list-none w-[2px] bg-[repeating-linear-gradient(to_bottom,rgba(255,255,255,0.22)_0_10px,transparent_10px_18px)]" />
      {road.stations.map((st, i) => (
        <Fragment key={st.date}>
          {i === road.nextIdx && (
            <li className="relative flex items-center gap-4 py-2 pl-0">
              <span className="relative z-10 grid h-12 w-8 place-items-end justify-center">
                <Hood pose="stand" size={30} />
              </span>
              <span className="font-mono text-xs text-white">you · {Math.round(road.legProgress * 100)}% to {st.name.toLowerCase()}</span>
            </li>
          )}
          <li className={`relative flex gap-4 py-2.5 ${st.status === "ahead" ? "opacity-60" : ""}`}>
            <span
              className={`relative z-10 mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-full border-2 ${
                st.status === "next" ? "station-next" : ""
              }`}
              style={{
                borderColor: st.status === "missed" ? "#ef4565" : st.phaseColor,
                background: st.status === "done" ? st.phaseColor : st.status === "missed" ? "#ef456522" : "#020304",
                color: "#020304",
              }}
            >
              {st.status === "done" && <IconCheck size={16} />}
              {st.status === "missed" && <span className="text-xs font-black text-bad">×</span>}
            </span>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-baseline justify-between gap-x-3">
                <span className="font-bold">
                  {st.name}
                  {st.name === "Marathon" && (
                    <a href="/42k/race" className="ml-2 font-mono text-[11px] font-normal text-yellow-300 underline decoration-yellow-300/30 underline-offset-4">
                      race-day page →
                    </a>
                  )}
                </span>
                <span className="font-mono text-[11px] text-mute">{fmtShort(st.date).toLowerCase()}</span>
              </div>
              <div className="font-mono text-[11px] text-fog">
                {st.note}
                {" · "}
                {st.actual != null ? (
                  <span className={st.actual <= st.target ? "text-go" : "text-warn"}>
                    {st.actual} kg vs {st.target}
                  </span>
                ) : (
                  <>target {st.target} kg</>
                )}
              </div>
            </div>
          </li>
        </Fragment>
      ))}
      {[
        { name: "Summer cut", note: "~10% body fat · after 2 apr" },
        { name: "Ironman", note: "bike + swim · after the summer" },
      ].map((h) => (
        <li key={h.name} className="relative flex gap-4 py-2.5 opacity-35">
          <span className="relative z-10 mt-0.5 h-8 w-8 shrink-0 rounded-full border-2 border-dashed border-white/40 bg-ink" />
          <div>
            <div className="font-bold">{h.name}</div>
            <div className="font-mono text-[11px] text-fog">{h.note}</div>
          </div>
        </li>
      ))}
    </ol>
  );
}

/** Weekly long run as an elevation profile — the peak is literally a mountain. */
export function Elevation({ road }: { road: Road }) {
  const W = 600;
  const H = 210;
  const pad = { l: 34, r: 12, t: 22, b: 26 };
  const pts = road.profile;
  const max = 45;
  const x = (i: number) => pad.l + (i / (pts.length - 1)) * (W - pad.l - pad.r);
  const y = (v: number) => pad.t + (1 - v / max) * (H - pad.t - pad.b);
  const line = pts.map((p, i) => `${i ? "L" : "M"}${x(i).toFixed(1)} ${y(p.plan).toFixed(1)}`).join(" ");
  const area = `${line} L${x(pts.length - 1)} ${y(0)} L${x(0)} ${y(0)} Z`;
  const cur = pts.findIndex((p) => p.current);
  const peak = pts.reduce((a, p, i) => (p.plan > pts[a].plan && p.week !== 17 ? i : a), 0);
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label="Weekly long run, planned vs done">
      <defs>
        <linearGradient id="elev" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#8b9cff" stopOpacity="0.45" />
          <stop offset="100%" stopColor="#8b9cff" stopOpacity="0" />
        </linearGradient>
      </defs>
      {[10, 20, 30, 40].map((v) => (
        <g key={v}>
          <line x1={pad.l} x2={W - pad.r} y1={y(v)} y2={y(v)} stroke="rgba(255,255,255,0.06)" />
          <text x={pad.l - 6} y={y(v) + 4} textAnchor="end" fontSize="10" fill="#6e757e" fontFamily="var(--font-mono)">
            {v}
          </text>
        </g>
      ))}
      <path d={area} fill="url(#elev)" />
      <path d={line} fill="none" stroke="#8b9cff" strokeWidth="2" className="line-draw" />
      {pts.map((p, i) =>
        p.done > 0 ? (
          <circle key={i} cx={x(i)} cy={y(Math.min(p.done, max))} r="3.5" fill={p.done >= p.plan * 0.8 ? "#3ddc84" : "#f0a43a"} />
        ) : null,
      )}
      <text x={x(peak)} y={y(pts[peak].plan) - 8} textAnchor="middle" fontSize="11" fill="#ef4565" fontWeight="700">
        peak {pts[peak].plan}
      </text>
      <text x={x(pts.length - 1)} y={y(42.2) - 8} textAnchor="end" fontSize="11" fill="#facc15" fontWeight="700">
        42.2
      </text>
      {cur >= 0 && (
        <g>
          <line x1={x(cur)} x2={x(cur)} y1={pad.t - 6} y2={H - pad.b} stroke="#fff" strokeWidth="1.5" />
          <text x={x(cur)} y={pad.t - 9} textAnchor="middle" fontSize="10" fill="#fff" fontFamily="var(--font-mono)">
            you
          </text>
        </g>
      )}
      {pts.map((p, i) =>
        i % 2 === 0 ? (
          <text key={i} x={x(i)} y={H - 8} textAnchor="middle" fontSize="10" fill="#6e757e" fontFamily="var(--font-mono)">
            w{p.week}
          </text>
        ) : null,
      )}
    </svg>
  );
}
