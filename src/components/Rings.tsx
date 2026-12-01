import type React from "react";
type Ring = { label: string; value: number; color: string; detail: string };

export function Rings({ rings }: { rings: Ring[] }) {
  const size = 132;
  const stroke = 12;
  return (
    <div className="flex items-center gap-4">
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="shrink-0 -rotate-90">
        {rings.map((r, i) => {
          const rad = size / 2 - stroke / 2 - i * (stroke + 4);
          const c = 2 * Math.PI * rad;
          const v = Math.max(0, Math.min(1, r.value));
          return (
            <g key={r.label}>
              <circle cx={size / 2} cy={size / 2} r={rad} fill="none" stroke={r.color} strokeOpacity={0.18} strokeWidth={stroke} />
              {v > 0 && (
                <circle
                  cx={size / 2}
                  cy={size / 2}
                  r={rad}
                  fill="none"
                  stroke={r.color}
                  strokeWidth={stroke}
                  strokeLinecap="round"
                  strokeDasharray={c}
                  strokeDashoffset={c * (1 - v)}
                  className="ring-draw"
                  style={
                    {
                      "--c": c,
                      "--o": c * (1 - v),
                      filter: v >= 1 ? `drop-shadow(0 0 6px ${r.color})` : undefined,
                      transition: "stroke-dashoffset .6s",
                    } as React.CSSProperties
                  }
                />
              )}
            </g>
          );
        })}
      </svg>
      <div className="space-y-2">
        {rings.map((r) => (
          <div key={r.label}>
            <div className="font-mono text-sm font-bold uppercase tracking-wider" style={{ color: r.color }}>
              {r.label} {Math.round(Math.min(1, r.value) * 100)}%
            </div>
            <div className="text-xs text-mute">{r.detail}</div>
          </div>
        ))}
      </div>
    </div>
  );
}
