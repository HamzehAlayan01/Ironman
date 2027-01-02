"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { addLifePhoto, captionLifePhoto, deleteLifePhoto, setLifeCover } from "@/app/life/actions";
import { byDay, coverOf, type LifePhoto } from "@/lib/lifePhotos";
import { browserClient } from "@/lib/supabase/browser";
import { compress } from "./PhotoUploader";

const long = (d: string) => new Date(`${d}T12:00:00Z`).toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).toLowerCase();
const wk = (d: string) => new Date(`${d}T12:00:00Z`).toLocaleDateString("en-GB", { weekday: "short", timeZone: "UTC" }).toLowerCase();

// ------------------------------------------------------------------ the day's pictures (on Today)

/** A snapshot (or a few) for the day: add, star the day's one, open full size. */
export function DayPhotos({ date, photos, demo, missing }: { date: string; photos: LifePhoto[]; demo: boolean; missing: boolean }) {
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [caption, setCaption] = useState("");
  const [open, setOpen] = useState<number | null>(null);
  const list = byDay(photos).get(date) ?? [];
  const cover = coverOf(list);
  const ordered = cover ? [cover, ...list.filter((p) => p !== cover)] : [];

  async function upload(files: FileList | null) {
    if (!files?.length) return;
    if (demo) return setMsg({ ok: false, text: "Demo mode — connect Supabase to add pictures." });
    const sb = browserClient();
    if (!sb) return setMsg({ ok: false, text: "Supabase isn't configured." });
    const {
      data: { user },
    } = await sb.auth.getUser();
    if (!user) return setMsg({ ok: false, text: "Sign in again to add pictures." });
    setMsg(null);
    try {
      const all = Array.from(files);
      for (let i = 0; i < all.length; i++) {
        setBusy(all.length > 1 ? `adding ${i + 1}/${all.length}…` : "adding…");
        const [full, small] = await Promise.all([compress(all[i], 1600), compress(all[i], 480, 0.72)]);
        const base = `${user.id}/life/photos/${date}/${Date.now()}-${i}`;
        const a = await sb.storage.from("r42k").upload(`${base}.jpg`, full, { contentType: "image/jpeg", upsert: false });
        if (a.error) throw new Error(a.error.message);
        const b = await sb.storage.from("r42k").upload(`${base}.t.jpg`, small, { contentType: "image/jpeg", upsert: false });
        const r = await addLifePhoto({ date, path: `${base}.jpg`, thumb: b.error ? null : `${base}.t.jpg`, caption: i === 0 ? caption || null : null });
        if (!r.ok) throw new Error(r.error);
      }
      setCaption("");
      setMsg({ ok: true, text: all.length > 1 ? `${all.length} pictures kept` : "kept" });
      router.refresh();
    } catch (e) {
      setMsg({ ok: false, text: (e as Error).message });
    } finally {
      setBusy(null);
      if (input.current) input.current.value = "";
    }
  }

  return (
    <section className="sheet px-5 py-4 md:px-7" aria-label="the day in pictures">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <div className="l-label">the day in pictures{list.length ? ` · ${list.length}` : ""}</div>
        <Link href="/life/album" className="font-mono text-[11px] text-pencil underline-offset-2 hover:text-quill hover:underline">
          the album →
        </Link>
      </div>
      {missing ? (
        <p className="mt-2 font-literata text-[14px] text-quill/80">
          Pictures need one more table: run the <span className="font-mono text-[12px]">life_photos</span> block at the end of <span className="font-mono text-[12px]">supabase/schema.sql</span>.
        </p>
      ) : (
        <>
          {ordered.length > 0 ? (
            <div className="mt-3 flex gap-2 overflow-x-auto pb-1">
              {ordered.map((p, i) => (
                <button key={p.id} type="button" onClick={() => setOpen(i)} className={`lp-thumb l-veil ${i === 0 ? "lp-cover" : ""}`} aria-label={i === 0 ? "the day's picture — open" : "open picture"}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={p.thumb} alt={p.caption ?? ""} loading="lazy" />
                  {i === 0 && list.length > 1 && <span className="lp-star">★</span>}
                </button>
              ))}
            </div>
          ) : (
            <p className="mt-1 font-literata text-[15px] italic text-quill/70">One picture is enough — the thing you&apos;d want to see again in December.</p>
          )}
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <input value={caption} onChange={(e) => setCaption(e.target.value)} placeholder="a line under it (optional)" maxLength={200} className="l-write min-w-0 flex-1 !border-b !py-1 font-literata text-[15px]" />
            <label className={`l-btn cursor-pointer ${busy ? "pointer-events-none opacity-60" : ""}`}>
              {busy ?? (list.length ? "+ more" : "+ add pictures")}
              <input ref={input} type="file" accept="image/*" multiple className="hidden" onChange={(e) => upload(e.target.files)} />
            </label>
          </div>
          {msg && <p className={`mt-1 font-mono text-[12px] ${msg.ok ? "text-sprig" : "text-ribbon"}`}>{msg.text}</p>}
        </>
      )}
      {open != null && <Viewer items={ordered} start={open} onClose={() => setOpen(null)} editable={!demo} />}
    </section>
  );
}

// ------------------------------------------------------------------ the viewer

/** Full size, one at a time: ← → / swipe, Esc to close. Editable: star as the day's picture, a line, remove (twice). */
export function Viewer({ items, start, onClose, editable = false, dayLinks = false }: { items: LifePhoto[]; start: number; onClose: () => void; editable?: boolean; dayLinks?: boolean }) {
  const router = useRouter();
  const [i, setI] = useState(start);
  const [armed, setArmed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [cap, setCap] = useState<string | null>(null);
  const touch = useRef<number | null>(null);
  const p = items[Math.min(i, items.length - 1)];
  const go = useCallback((k: number) => {
    setArmed(false);
    setCap(null);
    setI((x) => (x + k + items.length) % items.length);
  }, [items.length]);

  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement)?.tagName === "INPUT") return;
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowRight") go(1);
      if (e.key === "ArrowLeft") go(-1);
    };
    window.addEventListener("keydown", key);
    const o = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", key);
      document.body.style.overflow = o;
    };
  }, [go, onClose]);

  if (!p) return null;
  const act = async (fn: () => Promise<{ ok: boolean }>, close = false) => {
    setBusy(true);
    const r = await fn();
    setBusy(false);
    if (r.ok) {
      router.refresh();
      if (close) onClose();
    }
  };

  // portalled to <body>: the room's animated containers would otherwise trap a fixed layer
  return createPortal(
    <div
      className="lp-view"
      role="dialog"
      aria-modal="true"
      aria-label={`picture from ${long(p.date)}`}
      onClick={(e) => e.target === e.currentTarget && onClose()}
      onTouchStart={(e) => (touch.current = e.touches[0].clientX)}
      onTouchEnd={(e) => {
        if (touch.current == null) return;
        const dx = e.changedTouches[0].clientX - touch.current;
        touch.current = null;
        if (Math.abs(dx) > 50) go(dx < 0 ? 1 : -1);
      }}
    >
      <div className="lp-top">
        <span className="font-mono text-[12px] text-sheet/70">
          {dayLinks ? (
            <Link href={`/life?d=${p.date}`} className="underline-offset-2 hover:text-sheet hover:underline">
              {long(p.date)}
            </Link>
          ) : (
            long(p.date)
          )}
          {items.length > 1 && <span className="text-sheet/40"> · {i + 1} / {items.length}</span>}
        </span>
        <button type="button" onClick={onClose} className="font-mono text-[13px] text-sheet/70 hover:text-sheet" aria-label="close">
          close ✕
        </button>
      </div>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img key={p.id} src={p.url} alt={p.caption ?? ""} className="lp-img" />
      {items.length > 1 && (
        <>
          <button type="button" className="lp-nav left-2" onClick={() => go(-1)} aria-label="previous">
            ←
          </button>
          <button type="button" className="lp-nav right-2" onClick={() => go(1)} aria-label="next">
            →
          </button>
        </>
      )}
      <div className="lp-foot">
        {editable && cap != null ? (
          <form
            className="flex w-full max-w-xl gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              act(() => captionLifePhoto(p.id, cap)).then(() => setCap(null));
            }}
          >
            <input autoFocus value={cap} onChange={(e) => setCap(e.target.value)} maxLength={200} className="min-w-0 flex-1 border-b border-sheet/30 bg-transparent py-1 font-literata text-[16px] text-sheet outline-none" placeholder="a line under it" />
            <button className="font-mono text-[12px] text-sheet" disabled={busy}>
              keep
            </button>
          </form>
        ) : (
          p.caption && <p className="max-w-xl text-center font-literata text-[16px] italic text-sheet/85">{p.caption}</p>
        )}
        {editable && (
          <div className="flex flex-wrap justify-center gap-4 font-mono text-[12px] text-sheet/60">
            {items.filter((x) => x.date === p.date).length > 1 && (
              <button type="button" disabled={busy || coverOf(items.filter((x) => x.date === p.date)) === p} onClick={() => act(() => setLifeCover(p.id))} className="hover:text-sheet disabled:text-ochre">
                {coverOf(items.filter((x) => x.date === p.date)) === p ? "★ the day's picture" : "☆ make it the day's picture"}
              </button>
            )}
            {cap == null && (
              <button type="button" onClick={() => setCap(p.caption ?? "")} className="hover:text-sheet">
                {p.caption ? "change the line" : "add a line"}
              </button>
            )}
            <button type="button" disabled={busy} onClick={() => (armed ? act(() => deleteLifePhoto(p.id), items.length <= 1) : setArmed(true))} className={armed ? "text-ribbon" : "hover:text-sheet"}>
              {armed ? "remove it? tap again" : "remove"}
            </button>
          </div>
        )}
      </div>
    </div>,
    document.body,
  );
}

// ------------------------------------------------------------------ the week's strip

/** Seven days Sat → Fri, the day's picture in each; tap to step through the week. */
export function WeekStrip({ days, photos, today }: { days: string[]; photos: LifePhoto[]; today: string }) {
  const [open, setOpen] = useState<number | null>(null);
  const groups = byDay(photos);
  const items: LifePhoto[] = [];
  const startOf = new Map<string, number>();
  for (const d of days) {
    const l = groups.get(d);
    if (!l) continue;
    const c = coverOf(l)!;
    startOf.set(d, items.length);
    items.push(c, ...l.filter((x) => x !== c));
  }
  if (!items.length) return null;
  return (
    <section aria-label="the week in pictures" className="pb-2">
      <div className="mb-2 font-mono text-[11px] l-on-desk">the week in pictures · {startOf.size} of 7 days</div>
      <div className="grid grid-cols-7 gap-1.5">
        {days.map((d) => {
          const l = groups.get(d);
          const c = l ? coverOf(l) : null;
          return c ? (
            <button key={d} type="button" onClick={() => setOpen(startOf.get(d)!)} className="lp-cell l-veil" title={long(d)}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={c.thumb} alt="" loading="lazy" />
              <span className="lp-day">{wk(d)}</span>
              {l!.length > 1 && <span className="lp-n">{l!.length}</span>}
            </button>
          ) : (
            <Link key={d} href={d <= today ? `/life?d=${d}` : "#"} className={`lp-cell lp-empty ${d > today ? "pointer-events-none opacity-40" : ""}`} title={long(d)}>
              <span className="lp-day">{wk(d)}</span>
            </Link>
          );
        })}
      </div>
      {open != null && <Viewer items={items} start={open} onClose={() => setOpen(null)} dayLinks />}
    </section>
  );
}

// ------------------------------------------------------------------ the album: a month as a calendar of pictures

export function AlbumMonth({ weeks, photos, today, labels }: { weeks: (string | null)[][]; photos: LifePhoto[]; today: string; labels: string[] }) {
  const [open, setOpen] = useState<number | null>(null);
  const groups = byDay(photos);
  const items: LifePhoto[] = [];
  const startOf = new Map<string, number>();
  for (const d of weeks.flat()) {
    const l = d ? groups.get(d) : null;
    if (!d || !l) continue;
    const c = coverOf(l)!;
    startOf.set(d, items.length);
    items.push(c, ...l.filter((x) => x !== c));
  }
  return (
    <div className="max-w-[860px]">
      <div className="grid grid-cols-7 gap-1.5 pb-1.5 md:gap-2">
        {labels.map((l) => (
          <span key={l} className="text-center font-mono text-[10px] uppercase tracking-[0.18em] l-on-desk">
            {l}
          </span>
        ))}
      </div>
      <div className="grid grid-cols-7 gap-1.5 md:gap-2">
        {weeks.flat().map((d, k) => {
          if (!d) return <span key={`x${k}`} />;
          const l = groups.get(d);
          const c = l ? coverOf(l) : null;
          const n = Number(d.slice(8));
          return c ? (
            <button key={d} type="button" onClick={() => setOpen(startOf.get(d)!)} className={`lp-cell lp-big l-veil ${d === today ? "lp-today" : ""}`} title={long(d)}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={c.thumb} alt="" loading="lazy" />
              <span className="lp-day">{n}</span>
              {l!.length > 1 && <span className="lp-n">{l!.length}</span>}
            </button>
          ) : (
            <Link key={d} href={d <= today ? `/life?d=${d}` : "#"} className={`lp-cell lp-big lp-empty ${d > today ? "pointer-events-none opacity-30" : ""} ${d === today ? "lp-today" : ""}`} title={d <= today ? `${long(d)} — add a picture` : long(d)}>
              <span className="lp-day">{n}</span>
            </Link>
          );
        })}
      </div>
      {open != null && <Viewer items={items} start={open} onClose={() => setOpen(null)} dayLinks editable />}
    </div>
  );
}
