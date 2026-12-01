import type { ReactNode } from "react";

export function Card({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <section className={`rounded-2xl border border-line bg-panel p-4 ${className}`}>{children}</section>;
}

export function CardTitle({ children, right }: { children: ReactNode; right?: ReactNode }) {
  return (
    <div className="mb-3 flex items-center justify-between gap-2">
      <h2 className="text-sm font-semibold uppercase tracking-wider text-mute">{children}</h2>
      {right}
    </div>
  );
}

export function Bar({ value, color = "#22c55e", height = 8 }: { value: number; color?: string; height?: number }) {
  const v = Math.max(0, Math.min(1, value));
  return (
    <div className="w-full overflow-hidden rounded-full bg-panel2" style={{ height }}>
      <div
        className="h-full rounded-full transition-all duration-500"
        style={{ width: `${v * 100}%`, background: color, boxShadow: v > 0 ? `0 0 12px -2px ${color}` : undefined }}
      />
    </div>
  );
}

export function Stat({
  label,
  value,
  sub,
  color,
}: {
  label: string;
  value: ReactNode;
  sub?: ReactNode;
  color?: string;
}) {
  return (
    <div className="rounded-xl bg-panel2 p-3">
      <div className="text-[11px] font-medium uppercase tracking-wide text-mute">{label}</div>
      <div className="mt-1 text-2xl font-bold tabular-nums" style={{ color }}>
        {value}
      </div>
      {sub && <div className="mt-0.5 text-xs text-mute">{sub}</div>}
    </div>
  );
}

export function Pill({ children, color }: { children: ReactNode; color: string }) {
  return (
    <span
      className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-semibold"
      style={{ background: `${color}22`, color }}
    >
      {children}
    </span>
  );
}
