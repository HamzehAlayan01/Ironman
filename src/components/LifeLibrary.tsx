"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { filterEntries, shownPeople, STATUS_WORD, themes, type Entry, type LibFilter, type LifeStatus } from "@/lib/life";
import { StatusDot } from "./LifeBits";

const day = (d: string) => new Date(`${d}T12:00:00Z`).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
const firstLine = (e: Entry) => e.title || (e.body ?? "").split(/(?<=[.!?])\s/)[0]?.slice(0, 140) || "(empty page)";

export function EntryCard({ e }: { e: Entry }) {
  const people = shownPeople(e);
  return (
    <Link href={`/life/m/${e.id}`} className="sheet l-veil block px-4 py-3 transition hover:-translate-y-px">
      <div className="flex items-center justify-between gap-2 font-mono text-[11px] text-pencil">
        <span>{e.kind === "memory" ? `from any time${e.happened ? ` · ${e.happened}` : ""}` : day(e.date)}</span>
        <span className="inline-flex items-center gap-1.5">
          <StatusDot s={e.status} />
          {e.kind === "memory" && e.status === "none" ? "just a memory" : STATUS_WORD[e.status]}
        </span>
      </div>
      <div className="mt-1 font-literata text-[16px] font-semibold leading-snug text-quill">{firstLine(e)}</div>
      {e.title && e.body && <p className="mt-0.5 line-clamp-2 font-literata text-[14px] text-quill/75">{e.body}</p>}
      {(e.tags.length > 0 || people.length > 0 || e.place) && (
        <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1 font-mono text-[11px] text-pencil">
          {e.place && <span>@ {e.place}</span>}
          {people.length > 0 && <span>with {people.join(", ")}</span>}
          {e.tags.map((t) => (
            <span key={t}>#{t}</span>
          ))}
        </div>
      )}
    </Link>
  );
}

const SEED_COLS: LifeStatus[] = ["seed", "progress", "ready", "told"];

export function LifeLibrary({ entries, view, kind }: { entries: Entry[]; view: "all" | "seeds" | "themes"; kind?: "memory" | "day" }) {
  const [f, setF] = useState<LibFilter>(kind ? { kind } : {});
  const opts = useMemo(() => {
    const uniq = (xs: string[]) => [...new Set(xs.map((x) => x.toLowerCase()))].sort();
    return {
      tags: uniq(entries.flatMap((e) => e.tags)),
      people: uniq(entries.filter((e) => !e.people_private).flatMap((e) => e.people)),
      emotions: uniq(entries.flatMap((e) => e.emotions)),
      places: uniq(entries.flatMap((e) => (e.place ? [e.place] : []))),
    };
  }, [entries]);
  const shown = filterEntries(entries, f);
  const any = Object.values(f).some(Boolean);
  const set = (k: keyof LibFilter, v: string) => setF({ ...f, [k]: v || undefined });

  const exportAll = () => {
    const md = [...entries]
      .sort((a, b) => a.date.localeCompare(b.date))
      .map((e) =>
        [
          `## ${e.kind === "memory" ? `from any time${e.happened ? ` (${e.happened})` : ""}` : e.date}${e.title ? ` — ${e.title}` : ""}`,
          e.body ?? "",
          [e.place && `where: ${e.place}`, e.time && `when: ${e.time}`, e.people.length && `who: ${shownPeople(e).join(", ")}`, e.emotions.length && `felt: ${e.emotions.join(", ")}`, e.tags.length && `tags: ${e.tags.join(", ")}`, `status: ${STATUS_WORD[e.status]}`]
            .filter(Boolean)
            .join(" · "),
          e.story ? `\n### story version\n${e.story}` : "",
          e.spoken ? `\n### spoken version\n${e.spoken}` : "",
        ]
          .filter(Boolean)
          .join("\n\n"),
      )
      .join("\n\n---\n\n");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([`# life — moments\n\n${md}\n`], { type: "text/markdown" }));
    a.download = `life-moments-${new Date().toISOString().slice(0, 10)}.md`;
    a.click();
  };

  const select = (k: keyof LibFilter, label: string, list: string[]) =>
    list.length > 0 && (
      <label className="block">
        <span className="l-label">{label}</span>
        <select value={(f[k] as string) ?? ""} onChange={(e) => set(k, e.target.value)} className="l-input mt-1">
          <option value="">any</option>
          {list.map((x) => (
            <option key={x} value={x}>
              {x}
            </option>
          ))}
        </select>
      </label>
    );

  if (view === "themes") {
    const t = themes(entries, 10);
    const block = (title: string, rows: [string, number][]) => (
      <div className="sheet px-5 py-4">
        <div className="l-label">{title}</div>
        {rows.length ? (
          <ul className="mt-2 space-y-1.5">
            {rows.map(([name, n]) => (
              <li key={name} className="flex items-center gap-3">
                <span className="w-32 truncate font-literata text-[15px] text-quill">{name}</span>
                <span className="h-1.5 rounded-full bg-ochre/70" style={{ width: `${Math.min(100, n * 12)}%` }} />
                <span className="font-mono text-[11px] text-pencil">{n}</span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-2 font-literata text-[14px] italic text-pencil">Nothing has come up twice yet.</p>
        )}
      </div>
    );
    return (
      <div className="space-y-4">
        <p className="l-on-desk font-literata text-[15px] italic">What keeps coming back, counted — not interpreted. Only things that showed up at least twice.</p>
        <div className="grid gap-4 md:grid-cols-2">
          {block("tags", t.tags)}
          {block("feelings", t.emotions)}
          {block("people (private names left out)", themes(entries.filter((e) => !e.people_private), 10).people)}
          {block("places", t.places)}
        </div>
      </div>
    );
  }

  if (view === "seeds") {
    return (
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {SEED_COLS.map((s) => {
          const col = entries.filter((e) => e.status === s);
          return (
            <section key={s} className="space-y-2">
              <h2 className="flex items-center gap-2 font-mono text-[12px] l-on-desk">
                <StatusDot s={s} /> {STATUS_WORD[s]} · {col.length}
              </h2>
              {col.length ? col.map((e) => <EntryCard key={e.id} e={e} />) : <p className="l-on-desk font-literata text-[14px] italic opacity-70">nothing here yet</p>}
            </section>
          );
        })}
      </div>
    );
  }

  return (
    <div className="grid gap-4 lg:grid-cols-[300px_1fr]">
      <aside className="sheet sheet-dim h-fit space-y-4 px-5 py-4 lg:sticky lg:top-4">
        <label className="block">
          <span className="l-label">search</span>
          <input value={f.q ?? ""} onChange={(e) => set("q", e.target.value)} placeholder="a word, a place…" className="l-input mt-1" />
        </label>
        <label className="block">
          <span className="l-label">kind</span>
          <select value={f.kind ?? ""} onChange={(e) => set("kind", e.target.value)} className="l-input mt-1">
            <option value="">days and stories from any time</option>
            <option value="day">a day&apos;s moments</option>
            <option value="memory">stories from any time</option>
          </select>
        </label>
        <label className="block">
          <span className="l-label">status</span>
          <select value={f.status ?? ""} onChange={(e) => set("status", e.target.value)} className="l-input mt-1">
            <option value="">any</option>
            <option value="stories">any story (not just a day)</option>
            {(Object.keys(STATUS_WORD) as LifeStatus[]).map((s) => (
              <option key={s} value={s}>
                {STATUS_WORD[s]}
              </option>
            ))}
          </select>
        </label>
        {select("tag", "tag", opts.tags)}
        {select("person", "person", opts.people)}
        {select("emotion", "feeling", opts.emotions)}
        {select("place", "place", opts.places)}
        <div className="grid grid-cols-2 gap-2">
          <label className="block">
            <span className="l-label">from</span>
            <input type="date" value={f.from ?? ""} onChange={(e) => set("from", e.target.value)} className="l-input mt-1 !text-[13px]" />
          </label>
          <label className="block">
            <span className="l-label">to</span>
            <input type="date" value={f.to ?? ""} onChange={(e) => set("to", e.target.value)} className="l-input mt-1 !text-[13px]" />
          </label>
        </div>
        <div className="flex items-center justify-between">
          {any ? (
            <button className="font-mono text-[12px] text-pencil hover:text-quill" onClick={() => setF({})}>
              clear filters
            </button>
          ) : (
            <span />
          )}
          <button className="font-mono text-[12px] text-pencil underline-offset-2 hover:text-quill hover:underline" onClick={exportAll}>
            download all (.md)
          </button>
        </div>
      </aside>
      <div className="space-y-2">
        <p className="l-on-desk font-mono text-[12px]">
          {shown.length} of {entries.length} moments
        </p>
        {shown.length ? (
          <div className="grid gap-2 md:grid-cols-2">
            {shown.map((e) => (
              <EntryCard key={e.id} e={e} />
            ))}
          </div>
        ) : (
          <p className="l-on-desk font-literata italic">Nothing matches. Try fewer filters.</p>
        )}
      </div>
    </div>
  );
}
