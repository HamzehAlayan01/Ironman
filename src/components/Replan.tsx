"use client";
import { useState, useTransition } from "react";
import { replanWeek } from "@/app/actions";

/** Re-reads Google Calendar and re-places the rest of the week. */
export function ReplanButton({ label = "re-plan week", className = "" }: { label?: string; className?: string }) {
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  return (
    <span className={`inline-flex items-center gap-2 ${className}`}>
      {msg && <span className={`font-mono text-[11px] ${msg.ok ? "text-go" : "text-bad"}`}>{msg.text}</span>}
      <button
        type="button"
        disabled={pending}
        onClick={() =>
          start(async () => {
            setMsg(null);
            const r = await replanWeek();
            setMsg(r.ok ? { ok: true, text: r.text } : { ok: false, text: r.error });
          })
        }
        className="inline-flex items-center gap-1.5 rounded-full border border-white/10 px-3 py-1 font-mono text-[11px] text-fog transition hover:border-white/25 hover:text-white disabled:opacity-60"
      >
        <svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className={pending ? "animate-spin" : ""}>
          <path d="M20 11a8 8 0 1 0-2.3 5.7M20 4v7h-7" />
        </svg>
        {pending ? "reading calendar…" : label}
      </button>
    </span>
  );
}
