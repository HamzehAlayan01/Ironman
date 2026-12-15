"use client";

import { useActionState, useRef, useState } from "react";
import { signIn } from "@/app/actions";

// The private site's front door (his ask, 15 Dec): strangers see two words and nothing else. He signs in by tapping
// the full stop five times. That's only a curtain — the real lock is the password, and sign-ups being off.

const field = "w-full rounded-xl border border-white/10 bg-black px-4 py-3.5 text-[16px] text-white outline-none placeholder:text-white/30 focus:border-white/50";

export default function LoginPage() {
  const [state, action, pending] = useActionState(signIn, {});
  const [open, setOpen] = useState(false);
  const taps = useRef<number[]>([]);
  const knock = () => {
    const now = Date.now();
    taps.current = [...taps.current.filter((t) => now - t < 2500), now];
    if (taps.current.length >= 5) setOpen(true);
  };

  return (
    <main className="grid min-h-dvh place-items-center bg-black px-6 text-white">
      {!open ? (
        <h1 className="select-none text-[clamp(56px,14vw,140px)] font-bold tracking-tight">
          fuck you
          <span onClick={knock} className="cursor-default">
            .
          </span>
        </h1>
      ) : (
        <form action={action} className="w-full max-w-xs space-y-3">
          <input name="email" type="email" required autoComplete="email" placeholder="Email" className={field} autoFocus />
          <input name="password" type="password" required autoComplete="current-password" placeholder="Password" className={field} />
          {state?.error && <p className="text-sm text-red-400">{state.error}</p>}
          <button disabled={pending} className="w-full rounded-xl bg-white py-3.5 font-bold text-black disabled:opacity-50">
            {pending ? "…" : "in"}
          </button>
        </form>
      )}
    </main>
  );
}
