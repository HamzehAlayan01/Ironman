import type { ReactNode } from "react";

export function Card({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <section className={`lit rounded-2xl border border-white/[0.06] bg-panel/80 p-4 md:p-5 lg:bg-panel/70 lg:backdrop-blur-sm ${className}`}>
      {children}
    </section>
  );
}

export function CardTitle({ children, right }: { children: ReactNode; right?: ReactNode }) {
  return (
    <div className="mb-4 flex items-center justify-between gap-2">
      <h2 className="label">{children}</h2>
      {right}
    </div>
  );
}

/** Big lowercase editorial page heading: "today." */
export function PageTitle({ title, sub, right }: { title: string; sub?: ReactNode; right?: ReactNode }) {
  return (
    <div className="rise flex items-end justify-between gap-4 pb-1 pt-2 lg:pb-4">
      <div>
        <h1 className="reveal display text-[3.4rem] text-white md:text-7xl lg:text-8xl">
          {title}
          <span className="text-mute">.</span>
        </h1>
        {sub && <div className="mt-2 font-mono text-xs tracking-wide text-mute md:text-sm">{sub}</div>}
      </div>
      {right}
    </div>
  );
}

export function Bar({ value, color = "#3ddc84", height = 8 }: { value: number; color?: string; height?: number }) {
  const v = Math.max(0, Math.min(1, value));
  return (
    <div className="w-full overflow-hidden rounded-full bg-white/[0.06]" style={{ height }}>
      <div className="h-full rounded-full transition-all duration-500" style={{ width: `${v * 100}%`, background: color }} />
    </div>
  );
}

export function Stat({ label, value, sub, color }: { label: string; value: ReactNode; sub?: ReactNode; color?: string }) {
  return (
    <div className="rounded-xl border border-white/[0.05] bg-white/[0.03] p-3">
      <div className="label !text-[10px]">{label}</div>
      <div className="mt-1 text-2xl font-black tabular-nums tracking-tight md:text-3xl" style={{ color }}>
        {value}
      </div>
      {sub && <div className="mt-0.5 text-xs text-mute">{sub}</div>}
    </div>
  );
}

export function Pill({ children, color }: { children: ReactNode; color: string }) {
  return (
    <span
      className="inline-flex items-center gap-1 rounded-full border px-2 py-0.5 font-mono text-[11px] font-bold uppercase tracking-wider"
      style={{ borderColor: `${color}44`, color }}
    >
      {children}
    </span>
  );
}
