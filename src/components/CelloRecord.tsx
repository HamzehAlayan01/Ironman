"use client";

import { useEffect, useRef, useState } from "react";
import { deleteTelling, saveTelling } from "@/app/cello/actions";
import { browserClient } from "@/lib/supabase/browser";
import { useAct } from "./CelloForms";

// ---------------------------------------------------------------- tell it in 60 seconds

type Tell = { id: string; story_id: string; seconds: number | null; on_date: string; url: string | null };

export function StoryRecorder({ storyId, prompt, tellings, demo }: { storyId: string; prompt: string; tellings: Tell[]; demo: boolean }) {
  const [state, setState] = useState<"idle" | "rec" | "saving">("idle");
  const [sec, setSec] = useState(0);
  const [err, setErr] = useState<string | null>(null);
  const rec = useRef<MediaRecorder | null>(null);
  const chunks = useRef<Blob[]>([]);
  const t0 = useRef(0);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);
  const { run } = useAct();

  const stop = () => {
    if (timer.current) clearInterval(timer.current);
    rec.current?.state === "recording" && rec.current.stop();
  };
  useEffect(() => () => stop(), []);

  const startRec = async () => {
    setErr(null);
    if (demo) return setErr("Demo mode — recordings aren't saved here.");
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const type = MediaRecorder.isTypeSupported("audio/webm") ? "audio/webm" : "audio/mp4";
      const mr = new MediaRecorder(stream, { mimeType: type });
      chunks.current = [];
      mr.ondataavailable = (e) => e.data.size && chunks.current.push(e.data);
      mr.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        const seconds = Math.round((Date.now() - t0.current) / 1000);
        setState("saving");
        try {
          const sb = browserClient();
          if (!sb) throw new Error("Not connected");
          const {
            data: { user },
          } = await sb.auth.getUser();
          if (!user) throw new Error("Not signed in");
          const path = `${user.id}/cello/${storyId}/${Date.now()}.${type === "audio/webm" ? "webm" : "m4a"}`;
          const up = await sb.storage.from("r42k").upload(path, new Blob(chunks.current, { type }), { contentType: type, upsert: false });
          if (up.error) throw new Error(up.error.message);
          run(() => saveTelling(storyId, path, seconds));
        } catch (e) {
          setErr(e instanceof Error ? e.message : String(e));
        }
        setState("idle");
      };
      rec.current = mr;
      mr.start();
      t0.current = Date.now();
      setSec(0);
      setState("rec");
      timer.current = setInterval(() => {
        const s = Math.round((Date.now() - t0.current) / 1000);
        setSec(s);
        if (s >= 60) stop();
      }, 250);
    } catch {
      setErr("No microphone — allow it in the browser and try again.");
    }
  };

  return (
    <div className="space-y-2">
      <p className="text-[13px] italic text-bone/65">{prompt}</p>
      <div className="flex items-center gap-3">
        {state === "rec" ? (
          <button className="c-btn !bg-[#a2412f]" onClick={stop}>
            ■ stop · {60 - sec}s
          </button>
        ) : (
          <button className="c-ghost" disabled={state === "saving"} onClick={startRec}>
            {state === "saving" ? "saving…" : "● tell it in 60 s"}
          </button>
        )}
        {state === "rec" && (
          <div className="h-1 flex-1 overflow-hidden rounded-full c-track">
            <div className="c-fill h-full" style={{ width: `${(sec / 60) * 100}%` }} />
          </div>
        )}
      </div>
      {err && <p className="text-[12px] text-[#e07b6a]">{err}</p>}
      {tellings.map((t) => (
        <div key={t.id} className="flex items-center gap-2">
          {t.url ? <audio controls preload="none" src={t.url} className="h-8 w-full max-w-xs opacity-80" /> : <span className="text-[12px] text-bone/40">recording</span>}
          <span className="shrink-0 text-[11px] text-bone/45">
            {t.on_date}
            {t.seconds ? ` · ${t.seconds}s` : ""}
          </span>
          <TellDelete id={t.id} />
        </div>
      ))}
    </div>
  );
}

function TellDelete({ id }: { id: string }) {
  const [armed, setArmed] = useState(false);
  const { pending, run } = useAct();
  return (
    <button disabled={pending} onClick={() => (armed ? run(() => deleteTelling(id)) : setArmed(true))} className={`shrink-0 rounded-full px-2 text-[11px] ${armed ? "bg-[#a2412f] text-bone" : "text-bone/40"}`}>
      {armed ? "delete?" : "✕"}
    </button>
  );
}

