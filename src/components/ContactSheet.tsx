import type { Photo } from "@/lib/photos";
import { POSES } from "@/lib/photos";

/** Check-in photos as strips of film: one strip per check-in, front / side / back, date-stamped like an old camera. */
export function ContactSheet({ photos }: { photos: Photo[] }) {
  const byDate = new Map<string, Photo[]>();
  for (const p of photos) byDate.set(p.date, [...(byDate.get(p.date) ?? []), p]);
  const dates = [...byDate.keys()].sort();
  let frame = 0;
  return (
    <div className="space-y-4">
      {dates.map((d, row) => {
        const shots = byDate.get(d)!;
        const stamp = `'${d.slice(2, 4)} ${d.slice(5, 7)} ${d.slice(8, 10)}`;
        return (
          <div key={d} className="film rise relative overflow-x-auto rounded-sm bg-[#0b0a09] px-3 py-5" style={{ animationDelay: `${row * 80}ms` }}>
            <div className="flex min-w-max gap-3">
              {POSES.map((pose) => {
                const p = [...shots].reverse().find((x) => x.pose === pose);
                frame++;
                return (
                  <div key={pose} className="w-32 shrink-0 sm:w-40">
                    {p ? (
                      <a href={p.url} target="_blank" rel="noreferrer" className="relative block aspect-[3/4] overflow-hidden bg-black">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={p.url} alt={`${pose} ${d}`} className="h-full w-full object-cover" style={{ filter: "contrast(1.08) saturate(0.75) sepia(0.08)" }} />
                        <span className="absolute bottom-1.5 right-2 font-mono text-[11px] font-bold tracking-wider text-[#ff8a3d] [text-shadow:0_0_6px_rgba(255,120,40,0.8)]">
                          {stamp}
                        </span>
                      </a>
                    ) : (
                      <div className="grid aspect-[3/4] place-items-center bg-[#151311] font-mono text-[10px] text-white/20">{pose}</div>
                    )}
                    <div className="mt-1 flex justify-between font-mono text-[9px] tracking-widest text-[#c9a25c]/70">
                      <span>{frame}A</span>
                      <span>{pose.toUpperCase()}</span>
                    </div>
                  </div>
                );
              })}
              <div className="flex w-16 shrink-0 flex-col justify-center font-mono text-[10px] leading-tight text-[#c9a25c]/70 [writing-mode:vertical-rl]">
                R42K · CHECK-IN {String(row + 1).padStart(2, "0")}
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
