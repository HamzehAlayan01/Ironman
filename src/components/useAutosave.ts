"use client";

import { useCallback, useEffect, useRef, useState } from "react";

export type SaveResult = { ok: true; at?: string; id?: string } | { ok: false; error: string };

// ---------------------------------------------------------------- autosave: debounced, one save in flight, never drops a keystroke

export type SaveState = { s: "idle" | "dirty" | "saving" | "saved" | "error"; at?: string; error?: string };

export function useAutosave<P extends Record<string, unknown>>(save: (patch: P) => Promise<SaveResult>, delay = 800) {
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

