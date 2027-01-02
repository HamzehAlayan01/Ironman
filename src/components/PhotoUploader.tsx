"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { addPhoto } from "@/app/actions";
import { browserClient } from "@/lib/supabase/browser";

/** Shrinks a phone photo to ≤ 1600 px JPEG before upload (fast on mobile data, small storage). */
export async function compress(file: File, max = 1600, quality = 0.82): Promise<Blob> {
  const bmp = await createImageBitmap(file, { imageOrientation: "from-image" } as ImageBitmapOptions);
  const k = Math.min(1, max / Math.max(bmp.width, bmp.height));
  const c = document.createElement("canvas");
  c.width = Math.round(bmp.width * k);
  c.height = Math.round(bmp.height * k);
  c.getContext("2d")!.drawImage(bmp, 0, 0, c.width, c.height);
  return new Promise((res, rej) => c.toBlob((b) => (b ? res(b) : rej(new Error("Couldn't read the image"))), "image/jpeg", quality));
}

type Tag = { id: string; label: string };

export function PhotoUploader({
  kind,
  tags,
  date,
  withCaption,
  demo,
}: {
  kind: "checkin" | "vision";
  tags: Tag[];
  date: string;
  withCaption?: boolean;
  demo?: boolean;
}) {
  const router = useRouter();
  const [tag, setTag] = useState(tags[0].id);
  const [caption, setCaption] = useState("");
  const [day, setDay] = useState(date);
  const [busy, setBusy] = useState<string | null>(null);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const input = useRef<HTMLInputElement>(null);

  async function upload(files: FileList | null) {
    if (!files?.length) return;
    if (demo) return setMsg({ ok: false, text: "Demo mode — connect Supabase to upload." });
    const sb = browserClient();
    if (!sb) return setMsg({ ok: false, text: "Supabase isn't configured." });
    const {
      data: { user },
    } = await sb.auth.getUser();
    if (!user) return setMsg({ ok: false, text: "Sign in again to upload." });
    setMsg(null);
    try {
      let i = 0;
      for (const f of Array.from(files)) {
        i++;
        setBusy(files.length > 1 ? `uploading ${i}/${files.length}…` : "uploading…");
        const blob = await compress(f);
        const path = `${user.id}/${kind}/${day}/${tag}-${Date.now()}-${i}.jpg`;
        const up = await sb.storage.from("r42k").upload(path, blob, { contentType: "image/jpeg", upsert: false });
        if (up.error) throw new Error(up.error.message);
        const r = await addPhoto({
          kind,
          date: day,
          path,
          pose: kind === "checkin" ? tag : null,
          board: kind === "vision" ? tag : null,
          caption: withCaption ? caption : null,
        });
        if (!r.ok) throw new Error(r.error);
      }
      setMsg({ ok: true, text: files.length > 1 ? `${files.length} added` : "added" });
      setCaption("");
      try {
        (navigator as Navigator & { userActivation?: { hasBeenActive: boolean } }).userActivation?.hasBeenActive && navigator.vibrate?.(12);
      } catch {}
      router.refresh();
    } catch (e) {
      setMsg({ ok: false, text: (e as Error).message });
    } finally {
      setBusy(null);
      if (input.current) input.current.value = "";
    }
  }

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap gap-1.5">
        {tags.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTag(t.id)}
            className={`rounded-full border px-3 py-1 font-mono text-xs transition ${
              tag === t.id ? "border-white/60 bg-white/10 text-white" : "border-white/10 text-mute hover:text-white"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>
      <div className="flex flex-wrap gap-2">
        {kind === "checkin" && (
          <input
            type="date"
            value={day}
            onChange={(e) => setDay(e.target.value)}
            className="rounded-xl border border-white/[0.08] bg-black/30 px-3 py-2 text-sm outline-none focus:border-white/40"
          />
        )}
        {withCaption && (
          <input
            value={caption}
            onChange={(e) => setCaption(e.target.value)}
            placeholder="caption (optional)"
            className="min-w-0 flex-1 rounded-xl border border-white/[0.08] bg-black/30 px-3 py-2 font-mono text-sm outline-none placeholder:text-mute/60 focus:border-white/40"
          />
        )}
        <label className={`cursor-pointer rounded-xl bg-white px-4 py-2 text-sm font-bold text-ink transition hover:bg-gem ${busy ? "pointer-events-none opacity-60" : ""}`}>
          {busy ?? (kind === "checkin" ? `add ${tag} photo` : "add images")}
          <input
            ref={input}
            type="file"
            accept="image/*"
            multiple={kind === "vision"}
            className="hidden"
            onChange={(e) => upload(e.target.files)}
          />
        </label>
      </div>
      {msg && <p className={`font-mono text-[11px] ${msg.ok ? "text-go" : "text-bad"}`}>{msg.text}</p>}
    </div>
  );
}
