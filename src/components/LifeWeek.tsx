"use client";

import Link from "next/link";
import { useState } from "react";
import { saveWeek, setStatus } from "@/app/life/actions";
import { shownPeople, type Entry, type LifeStatus } from "@/lib/life";
import { StatusChips, useRun } from "./LifeBits";

const day = (d: string) => new Date(`${d}T12:00:00Z`).toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "short", timeZone: "UTC" }).toLowerCase();

/** The Saturday look-back: every day of the week, which ones hold a story, the one to keep, a line about the week. */
export function WeekReview({ week, days, entries, today, pick, note, demo }: { week: string; days: string[]; entries: Entry[]; today: string; pick: string | null; note: string | null; demo: boolean }) {
  const [p, setP] = useState<string | null>(pick);
  const [n, setN] = useState(note ?? "");
  const [st, setSt] = useState<Record<string, LifeStatus>>(Object.fromEntries(entries.map((e) => [e.id, e.status])));
  const [saved, setSaved] = useState(false);
  const act = useRun();
  const byDate = new Map(entries.map((e) => [e.date, e]));

  return (
    <div className="space-y-4">
      <ol className="space-y-2">
        {days.map((d) => {
          const e = byDate.get(d);
          if (!e)
            return (
              <li key={d} className="flex items-center justify-between gap-3 rounded-[6px] border border-dashed border-sheet/15 px-4 py-3">
                <span className="font-mono text-[12px] l-on-desk">{day(d)}</span>
                {d <= today ? (
                  <Link href={`/life?d=${d}`} className="font-mono text-[12px] text-sheet/70 underline-offset-2 hover:text-sheet hover:underline">
                    anything from this day? +
                  </Link>
                ) : (
                  <span className="font-mono text-[12px] text-sheet/30">still ahead</span>
                )}
              </li>
            );
          const people = shownPeople(e);
          return (
            <li key={d} className={`sheet l-veil px-4 py-3 ${p === e.id ? "ring-2 ring-ribbon" : ""}`}>
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <span className="l-label">{day(d)}</span>
                <button aria-pressed={p === e.id} className="l-chip" onClick={() => setP(p === e.id ? null : e.id)}>
                  {p === e.id ? "★ the one from this week" : "☆ keep as the week's one"}
                </button>
              </div>
              <Link href={`/life/m/${e.id}`} className="mt-1 block font-literata text-[16px] leading-snug text-quill hover:underline">
                {e.title ? <strong className="font-semibold">{e.title}. </strong> : null}
                {e.body}
              </Link>
              {people.length > 0 && <div className="mt-1 font-mono text-[11px] text-pencil">with {people.join(", ")}</div>}
              <div className="mt-2">
                <StatusChips
                  compact
                  value={st[e.id]}
                  onPick={(s) => {
                    setSt({ ...st, [e.id]: s });
                    if (!demo) act.run(() => setStatus(e.id, s));
                  }}
                />
              </div>
            </li>
          );
        })}
      </ol>

      <div className="sheet px-5 py-4 md:px-7">
        <div className="l-label">one line about the week (optional)</div>
        <textarea value={n} onChange={(e) => setN(e.target.value)} placeholder="what this week was, in a sentence" className="l-write mt-2 min-h-[3.4em] [field-sizing:content]" />
        <div className="mt-3 flex items-center gap-3">
          <button
            className="l-btn"
            disabled={act.pending || demo}
            onClick={() => act.run(() => saveWeek(week, p, n || null), () => (setSaved(true), setTimeout(() => setSaved(false), 2500)))}
          >
            {saved ? "kept ✓" : "keep this week"}
          </button>
          {demo && <span className="font-mono text-[11px] text-pencil">demo — not saved</span>}
        </div>
        {act.note}
      </div>
    </div>
  );
}
