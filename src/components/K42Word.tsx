"use client";
import { useLayoutEffect, useRef, type ReactNode } from "react";

/** Today's session as one giant word along the bottom of the road, sized so it fills the width
 *  (never taller than `cap` × the hero's height). */
export function K42Word({ children, cap = 0.42 }: { children: ReactNode; cap?: number }) {
  const ref = useRef<HTMLHeadingElement>(null);
  useLayoutEffect(() => {
    const h = ref.current;
    const span = h?.firstElementChild as HTMLElement | null;
    if (!h || !span) return;
    const fit = () => {
      h.style.setProperty("--fs", "100px");
      const w = span.getBoundingClientRect().width;
      const pad = parseFloat(getComputedStyle(h).paddingLeft) * 2;
      const band = h.parentElement?.clientHeight ?? innerHeight;
      h.style.setProperty("--fs", `${Math.min((100 * (h.clientWidth - pad)) / w * 0.97, band * cap)}px`);
    };
    fit();
    document.fonts?.ready.then(fit);
    addEventListener("resize", fit);
    return () => removeEventListener("resize", fit);
  }, [cap]);
  return (
    <h1 ref={ref} className="k-word k-pad">
      <span>{children}</span>
    </h1>
  );
}
