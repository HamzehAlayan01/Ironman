"use client";

import { useActionState, useState } from "react";
import { signIn } from "@/app/actions";

export default function LoginPage() {
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [state, action, pending] = useActionState(signIn, {});
  return (
    <main className="mx-auto flex min-h-dvh max-w-sm flex-col justify-center px-6">
      <div className="mb-8 text-center">
        <div className="mx-auto mb-3 grid h-20 w-20 place-items-center rounded-3xl bg-gem/15 text-3xl font-black text-gem glow-gem">
          42K
        </div>
        <h1 className="text-2xl font-black">Road to 42K</h1>
        <p className="text-sm text-mute">Cut. Lift. Run. Earn the Jazzmaster.</p>
      </div>
      <form action={action} className="space-y-3">
        <input type="hidden" name="mode" value={mode} />
        <input
          name="email"
          type="email"
          required
          autoComplete="email"
          placeholder="Email"
          className="w-full rounded-xl bg-panel2 px-4 py-3 outline-none focus:ring-2 focus:ring-gem"
        />
        <input
          name="password"
          type="password"
          required
          minLength={8}
          autoComplete={mode === "signup" ? "new-password" : "current-password"}
          placeholder="Password"
          className="w-full rounded-xl bg-panel2 px-4 py-3 outline-none focus:ring-2 focus:ring-gem"
        />
        {state?.error && <p className="text-sm text-bad">{state.error}</p>}
        {state?.message && <p className="text-sm text-go">{state.message}</p>}
        <button disabled={pending} className="w-full rounded-xl bg-gem py-3 font-bold text-ink disabled:opacity-50">
          {mode === "signin" ? "Sign in" : "Create account"}
        </button>
      </form>
      <button
        onClick={() => setMode(mode === "signin" ? "signup" : "signin")}
        className="mt-4 text-center text-sm text-mute"
      >
        {mode === "signin" ? "First time? Create your account" : "Have an account? Sign in"}
      </button>
    </main>
  );
}
