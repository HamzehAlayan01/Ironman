"use client";

import { pluck } from "@/lib/cello/pluck";
import { playString } from "@/lib/cello/sound";

const NAMES = ["C", "G", "D", "A"];

/**
 * The stage for the 3D cello on the path page. The canvas itself sits behind the whole room (CelloScene); this
 * block only reserves the space, takes the drag and the taps ([data-cello-stage]), and gives every string a real
 * button — the same pluck, for a keyboard or a screen reader.
 */
export function CelloHero({ heard, total }: { heard: number; total: number }) {
  return (
    <section className="relative -mx-4 md:mx-0" aria-label="The cello">
      <div
        data-cello-stage
        role="img"
        aria-label="A cello under a warm lamp. Drag to turn it, tap a string to pluck it."
        className="h-[52vh] min-h-[330px] cursor-grab select-none active:cursor-grabbing md:h-[60vh] md:min-h-[460px]"
        style={{ touchAction: "pan-y" }}
      />
      <div className="px-4 md:pointer-events-none md:absolute md:bottom-8 md:left-0 md:px-0">
        <p className="c-label">the instrument</p>
        <p className="mt-1 text-[13px] text-bone/55">
          <span className="hidden md:inline">drag to turn it · </span>tap a string, or
        </p>
        <div className="mt-2.5 flex gap-2 md:pointer-events-auto">
          {NAMES.map((n, i) => (
            <button
              key={n}
              type="button"
              onClick={() => (pluck(i), playString(i))}
              aria-label={`Pluck the ${n} string`}
              className="c-title grid size-11 place-items-center rounded-full border border-brass/30 bg-black/35 text-xl italic text-bone/85 transition hover:border-amber hover:text-amber active:scale-95"
            >
              {n}
            </button>
          ))}
        </div>
        <p className="mt-3 text-[12px] text-bone/45">
          {heard} of {total} lectures heard · scroll and the camera walks down the strings
        </p>
      </div>
    </section>
  );
}
