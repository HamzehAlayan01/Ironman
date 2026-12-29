"use client";

import { useState, useTransition } from "react";
import { addPlanned, fairBought, finishPlanned, loadMy2027, movePlanned, removePlanned, setTreat, startPlanned } from "@/app/read/actions";
import { MONTHS, type ItemState, type PlanSlot } from "@/lib/readPlan";
import { rBtn, rInput } from "./ReadForms";

type R = { ok: true } | { ok: false; error: string };
const ghost = "rounded-lg border border-lilac/15 px-2.5 py-1.5 font-mono text-[11px] text-snow/75 transition hover:border-lilac/40 hover:text-snow disabled:opacity-50";

function useRun() {
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const run = (fn: () => Promise<R>, okText: string, after?: () => void, onFail?: () => void) =>
    start(async () => {
      const r = await fn();
      setMsg(r.ok ? { ok: true, text: okText } : { ok: false, text: r.error });
      if (!r.ok) onFail?.();
      if (r.ok) {
        after?.();
        try {
          navigator.vibrate?.(12);
        } catch {}
      }
    });
  const note = msg && <p className={`font-mono text-[11px] ${msg.ok ? "text-gild" : "text-lilac"}`}>{msg.text}</p>;
  return { pending, run, note };
}

export function LoadMyList() {
  const { pending, run, note } = useRun();
  return (
    <div className="space-y-2">
      <button className={rBtn} disabled={pending} onClick={() => run(loadMy2027, "36 books on the list. The first lamp is waiting.")}>
        {pending ? "loading…" : "load my 29 Dec list"}
      </button>
      {note}
    </div>
  );
}

/** Start / finished / move / remove for one book on the list. */
export function PlanItemActions({ id, state: server, month, slot }: { id: string; state: ItemState; month: number; slot: PlanSlot }) {
  const { pending, run, note } = useRun();
  const [open, setOpen] = useState(false);
  // optimistic: the tap shows at once; the server catches up (and wins if it disagrees)
  const [local, setLocal] = useState<ItemState | null>(null);
  const state = local ?? server;
  return (
    <div className="space-y-1.5">
      <div className="flex flex-wrap items-center gap-1.5">
        {(state === "none" || state === "waiting" || state === "dropped") && (
          <button className={ghost} disabled={pending} onClick={() => (setLocal("reading"), run(() => startPlanned(id), "On the desk", undefined, () => setLocal(null)))}>
            start
          </button>
        )}
        {state !== "done" && (
          <button className={ghost} disabled={pending} onClick={() => (setLocal("done"), run(() => finishPlanned(id), "Finished — a lamp is lit", undefined, () => setLocal(null)))}>
            finished it
          </button>
        )}
        {state === "done" && <span className="font-mono text-[11px] text-gild">finished ✓</span>}
        <button className={`${ghost} border-transparent`} onClick={() => setOpen(!open)} aria-expanded={open}>
          {open ? "close" : "···"}
        </button>
      </div>
      {open && (
        <div className="flex flex-wrap items-center gap-1.5">
          <select
            aria-label="move to month"
            className="rounded-lg border border-lilac/15 bg-night px-2 py-1.5 font-mono text-[11px] text-snow"
            defaultValue={month}
            disabled={pending}
            onChange={(e) => run(() => movePlanned(id, Number(e.target.value)), "Moved")}
          >
            {MONTHS.map((m, k) => (
              <option key={m} value={k + 1}>
                {m}
              </option>
            ))}
            <option value={0}>bonus shelf</option>
          </select>
          {month > 0 && (
            <button className={ghost} disabled={pending} onClick={() => run(() => movePlanned(id, month, slot === "long" ? "short" : "long"), "Swapped")}>
              make it {slot === "long" ? "a short" : "the long"} one
            </button>
          )}
          <button className={ghost} disabled={pending} onClick={() => run(() => removePlanned(id), "Off the list")}>
            take off the list
          </button>
        </div>
      )}
      {note}
    </div>
  );
}

export function AddPlanned({ month }: { month: number }) {
  const { pending, run, note } = useRun();
  const [k, setK] = useState(0);
  return (
    <form key={k} action={(fd) => run(() => addPlanned(fd), "On the list", () => setK(k + 1))} className="grid grid-cols-6 gap-2">
      <input name="title" required placeholder="title" className={`${rInput} col-span-6 sm:col-span-3`} />
      <input name="author" placeholder="author" className={`${rInput} col-span-4 sm:col-span-2`} />
      <input name="pages" inputMode="numeric" placeholder="pages" className={`${rInput} col-span-2 sm:col-span-1`} />
      <select name="month" defaultValue={month} className={`${rInput} col-span-3`}>
        {MONTHS.map((m, i) => (
          <option key={m} value={i + 1}>
            {m}
          </option>
        ))}
        <option value={0}>bonus shelf</option>
      </select>
      <select name="slot" defaultValue="short" className={`${rInput} col-span-3`}>
        <option value="short">short (two weeks)</option>
        <option value="long">long (the month)</option>
      </select>
      <div className="col-span-6 flex items-center gap-3">
        <button className={rBtn} disabled={pending}>
          add to the list
        </button>
        {note}
      </div>
    </form>
  );
}

/** A milestone's real-life treat: tick it once you've had it. */
export function TreatTick({ id, had }: { id: string; had: boolean }) {
  const { pending, run, note } = useRun();
  return (
    <span className="inline-flex items-center gap-2">
      <button
        className={`rounded-full border px-2.5 py-1 font-mono text-[10px] transition disabled:opacity-50 ${had ? "border-gild/50 bg-gild/15 text-gild" : "border-lamp/50 text-lamp hover:bg-lamp/10"}`}
        disabled={pending}
        onClick={() => run(() => setTreat(id, !had), had ? "Unticked" : "Enjoy it")}
      >
        {had ? "had it ✓" : "I had it"}
      </button>
      {note}
    </span>
  );
}

/** The October book fair: one tap per book bought there. */
export function FairButtons({ left, bought }: { left: number; bought: number }) {
  const { pending, run, note } = useRun();
  return (
    <div className="flex flex-wrap items-center gap-2">
      <button
        className="rounded-xl bg-lamp px-3.5 py-2 text-xs font-bold text-night transition hover:brightness-110 active:scale-95 disabled:opacity-40"
        disabled={pending || left < 1}
        onClick={() => run(() => fairBought(1), "Enjoy it")}
      >
        I bought one
      </button>
      {bought > 0 && (
        <button className={ghost} disabled={pending} onClick={() => run(() => fairBought(-1), "Taken back")}>
          undo
        </button>
      )}
      {note}
    </div>
  );
}
