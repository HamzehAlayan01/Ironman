"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { deleteEntry, saveDay, saveMemory, type EntryPatch } from "@/app/life/actions";
import { EMOTIONS, type Entry, type LifeStatus } from "@/lib/life";
import { flbwFor } from "@/lib/storyworthy";
import { BookTip, SavedMark, StatusChips, TwoTap, useAutosave, useRun } from "./LifeBits";

const splitList = (t: string) => t.split(",").map((x) => x.trim()).filter(Boolean);

/**
 * One day's moment. Free writing first; everything else is optional and folded away.
 * Autosaves ~1 s after typing stops (and when the phone locks or the tab hides); a copy stays on this phone until the
 * server says it's saved, so a dropped connection never eats a sentence.
 */
export function LifeCapture({
  date,
  dayLabel,
  entry,
  prompts,
  demo,
  memory = false,
}: {
  date: string;
  dayLabel: string;
  entry: Entry | null;
  prompts: string[];
  demo: boolean;
  /** a story from any time instead of a day's moment */
  memory?: boolean;
}) {
  const [id, setIdState] = useState(entry?.id ?? null);
  const idRef = useRef<string | null>(entry?.id ?? null);
  const setId = (v: string) => {
    if (idRef.current === v) return;
    idRef.current = v;
    setIdState(v);
    // a new memory gets its own address once it exists, so a reload keeps it
    if (memory) window.history.replaceState(null, "", `/life/memory?id=${v}`);
  };
  const [f, setF] = useState({
    title: entry?.title ?? "",
    happened: entry?.happened ?? "",
    body: entry?.body ?? "",
    time: entry?.time ?? "",
    place: entry?.place ?? "",
    people: (entry?.people ?? []).join(", "),
    people_private: entry?.people_private ?? false,
    emotions: entry?.emotions ?? [],
    senses: entry?.senses ?? "",
    tags: (entry?.tags ?? []).join(", "),
    status: (entry?.status ?? "none") as LifeStatus,
    retell: entry?.retell ?? "",
  });
  const [stuck, setStuck] = useState<{ mode: "q" | "flbw" | "crash"; k: number } | null>(null);
  const [burn, setBurn] = useState<number | null>(null); // crash & burn: when the 10 minutes end
  const [, tickBurn] = useState(0);
  useEffect(() => {
    if (burn == null) return;
    const t = setInterval(() => (Date.now() >= burn ? setBurn(null) : tickBurn((x) => x + 1)), 1000);
    return () => clearInterval(t);
  }, [burn]);
  const subjects = flbwFor(date);
  const [custom, setCustom] = useState("");
  const [draft, setDraft] = useState<(typeof f & { _t: number }) | null>(null);
  const [key] = useState(() => (memory ? `life-draft:memory:${entry?.id ?? "new"}` : `life-draft:${date}`));
  const { state, queue, flush } = useAutosave<EntryPatch>(async (p) => {
    const r = memory ? await saveMemory(idRef.current, p) : await saveDay(date, p, idRef.current);
    if (r.ok && r.id) setId(r.id);
    return r;
  });
  const del = useRun();

  // an unsaved copy from this phone (connection dropped) — offer it back, never overwrite silently
  useEffect(() => {
    try {
      const raw = localStorage.getItem(key);
      if (!raw) return;
      const d = JSON.parse(raw) as typeof f & { _t: number };
      const server = entry?.updated_at ? Date.parse(entry.updated_at) : 0;
      if (d._t > server && (d.body !== f.body || d.title !== f.title)) setDraft(d);
      else localStorage.removeItem(key);
    } catch {}
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => {
    try {
      if (state.s === "saved") localStorage.removeItem(key);
    } catch {}
  }, [state.s, key]);

  const set = <K extends keyof typeof f>(k: K, v: (typeof f)[K]) => {
    const next = { ...f, [k]: v };
    setF(next);
    try {
      localStorage.setItem(key, JSON.stringify({ ...next, _t: Date.now() }));
    } catch {}
    const patch: EntryPatch =
      k === "people" ? { people: splitList(String(v)) } : k === "tags" ? { tags: splitList(String(v)) } : ({ [k]: v } as EntryPatch);
    if (!demo) queue(patch);
  };
  const restore = () => {
    if (!draft) return;
    const { _t, ...d } = draft;
    void _t;
    setF({ ...f, ...d });
    queue({ ...d, people: splitList(d.people), tags: splitList(d.tags) } as EntryPatch);
    setDraft(null);
  };

  const words = f.body.trim() ? f.body.trim().split(/\s+/).length : 0;
  const body = useRef<HTMLTextAreaElement>(null);
  const toggleEmotion = (e: string) => set("emotions", f.emotions.includes(e) ? f.emotions.filter((x) => x !== e) : [...f.emotions, e]);
  const allEmotions = [...EMOTIONS, ...f.emotions.filter((e) => !EMOTIONS.includes(e))];
  const opened = !!(f.time || f.place || f.people || f.emotions.length || f.senses || f.tags || f.retell || f.status !== "none");

  return (
    <article className="sheet l-ink relative px-5 pb-5 pt-4 md:px-8 md:pb-7 md:pt-6">
      <header className="flex flex-wrap items-baseline justify-between gap-2">
        <span className="l-label">{dayLabel}</span>
        <SavedMark state={state} retry={() => void flush()} demo={demo} />
      </header>

      {draft && (
        <div className="mt-3 flex flex-wrap items-center gap-3 rounded border border-ochre/40 bg-ochre/10 px-3 py-2 text-[13px]">
          <span>This phone has words from {new Date(draft._t).toLocaleString("en-GB", { hour: "2-digit", minute: "2-digit", day: "numeric", month: "short" })} that didn&apos;t reach the server.</span>
          <button className="l-ghost" onClick={restore}>
            put them back
          </button>
          <button className="font-mono text-[12px] text-pencil" onClick={() => (localStorage.removeItem(key), setDraft(null))}>
            discard
          </button>
        </div>
      )}

      <input
        value={f.title}
        onChange={(e) => set("title", e.target.value)}
        placeholder="a title, if one comes (optional)"
        className="mt-3 w-full bg-transparent font-literata text-2xl font-semibold tracking-tight text-quill outline-none placeholder:font-normal placeholder:italic placeholder:text-pencil/55 md:text-3xl"
        aria-label="title"
      />
      {memory && (
        <label className="mt-2 flex flex-wrap items-baseline gap-2">
          <span className="l-label">when did it happen?</span>
          <input
            value={f.happened}
            onChange={(e) => set("happened", e.target.value)}
            placeholder="summer 2014, grade 5…"
            className="l-input !w-auto min-w-0 flex-1 !bg-transparent"
          />
        </label>
      )}

      {stuck && (
        <div className="mt-3 border-l-2 border-ribbon/60 pl-3 font-literata text-[15px] italic text-quill/80">
          {stuck.mode === "q" && <p>{prompts[stuck.k % prompts.length]}</p>}
          {stuck.mode === "flbw" && (
            <p>
              Your first, last, best and worst <strong className="font-semibold not-italic">{subjects[stuck.k % subjects.length]}</strong>. Jot all four
              fast — then write the one that still glows or stings.
            </p>
          )}
          {stuck.mode === "crash" && (
            <p>
              Write for ten minutes without stopping. Start with the first memory that shows up; when another one arrives, follow it. Don&apos;t fix
              anything.{" "}
              {burn == null ? (
                <button className="font-mono text-[11px] not-italic text-ribbon hover:underline" onClick={() => setBurn(Date.now() + 600000)}>
                  start 10 min
                </button>
              ) : (
                <span className="font-mono text-[12px] not-italic text-ribbon">
                  {Math.floor(Math.max(0, burn - Date.now()) / 60000)}:{String(Math.floor((Math.max(0, burn - Date.now()) % 60000) / 1000)).padStart(2, "0")} left
                </span>
              )}
            </p>
          )}
          <span className="font-mono text-[11px] not-italic text-pencil">
            {stuck.mode !== "crash" && (
              <button className="mr-3 hover:text-quill" onClick={() => setStuck({ ...stuck, k: stuck.k + 1 })}>
                another
              </button>
            )}
            <button className="hover:text-quill" onClick={() => (setStuck(null), setBurn(null))}>
              hide
            </button>
          </span>
        </div>
      )}

      <textarea
        ref={body}
        value={f.body}
        onChange={(e) => set("body", e.target.value)}
        placeholder={memory ? "What happened? Start wherever the memory starts — it can be messy." : "If you had to tell a story from today, what would it be? One line is enough."}
        className="l-write l-lined mt-3 min-h-[9.5em] [field-sizing:content]"
        aria-label="the moment"
      />

      <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
        <span className="font-mono text-[11px] text-pencil">{words ? `${words} words` : "write first — details can wait"}</span>
        <span className="flex flex-wrap items-center gap-3">
          {!stuck && (
            <span className="font-mono text-[12px] text-pencil">
              stuck?{" "}
              <button className="underline-offset-2 hover:text-quill hover:underline" onClick={() => setStuck({ mode: "q", k: 0 })}>
                a question
              </button>
              {" · "}
              <button className="underline-offset-2 hover:text-quill hover:underline" onClick={() => setStuck({ mode: "flbw", k: 0 })}>
                first/last/best/worst
              </button>
              {" · "}
              <button className="underline-offset-2 hover:text-quill hover:underline" onClick={() => setStuck({ mode: "crash", k: 0 })}>
                crash &amp; burn
              </button>
            </span>
          )}
          {id && !demo && (
            <Link href={`/life/m/${id}`} className="l-ghost" onClick={() => void flush()}>
              work on this story →
            </Link>
          )}
          {id && demo && (
            <Link href={`/life/m/${id}`} className="l-ghost">
              work on this story →
            </Link>
          )}
        </span>
      </div>

      {!f.body.trim() && !memory && (
        <div className="mt-3">
          <BookTip id="homework" />
        </div>
      )}

      <details className="group mt-5 border-t border-pencil/20 pt-3" open={opened}>
        <summary className="cursor-pointer list-none font-mono text-[12px] text-pencil hover:text-quill">
          <span className="group-open:hidden">+ details (all optional)</span>
          <span className="hidden group-open:inline">− details</span>
        </summary>
        <div className="mt-4 grid gap-5 md:grid-cols-2">
          <label className="block">
            <span className="l-label">when</span>
            <input className="l-input mt-1" value={f.time} onChange={(e) => set("time", e.target.value)} placeholder="7:40 am, after the lecture…" />
          </label>
          <label className="block">
            <span className="l-label">where</span>
            <input className="l-input mt-1" value={f.place} onChange={(e) => set("place", e.target.value)} placeholder="the bus home, the office kitchen…" />
          </label>
          <div className="md:col-span-2">
            <label className="block">
              <span className="l-label">who was there (commas between names)</span>
              <input className="l-input mt-1" value={f.people} onChange={(e) => set("people", e.target.value)} placeholder="names, or 'a stranger'" />
            </label>
            <label className="mt-2 flex items-center gap-2 font-mono text-[12px] text-pencil">
              <input type="checkbox" checked={f.people_private} onChange={(e) => set("people_private", e.target.checked)} className="accent-ribbon" />
              keep these names private — lists show initials, search skips them
            </label>
          </div>
          <div className="md:col-span-2">
            <span className="l-label">what you felt</span>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {allEmotions.map((e) => (
                <button key={e} type="button" aria-pressed={f.emotions.includes(e)} className="l-chip" onClick={() => toggleEmotion(e)}>
                  {e}
                </button>
              ))}
              <form
                onSubmit={(ev) => {
                  ev.preventDefault();
                  const v = custom.trim().toLowerCase();
                  if (v && !f.emotions.includes(v)) set("emotions", [...f.emotions, v]);
                  setCustom("");
                }}
              >
                <input value={custom} onChange={(e) => setCustom(e.target.value)} placeholder="+ another" className="l-chip w-24 bg-transparent outline-none" aria-label="another feeling" />
              </form>
            </div>
          </div>
          <label className="block md:col-span-2">
            <span className="l-label">what you saw, heard, smelled, held</span>
            <textarea className="l-write mt-1 min-h-[3.4em] !text-[15px] [field-sizing:content]" value={f.senses} onChange={(e) => set("senses", e.target.value)} placeholder="two or three real details" />
          </label>
          <label className="block">
            <span className="l-label">tags (commas)</span>
            <input className="l-input mt-1" value={f.tags} onChange={(e) => set("tags", e.target.value)} placeholder="work, family, running" />
          </label>
          <div>
            <span className="l-label">is there a story here?</span>
            <div className="mt-2">
              <StatusChips value={f.status} onPick={(s) => set("status", s)} />
            </div>
          </div>
          <label className="block md:col-span-2">
            <span className="l-label">a note for next time you look at this</span>
            <textarea className="l-write mt-1 min-h-[3.4em] !text-[15px] [field-sizing:content]" value={f.retell} onChange={(e) => set("retell", e.target.value)} placeholder="what to ask yourself, what you might be missing" />
          </label>
        </div>
        {id && !demo && (
          <div className="mt-5 text-right">
            {del.note}
            <TwoTap label={memory ? "let this story go" : "let this day go"} sure="delete it for good? tap again" disabled={del.pending} onConfirm={() => del.run(() => deleteEntry(id), () => location.assign(memory ? "/life/library" : "/life"))} />
          </div>
        )}
      </details>
    </article>
  );
}
