"use client";

import { useEffect, useState, useTransition } from "react";
import { savePushSub, testPush } from "@/app/actions";

const KEY = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY ?? "";

function toBytes(b64: string) {
  const pad = "=".repeat((4 - (b64.length % 4)) % 4);
  const raw = atob((b64 + pad).replace(/-/g, "+").replace(/_/g, "/"));
  return Uint8Array.from(raw, (c) => c.charCodeAt(0));
}

/** More → nudges: subscribe this phone to the four push nudges. */
export function PushToggle() {
  const [state, setState] = useState<"loading" | "unsupported" | "off" | "on" | "blocked" | "nokey">("loading");
  const [msg, setMsg] = useState<string | null>(null);
  const [pending, start] = useTransition();

  useEffect(() => {
    (async () => {
      if (!KEY) return setState("nokey");
      if (!("serviceWorker" in navigator) || !("PushManager" in window) || !("Notification" in window)) return setState("unsupported");
      if (Notification.permission === "denied") return setState("blocked");
      const reg = await navigator.serviceWorker.getRegistration();
      const sub = await reg?.pushManager.getSubscription();
      setState(sub ? "on" : "off");
    })().catch(() => setState("unsupported"));
  }, []);

  const turnOn = () =>
    start(async () => {
      setMsg(null);
      try {
        const perm = await Notification.requestPermission();
        if (perm !== "granted") return setState(perm === "denied" ? "blocked" : "off");
        const reg = (await navigator.serviceWorker.getRegistration()) ?? (await navigator.serviceWorker.register("/sw.js"));
        await navigator.serviceWorker.ready;
        const sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: toBytes(KEY) });
        const json = sub.toJSON() as { endpoint: string; keys: { p256dh: string; auth: string } };
        const r = await savePushSub(json);
        if (!r.ok) {
          await sub.unsubscribe();
          return setMsg(r.error);
        }
        setState("on");
      } catch (e) {
        setMsg((e as Error).message);
      }
    });

  const turnOff = () =>
    start(async () => {
      const reg = await navigator.serviceWorker.getRegistration();
      const sub = await reg?.pushManager.getSubscription();
      if (sub) {
        await savePushSub(null, sub.endpoint);
        await sub.unsubscribe();
      }
      setState("off");
    });

  const test = () =>
    start(async () => {
      const r = await testPush();
      setMsg(r.ok ? "sent — check the phone" : r.error);
    });

  return (
    <div className="space-y-3">
      <ul className="space-y-1 font-mono text-[12px] text-fog">
        <li>
          <span className="text-mute">9 pm </span>day not logged or not green yet
        </li>
        <li>
          <span className="text-mute">thu 8 pm </span>long run tomorrow: salt, water, kit
        </li>
        <li>
          <span className="text-mute">wed 6:30 </span>pack the running clothes
        </li>
        <li>
          <span className="text-mute">sat 10 am </span>meal prep (and the check-in)
        </li>
      </ul>
      <div className="flex flex-wrap items-center gap-2">
        {state === "on" ? (
          <>
            <span className="rounded-full bg-go/15 px-3 py-1.5 font-mono text-[12px] text-go">on for this phone</span>
            <button type="button" disabled={pending} onClick={test} className="rounded-full border border-white/15 px-3 py-1.5 text-sm text-white/85 hover:bg-white/5 disabled:opacity-50">
              send a test
            </button>
            <button type="button" disabled={pending} onClick={turnOff} className="rounded-full px-3 py-1.5 text-sm text-mute hover:text-white disabled:opacity-50">
              turn off
            </button>
          </>
        ) : state === "off" ? (
          <button type="button" disabled={pending} onClick={turnOn} className="rounded-full bg-white px-4 py-2 text-sm font-bold text-ink hover:bg-white/90 disabled:opacity-50">
            turn on nudges
          </button>
        ) : (
          <span className="font-mono text-[12px] text-mute">
            {state === "loading"
              ? "checking…"
              : state === "blocked"
                ? "Notifications are blocked for this site — allow them in Chrome's site settings."
                : state === "nokey"
                  ? "Not set up yet: the VAPID keys need adding on Vercel."
                  : "This browser can't do push. On Android, open the installed app from Chrome."}
          </span>
        )}
      </div>
      {msg && <p className="font-mono text-[11px] text-fog">{msg}</p>}
    </div>
  );
}
