"use client";

import { useActionState } from "react";
import { signIn } from "@/app/actions";

// His own way in (15 Dec): signed-out visitors are sent to /santa, so only he comes here, by typing /login.
// Sign-in only — no sign-up in the app, and sign-ups are off in Supabase.

const field = "w-full rounded-xl border border-white/10 bg-black px-4 py-3.5 text-[16px] text-white outline-none placeholder:text-white/30 focus:border-white/50";

export default function LoginPage() {
  const [state, action, pending] = useActionState(signIn, {});
  return (
    <main className="grid min-h-dvh place-items-center bg-black px-6 text-white">
      <form action={action} className="w-full max-w-xs space-y-3">
        <input name="email" type="email" required autoComplete="email" placeholder="Email" className={field} />
        <input name="password" type="password" required autoComplete="current-password" placeholder="Password" className={field} />
        {state?.error && <p className="text-sm text-red-400">{state.error}</p>}
        <button disabled={pending} className="w-full rounded-xl bg-white py-3.5 font-bold text-black disabled:opacity-50">
          {pending ? "…" : "in"}
        </button>
      </form>
    </main>
  );
}
