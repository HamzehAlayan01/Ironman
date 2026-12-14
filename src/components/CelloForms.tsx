"use client";

import { useState, useTransition } from "react";
import { pluck } from "@/lib/cello/pluck";
import { addCompare, addMyCard, addStamp, deleteCompare, deleteMyCard, deleteStamp, markHeard, saveNote } from "@/app/cello/actions";

type Res = { ok: true } | { ok: false; error: string };

export function useAct() {
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const run = (fn: () => Promise<Res>, okText?: string, after?: () => void) =>
    start(async () => {
      const r = await fn();
      setMsg(r.ok ? (okText ? { ok: true, text: okText } : null) : { ok: false, text: r.error });
      if (r.ok) after?.();
    });
  const note = msg && <p className={`text-[12px] ${msg.ok ? "text-amber" : "text-[#e07b6a]"}`}>{msg.text}</p>;
  return { pending, run, note };
}

export function MarkHeard({ id, heard, label }: { id: string; heard: boolean; label?: string }) {
  const { pending, run, note } = useAct();
  return (
    <span className="inline-flex flex-col items-start gap-1">
      <button className="c-ghost" disabled={pending} onClick={() => run(() => markHeard(id, !heard))}>
        {heard ? label ?? "heard ✓ — undo" : "✓ I've heard it"}
      </button>
      {note}
    </span>
  );
}

/** Three takeaways right after the lecture — then any of them can become a card. */
export function NoteBox({ id, note: initial }: { id: string; note: string | null }) {
  const [v, setV] = useState(initial ?? "");
  const { pending, run, note } = useAct();
  return (
    <div className="space-y-2">
      <textarea
        className="c-input min-h-28"
        value={v}
        onChange={(e) => setV(e.target.value)}
        placeholder={"Three things, as if telling a friend:\n1. …\n2. …\n3. …"}
      />
      <div className="flex items-center gap-3">
        <button className="c-ghost" disabled={pending || v === (initial ?? "")} onClick={() => run(() => saveNote(id, v), "saved")}>
          save takeaways
        </button>
        {note}
      </div>
    </div>
  );
}

export function MyCardForm({ lectureId }: { lectureId: string | null }) {
  const [front, setFront] = useState("");
  const [back, setBack] = useState("");
  const { pending, run, note } = useAct();
  return (
    <form
      className="space-y-2"
      onSubmit={(e) => {
        e.preventDefault();
        run(() => addMyCard(lectureId, front, back), "card added", () => (setFront(""), setBack("")));
      }}
    >
      <input className="c-input" value={front} onChange={(e) => setFront(e.target.value)} placeholder="Question (front)" maxLength={300} />
      <textarea className="c-input min-h-16" value={back} onChange={(e) => setBack(e.target.value)} placeholder="Answer (back)" maxLength={800} />
      <div className="flex items-center gap-3">
        <button className="c-ghost" disabled={pending || !front.trim() || !back.trim()}>
          + my card
        </button>
        {note}
      </div>
    </form>
  );
}

export function DeleteButton({ kind, id }: { kind: "card" | "stamp" | "compare"; id: string }) {
  const [armed, setArmed] = useState(false);
  const { pending, run } = useAct();
  const fn = kind === "card" ? deleteMyCard : kind === "stamp" ? deleteStamp : deleteCompare;
  return (
    <button
      type="button"
      disabled={pending}
      onClick={() => (armed ? run(() => fn(id)) : setArmed(true))}
      className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] transition ${armed ? "bg-[#a2412f] text-bone" : "text-bone/40 hover:text-bone"}`}
    >
      {armed ? "delete?" : "✕"}
    </button>
  );
}

type PieceOpt = { id: string; title: string; by: string };

/** Stamp the passport: a piece heard in full. Pick from the path's pieces or write any other. */
export function StampForm({ pieces, preset }: { pieces: PieceOpt[]; preset?: string }) {
  const [pid, setPid] = useState(preset ?? "");
  const [title, setTitle] = useState("");
  const [by, setBy] = useState("");
  const [rec, setRec] = useState("");
  const [line, setLine] = useState("");
  const [stars, setStars] = useState(0);
  const { pending, run, note } = useAct();
  const other = pid === "__other";
  return (
    <form
      className="space-y-2"
      onSubmit={(e) => {
        e.preventDefault();
        run(
          () => addStamp({ piece_id: other ? null : pid, title, by, recording: rec, note: line, stars: stars || undefined }),
          "stamped",
          // a whole piece heard: strum all four
          () => (pluck("all"), setPid(""), setTitle(""), setBy(""), setRec(""), setLine(""), setStars(0)),
        );
      }}
    >
      <select className="c-input" value={pid} onChange={(e) => setPid(e.target.value)}>
        <option value="">Which piece, heard in full?</option>
        {pieces.map((p) => (
          <option key={p.id} value={p.id}>
            {p.by.split(" ").slice(-1)[0]} — {p.title}
          </option>
        ))}
        <option value="__other">Something else…</option>
      </select>
      {other && (
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          <input className="c-input" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Title" />
          <input className="c-input" value={by} onChange={(e) => setBy(e.target.value)} placeholder="Composer" />
        </div>
      )}
      <input className="c-input" value={rec} onChange={(e) => setRec(e.target.value)} placeholder="Recording (performer, conductor) — optional" />
      <input className="c-input" value={line} onChange={(e) => setLine(e.target.value)} placeholder="One line: what stayed with you" maxLength={400} />
      <div className="flex flex-wrap items-center gap-3">
        <span className="flex gap-1" aria-label="Stars">
          {[1, 2, 3, 4, 5].map((s) => (
            <button key={s} type="button" onClick={() => setStars(s === stars ? 0 : s)} className={`text-lg leading-none ${s <= stars ? "text-amber" : "text-bone/25"}`}>
              ★
            </button>
          ))}
        </span>
        <button className="c-btn" disabled={pending || !pid || (other && !title.trim())}>
          stamp it
        </button>
        {note}
      </div>
    </form>
  );
}

export function CompareForm({ pieces }: { pieces: PieceOpt[] }) {
  const [f, setF] = useState({ piece: "", a: "", b: "", c: "", pick: "", why: "" });
  const { pending, run, note } = useAct();
  const set = (k: keyof typeof f) => (e: { target: { value: string } }) => setF({ ...f, [k]: e.target.value });
  const options = [f.a, f.b, f.c].filter((x) => x.trim());
  return (
    <form
      className="space-y-2"
      onSubmit={(e) => {
        e.preventDefault();
        run(() => addCompare(f), "saved", () => setF({ piece: "", a: "", b: "", c: "", pick: "", why: "" }));
      }}
    >
      <input className="c-input" list="cello-pieces" value={f.piece} onChange={set("piece")} placeholder="Piece (e.g. Bach Cello Suite No. 1)" />
      <datalist id="cello-pieces">
        {pieces.map((p) => (
          <option key={p.id} value={`${p.by.split(" ").slice(-1)[0]} — ${p.title}`} />
        ))}
      </datalist>
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
        <input className="c-input" value={f.a} onChange={set("a")} placeholder="Recording A (e.g. Casals)" />
        <input className="c-input" value={f.b} onChange={set("b")} placeholder="Recording B (e.g. Yo-Yo Ma)" />
        <input className="c-input" value={f.c} onChange={set("c")} placeholder="C (optional)" />
      </div>
      {options.length >= 2 && (
        <div className="flex flex-wrap gap-2">
          <span className="c-label self-center">your pick</span>
          {options.map((o) => (
            <button key={o} type="button" onClick={() => setF({ ...f, pick: o })} className={f.pick === o ? "c-btn" : "c-ghost"}>
              {o}
            </button>
          ))}
        </div>
      )}
      <textarea className="c-input min-h-16" value={f.why} onChange={set("why")} placeholder="Why? Tempo, tone, phrasing, what moved you…" />
      <div className="flex items-center gap-3">
        <button className="c-btn" disabled={pending || !f.piece.trim() || !f.a.trim() || !f.b.trim()}>
          save comparison
        </button>
        {note}
      </div>
    </form>
  );
}
