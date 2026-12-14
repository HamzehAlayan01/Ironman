"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { gradeCard, refreshCello, saveQuiz } from "@/app/cello/actions";
import type { CardRef, Q } from "@/lib/cello/types";

const KIND: Record<CardRef["kind"], string> = { lecture: "lecture", term: "glossary", composer: "composer", story: "story", mine: "yours" };

/** One question at a time; the 'why' after each answer; the score saved at the end (best kept). */
export function Quiz({ lectureId, questions, best, total }: { lectureId: string; questions: Q[]; best: number | null; total: number | null }) {
  const [i, setI] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [right, setRight] = useState(0);
  const [done, setDone] = useState(false);
  const [order, setOrder] = useState(questions);
  const [, start] = useTransition();
  const q = order[i];

  const choose = (k: number) => {
    if (picked != null) return;
    setPicked(k);
    if (k === q.a) setRight((r) => r + 1);
  };
  const next = () => {
    if (i + 1 < order.length) {
      setI(i + 1);
      setPicked(null);
      return;
    }
    setDone(true);
    const score = right;
    start(async () => void (await saveQuiz(lectureId, score, order.length)));
  };
  const again = () => {
    // new order of questions and options
    const shuffled = [...questions].sort(() => Math.random() - 0.5).map((qq) => {
      const idx = qq.o.map((_, k) => k).sort(() => Math.random() - 0.5);
      return { ...qq, o: idx.map((k) => qq.o[k]), a: idx.indexOf(qq.a) };
    });
    setOrder(shuffled);
    setI(0);
    setPicked(null);
    setRight(0);
    setDone(false);
  };

  if (done)
    return (
      <div className="space-y-3 text-center">
        <p className="c-title text-5xl italic text-bone">
          {right}
          <span className="text-bone/40">/{order.length}</span>
        </p>
        <p className="text-sm text-bone/70">{right === order.length ? "Every one. It's in there." : right >= order.length - 1 ? "Nearly all — the cards will catch the rest." : "The cards will bring these back until they stick."}</p>
        <button className="c-ghost" onClick={again}>
          again
        </button>
      </div>
    );

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between text-[12px] text-bone/50">
        <span>
          question {i + 1} of {order.length}
        </span>
        {best != null && (
          <span>
            best {best}/{total}
          </span>
        )}
      </div>
      <p className="c-title text-2xl text-bone">{q.q}</p>
      <div className="grid gap-2">
        {q.o.map((o, k) => {
          const state = picked == null ? "" : k === q.a ? "border-amber bg-amber/15 text-bone" : k === picked ? "border-[#a2412f] bg-[#a2412f]/15 text-bone/80" : "opacity-50";
          return (
            <button key={k} onClick={() => choose(k)} className={`rounded-xl border border-brass/20 px-4 py-3 text-left text-sm transition hover:border-brass/50 ${state}`}>
              {o}
            </button>
          );
        })}
      </div>
      {picked != null && (
        <div className="flex items-start justify-between gap-3">
          <p className="text-sm text-bone/75">
            <span className="font-semibold text-amber">{picked === q.a ? "Yes. " : "Not quite. "}</span>
            {q.why}
          </p>
          <button className="c-btn shrink-0" onClick={next}>
            {i + 1 < order.length ? "next" : "finish"}
          </button>
        </div>
      )}
    </div>
  );
}

/** A review session: tap to flip, grade, next. Schedules save per card; the page refreshes once at the end. */
export function Review({ queue, sources }: { queue: CardRef[]; sources: Record<string, string> }) {
  const [i, setI] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [counts, setCounts] = useState({ again: 0, ok: 0 });
  const [, start] = useTransition();
  const card = queue[i];

  if (!queue.length)
    return (
      <div className="py-6 text-center">
        <p className="c-title text-3xl italic text-bone">Nothing due.</p>
        <p className="mt-2 text-sm text-bone/60">Hear the next lecture and its cards join the deck.</p>
        <Link href="/cello" className="c-ghost mt-4 inline-block">
          back to the path
        </Link>
      </div>
    );

  if (!card)
    return (
      <div className="py-6 text-center">
        <p className="c-title text-4xl italic text-bone">Done for today.</p>
        <p className="mt-2 text-sm text-bone/60">
          {counts.ok} remembered · {counts.again} coming back soon
        </p>
      </div>
    );

  const grade = (g: 0 | 1 | 2 | 3) => {
    start(async () => void (await gradeCard(card.id, g)));
    setCounts((c) => (g === 0 ? { ...c, again: c.again + 1 } : { ...c, ok: c.ok + 1 }));
    setFlipped(false);
    const last = i + 1 >= queue.length;
    setTimeout(() => setI(i + 1), 120);
    if (last) start(async () => void (await refreshCello()));
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between text-[12px] text-bone/50">
        <span>
          {i + 1} / {queue.length}
        </span>
        <span>
          {KIND[card.kind]}
          {card.from && sources[card.from] ? ` · ${sources[card.from]}` : ""}
        </span>
      </div>
      <div className="h-1 overflow-hidden rounded-full c-track">
        <div className="h-full c-fill transition-all" style={{ width: `${(i / queue.length) * 100}%` }} />
      </div>
      <button type="button" onClick={() => setFlipped(!flipped)} className="c-flip block w-full text-left" aria-label="Flip card">
        <div className={`c-flip-inner relative min-h-56 ${flipped ? "is-flipped" : ""}`}>
          <div className="c-face c-card absolute inset-0 flex flex-col justify-center p-6">
            <p className="c-title text-3xl leading-tight text-bone">{card.front}</p>
            <p className="mt-4 text-[12px] text-bone/40">tap to see the answer</p>
          </div>
          <div className="c-face c-back c-card absolute inset-0 flex flex-col justify-center overflow-y-auto p-6">
            <p className="text-[12px] text-bone/45">{card.front}</p>
            <p className="mt-2 text-lg leading-relaxed text-bone">{card.back}</p>
          </div>
        </div>
      </button>
      {flipped ? (
        <div className="grid grid-cols-4 gap-2">
          {(
            [
              [0, "again", "border-[#a2412f]/60"],
              [1, "hard", "border-brass/30"],
              [2, "good", "border-amber/60"],
              [3, "easy", "border-brass/30"],
            ] as const
          ).map(([g, l, b]) => (
            <button key={g} onClick={() => grade(g)} className={`rounded-xl border ${b} bg-black/20 py-3 text-sm font-semibold text-bone transition hover:bg-white/5`}>
              {l}
            </button>
          ))}
        </div>
      ) : (
        <button className="c-btn w-full" onClick={() => setFlipped(true)}>
          show answer
        </button>
      )}
    </div>
  );
}
