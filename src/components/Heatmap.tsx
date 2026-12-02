import Link from "next/link";
import { scoreColor } from "@/lib/colors";
import { dow, fmtDay, type ISODate } from "@/lib/dates";
import { KEY, weekOf } from "@/lib/plan";

type Cell = { date: ISODate; score: number | null; green: boolean; future: boolean };

/** GitHub-style grid: one column per Sat→Fri week, one row per weekday. */
export function Heatmap({ cells, today }: { cells: Cell[]; today: ISODate }) {
  const weeks = new Map<number, (Cell | null)[]>();
  for (const c of cells) {
    const w = weekOf(c.date);
    const row = (dow(c.date) + 1) % 7; // Sat = 0 … Fri = 6
    if (!weeks.has(w)) weeks.set(w, Array(7).fill(null));
    weeks.get(w)![row] = c;
  }
  const rows = ["S", "S", "M", "T", "W", "T", "F"];
  return (
    <div>
      <div className="flex gap-[3px]">
        <div className="flex flex-col gap-[3px] pr-1">
          {rows.map((r, i) => (
            <div key={i} className="grid h-4 place-items-center text-[9px] text-mute">
              {r}
            </div>
          ))}
        </div>
        {[...weeks.entries()].map(([w, col], wi) => (
          <div key={w} className="flex flex-1 flex-col gap-[3px]">
            {col.map((c, i) =>
              c ? (
                <Link
                  key={c.date}
                  href={`/42k?d=${c.date}`}
                  title={`${fmtDay(c.date)}${c.score != null ? ` · ${c.score}/7` : ""}`}
                  className="cell-in block h-4 rounded-[4px]"
                  style={{
                    animationDelay: `${(wi + i) * 22}ms`,
                    background: c.future ? "transparent" : scoreColor(c.score, c.green),
                    border: c.future ? "1px solid rgba(255,255,255,0.08)" : undefined,
                    outline: c.date === today ? "2px solid #fff" : c.date === KEY.race || c.date === KEY.half ? "2px solid #facc15" : undefined,
                    outlineOffset: 1,
                    boxShadow: c.score === 7 ? "0 0 8px #2dd4bf" : undefined,
                  }}
                />
              ) : (
                <div key={i} className="h-4" />
              ),
            )}
          </div>
        ))}
      </div>
      <div className="mt-2 flex items-center justify-end gap-1.5 text-[10px] text-mute">
        {[null, 1, 3, 5, 7].map((s, i) => (
          <span key={i} className="flex items-center gap-1">
            <span className="inline-block h-2.5 w-2.5 rounded-sm" style={{ background: scoreColor(s) }} />
            {s == null ? "none" : s === 1 ? "≤2" : s === 3 ? "3–4" : s === 5 ? "5–6" : "7"}
          </span>
        ))}
      </div>
    </div>
  );
}
