import { diffDays, fmtShort, type ISODate } from "@/lib/dates";
import { KEY, TIMELINE } from "@/lib/plan";

export function PhaseTimeline({ today }: { today: ISODate }) {
  const total = diffDays(KEY.race, KEY.start) + 1;
  const pos = Math.min(1, Math.max(0, (diffDays(today, KEY.start) + 0.5) / total));
  const current = TIMELINE.find((t) => today >= t.from && today <= t.to);
  const next = TIMELINE.find((t) => t.from > today);
  return (
    <div>
      <div className="relative flex h-2 gap-[2px] overflow-hidden rounded-full">
        {TIMELINE.map((t) => {
          const w = (diffDays(t.to, t.from) + 1) / total;
          const past = t.to < today;
          return (
            <div
              key={t.label}
              title={t.label}
              style={{ width: `${w * 100}%`, background: t.color, opacity: past ? 0.35 : 1 }}
              className="h-full min-w-[4px]"
            />
          );
        })}
      </div>
      <div className="relative h-4">
        <div className="absolute -top-1 -translate-x-1/2 text-xs" style={{ left: `${pos * 100}%` }}>
          ▲
        </div>
      </div>
      <div className="flex justify-between font-mono text-[11px] text-mute">
        <span>
          Now:{" "}
          <b className="text-white" style={{ color: current?.color }}>
            {current?.label ?? (today < KEY.start ? "Starting soon" : "Summer cut")}
          </b>
        </span>
        {next && (
          <span>
            Next: <b style={{ color: next.color }}>{next.label}</b> · {fmtShort(next.from)} ({diffDays(next.from, today)}d)
          </span>
        )}
      </div>
    </div>
  );
}
