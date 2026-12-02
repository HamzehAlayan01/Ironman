import Link from "next/link";
import { fmtDuration } from "@/lib/dates";
import { KEY } from "@/lib/plan";
import { Hood } from "./Hood";
import { KitList, RaceClock } from "./RaceBits";
import { Card, CardTitle } from "./ui";

const MARKS = [5, 10, 15, 20, 21.1, 25, 30, 35, 40, 42.195];
const GELS_MIN = [45, 80, 115, 150, 185, 220];

/** Race-day mode: the whole morning on one page. Shown on Today on 2 Apr, and at /race any time. */
export function RaceMode({ paceS, letterWritten, preview }: { paceS: number; letterWritten: boolean; preview?: boolean }) {
  // first 5 km 10 s/km slower, then goal pace; the last 2.2 km is whatever is left
  const timeAt = (km: number) => Math.min(km, 5) * (paceS + 10) + Math.max(0, km - 5) * paceS;
  const finish = timeAt(42.195);
  return (
    <section className="space-y-4">
      <div className="rise relative overflow-hidden rounded-2xl border border-yellow-300/40 bg-panel/80 p-5 md:p-7">
        <div className="flex items-start justify-between gap-4">
          <div>
            <div className="font-mono text-xs uppercase tracking-[0.3em] text-yellow-300">
              race day{preview ? " · preview" : ""} · fri 2 apr 2027
            </div>
            <div className="display mt-3 text-7xl text-white md:text-9xl">
              42.2<span className="text-yellow-300">.</span>
            </div>
          </div>
          <Hood pose="rope" mood="high" size={44} />
        </div>
        <div className="mt-5">
          <RaceClock startISO={`${KEY.race}T07:00:00+03:00`} />
        </div>
        <p className="mt-4 font-mono text-sm text-fog">
          Goal pace {fmtDuration(paceS)}/km → finish ≈ {fmtDuration(finish, true)}. First 5 km slower on purpose. Nothing new today.
        </p>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <Card>
          <CardTitle>splits</CardTitle>
          <ul className="space-y-1.5 font-mono text-sm tabular-nums">
            {MARKS.map((k) => (
              <li key={k} className={`flex justify-between ${k === 21.1 ? "text-yellow-300" : ""}`}>
                <span className="text-mute">{k === 42.195 ? "42.2" : k} km</span>
                <span>{fmtDuration(timeAt(k), true)}</span>
              </li>
            ))}
          </ul>
        </Card>
        <Card>
          <CardTitle>fuel</CardTitle>
          <ul className="space-y-1.5 font-mono text-sm tabular-nums">
            {GELS_MIN.map((m, i) => (
              <li key={m} className="flex justify-between">
                <span>
                  gel {i + 1}
                  {i === 3 ? " (caffeine)" : ""}
                </span>
                <span className="text-mute">
                  {Math.floor(m / 60)}:{String(m % 60).padStart(2, "0")} · ≈{Math.round(((m * 60) / paceS) * 10) / 10} km
                </span>
              </li>
            ))}
          </ul>
          <p className="mt-3 text-xs text-mute">Water at every station, a few sips — not a bottle. Salt with gels 3 and 5.</p>
        </Card>
        <Card>
          <KitList />
        </Card>
      </div>

      <div className={`rise rounded-2xl border p-5 ${letterWritten ? "paper border-transparent" : "border-white/15 bg-black/60"}`}>
        {letterWritten ? (
          <>
            <div className="font-mono text-xs uppercase tracking-[0.25em] text-black/50">before you leave the house</div>
            <div className="mt-2 font-mono text-3xl font-bold">open the letter.</div>
            <p className="mt-2 font-mono text-sm text-black/60">The one you wrote in December. Read it once. Then go.</p>
          </>
        ) : (
          <>
            <div className="label">the letter</div>
            <p className="mt-2 font-mono text-sm text-fog">No letter this time. Write one tonight — to the summer you.</p>
          </>
        )}
      </div>

      {preview && (
        <p className="text-center font-mono text-[11px] text-mute">
          This page takes over Today on race morning. <Link href="/42k/plan" className="text-white underline decoration-white/30 underline-offset-4">back to the road</Link>
        </p>
      )}
    </section>
  );
}
