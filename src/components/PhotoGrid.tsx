"use client";

import { useEffect, useState, useTransition } from "react";
import { deletePhoto } from "@/app/actions";
import { fmtShort } from "@/lib/dates";

type P = { id: string; url: string; date: string; caption: string | null; pose: string | null; board: string | null };

/** Masonry grid (Pinterest-style) with a full-screen viewer and delete. */
export function PhotoGrid({ photos, columns = "columns-2 sm:columns-3 lg:columns-4", label }: { photos: P[]; columns?: string; label?: (p: P) => string }) {
  const [open, setOpen] = useState<P | null>(null);
  const [pending, start] = useTransition();
  const [armed, setArmed] = useState(false);
  useEffect(() => {
    setArmed(false);
    if (!open) return;
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(null);
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, [open]);

  return (
    <>
      <div className={`${columns} gap-3 [&>*]:mb-3`}>
        {photos.map((p, i) => (
          <button
            key={p.id}
            type="button"
            onClick={() => setOpen(p)}
            className="cell-in group relative block w-full break-inside-avoid overflow-hidden rounded-md"
            style={{ animationDelay: `${i * 40}ms` }}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={p.url} alt={p.caption ?? ""} loading="lazy" className="w-full transition duration-500 group-hover:scale-[1.03]" style={{ filter: "contrast(1.05) saturate(0.85)" }} />
            <span aria-hidden className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent opacity-80" />
            {(p.caption || label) && (
              <span className="absolute inset-x-2 bottom-2 text-left font-mono text-[11px] leading-tight text-white/90">{p.caption ?? label?.(p)}</span>
            )}
          </button>
        ))}
      </div>

      {open && (
        <div className="moment-bg fixed inset-0 z-[80] flex flex-col items-center justify-center bg-black/90 p-4 backdrop-blur" onClick={() => setOpen(null)}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={open.url} alt={open.caption ?? ""} className="max-h-[78vh] max-w-full rounded-md object-contain" />
          <div className="mt-4 flex items-center gap-4 font-mono text-xs text-fog" onClick={(e) => e.stopPropagation()}>
            <span>
              {fmtShort(open.date).toLowerCase()}
              {open.pose ? ` · ${open.pose}` : ""}
              {open.board ? ` · ${open.board}` : ""}
              {open.caption ? ` · ${open.caption}` : ""}
            </span>
            <button
              type="button"
              disabled={pending}
              onClick={() => {
                if (!armed) return setArmed(true);
                start(async () => {
                  const r = await deletePhoto(open.id);
                  if (r.ok) setOpen(null);
                });
              }}
              className="rounded-full border border-bad/40 px-3 py-1 text-bad hover:bg-bad/10"
            >
              {armed ? "tap again to delete" : "delete"}
            </button>
            <button type="button" onClick={() => setOpen(null)} className="rounded-full border border-white/20 px-3 py-1">
              close
            </button>
          </div>
        </div>
      )}
    </>
  );
}

