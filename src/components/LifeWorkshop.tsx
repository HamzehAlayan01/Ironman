"use client";

import Link from "next/link";
import { useState } from "react";
import { deleteVersion, restoreVersion, saveEntry, saveVersion, setStatus, type EntryPatch } from "@/app/life/actions";
import { BEATS, checks, COACH, diffWords, gaps, nextQuestion, type Beats, type Coach as CoachT, type Entry, type LifeStatus, type Version } from "@/lib/life";
import { BookTip, SavedMark, StatusChips, TwoTap, useAutosave, useRun } from "./LifeBits";
import { weakOpening } from "@/lib/storyworthy";

function useEntrySave(id: string, demo: boolean) {
  const a = useAutosave<EntryPatch>((p) => saveEntry(id, p));
  return { ...a, queue: demo ? () => {} : a.queue };
}

// ---------------------------------------------------------------- the coach: one question at a time; it asks, he answers

export function Coach({ entry, demo }: { entry: Entry; demo: boolean }) {
  const [c, setC] = useState<CoachT>(entry.coach);
  const [i, setI] = useState<number>(nextQuestion(entry.coach) ?? COACH.length);
  const { state, queue, flush } = useEntrySave(entry.id, demo);
  const q = COACH[i];
  const answered = COACH.filter((x) => (c[x.key] ?? "").trim()).length;
  const write = (v: string) => {
    const next = { ...c, [q.key]: v };
    setC(next);
    queue({ coach: next as Record<string, string> });
  };
  const go = (to: number) => {
    void flush();
    setI(Math.max(0, Math.min(COACH.length, to)));
  };
  const open = gaps({ ...entry, coach: c });

  return (
    <div className="space-y-4">
      <div className="sheet px-5 py-5 md:px-8 md:py-7">
        <div className="flex items-baseline justify-between gap-2">
          <span className="l-label">
            {i < COACH.length ? `question ${i + 1} of ${COACH.length}` : "every question has an answer"} · {answered} answered
          </span>
          <SavedMark state={state} retry={() => void flush()} demo={demo} />
        </div>
        <div className="mt-3 flex gap-1" aria-hidden>
          {COACH.map((x, k) => (
            <button
              key={x.key}
              tabIndex={-1}
              onClick={() => go(k)}
              className={`h-1.5 flex-1 rounded-full transition ${k === i ? "bg-ribbon" : (c[x.key] ?? "").trim() ? "bg-quill/70" : "bg-pencil/25"}`}
            />
          ))}
        </div>

        {q ? (
          <div key={q.key} className="l-ink">
            <h2 className="mt-5 font-literata text-2xl font-semibold leading-snug text-quill md:text-[28px]">{q.q}</h2>
            <p className="mt-1 font-literata text-[14px] italic text-pencil">{q.hint}</p>
            <div className="mt-2">
              <BookTip id={q.tool} />
            </div>
            <textarea
              autoFocus
              value={c[q.key] ?? ""}
              onChange={(e) => write(e.target.value)}
              placeholder="in your own words — 'I don't know yet' is an answer too"
              className="l-write l-lined mt-4 min-h-[6.8em] [field-sizing:content]"
            />
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <button className="l-btn" onClick={() => go(i + 1)}>
                {i === COACH.length - 1 ? "done" : "next →"}
              </button>
              {i > 0 && (
                <button className="l-ghost" onClick={() => go(i - 1)}>
                  ← back
                </button>
              )}
              <button className="font-mono text-[12px] text-pencil hover:text-quill" onClick={() => {
                  const after = COACH.findIndex((x, k) => k > i && !(c[x.key] ?? "").trim());
                  go(after < 0 ? COACH.length : after);
                }}>
                skip for now
              </button>
            </div>
          </div>
        ) : (
          <div className="l-ink mt-5 space-y-3">
            <h2 className="font-literata text-2xl font-semibold text-quill">That&apos;s the raw material.</h2>
            <p className="font-literata text-[15px] text-quill/80">
              Nothing here was written for you — every word below is yours. When you&apos;re ready, lay it out as beats.
            </p>
            <div className="flex gap-2">
              <Link className="l-btn" href={`/life/m/${entry.id}?t=shape`} onClick={() => void flush()}>
                shape it →
              </Link>
              <button className="l-ghost" onClick={() => go(0)}>
                read the answers again
              </button>
            </div>
          </div>
        )}
      </div>

      {open.length > 0 && (
        <div className="sheet sheet-dim px-5 py-4 md:px-8">
          <div className="l-label">still open</div>
          <ul className="mt-2 space-y-1 font-literata text-[15px] text-quill/85">
            {open.map((g) => (
              <li key={g}>· {g}</li>
            ))}
          </ul>
        </div>
      )}

      {answered > 0 && (
        <div className="sheet sheet-dim px-5 py-4 md:px-8">
          <div className="l-label">your answers so far</div>
          <dl className="mt-2 space-y-3">
            {COACH.filter((x) => (c[x.key] ?? "").trim()).map((x) => (
              <div key={x.key}>
                <dt className="font-mono text-[11px] text-pencil">
                  <button className="hover:text-quill" onClick={() => go(COACH.indexOf(x))}>
                    {x.q} ✎
                  </button>
                </dt>
                <dd className="font-literata text-[15px] text-quill">{c[x.key]}</dd>
              </div>
            ))}
          </dl>
        </div>
      )}
    </div>
  );
}

// ---------------------------------------------------------------- shaping: beats → story version → spoken version

function Checks({ text }: { text: string }) {
  const k = checks(text);
  if (!k.words) return null;
  const notes = [
    `${k.words} words · ${k.minutes < 1 ? "under a minute" : `about ${k.minutes} min`} out loud`,
    weakOpening(text),
    k.longOpening ? "the opening sentence is long — is the listener in the room yet?" : null,
    k.andThen >= 2 ? `"and then" × ${k.andThen} — could any be a "but" or a "therefore"?` : null,
    k.longSentences ? `${k.longSentences} sentence${k.longSentences > 1 ? "s" : ""} over 35 words — hard to say in one breath` : null,
  ].filter(Boolean);
  return <p className="mt-1 font-mono text-[11px] text-pencil">{notes.join(" · ")}</p>;
}

export function Shape({ entry, demo }: { entry: Entry; demo: boolean }) {
  const [beats, setBeats] = useState<Beats>(entry.beats);
  const [story, setStory] = useState(entry.story ?? "");
  const [spoken, setSpoken] = useState(entry.spoken ?? "");
  const [status, setSt] = useState<LifeStatus>(entry.status);
  const [label, setLabel] = useState("");
  const { state, queue, flush } = useEntrySave(entry.id, demo);
  const keep = useRun();
  const [kept, setKept] = useState(false);

  const setBeat = (k: keyof Beats, v: string) => {
    const next = { ...beats, [k]: v };
    setBeats(next);
    queue({ beats: next as Record<string, string> });
  };

  return (
    <div className="space-y-4">
      <div className="sheet px-5 py-5 md:px-8 md:py-7">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <span className="l-label">the shape · five beats</span>
          <SavedMark state={state} retry={() => void flush()} demo={demo} />
        </div>
        <p className="mt-1 font-literata text-[14px] italic text-pencil">A line or two each. Your own answers from the coach sit under each beat, for reference.</p>
        <ol className="mt-4 space-y-5">
          {BEATS.map((b, k) => {
            const mine = b.from.map((f) => entry.coach[f]).filter((x): x is string => !!x?.trim());
            return (
              <li key={b.key} className="grid gap-1 md:grid-cols-[180px_1fr] md:gap-5">
                <div>
                  <div className="font-mono text-[12px] text-ribbon">0{k + 1}</div>
                  <div className="font-literata text-[15px] font-semibold text-quill">{b.label}</div>
                  <div className="font-literata text-[13px] italic text-pencil">{b.hint}</div>
                </div>
                <div>
                  <textarea
                    value={beats[b.key] ?? ""}
                    onChange={(e) => setBeat(b.key, e.target.value)}
                    className="l-write l-lined min-h-[3.4em] !text-[16px] [field-sizing:content]"
                    placeholder="…"
                  />
                  <div className="mt-1">
                    <BookTip id={b.tool} />
                  </div>
                  {mine.length > 0 && (
                    <div className="mt-1 flex flex-wrap items-start gap-2 font-literata text-[13px] italic text-pencil">
                      <span className="flex-1">“{mine.join(" / ")}”</span>
                      {!(beats[b.key] ?? "").trim() && (
                        <button className="font-mono text-[11px] not-italic hover:text-quill" onClick={() => setBeat(b.key, mine.join(" "))}>
                          start from my words
                        </button>
                      )}
                    </div>
                  )}
                </div>
              </li>
            );
          })}
        </ol>
      </div>

      <details className="sheet sheet-dim px-5 py-4 md:px-8">
        <summary className="cursor-pointer list-none l-label">+ the stakes toolbox — ways to keep a listener leaning in</summary>
        <div className="mt-3 grid gap-3 md:grid-cols-2">
          {["elephant", "backpack", "breadcrumbs", "hourglass", "crystal", "butthen"].map((id) => (
            <BookTip key={id} id={id} open />
          ))}
        </div>
        <p className="mt-3 font-mono text-[11px] text-pencil">You don&apos;t need all of them. One or two, used on purpose, is plenty.</p>
      </details>

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="sheet px-5 py-5 md:px-7">
          <div className="l-label">the story version · for the page</div>
          <textarea
            value={story}
            onChange={(e) => (setStory(e.target.value), queue({ story: e.target.value }))}
            className="l-write l-lined mt-3 min-h-[13.6em] [field-sizing:content]"
            placeholder="Start as close to the moment as you can."
          />
          <Checks text={story} />
          <div className="mt-3 space-y-1.5 border-t border-pencil/15 pt-3">
            <BookTip id="forward" />
            <BookTip id="opposite" />
          </div>
        </div>
        <div className="sheet px-5 py-5 md:px-7">
          <div className="l-label">the spoken version · how you&apos;d actually say it</div>
          <textarea
            value={spoken}
            onChange={(e) => (setSpoken(e.target.value), queue({ spoken: e.target.value }))}
            className="l-write l-lined mt-3 min-h-[13.6em] [field-sizing:content]"
            placeholder="Shorter sentences. Present tense if it helps. Read it aloud once, then fix what tripped you."
          />
          <Checks text={spoken} />
          <div className="mt-3 space-y-1.5 border-t border-pencil/15 pt-3">
            <BookTip id="dinner" />
            <BookTip id="present" />
          </div>
        </div>
      </div>

      <div className="sheet sheet-dim flex flex-wrap items-end justify-between gap-4 px-5 py-4 md:px-7">
        <div>
          <div className="l-label">where it stands</div>
          <div className="mt-2">
            <StatusChips
              value={status}
              onPick={(s) => {
                setSt(s);
                if (!demo) keep.run(() => setStatus(entry.id, s));
              }}
            />
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <input value={label} onChange={(e) => setLabel(e.target.value)} placeholder="name this version (optional)" className="l-input !w-56" />
          <button
            className="l-btn"
            disabled={keep.pending || demo || (!story.trim() && !spoken.trim())}
            onClick={async () => {
              await flush();
              keep.run(() => saveVersion(entry.id, label || null), () => (setLabel(""), setKept(true), setTimeout(() => setKept(false), 2500)));
            }}
          >
            {kept ? "kept ✓" : "keep this version"}
          </button>
        </div>
        {keep.note}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------- versions: compare, restore (the current text is kept first)

export function Versions({ entry, versions, demo }: { entry: Entry; versions: Version[]; demo: boolean }) {
  const [sel, setSel] = useState<string | null>(versions[0]?.id ?? null);
  const [field, setField] = useState<"story" | "spoken">(entry.story ? "story" : "spoken");
  const act = useRun();
  const v = versions.find((x) => x.id === sel);
  const fmt = (iso: string) => new Date(iso).toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "Asia/Amman" });

  if (!versions.length)
    return (
      <div className="sheet px-5 py-6 md:px-8">
        <p className="font-literata text-[16px] text-quill">No kept versions yet.</p>
        <p className="mt-1 font-literata text-[14px] italic text-pencil">
          On the shape page, “keep this version” saves a copy. Restoring one always keeps the current text first, so nothing is lost.
        </p>
      </div>
    );

  return (
    <div className="grid gap-4 lg:grid-cols-[280px_1fr]">
      <ul className="sheet sheet-dim h-fit divide-y divide-pencil/15 px-2 py-1">
        {versions.map((x) => (
          <li key={x.id}>
            <button onClick={() => setSel(x.id)} className={`w-full rounded px-3 py-2.5 text-left transition ${sel === x.id ? "bg-sheet" : "hover:bg-sheet/50"}`}>
              <div className="font-literata text-[15px] text-quill">{x.label ?? "untitled version"}</div>
              <div className="font-mono text-[11px] text-pencil">
                {fmt(x.created_at)} · {checks(x.story).words || checks(x.spoken).words} words
              </div>
            </button>
          </li>
        ))}
      </ul>
      {v && (
        <div className="sheet px-5 py-5 md:px-8">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="l-label">{v.label ?? "untitled version"} → what&apos;s there now</span>
            <span className="flex gap-1">
              {(["story", "spoken"] as const).map((f) => (
                <button key={f} aria-pressed={field === f} className="l-chip" onClick={() => setField(f)}>
                  {f}
                </button>
              ))}
            </span>
          </div>
          <p className="mt-4 font-literata text-[16px] leading-[1.8] text-quill">
            {diffWords(v[field] ?? "", entry[field] ?? "").map((w, k) => (
              <span key={k} className={w.t === "add" ? "l-diff-add" : w.t === "del" ? "l-diff-del" : ""}>
                {w.w}{" "}
              </span>
            ))}
          </p>
          <p className="mt-3 font-mono text-[11px] text-pencil">
            <span className="l-diff-del">crossed out</span> = only in this version · <span className="l-diff-add">shaded</span> = added since
          </p>
          <div className="mt-4 flex flex-wrap items-center gap-4 border-t border-pencil/20 pt-3">
            <TwoTap label="restore this version" sure="restore? (the current text is kept as a version)" disabled={act.pending || demo} onConfirm={() => act.run(() => restoreVersion(entry.id, v.id))} />
            <TwoTap label="delete this version" sure="delete it? tap again" disabled={act.pending || demo} onConfirm={() => act.run(() => deleteVersion(v.id), () => setSel(null))} />
            {act.note}
          </div>
        </div>
      )}
    </div>
  );
}
