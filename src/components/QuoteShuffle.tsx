"use client";

import { useTransition } from "react";
import { nextQuote } from "@/app/actions";

/** "another" — swaps today's quote. */
export function QuoteShuffle({ date }: { date: string }) {
  const [pending, start] = useTransition();
  return (
    <button
      type="button"
      disabled={pending}
      onClick={() => start(async () => void (await nextQuote(date)))}
      className="relative font-mono text-[11px] text-[#9aa6d8]/70 transition hover:text-[#eceef8] disabled:opacity-40"
    >
      {pending ? "…" : "another ↻"}
    </button>
  );
}
