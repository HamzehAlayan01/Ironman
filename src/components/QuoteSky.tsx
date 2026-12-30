"use client";
import dynamic from "next/dynamic";
import { useEffect, useState } from "react";

const GL = dynamic(() => import("./QuoteSkyGL"), { ssr: false });

/**
 * Mounts the WebGL sky only where this quote card is the one on screen:
 * the sidebar quote on desktop, the Today quote on phones (no sidebar there).
 */
export function QuoteSky({ where }: { where: "desktop" | "mobile" | "both" }) {
  const [on, setOn] = useState(false);
  useEffect(() => {
    const mq = matchMedia("(min-width: 1024px)");
    const check = () => setOn(where === "both" ? true : where === "desktop" ? mq.matches : !mq.matches);
    check();
    mq.addEventListener("change", check);
    return () => mq.removeEventListener("change", check);
  }, [where]);
  return on ? <GL /> : null;
}
