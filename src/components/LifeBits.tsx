"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useRef, useState, useTransition } from "react";
import type { Res } from "@/app/life/actions";
import { reminderIcs, STATUS_WORD, STATUSES, type LifeStatus } from "@/lib/life";
import { tool } from "@/lib/storyworthy";

// ---------------------------------------------------------------- autosave: debounced, one save in flight, never drops a keystroke

export type SaveState = { s: "idle" | "dirty" | "saving" | "saved" | "error"; at?: string; error?: string };

export function useAutosave<P extends Record<string, unknown>>(save: (patch: P) => Promise<Res>, delay = 800) {
  const [state, setState] = useState<SaveState>({ s: "idle" });
  const pending = useRef<Partial<P>>({});
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const busy = useRef(false);
  const saveRef = useRef(save);
  saveRef.current = save;

  const flush = useCallback(async (): Promise<void> => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
    if (busy.current) {
      timer.current = setTimeout(() => void flush(), 250);
      return;
    }
    const patch = pending.current;
    if (!Object.keys(patch).length) return;
    pending.current = {};
    busy.current = true;
    setState({ s: "saving" });
    const r = await saveRef.current(patch as P).catch((e: unknown) => ({ ok: false as const, error: e instanceof Error ? e.message : String(e) }));
    busy.current = false;
    if (r.ok) {
      setState(Object.keys(pending.current).length ? { s: "dirty" } : { s: "saved", at: r.at ?? new Date().toISOString() });
      if (Object.keys(pending.current).length) timer.current = setTimeout(() => void flush(), delay);
    } else {
      // keep what didn't save; newer typing wins over the failed copy
      pending.current = { ...patch, ...pending.current };
      setState({ s: "error", error: r.error });
    }
  }, [delay]);

  const queue = useCallback(
    (patch: Partial<P>) => {
      pending.current = { ...pending.current, ...patch };
      setState({ s: "dirty" });
      if (timer.current) clearTimeout(timer.current);
      timer.current = setTimeout(() => void flush(), delay);
    },
    [delay, flush],
  );

  useEffect(() => {
    const out = () => void flush();
    const vis = () => document.visibilityState === "hidden" && out();
    window.addEventListener("pagehide", out);
    document.addEventListener("visibilitychange", vis);
    return () => {
      window.removeEventListener("pagehide", out);
      document.removeEventListener("visibilitychange", vis);
      void flush();
    };
  }, [flush]);

  return { state, queue, flush };
}

const clock = (iso?: string) => {
  if (!iso) return "";
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? "" : d.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", timeZone: "Asia/Amman" });
};

/** The quiet "saved" mark in the corner of a sheet. */
export function SavedMark({ state, retry, demo }: { state: SaveState; retry: () => void; demo?: boolean }) {
  if (demo) return <span className="l-label">demo · not saved</span>;
  const t =
    state.s === "saving" ? "saving…" : state.s === "dirty" ? "writing…" : state.s === "saved" ? `saved · ${clock(state.at)}` : state.s === "error" ? null : "autosaves";
  if (t) return <span aria-live="polite" className="l-label">{t}</span>;
  return (
    <span aria-live="polite" className="l-label inline-flex items-center gap-2 !text-ribbon">
      not saved yet
      <button className="underline underline-offset-2" onClick={retry}>
        try again
      </button>
    </span>
  );
}

// ---------------------------------------------------------------- small pieces

export function useRun() {
  const [pending, start] = useTransition();
  const [err, setErr] = useState<string | null>(null);
  const run = (fn: () => Promise<Res>, after?: () => void) =>
    start(async () => {
      const r = await fn();
      setErr(r.ok ? null : r.error);
      if (r.ok) after?.();
    });
  const note = err && <p className="mt-1 font-mono text-[12px] text-ribbon">{err}</p>;
  return { pending, run, note };
}

export function StatusChips({ value, onPick, compact }: { value: LifeStatus; onPick: (s: LifeStatus) => void; compact?: boolean }) {
  return (
    <div className="flex flex-wrap gap-1.5">
      {STATUSES.map((s) => (
        <button key={s} type="button" aria-pressed={value === s} className="l-chip" onClick={() => onPick(s)}>
          {compact && s === "none" ? "day" : STATUS_WORD[s]}
        </button>
      ))}
    </div>
  );
}

export function StatusDot({ s }: { s: LifeStatus }) {
  const c = { none: "bg-pencil/40", seed: "bg-ochre", progress: "bg-ochre/60 ring-1 ring-ochre", ready: "bg-ribbon", told: "bg-sprig" }[s];
  return <span aria-hidden className={`inline-block size-2 rounded-full ${c}`} />;
}

const TABS = [
  { href: "/life", label: "today" },
  { href: "/life/library", label: "library" },
  { href: "/life/week", label: "the week" },
  { href: "/life/guide", label: "guide" },
];
export function LifeTabs() {
  const p = usePathname();
  return (
    <nav className="flex gap-1 rounded-md border border-sheet/10 bg-black/25 p-1 font-mono text-[13px]">
      {TABS.map((t) => {
        const on = t.href === "/life" ? p === "/life" : p.startsWith(t.href);
        return (
          <Link key={t.href} href={t.href} className={`rounded px-3 py-1.5 transition ${on ? "bg-sheet text-quill" : "text-sheet/65 hover:text-sheet"}`}>
            {t.label}
          </Link>
        );
      })}
    </nav>
  );
}

/** Blur entry text on lists (per phone) — for reading on the bus. */
export function VeilToggle() {
  const [on, setOn] = useState(false);
  useEffect(() => {
    try {
      setOn(localStorage.getItem("life-veil") === "on");
    } catch {}
  }, []);
  useEffect(() => {
    document.documentElement.dataset.lifeVeil = on ? "on" : "off";
    try {
      localStorage.setItem("life-veil", on ? "on" : "off");
    } catch {}
  }, [on]);
  return (
    <button className="font-mono text-[11px] l-on-desk underline-offset-2 hover:underline" onClick={() => setOn(!on)}>
      privacy screen: {on ? "on — lists blur until tapped" : "off"}
    </button>
  );
}

/** A daily reminder that lives in his own calendar (the app never pushes anything). */
export function ReminderCard({ today }: { today: string }) {
  const [time, setTime] = useState("21:30");
  useEffect(() => {
    try {
      const t = localStorage.getItem("life-remind");
      if (t) setTime(t);
    } catch {}
  }, []);
  const download = () => {
    try {
      localStorage.setItem("life-remind", time);
    } catch {}
    const blob = new Blob([reminderIcs(time, today)], { type: "text/calendar" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "one-moment-a-day.ics";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  };
  return (
    <div className="space-y-2">
      <div className="l-label">a reminder, if you want one</div>
      <p className="font-literata text-[14px] text-quill/80">
        A daily event in your own calendar — change or delete it there any time. The app itself never nags.
      </p>
      <div className="flex items-center gap-2">
        <input type="time" value={time} onChange={(e) => setTime(e.target.value)} className="l-input !w-32" aria-label="reminder time" />
        <button className="l-ghost" onClick={download}>
          add to my calendar
        </button>
      </div>
    </div>
  );
}

/** Two taps to do something you can't undo. */
export function TwoTap({ label, sure = "tap again to confirm", onConfirm, disabled }: { label: string; sure?: string; onConfirm: () => void; disabled?: boolean }) {
  const [armed, setArmed] = useState(false);
  useEffect(() => {
    if (!armed) return;
    const t = setTimeout(() => setArmed(false), 3500);
    return () => clearTimeout(t);
  }, [armed]);
  return (
    <button disabled={disabled} className={`font-mono text-[12px] ${armed ? "text-ribbon" : "text-pencil hover:text-quill"}`} onClick={() => (armed ? (setArmed(false), onConfirm()) : setArmed(true))}>
      {armed ? sure : label}
    </button>
  );
}

// ---------------------------------------------------------------- tips from Storyworthy, where they're used

/** A one-line idea from the book; tap to read how it works, with a link to the whole guide. */
export function BookTip({ id, open: start = false }: { id: string; open?: boolean }) {
  const [open, setOpen] = useState(start);
  const t = tool(id);
  return (
    <div className="font-literata text-[13px] leading-snug text-quill/80">
      <button type="button" onClick={() => setOpen(!open)} className="text-left hover:text-quill" aria-expanded={open}>
        <span className="mr-1.5 font-mono text-[10px] uppercase tracking-wider text-ribbon">from the book</span>
        <span className="font-semibold">{t.name}</span> — {t.line}
        {!open && <span className="ml-1 font-mono text-[11px] text-pencil">more</span>}
      </button>
      {open && (
        <p className="mt-1 italic text-pencil">
          {t.how}{" "}
          <Link href={`/life/guide#${t.id}`} className="not-italic font-mono text-[11px] underline-offset-2 hover:underline">
            the guide →
          </Link>
        </p>
      )}
    </div>
  );
}
