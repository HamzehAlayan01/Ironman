"use client";

import { useActionState, useState } from "react";
import { signIn } from "@/app/actions";
import { Backdrop } from "@/components/Backdrop";
import { Hood } from "@/components/Hood";

const field =
  "w-full rounded-xl border border-white/10 bg-black/40 px-4 py-3.5 outline-none backdrop-blur placeholder:text-mute focus:border-white/50";

export default function LoginPage() {
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [state, action, pending] = useActionState(signIn, {});
  return (
    <>
      <Backdrop clarity={0.15} />
      <main className="relative z-10 mx-auto grid min-h-dvh max-w-6xl items-center gap-10 px-6 py-12 lg:grid-cols-[1.3fr_1fr]">
        <div className="rise">
          <div className="font-mono text-xs uppercase tracking-[0.3em] text-fog">road to 42k · 2 apr 2027</div>
          <h1 className="display mt-4 text-white">
            <span className="flex items-end gap-3 text-xl font-bold tracking-tight md:text-2xl">
              time for the
              <Hood pose="rope" size={30} />
            </span>
            <span className="block text-[4.5rem] md:text-[7rem] lg:text-[8.5rem]" aria-label="comeback.">
              {"comeback.".split("").map((ch, i) => (
                <span key={i} aria-hidden className="letter" style={{ animationDelay: `${0.25 + i * 0.07}s` }}>
                  {ch}
                </span>
              ))}
            </span>
          </h1>
          <p className="mt-4 max-w-md font-mono text-sm text-fog">Cut. Lift. Run. Log it every day. Until it&apos;s done, tell none.</p>
        </div>
        <div className="w-full max-w-sm justify-self-center lg:justify-self-end">
          <form action={action} className="space-y-3">
            <input type="hidden" name="mode" value={mode} />
            <input name="email" type="email" required autoComplete="email" placeholder="Email" className={field} />
            <input
              name="password"
              type="password"
              required
              minLength={8}
              autoComplete={mode === "signup" ? "new-password" : "current-password"}
              placeholder="Password"
              className={field}
            />
            {state?.error && <p className="text-sm text-bad">{state.error}</p>}
            {state?.message && <p className="text-sm text-go">{state.message}</p>}
            <button disabled={pending} className="w-full rounded-xl bg-white py-3.5 font-bold text-ink transition hover:bg-gem disabled:opacity-50">
              {mode === "signin" ? "Sign in" : "Create account"}
            </button>
          </form>
          <button
            onClick={() => setMode(mode === "signin" ? "signup" : "signin")}
            className="mt-4 w-full text-center font-mono text-xs text-mute hover:text-white"
          >
            {mode === "signin" ? "first time? create your account" : "have an account? sign in"}
          </button>
        </div>
      </main>
    </>
  );
}
