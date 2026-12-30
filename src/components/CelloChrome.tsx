"use client";
// The cello room's quiet motion, all in one place: a candle glow that follows the pointer (and flares when a right
// answer "plucks" — the old strings' event), ink that writes in and sections that rise as they scroll into view, and
// the huge hero title fitted to the width. Everything is off under reduced motion; without JS the room is just still.
import { usePathname } from "next/navigation";
import { useEffect, useLayoutEffect, useRef } from "react";
import { PLUCK_EVENT } from "@/lib/cello/pluck";

export function CelloChrome() {
  const path = usePathname();
  const candle = useRef<HTMLDivElement>(null);

  // reveal: .c-rv sections, manuscripts (.ms) and the medallion wreaths (.c-meds). Pages stream in after this layout
  // mounts (loading.tsx), so new elements are picked up by a MutationObserver too.
  useEffect(() => {
    const root = document.querySelector(".cello");
    if (!root) return;
    root.classList.add("c-js");
    const SEL = ".c-rv:not(.in), .ms:not(.in), .c-meds:not(.in)";
    const still = !("IntersectionObserver" in window) || matchMedia("(prefers-reduced-motion: reduce)").matches;
    const seen = new WeakSet<Element>();
    const io = still
      ? null
      : new IntersectionObserver(
          (es) =>
            es.forEach((e) => {
              if (e.isIntersecting) {
                e.target.classList.add("in");
                io!.unobserve(e.target);
              }
            }),
          { rootMargin: "0px 0px -8% 0px", threshold: 0.08 },
        );
    const scan = () =>
      root.querySelectorAll(SEL).forEach((e) => {
        if (seen.has(e)) return;
        seen.add(e);
        if (io) io.observe(e);
        else e.classList.add("in");
      });
    scan();
    let raf = 0;
    const mo = new MutationObserver(() => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(scan);
    });
    mo.observe(root, { childList: true, subtree: true });
    return () => {
      mo.disconnect();
      io?.disconnect();
      cancelAnimationFrame(raf);
    };
  }, [path]);

  // candle + flare
  useEffect(() => {
    const el = candle.current;
    if (!el || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let raf = 0;
    let x = 72;
    let y = 30;
    const move = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      x = (e.clientX / innerWidth) * 100;
      y = (e.clientY / innerHeight) * 100;
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        el.style.setProperty("--mx", `${x}%`);
        el.style.setProperty("--my", `${y}%`);
      });
    };
    let t = 0;
    const flare = () => {
      el.style.setProperty("--flare", "1");
      clearTimeout(t);
      t = window.setTimeout(() => el.style.setProperty("--flare", "0"), 380);
    };
    addEventListener("pointermove", move, { passive: true });
    addEventListener(PLUCK_EVENT, flare);
    return () => {
      removeEventListener("pointermove", move);
      removeEventListener(PLUCK_EVENT, flare);
      cancelAnimationFrame(raf);
      clearTimeout(t);
    };
  }, []);

  return (
    <>
      <div ref={candle} className="c-candle" aria-hidden />
      <div className="c-vignette" aria-hidden />
    </>
  );
}

/** The huge title at the bottom of an oxblood band, sized so its one line fills the width (desktop). */
export function FitTitle({ children, phone = 20, cap = 0.5, className = "" }: { children: React.ReactNode; phone?: number; cap?: number; className?: string }) {
  const ref = useRef<HTMLHeadingElement>(null);
  useLayoutEffect(() => {
    const h = ref.current;
    if (!h) return;
    const span = h.firstElementChild as HTMLElement | null;
    const fit = () => {
      if (!span) return;
      h.style.setProperty("white-space", "nowrap");
      h.style.setProperty("--fs", "100px");
      const w = span.getBoundingClientRect().width;
      const avail = h.clientWidth - 2 * parseFloat(getComputedStyle(h).paddingLeft);
      const band = h.parentElement?.clientHeight ?? innerHeight;
      const fs = Math.min(100 * (avail / w) * 0.98, innerHeight * 0.5, band * (innerWidth <= 860 && cap < 0.5 ? cap * 0.68 : cap));
      // a long title on a phone: wrap at a readable size instead of shrinking to nothing
      if (fs < (innerWidth * phone) / 200) {
        h.style.setProperty("white-space", "normal");
        h.style.setProperty("--fs", `${phone}vw`);
      } else h.style.setProperty("--fs", `${fs}px`);
    };
    fit();
    document.fonts?.ready.then(fit);
    addEventListener("resize", fit);
    return () => removeEventListener("resize", fit);
  }, [phone, cap]);
  return (
    <h1 ref={ref} className={`c-fit ${className}`}>
      <span>{children}</span>
    </h1>
  );
}
