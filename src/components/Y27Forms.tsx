"use client";

import { useRouter } from "next/navigation";
import { useOptimistic, useState, useTransition } from "react";
import {
  addGoal,
  addMilestone,
  addQuest,
  addReadyQuest,
  setSide,
  deleteGoal,
  deleteMilestone,
  loadMyList,
  saveReview,
  setCount,
  setGoalStatus,
  setTier,
  loadBjjPlan,
  toggleMilestone,
  updateGoal,
  type GoalInput,
} from "@/app/2027/actions";
import { AREAS, REVIEW_QUESTIONS, SOURCES, TIERS, type Goal, type Milestone, type ReviewAnswers, type Tier } from "@/lib/y27";

type R = { ok: true } | { ok: false; error: string };

function useAction() {
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  function run(fn: () => Promise<R>, okText = "Saved", after?: () => void) {
    start(async () => {
      const r = await fn();
      setMsg(r.ok ? { ok: true, text: okText } : { ok: false, text: r.error });
      if (r.ok) {
        after?.();
        try {
          navigator.vibrate?.(12);
        } catch {}
      }
    });
  }
  const note = msg && <p className={`font-mono text-xs ${msg.ok ? "text-gilt" : "text-dawn"}`}>{msg.text}</p>;
  return { pending, run, note };
}

const chip = (on: boolean) =>
  `rounded-full border px-3 py-1.5 font-mono text-xs transition active:scale-95 ${on ? "border-gilt bg-gilt text-abyss" : "border-gilt/15 text-ivory/70 hover:border-gilt/40"}`;

// ------------------------------------------------------------------ goals

type Measure = "milestones" | "counter" | "room";
const blank: GoalInput = { title: "", area: "body", due: "", why: "", avoid: "", source: "", target: "", unit: "" };

/** Add or edit a goal: a name, an area, a date, why it matters, and what moves it. */
export function GoalForm({ goal, jars, onDone }: { goal?: Goal; jars: { id: string; name: string }[]; onDone?: () => void }) {
  const router = useRouter();
  const [f, setF] = useState<GoalInput>(
    goal
      ? { title: goal.title, area: goal.area, due: goal.due ?? "", why: goal.why ?? "", avoid: goal.avoid ?? "", source: goal.source ?? "", target: goal.target?.toString() ?? "", unit: goal.unit ?? "" }
      : blank,
  );
  const [measure, setMeasure] = useState<Measure>(goal?.source ? "room" : goal?.target ? "counter" : "milestones");
  const { pending, run, note } = useAction();
  const set = (k: keyof GoalInput) => (e: { target: { value: string } }) => setF({ ...f, [k]: e.target.value });

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const input = { ...f, source: measure === "room" ? f.source : "", target: measure === "counter" ? f.target : "", unit: measure === "counter" ? f.unit : "" };
    run(() => (goal ? updateGoal(goal.id, input) : addGoal(input)), goal ? "Saved" : "Added to the sky", () => {
      if (!goal) setF(blank);
      onDone?.();
      router.refresh();
    });
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      <input className="y-input y-title text-2xl" placeholder="Learn to swim" value={f.title} onChange={set("title")} maxLength={120} required />
      <div className="flex flex-wrap gap-1.5">
        {AREAS.map((a) => (
          <button type="button" key={a.id} onClick={() => setF({ ...f, area: a.id })} className={chip(f.area === a.id)}>
            <span className="mr-1.5 inline-block h-1.5 w-1.5 rounded-full align-middle" style={{ background: a.hue }} />
            {a.label}
          </button>
        ))}
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="space-y-1">
          <span className="y-label">by</span>
          <input type="date" className="y-input font-mono text-sm" value={f.due} onChange={set("due")} min="2026-12-01" max="2028-12-31" />
        </label>
        <label className="space-y-1">
          <span className="y-label">moves by</span>
          <select className="y-input font-mono text-sm" value={measure} onChange={(e) => setMeasure(e.target.value as Measure)}>
            <option value="milestones">milestones I tick</option>
            <option value="counter">a counter (e.g. 52 people)</option>
            <option value="room">another room tracks it</option>
          </select>
        </label>
      </div>
      {measure === "counter" && (
        <div className="grid grid-cols-2 gap-3">
          <input className="y-input font-mono text-sm" inputMode="decimal" placeholder="target, e.g. 52" value={f.target} onChange={set("target")} />
          <input className="y-input font-mono text-sm" placeholder="unit, e.g. people" value={f.unit} onChange={set("unit")} maxLength={24} />
        </div>
      )}
      {measure === "room" && (
        <select className="y-input font-mono text-sm" value={f.source} onChange={set("source")} required>
          <option value="">pick what tracks it…</option>
          {SOURCES.map((s) => (
            <option key={s.id} value={s.id}>
              {s.label}
            </option>
          ))}
          {jars.map((j) => (
            <option key={j.id} value={`money.jar:${j.id}`}>
              money · {j.name} jar
            </option>
          ))}
        </select>
      )}
      <textarea className="y-input min-h-20 text-sm" placeholder="Why it matters (optional, but it's what you'll reread on a bad week)" value={f.why} onChange={set("why")} maxLength={600} />
      <textarea
        className="y-input min-h-20 text-sm"
        placeholder="If I don't… what does 1 Jan 2028 look like if I let this one slide all year? (Part 2b of the doc)"
        value={f.avoid}
        onChange={set("avoid")}
        maxLength={600}
      />
      <div className="flex items-center gap-3">
        <button className="y-btn" disabled={pending}>
          {goal ? "save" : "add the goal"}
        </button>
        {note}
      </div>
    </form>
  );
}

/** The add-a-goal drawer at the bottom of the year page. */
export function AddGoal({ jars }: { jars: { id: string; name: string }[] }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="y-card p-5">
      {open ? (
        <>
          <div className="mb-4 flex items-center justify-between">
            <span className="y-label">a new star</span>
            <button className="y-ghost" onClick={() => setOpen(false)}>
              close
            </button>
          </div>
          <GoalForm jars={jars} onDone={() => setOpen(false)} />
        </>
      ) : (
        <button onClick={() => setOpen(true)} className="flex w-full items-center justify-between text-left">
          <span className="y-title text-2xl text-ivory">add a goal</span>
          <span className="font-mono text-xs text-haze">+</span>
        </button>
      )}
    </div>
  );
}

/** Empty room: load the 22 Dec list in one tap. */
export function LoadMyList() {
  const { pending, run, note } = useAction();
  const router = useRouter();
  return (
    <div className="flex flex-wrap items-center gap-3">
      <button className="y-btn" disabled={pending} onClick={() => run(loadMyList, "Your list is in the sky", () => router.refresh())}>
        {pending ? "placing the stars…" : "load my 22 Dec list"}
      </button>
      {note}
    </div>
  );
}

/** +1 / −1 on a counter goal. Optimistic. */
export function Counter({ id, value, target, unit }: { id: string; value: number; target: number; unit: string | null }) {
  const [v, setV] = useOptimistic(value);
  const [, start] = useTransition();
  const bump = (d: number) =>
    start(async () => {
      const next = Math.max(0, v + d);
      setV(next);
      await setCount(id, next);
    });
  return (
    <div className="flex items-center gap-2">
      <button className="y-ghost h-8 w-8 !p-0" onClick={() => bump(-1)} aria-label="one less">
        −
      </button>
      <span className="min-w-24 text-center font-mono text-sm tabular-nums text-ivory">
        {v} / {target} {unit ?? ""}
      </span>
      <button className="y-btn h-8 w-8 !p-0" onClick={() => bump(1)} aria-label="one more">
        +
      </button>
    </div>
  );
}

// ------------------------------------------------------------------ milestones

/** Tick, add and remove the stops on the way. Ticks are optimistic. */
export function Milestones({ goalId, ms, today }: { goalId: string; ms: Milestone[]; today: string }) {
  const [list, toggle] = useOptimistic(ms, (cur: Milestone[], id: string) => cur.map((m) => (m.id === id ? { ...m, done_on: m.done_on ? null : today } : m)));
  const [, start] = useTransition();
  const [t, setT] = useState("");
  const [due, setDue] = useState("");
  const [armed, setArmed] = useState<string | null>(null);
  const { pending, run, note } = useAction();
  const router = useRouter();

  return (
    <div className="space-y-3">
      <ul className="space-y-1">
        {list.map((m) => (
          <li key={m.id} className="group flex items-center gap-3 rounded-xl px-2 py-2 transition hover:bg-ivory/[0.03]">
            <button
              aria-label={m.done_on ? "not done" : "done"}
              onClick={() =>
                start(async () => {
                  toggle(m.id);
                  await toggleMilestone(m.id, !m.done_on);
                })
              }
              className={`grid h-5 w-5 shrink-0 place-items-center rounded-full border transition ${m.done_on ? "border-gilt bg-gilt text-abyss" : "border-haze/40 hover:border-gilt"}`}
            >
              {m.done_on && (
                <svg viewBox="0 0 12 12" className="h-3 w-3" aria-hidden>
                  <path d="M2.5 6.2l2.3 2.3 4.7-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
                </svg>
              )}
            </button>
            <span className={`flex-1 text-sm ${m.done_on ? "text-haze line-through decoration-gilt/40" : "text-ivory"}`}>{m.title}</span>
            <span className={`font-mono text-[11px] ${!m.done_on && m.due && m.due < today ? "text-dawn" : "text-haze"}`}>{m.done_on ? `done ${short(m.done_on)}` : m.due ? short(m.due) : ""}</span>
            <button
              className={`font-mono text-[11px] transition ${armed === m.id ? "text-dawn" : "text-haze/40 opacity-0 group-hover:opacity-100 focus:opacity-100"}`}
              onClick={() => (armed === m.id ? run(() => deleteMilestone(m.id), "Removed", () => router.refresh()) : setArmed(m.id))}
              aria-label="remove"
            >
              {armed === m.id ? "remove?" : "✕"}
            </button>
          </li>
        ))}
        {!list.length && <li className="px-2 font-mono text-xs text-haze">No milestones yet. Break it into 2 to 4 stops.</li>}
      </ul>
      <form
        className="flex flex-wrap gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          run(() => addMilestone(goalId, t, due), "Added", () => {
            setT("");
            setDue("");
            router.refresh();
          });
        }}
      >
        <input className="y-input flex-1 text-sm" placeholder="next stop, e.g. book swimming lessons" value={t} onChange={(e) => setT(e.target.value)} maxLength={120} required />
        <input type="date" className="y-input w-auto font-mono text-sm" value={due} onChange={(e) => setDue(e.target.value)} />
        <button className="y-ghost" disabled={pending}>
          add
        </button>
      </form>
      {note}
    </div>
  );
}

const short = (d: string) => new Date(`${d}T12:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "UTC" }).toLowerCase();

// ------------------------------------------------------------------ status

/** Mark done, let go, bring back, or delete (tap twice). */
/** Priority: first · steady · when there's room (the guess shows until he picks). */
/** One tap: the jiu-jitsu year — 78 classes to count and the skill checklist as milestones. */
export function LoadBjj({ label = "load the jiu-jitsu year" }: { label?: string }) {
  const { pending, run, note } = useAction();
  return (
    <div className="flex flex-wrap items-center gap-3">
      <button type="button" className="y-ghost" disabled={pending} onClick={() => run(() => loadBjjPlan(), "Jiu-jitsu year loaded")}>
        {label}
      </button>
      {note}
    </div>
  );
}

export function TierPicker({ id, tier, picked }: { id: string; tier: Tier; picked: boolean }) {
  const { pending, run, note } = useAction();
  return (
    <div className="flex flex-wrap items-center gap-2">
      {TIERS.map((t) => (
        <button
          key={t.id}
          type="button"
          disabled={pending}
          onClick={() => run(() => setTier(id, t.id), `Priority: ${t.label}`)}
          className={tier === t.id ? "y-btn" : "y-ghost"}
          title={t.line}
        >
          {t.label}
        </button>
      ))}
      {!picked && <span className="font-mono text-[11px] text-haze">a guess — tap to keep or change it</span>}
      {note}
    </div>
  );
}

export function GoalStatus({ id, status }: { id: string; status: Goal["status"] }) {
  const { pending, run, note } = useAction();
  const router = useRouter();
  const [armed, setArmed] = useState(false);
  return (
    <div className="flex flex-wrap items-center gap-2">
      {status !== "done" && (
        <button className="y-btn" disabled={pending} onClick={() => run(() => setGoalStatus(id, "done"), "Done. A star lit for good.")}>
          mark it done
        </button>
      )}
      {status !== "active" && (
        <button className="y-ghost" disabled={pending} onClick={() => run(() => setGoalStatus(id, "active"), "Back in the sky")}>
          bring it back
        </button>
      )}
      {status === "active" && (
        <button className="y-ghost" disabled={pending} onClick={() => run(() => setGoalStatus(id, "dropped"), "Let go. No shame in it.")}>
          let it go
        </button>
      )}
      <button
        className={`y-ghost ${armed ? "!border-dawn !text-dawn" : ""}`}
        disabled={pending}
        onClick={() => (armed ? run(() => deleteGoal(id), "Deleted", () => router.push("/2027")) : setArmed(true))}
      >
        {armed ? "delete for good?" : "delete"}
      </button>
      {note}
    </div>
  );
}

// ------------------------------------------------------------------ review

/** The Saturday review: four questions, and on the quarter Saturdays a 1–10 for each goal. */
export function ReviewForm({ answers, goals, scores, quarter }: { answers: ReviewAnswers; goals: { id: string; title: string }[]; scores: Record<string, number>; quarter: boolean }) {
  const [a, setA] = useState<ReviewAnswers>(answers);
  const [s, setS] = useState<Record<string, number>>(scores);
  const [showScores, setShowScores] = useState(quarter);
  const { pending, run, note } = useAction();
  return (
    <form
      className="space-y-5"
      onSubmit={(e) => {
        e.preventDefault();
        run(() => saveReview(a, s), "Saved. See you next Saturday.");
      }}
    >
      {REVIEW_QUESTIONS.map(({ key, q }) => (
        <label key={key} className="block space-y-2">
          <span className="y-title block text-xl text-ivory">{q}</span>
          <textarea className="y-input min-h-20 text-sm" value={a[key]} onChange={(e) => setA({ ...a, [key]: e.target.value })} maxLength={2000} />
        </label>
      ))}
      <div className="space-y-3">
        <button type="button" className="y-label" onClick={() => setShowScores(!showScores)}>
          {showScores ? "▾" : "▸"} score each goal 1–10 {quarter ? "· quarter review" : "· optional this week"}
        </button>
        {showScores && (
          <ul className="space-y-2">
            {goals.map((g) => (
              <li key={g.id} className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-sm text-ivory">{g.title}</span>
                <span className="flex gap-1">
                  {[...Array(10)].map((_, i) => (
                    <button
                      type="button"
                      key={i}
                      onClick={() => setS({ ...s, [g.id]: i + 1 })}
                      className={`h-6 w-6 rounded-full font-mono text-[10px] transition ${s[g.id] === i + 1 ? "bg-gilt text-abyss" : (s[g.id] ?? 0) > i ? "bg-gilt/25 text-ivory" : "bg-ivory/[0.05] text-haze hover:bg-ivory/10"}`}
                    >
                      {i + 1}
                    </button>
                  ))}
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>
      <div className="flex items-center gap-3">
        <button className="y-btn" disabled={pending}>
          save this week
        </button>
        {note}
      </div>
    </form>
  );
}

// ------------------------------------------------------------------ side quests (2 Jan 2027)

/** A quest's next few steps, ticked right on the year page (optimistic). */
export function QuestSteps({ ms, today, show = 3 }: { ms: Milestone[]; today: string; show?: number }) {
  const [list, toggle] = useOptimistic(ms, (cur: Milestone[], id: string) => cur.map((m) => (m.id === id ? { ...m, done_on: m.done_on ? null : today } : m)));
  const [, start] = useTransition();
  // the open steps in order, plus the one just ticked so it doesn't vanish under his thumb
  const open = list.filter((m) => !m.done_on || m.done_on === today).slice(0, show);
  if (!list.length) return null;
  return (
    <ul className="mt-4 space-y-0.5">
      {open.map((m) => (
        <li key={m.id}>
          <button
            type="button"
            onClick={() =>
              start(async () => {
                toggle(m.id);
                await toggleMilestone(m.id, !m.done_on);
              })
            }
            className="group flex w-full items-start gap-2.5 py-1 text-left"
          >
            <span className={`mt-[3px] grid h-3.5 w-3.5 shrink-0 place-items-center rotate-45 border transition ${m.done_on ? "border-gilt bg-gilt" : "border-haze/50 group-hover:border-gilt"}`} />
            <span className={`text-[13.5px] leading-snug ${m.done_on ? "text-haze line-through decoration-gilt/40" : "text-ivory/85"}`}>{m.title}</span>
          </button>
        </li>
      ))}
      {!open.length && <li className="font-mono text-[11px] text-haze">every step ticked — mark it done on its page</li>}
    </ul>
  );
}

/** A new side quest: a name, an area, an optional by-when. */
export function AddQuest() {
  const [t, setT] = useState("");
  const [a, setA] = useState<string>("inner");
  const [due, setDue] = useState("");
  const { pending, run, note } = useAction();
  const router = useRouter();
  return (
    <form
      className="space-y-3"
      onSubmit={(e) => {
        e.preventDefault();
        run(() => addQuest(t, a, due), "A new side quest", () => {
          setT("");
          setDue("");
          router.refresh();
        });
      }}
    >
      <div className="flex flex-wrap gap-2">
        <input className="y-input min-w-0 flex-1 text-sm" placeholder="a side quest, e.g. learn to make a proper V60" value={t} onChange={(e) => setT(e.target.value)} maxLength={120} required />
        <input type="date" className="y-input w-auto font-mono text-sm" value={due} onChange={(e) => setDue(e.target.value)} aria-label="by (optional)" />
        <button className="y-btn" disabled={pending}>
          add
        </button>
      </div>
      <div className="flex flex-wrap gap-1.5">
        {AREAS.map((x) => (
          <button key={x.id} type="button" className={chip(a === x.id)} onClick={() => setA(x.id)}>
            {x.label}
          </button>
        ))}
      </div>
      {note}
    </form>
  );
}

/** One tap: a ready-made quest with its steps. */
export function ReadyQuest({ id }: { id: string }) {
  const { pending, run, note } = useAction();
  const router = useRouter();
  return (
    <span className="flex shrink-0 items-center gap-2">
      {note}
      <button type="button" className="y-ghost whitespace-nowrap" disabled={pending} onClick={() => run(() => addReadyQuest(id), "Added", () => router.refresh())}>
        {pending ? "adding…" : "+ add"}
      </button>
    </span>
  );
}

/** Move a goal between the main sky and the side quests. */
export function SideToggle({ id, side }: { id: string; side: boolean }) {
  const { pending, run, note } = useAction();
  const router = useRouter();
  return (
    <div className="flex flex-wrap items-center gap-3">
      <button type="button" className="y-ghost" disabled={pending} onClick={() => run(() => setSide(id, !side), side ? "Now a main goal" : "Now a side quest", () => router.refresh())}>
        {side ? "make it a main goal" : "make it a side quest"}
      </button>
      {note}
    </div>
  );
}
