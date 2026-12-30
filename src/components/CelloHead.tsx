import type { ReactNode } from "react";
import { FitTitle } from "./CelloChrome";
import { Manuscript, type ManuscriptPiece } from "./Manuscript";

/** Every cello page opens with an oxblood band: a lede top-left, a manuscript hung on it, and the title — huge and
 *  fitted to the width (`fit`), or a big serif heading for long titles. The path page uses `hero` (full height). */
export function CelloHead({
  title,
  lede,
  ms,
  tilt = -2,
  hero = false,
  fit = true,
  children,
}: {
  title: ReactNode;
  lede?: ReactNode;
  ms?: ManuscriptPiece;
  tilt?: number;
  hero?: boolean;
  fit?: boolean;
  children?: ReactNode;
}) {
  return (
    <section className={`c-ox ${hero ? "c-hero" : "c-head"} relative`}>
      {lede && <div className="c-lede">{lede}</div>}
      {hero && (
        <div className="c-cue" aria-hidden>
          scroll
          <i />
        </div>
      )}
      {ms && (
        <div className={`c-hang ${hero ? "" : "c-hang-sm"}`}>
          <Manuscript piece={ms} tilt={tilt} frame={hero} />
        </div>
      )}
      {children}
      {fit ? (
        <FitTitle phone={hero ? 18 : 19} cap={hero ? 0.5 : 0.4} className={hero ? "" : "!text-left"}>
          {title}
        </FitTitle>
      ) : (
        <div className="absolute inset-x-0 bottom-0 z-[2] px-[var(--pad)] pb-8">
          <h1 className="c-h2 max-w-[22ch]">{title}</h1>
        </div>
      )}
    </section>
  );
}

/** A section heading on ink: eyebrow, big serif title (em = gilt italic), a gilt rule. */
export function CSec({ eyebrow, title, children, className = "", id }: { eyebrow?: ReactNode; title?: ReactNode; children?: ReactNode; className?: string; id?: string }) {
  return (
    <section id={id} className={`c-sec ${className}`}>
      {eyebrow && <p className="c-eyebrow c-rv">{eyebrow}</p>}
      {title && <h2 className="c-h2 c-rv">{title}</h2>}
      {(eyebrow || title) && <div className="c-rule" />}
      {children}
    </section>
  );
}

const R: [number, string][] = [
  [100, "C"],
  [90, "XC"],
  [50, "L"],
  [40, "XL"],
  [10, "X"],
  [9, "IX"],
  [5, "V"],
  [4, "IV"],
  [1, "I"],
];
export function roman(n: number) {
  let s = "";
  for (const [v, r] of R) while (n >= v) ((s += r), (n -= v));
  return s;
}
