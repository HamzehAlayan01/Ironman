import { diffDays, fmtShort, type ISODate } from "@/lib/dates";
import { KEY, TIMELINE } from "@/lib/plan";
import { Hood, type HoodMood } from "./Hood";
import { SummonHood } from "./HoodSays";

/** Monochrome phase bar: past dim, current bright, future grey. */
export function PhaseTimeline({ today, runner }: { today: ISODate; runner?: HoodMood }) {
  const total = diffDays(KEY.race, KEY.start) + 1;
  const pos = Math.min(1, Math.max(0, (diffDays(today, KEY.start) + 0.5) / total));
  const current = TIMELINE.find((t) => today >= t.from && today <= t.to);
  const next = TIMELINE.find((t) => t.from > today);
  return (
    <div className={runner ? "pt-[58px]" : ""}>
      <div className="relative flex h-1.5 gap-[3px]">
        {runner && (
          <div
            className="absolute bottom-[-2px] z-10 -translate-x-1/2"
            style={{ left: `clamp(22px, ${pos * 100}%, calc(100% - 22px))` }}
          >
            <SummonHood>
              <Hood pose="rope" mood={runner} size={38} title="The runner — tap for today's line" />
            </SummonHood>
          </div>
        )}
        {TIMELINE.map((t) => {
          const w = (diffDays(t.to, t.from) + 1) / total;
          const state = t.to < today ? "past" : t === current ? "now" : "future";
          return (
            <div
              key={t.label}
              title={t.label}
              style={{
                width: `${w * 100}%`,
                background: t.color,
                opacity: state === "now" ? 1 : state === "past" ? 0.3 : 0.55,
                boxShadow: state === "now" ? `0 0 12px -2px ${t.color}` : undefined,
              }}
              className="h-full min-w-[4px] rounded-full"
            />
          );
        })}
        <div
          className="absolute -top-1 h-3.5 w-[2px] -translate-x-1/2 rounded-full bg-white shadow-[0_0_10px_rgba(255,255,255,0.8)]"
          style={{ left: `${pos * 100}%` }}
        />
      </div>
      <div className="mt-2.5 flex justify-between font-mono text-[11px] text-mute">
        <span>
          now <b style={{ color: current?.color ?? "#fff" }}>{(current?.label ?? (today < KEY.start ? "starting soon" : "summer cut")).toLowerCase()}</b>
        </span>
        {next && (
          <span>
            next <b style={{ color: next.color }}>{next.label.toLowerCase()}</b> · {fmtShort(next.from).toLowerCase()} ({diffDays(next.from, today)}d)
          </span>
        )}
      </div>
    </div>
  );
}
