"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { deleteTelling, saveTelling } from "@/app/life/actions";
import { BEATS, REVIEW_QS, type Entry, type Telling } from "@/lib/life";
import { browserClient } from "@/lib/supabase/browser";
import { BookTip, TwoTap, useRun } from "./LifeBits";

const mmss = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;

/** Tell it out loud: a timer, an optional private recording, then five kind questions. Never a score. */
export function Practice({ entry, tellings, demo }: { entry: Entry; tellings: Telling[]; demo: boolean }) {
  const [cue, setCue] = useState<"beats" | "ends" | "spoken" | "none">(Object.values(entry.beats).some((x) => x?.trim()) ? "beats" : entry.spoken ? "spoken" : "none");
  const [goal, setGoal] = useState(2);
  const [record, setRecord] = useState(false);
  const [phase, setPhase] = useState<"ready" | "telling" | "review">("ready");
  const [sec, setSec] = useState(0);
  const [blob, setBlob] = useState<Blob | null>(null);
  const [review, setReview] = useState<Record<string, "yes" | "not yet">>({});
  const [note, setNote] = useState("");
  const [told, setTold] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const t0 = useRef(0);
  const tick = useRef<ReturnType<typeof setInterval> | null>(null);
  const rec = useRef<MediaRecorder | null>(null);
  const chunks = useRef<Blob[]>([]);
  const del = useRun();
  const blobUrl = useMemo(() => (blob ? URL.createObjectURL(blob) : null), [blob]);

  useEffect(
    () => () => {
      if (tick.current) clearInterval(tick.current);
      if (rec.current?.state === "recording") rec.current.stop();
    },
    [],
  );

  const start = async () => {
    setErr(null);
    setBlob(null);
    if (record) {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        const type = MediaRecorder.isTypeSupported("audio/webm") ? "audio/webm" : "audio/mp4";
        const mr = new MediaRecorder(stream, { mimeType: type });
        chunks.current = [];
        mr.ondataavailable = (e) => e.data.size && chunks.current.push(e.data);
        mr.onstop = () => {
          stream.getTracks().forEach((t) => t.stop());
          setBlob(new Blob(chunks.current, { type }));
        };
        rec.current = mr;
        mr.start();
      } catch {
        setErr("No microphone — the timer runs anyway. Allow the mic in the browser to record next time.");
      }
    }
    t0.current = Date.now();
    setSec(0);
    setPhase("telling");
    tick.current = setInterval(() => setSec(Math.round((Date.now() - t0.current) / 1000)), 250);
  };
  const stop = () => {
    if (tick.current) clearInterval(tick.current);
    if (rec.current?.state === "recording") rec.current.stop();
    setSec(Math.round((Date.now() - t0.current) / 1000));
    setPhase("review");
  };

  const save = async () => {
    setErr(null);
    if (demo) return setErr("Demo mode — rehearsals aren't saved here.");
    setSaving(true);
    try {
      let path: string | null = null;
      if (blob && blob.size) {
        const sb = browserClient();
        if (!sb) throw new Error("Not connected");
        const {
          data: { user },
        } = await sb.auth.getUser();
        if (!user) throw new Error("Not signed in");
        const ext = blob.type.includes("webm") ? "webm" : "m4a";
        path = `${user.id}/life/${entry.id}/${Date.now()}.${ext}`;
        const up = await sb.storage.from("r42k").upload(path, blob, { contentType: blob.type, upsert: false });
        if (up.error) throw new Error(up.error.message);
      }
      const r = await saveTelling({ entry: entry.id, seconds: sec, audio: path, review, note: note || null, told });
      if (!r.ok) throw new Error(r.error);
      setPhase("ready");
      setReview({});
      setNote("");
      setTold(false);
      setBlob(null);
    } catch (e) {
      setErr(e instanceof Error ? e.message : String(e));
    }
    setSaving(false);
  };

  const over = sec > goal * 60;
  const beatLines = BEATS.map((b) => entry.beats[b.key]).filter((x): x is string => !!x?.trim());

  return (
    <div className="grid gap-4 lg:grid-cols-[1fr_340px]">
      <div className="sheet px-5 py-5 md:px-8 md:py-7">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="l-label">tell it out loud</span>
          <span className="flex gap-1">
            {(["beats", "ends", "spoken", "none"] as const).map((c) => (
              <button key={c} aria-pressed={cue === c} className="l-chip" onClick={() => setCue(c)}>
                {c === "none" ? "no notes" : c === "beats" ? "beats as cues" : c === "ends" ? "first & last lines" : "spoken text"}
              </button>
            ))}
          </span>
        </div>

        <div className="mt-4 min-h-24">
          {cue === "beats" &&
            (beatLines.length ? (
              <ol className="space-y-2 font-literata text-[18px] text-quill">
                {beatLines.map((l, k) => (
                  <li key={k}>
                    <span className="mr-2 font-mono text-[12px] text-ribbon">0{k + 1}</span>
                    {l}
                  </li>
                ))}
              </ol>
            ) : (
              <p className="font-literata italic text-pencil">No beats yet — shape it first, or tell it with no notes.</p>
            ))}
          {cue === "ends" &&
            (() => {
              const lines = (entry.spoken || entry.story || "").trim().split(/(?<=[.!?])\s+/).filter(Boolean);
              if (!lines.length) return <p className="font-literata italic text-pencil">Write a spoken version first — then learn its first and last lines.</p>;
              return (
                <div className="space-y-3 font-literata text-[18px] text-quill">
                  <p>
                    <span className="mr-2 font-mono text-[11px] text-ribbon">first</span>
                    {lines.slice(0, 2).join(" ")}
                  </p>
                  {lines.length > 2 && <p className="text-center font-mono text-[12px] text-pencil">· · · the scenes, in your own words · · ·</p>}
                  {lines.length > 2 && (
                    <p>
                      <span className="mr-2 font-mono text-[11px] text-ribbon">last</span>
                      {lines.slice(-2).join(" ")}
                    </p>
                  )}
                </div>
              );
            })()}
          {cue === "spoken" && <p className="whitespace-pre-wrap font-literata text-[18px] leading-relaxed text-quill">{entry.spoken || entry.story || entry.body || "Nothing written yet."}</p>}
          {cue === "none" && <p className="font-literata text-[18px] italic text-pencil">Just you and the moment. Start where it starts.</p>}
        </div>

        <div className="mt-6 flex flex-col items-center gap-3 border-t border-pencil/20 pt-5">
          <div className={`font-mono text-6xl tabular-nums tracking-tight ${over ? "text-ochre" : "text-quill"}`} aria-live="off">
            {mmss(sec)}
          </div>
          <div className="font-mono text-[11px] text-pencil">{phase === "telling" ? (over ? `past ${goal} min — that's fine, finish the thought` : `aiming for about ${goal} min`) : "\u00a0"}</div>
          {phase === "ready" && (
            <>
              <div className="flex flex-wrap items-center justify-center gap-1.5">
                <span className="l-label mr-1">aim</span>
                {[1, 2, 3, 5].map((m) => (
                  <button key={m} aria-pressed={goal === m} className="l-chip" onClick={() => setGoal(m)}>
                    {m} min
                  </button>
                ))}
              </div>
              <label className="flex items-center gap-2 font-mono text-[12px] text-pencil">
                <input type="checkbox" checked={record} onChange={(e) => setRecord(e.target.checked)} className="accent-ribbon" />
                record it too (kept private, only you can play it)
              </label>
              <button className="l-btn !px-8 !py-3 !text-[15px]" onClick={start}>
                start telling
              </button>
            </>
          )}
          {phase === "telling" && (
            <button className="l-btn !bg-ribbon !px-8 !py-3 !text-[15px]" onClick={stop}>
              ■ done
            </button>
          )}
        </div>
        {err && <p className="mt-3 text-center font-mono text-[12px] text-ribbon">{err}</p>}
      </div>

      <div className="space-y-4">
        {phase === "review" ? (
          <div className="sheet l-ink px-5 py-5">
            <div className="l-label">how did that feel? ({mmss(sec)})</div>
            {blobUrl && <audio controls src={blobUrl} className="mt-3 w-full" />}
            <ul className="mt-3 space-y-3">
              {REVIEW_QS.map((q) => (
                <li key={q.key}>
                  <div className="font-literata text-[15px] text-quill">{q.q}</div>
                  <div className="mt-1 flex gap-1.5">
                    {(["yes", "not yet"] as const).map((a) => (
                      <button key={a} aria-pressed={review[q.key] === a} className="l-chip" onClick={() => setReview({ ...review, [q.key]: a })}>
                        {a}
                      </button>
                    ))}
                  </div>
                </li>
              ))}
            </ul>
            <textarea value={note} onChange={(e) => setNote(e.target.value)} placeholder="one thing to try next time" className="l-write mt-4 min-h-[3.4em] !text-[15px] [field-sizing:content]" />
            <label className="mt-2 flex items-center gap-2 font-mono text-[12px] text-pencil">
              <input type="checkbox" checked={told} onChange={(e) => setTold(e.target.checked)} className="accent-ribbon" />
              I told this to someone — mark it told
            </label>
            <div className="mt-4 flex gap-2">
              <button className="l-btn" disabled={saving} onClick={save}>
                {saving ? "saving…" : "keep this rehearsal"}
              </button>
              <button className="l-ghost" onClick={() => setPhase("ready")}>
                let it go
              </button>
            </div>
          </div>
        ) : (
          <div className="sheet sheet-dim px-5 py-4">
            <div className="l-label">before you start</div>
            <div className="mt-2 space-y-2">
              <BookTip id="memorize" />
              <BookTip id="dinner" />
              <BookTip id="hourglass" />
              <BookTip id="ending" />
            </div>
          </div>
        )}

        <div className="sheet sheet-dim px-5 py-4">
          <div className="l-label">rehearsals ({tellings.length})</div>
          {tellings.length ? (
            <ul className="mt-2 divide-y divide-pencil/15">
              {tellings.map((t) => {
                const yes = Object.values(t.review).filter((x) => x === "yes").length;
                return (
                  <li key={t.id} className="py-2.5">
                    <div className="flex items-baseline justify-between gap-2 font-mono text-[12px] text-quill">
                      <span>
                        {t.date} · {mmss(t.seconds ?? 0)}
                      </span>
                      <span className="text-pencil">{Object.keys(t.review).length ? `${yes} of ${Object.keys(t.review).length} felt right` : ""}</span>
                    </div>
                    {t.url && <audio controls preload="none" src={t.url} className="mt-1.5 h-9 w-full" />}
                    {t.note && <p className="mt-1 font-literata text-[14px] italic text-quill/80">{t.note}</p>}
                    <div className="mt-1 text-right">
                      <TwoTap label="delete" sure="delete this rehearsal?" disabled={del.pending} onConfirm={() => del.run(() => deleteTelling(t.id))} />
                    </div>
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="mt-2 font-literata text-[14px] italic text-pencil">None yet. The first one is always the clumsiest — that&apos;s the point of it.</p>
          )}
          {del.note}
        </div>
      </div>
    </div>
  );
}
