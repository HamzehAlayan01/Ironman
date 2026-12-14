"use client";

import { useEffect, useState, useTransition } from "react";
import { deleteMap, saveEar, saveMap } from "@/app/cello/actions";
import { earQuestion, midiToHz, type Drill, type EarQ } from "@/lib/cello/ear";
import { pluck } from "@/lib/cello/pluck";
import { useAct } from "./CelloForms";

/** Seeded shuffle, local so this bundle doesn't pull in all 120 lectures. */
function seeded<T>(list: T[], seed: number): T[] {
  const a = [...list];
  let x = seed || 1;
  const rnd = () => ((x = (x * 1103515245 + 12345) % 2147483648), x / 2147483648);
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

const mmss = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;

// ---------------------------------------------------------------- name that piece (Spotify Connect)

type PieceOpt = { id: string; title: string; by: string };

export function NameThatPiece({ pool }: { pool: PieceOpt[] }) {
  const ROUND = 5;
  const [round, setRound] = useState<{ answer: PieceOpt; options: PieceOpt[] }[] | null>(null);
  const [i, setI] = useState(0);
  const [picked, setPicked] = useState<string | null>(null);
  const [track, setTrack] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [right, setRight] = useState(0);
  const [, start] = useTransition();

  const call = async (body: object) => {
    const r = await fetch("/api/cello/play", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    return (await r.json()) as { ok: boolean; error?: string; track?: { name: string; artists: string } };
  };
  const play = async (p: PieceOpt) => {
    setBusy(true);
    setErr(null);
    const r = await call({ piece: p.id, seed: Date.now() % 100000 });
    setBusy(false);
    if (!r.ok) setErr(r.error ?? "Couldn't play");
    else setTrack(r.track ? `${r.track.name} — ${r.track.artists}` : null);
  };
  const begin = () => {
    const seed = Date.now() % 100000;
    const answers = seeded(pool, seed).slice(0, ROUND);
    const rounds = answers.map((a, k) => ({ answer: a, options: seeded([a, ...seeded(pool.filter((p) => p.id !== a.id), seed + k).slice(0, 3)], seed + 31 * k) }));
    setRound(rounds);
    setI(0);
    setRight(0);
    setPicked(null);
    setTrack(null);
    play(rounds[0].answer);
  };
  const choose = (id: string) => {
    if (picked || !round) return;
    setPicked(id);
    if (id === round[i].answer.id) (setRight((r) => r + 1), pluck());
  };
  const next = () => {
    if (!round) return;
    if (i + 1 >= round.length) {
      call({ action: "pause" });
      const score = right;
      start(async () => void (await saveEar("name", 1, score, round.length)));
      setI(round.length);
      return;
    }
    setI(i + 1);
    setPicked(null);
    setTrack(null);
    play(round[i + 1].answer);
  };

  if (pool.length < 4) return <p className="text-sm text-bone/60">Hear a few more lectures — the game draws from the pieces you&apos;ve met.</p>;
  if (!round)
    return (
      <div className="space-y-3">
        <p className="text-sm text-bone/70">A clip plays on your phone&apos;s Spotify, from somewhere in the middle. Name it. Five per round, from the {pool.length} pieces you&apos;ve met.</p>
        <button className="c-btn" onClick={begin}>
          start a round
        </button>
      </div>
    );
  if (i >= round.length)
    return (
      <div className="space-y-3 text-center">
        <p className="c-title text-5xl italic">
          {right}
          <span className="text-bone/40">/{round.length}</span>
        </p>
        <button className="c-ghost" onClick={begin}>
          another round
        </button>
      </div>
    );
  const q = round[i];
  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between text-[12px] text-bone/50">
        <span>
          clip {i + 1} of {round.length}
        </span>
        <span className="flex gap-3">
          <button className="hover:text-bone" disabled={busy} onClick={() => play(q.answer)}>
            {busy ? "starting…" : "replay ↻"}
          </button>
          <button className="hover:text-bone" onClick={() => call({ action: "pause" })}>
            pause
          </button>
        </span>
      </div>
      {err && <p className="rounded-lg border border-[#a2412f]/40 bg-[#a2412f]/10 px-3 py-2 text-[13px] text-bone/80">{err}</p>}
      <div className="grid gap-2">
        {q.options.map((o) => {
          const state = !picked ? "" : o.id === q.answer.id ? "border-amber bg-amber/15" : o.id === picked ? "border-[#a2412f] bg-[#a2412f]/15" : "opacity-50";
          return (
            <button key={o.id} onClick={() => choose(o.id)} className={`rounded-xl border border-brass/20 px-4 py-3 text-left text-sm transition hover:border-brass/50 ${state}`}>
              <span className="text-bone">{o.title}</span>
              <span className="text-bone/50"> — {o.by}</span>
            </button>
          );
        })}
      </div>
      {picked && (
        <div className="flex items-center justify-between gap-3">
          <p className="text-[12px] text-bone/60">{track ? `Playing: ${track}` : ""}</p>
          <button className="c-btn shrink-0" onClick={next}>
            {i + 1 < round.length ? "next clip" : "finish"}
          </button>
        </div>
      )}
    </div>
  );
}

// ---------------------------------------------------------------- live form map

type Form = { id: string; name: string; sections: string[]; hint: string; pieces: { id: string; label: string }[] };
type SavedMap = { id: string; form_id: string; piece: string; marks: { label: string; t: number }[]; total: number; on_date: string };

export function FormMapper({ forms, saved }: { forms: Form[]; saved: SavedMap[] }) {
  const [fid, setFid] = useState(forms[0].id);
  const form = forms.find((f) => f.id === fid)!;
  const [pieceName, setPieceName] = useState(form.pieces[0]?.label ?? "");
  const [t0, setT0] = useState<number | null>(null);
  const [now, setNow] = useState(0);
  const [marks, setMarks] = useState<{ label: string; t: number }[]>([]);
  const [done, setDone] = useState<number | null>(null);
  const { pending, run, note } = useAct();

  useEffect(() => {
    if (t0 == null || done != null) return;
    const id = setInterval(() => setNow((Date.now() - t0) / 1000), 250);
    return () => clearInterval(id);
  }, [t0, done]);

  const pickForm = (id: string) => {
    setFid(id);
    const f = forms.find((x) => x.id === id)!;
    setPieceName(f.pieces[0]?.label ?? "");
    reset();
  };
  const reset = () => (setT0(null), setNow(0), setMarks([]), setDone(null));
  const nextLabel = form.sections[marks.length] ?? `section ${marks.length + 1}`;
  const tap = () => {
    if (t0 == null) {
      setT0(Date.now());
      setMarks([{ label: form.sections[0], t: 0 }]);
      return;
    }
    setMarks((m) => [...m, { label: nextLabel, t: Math.round((Date.now() - t0) / 1000) }]);
  };
  const total = done ?? Math.round(now);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-1.5">
        {forms.map((f) => (
          <button key={f.id} onClick={() => pickForm(f.id)} className={f.id === fid ? "c-btn !px-3 !py-1 text-[13px]" : "c-ghost !px-3 !py-1 text-[13px]"}>
            {f.name}
          </button>
        ))}
      </div>
      <p className="text-sm text-bone/70">{form.hint}</p>
      <input className="c-input" list={`form-${fid}`} value={pieceName} onChange={(e) => setPieceName(e.target.value)} placeholder="Which piece / movement?" />
      <datalist id={`form-${fid}`}>
        {form.pieces.map((p) => (
          <option key={p.id} value={p.label} />
        ))}
      </datalist>
      <p className="text-[12px] text-bone/50">Start the music in Spotify, then tap at the very start. Tap again each time a new section begins.</p>

      <div className="flex items-center gap-4">
        <button
          onClick={tap}
          disabled={done != null}
          className="grid size-28 shrink-0 place-items-center rounded-full border-2 border-amber/70 bg-amber/10 text-center text-sm font-semibold text-bone transition active:scale-95 disabled:opacity-40"
        >
          {t0 == null ? "start" : <span className="px-2 leading-tight">{nextLabel}</span>}
        </button>
        <div>
          <p className="c-title text-4xl tabular-nums">{mmss(total)}</p>
          <p className="text-[12px] text-bone/50">
            {marks.length} of {form.sections.length} sections marked
          </p>
          {t0 != null && done == null && (
            <div className="mt-2 flex gap-2">
              <button className="c-ghost !py-1 text-[12px]" onClick={() => setMarks((m) => m.slice(0, -1))} disabled={marks.length <= 1}>
                undo
              </button>
              <button className="c-ghost !py-1 text-[12px]" onClick={() => setDone(Math.round(now))}>
                the end
              </button>
            </div>
          )}
        </div>
      </div>

      {marks.length > 0 && <Timeline marks={marks} total={Math.max(total, 1)} />}

      {done != null && (
        <div className="flex flex-wrap items-center gap-3">
          <button className="c-btn" disabled={pending || !pieceName.trim()} onClick={() => run(() => saveMap(fid, pieceName, marks, done), "map saved", reset)}>
            save the map
          </button>
          <button className="c-ghost" onClick={reset}>
            start over
          </button>
          {note}
        </div>
      )}

      {saved.length > 0 && (
        <div className="space-y-3 border-t border-brass/10 pt-4">
          <p className="c-label">your maps</p>
          {saved.map((m) => (
            <div key={m.id} className="space-y-1.5">
              <div className="flex items-center justify-between gap-2 text-sm">
                <span>
                  <span className="text-bone">{m.piece}</span>
                  <span className="text-bone/45"> · {forms.find((f) => f.id === m.form_id)?.name} · {mmss(m.total)} · {m.on_date}</span>
                </span>
                <MapDelete id={m.id} />
              </div>
              <Timeline marks={m.marks} total={Math.max(m.total, 1)} />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function MapDelete({ id }: { id: string }) {
  const [armed, setArmed] = useState(false);
  const { pending, run } = useAct();
  return (
    <button disabled={pending} onClick={() => (armed ? run(() => deleteMap(id)) : setArmed(true))} className={`rounded-full px-2 text-[11px] ${armed ? "bg-[#a2412f] text-bone" : "text-bone/40"}`}>
      {armed ? "delete?" : "✕"}
    </button>
  );
}

const SHADES = ["#c8873a", "#8a5a2b", "#c4a46c", "#6b3f22", "#d9b98a", "#a2412f", "#9c7a4a", "#5a3a26"];

function Timeline({ marks, total }: { marks: { label: string; t: number }[]; total: number }) {
  const labels = [...new Set(marks.map((m) => m.label.replace(/^recap: /, "")))];
  return (
    <div>
      <div className="flex h-7 overflow-hidden rounded-md border border-brass/15">
        {marks.map((m, k) => {
          const end = marks[k + 1]?.t ?? total;
          const w = Math.max(0.5, ((end - m.t) / total) * 100);
          const c = SHADES[labels.indexOf(m.label.replace(/^recap: /, "")) % SHADES.length];
          return <div key={k} title={`${m.label} · ${mmss(m.t)}`} style={{ width: `${w}%`, background: c, opacity: m.label.startsWith("recap") ? 0.65 : 0.9 }} className="border-r border-char/60" />;
        })}
      </div>
      <div className="mt-1 flex flex-wrap gap-x-3 gap-y-0.5 text-[11px] text-bone/55">
        {marks.map((m, k) => (
          <span key={k}>
            {mmss(m.t)} {m.label}
          </span>
        ))}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------- ear trainer (Web Audio)

let ctx: AudioContext | null = null;

/** A soft, slightly bowed tone: two detuned saws through a low-pass, slow attack. Good enough to hear intervals. */
function playSteps(steps: number[][], gap = 0.75) {
  ctx ??= new AudioContext();
  const c = ctx;
  if (c.state === "suspended") c.resume();
  const t = c.currentTime + 0.05;
  steps.forEach((notes, k) => {
    const at = t + k * gap;
    const len = k === steps.length - 1 ? gap * 1.8 : gap * 0.95;
    notes.forEach((m) => {
      const g = c.createGain();
      const f = c.createBiquadFilter();
      f.type = "lowpass";
      f.frequency.value = 1400;
      g.gain.setValueAtTime(0, at);
      g.gain.linearRampToValueAtTime(0.16 / Math.sqrt(notes.length), at + 0.06);
      g.gain.setTargetAtTime(0, at + len - 0.1, 0.08);
      for (const det of [-4, 4]) {
        const o = c.createOscillator();
        o.type = "sawtooth";
        o.frequency.value = midiToHz(m);
        o.detune.value = det;
        o.connect(f);
        o.start(at);
        o.stop(at + len + 0.4);
      }
      f.connect(g).connect(c.destination);
    });
  });
}

const DRILLS: { id: Drill; name: string; hint: string }[] = [
  { id: "interval", name: "intervals", hint: "Two notes. How far apart?" },
  { id: "chord", name: "chords", hint: "Bright, dark, tense or strange?" },
  { id: "cadence", name: "cadences", hint: "How does the phrase end — home, hanging, or a twist?" },
  { id: "mode", name: "major / minor", hint: "A scale goes up. Which one?" },
];

export function EarTrainer({ recent }: { recent: { drill: string; level: number; right: number; total: number; on_date: string }[] }) {
  const N = 10;
  const [drill, setDrill] = useState<Drill>("interval");
  const [level, setLevel] = useState<1 | 2 | 3>(1);
  const [qs, setQs] = useState<EarQ[] | null>(null);
  const [i, setI] = useState(0);
  const [picked, setPicked] = useState<string | null>(null);
  const [right, setRight] = useState(0);
  const [, start] = useTransition();

  const begin = () => {
    const seed = Date.now() % 1000000;
    const list = Array.from({ length: N }, (_, k) => earQuestion(drill, level, seed + k * 7919));
    setQs(list);
    setI(0);
    setPicked(null);
    setRight(0);
    playSteps(list[0].steps, list[0].drill === "mode" ? 0.32 : 0.75);
  };
  const gap = (q: EarQ) => (q.drill === "mode" ? 0.32 : q.drill === "cadence" ? 0.9 : 0.75);
  const choose = (o: string) => {
    if (!qs || picked) return;
    setPicked(o);
    if (o === qs[i].answer) (setRight((r) => r + 1), pluck());
  };
  const next = () => {
    if (!qs) return;
    if (i + 1 >= qs.length) {
      const score = right;
      start(async () => void (await saveEar(drill, level, score, qs.length)));
      setI(qs.length);
      return;
    }
    setI(i + 1);
    setPicked(null);
    playSteps(qs[i + 1].steps, gap(qs[i + 1]));
  };

  const best = (d: Drill, l: number) => {
    const rows = recent.filter((r) => r.drill === d && r.level === l);
    return rows.length ? Math.max(...rows.map((r) => Math.round((r.right / r.total) * 100))) : null;
  };

  if (qs && i < qs.length) {
    const q = qs[i];
    return (
      <div className="space-y-4">
        <div className="flex items-center justify-between text-[12px] text-bone/50">
          <span>
            {DRILLS.find((d) => d.id === drill)!.name} · level {level} · {i + 1}/{qs.length}
          </span>
          <button className="hover:text-bone" onClick={() => setQs(null)}>
            stop
          </button>
        </div>
        <button onClick={() => playSteps(q.steps, gap(q))} className="mx-auto grid size-28 place-items-center rounded-full border-2 border-amber/70 bg-amber/10 text-sm font-semibold transition active:scale-95">
          ▶ play again
        </button>
        <div className="grid grid-cols-2 gap-2">
          {q.options.map((o) => {
            const state = !picked ? "" : o === q.answer ? "border-amber bg-amber/15" : o === picked ? "border-[#a2412f] bg-[#a2412f]/15" : "opacity-50";
            return (
              <button key={o} onClick={() => choose(o)} className={`rounded-xl border border-brass/20 px-3 py-3 text-sm transition hover:border-brass/50 ${state}`}>
                {o}
              </button>
            );
          })}
        </div>
        {picked && (
          <div className="flex justify-end">
            <button className="c-btn" onClick={next}>
              {i + 1 < qs.length ? "next" : "finish"}
            </button>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {qs && (
        <div className="rounded-xl border border-amber/30 bg-amber/5 p-4 text-center">
          <p className="c-title text-4xl italic">
            {right}
            <span className="text-bone/40">/{qs.length}</span>
          </p>
          <p className="text-[13px] text-bone/60">{right >= 9 ? "Your ear's ready for the next level." : right >= 7 ? "Solid. Another round makes it automatic." : "Ears learn by repetition — go again tomorrow."}</p>
        </div>
      )}
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {DRILLS.map((d) => (
          <button key={d.id} onClick={() => setDrill(d.id)} className={`rounded-xl border p-3 text-left transition ${drill === d.id ? "border-amber/70 bg-amber/10" : "border-brass/15 hover:border-brass/40"}`}>
            <p className="font-semibold text-bone">{d.name}</p>
            <p className="mt-0.5 text-[12px] text-bone/55">{d.hint}</p>
          </button>
        ))}
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <span className="c-label mr-1">level</span>
        {([1, 2, 3] as const).map((l) => {
          const b = best(drill, l);
          return (
            <button key={l} onClick={() => setLevel(l)} className={level === l ? "c-btn !px-3 !py-1" : "c-ghost !px-3 !py-1"}>
              {l}
              {b != null && <span className="ml-1 text-[11px] opacity-70">{b}%</span>}
            </button>
          );
        })}
        <button className="c-btn ml-auto" onClick={begin}>
          ten questions ▶
        </button>
      </div>
    </div>
  );
}
