"use client";

import { useEffect, useRef, useState } from "react";

// The Secret Santa background (his ask, 15 Dec): Zaid's face chases Seif's around the screen, jaw chomping, and eats
// him when he catches up ("pacman type"). Seif flees and gets cornered; eaten, he respawns in the far corner. Two
// small faces float over the page (under the PIN sheet) and never catch a tap. Pauses when the tab is hidden, sits
// still under reduced motion.

type V = { x: number; y: number };

export function SantaChase() {
  const zaid = useRef<HTMLDivElement>(null);
  const seif = useRef<HTMLDivElement>(null);
  const [eaten, setEaten] = useState(0);
  const [nom, setNom] = useState<{ x: number; y: number; k: number } | null>(null);

  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let W = window.innerWidth;
    let H = window.innerHeight;
    const sizes = () => {
      const s = Math.max(0.75, Math.min(1, W / 900));
      return { z: Math.round(88 * s), s: Math.round(64 * s) };
    };
    let S = sizes();
    const z = { p: { x: W * 0.15, y: H * 0.7 } as V, v: { x: 0, y: 0 } as V, flip: 1 };
    const s = { p: { x: W * 0.75, y: H * 0.3 } as V, v: { x: -40, y: 30 } as V, gone: 0, scale: 1 };
    let chew = 0; // seconds of chewing left after a catch

    const paint = (t: number) => {
      const zc = zaid.current;
      const sc = seif.current;
      if (!zc || !sc) return;
      zc.style.width = zc.style.height = `${S.z}px`;
      sc.style.width = sc.style.height = `${S.s}px`;
      zc.style.transform = `translate3d(${z.p.x - S.z / 2}px, ${z.p.y - S.z / 2}px, 0) scaleX(${z.flip})`;
      sc.style.transform = `translate3d(${s.p.x - S.s / 2}px, ${s.p.y - S.s / 2}px, 0) scale(${s.scale})`;
      sc.style.opacity = String(s.gone > 0 ? 0 : 1);
      // the jaw: fast when chasing, faster while chewing
      const rate = chew > 0 ? 16 : 9;
      const open = Math.abs(Math.sin(t * rate)) * (chew > 0 ? 0.9 : 0.65);
      zc.style.setProperty("--jaw", open.toFixed(3));
    };
    paint(0);
    if (reduced) return;

    const len = (a: V) => Math.hypot(a.x, a.y) || 1;
    const clamp = (o: V, r: number) => {
      o.x = Math.min(Math.max(o.x, r), W - r);
      o.y = Math.min(Math.max(o.y, r), H - r);
    };

    let raf = 0;
    let last = performance.now();
    const t0 = last;
    const step = (now: number) => {
      raf = requestAnimationFrame(step);
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const t = (now - t0) / 1000;

      // Seif: flee from Zaid, steer off the walls, a little wobble; panics (faster) when Zaid is close
      if (s.gone > 0) {
        s.gone -= dt;
        if (s.gone <= 0) {
          // respawn in the corner farthest from Zaid
          const cx = z.p.x < W / 2 ? W - S.s : S.s;
          const cy = z.p.y < H / 2 ? H - S.s : S.s;
          s.p = { x: cx, y: cy };
          s.v = { x: 0, y: 0 };
          s.scale = 1;
        }
      } else {
        const away = { x: s.p.x - z.p.x, y: s.p.y - z.p.y };
        const d = len(away);
        const panic = Math.max(0, 1 - d / 320);
        const want = { x: (away.x / d) * (1 + panic), y: (away.y / d) * (1 + panic) };
        const m = S.s * 1.6; // wall push
        if (s.p.x < m) want.x += (m - s.p.x) / m * 1.6;
        if (s.p.x > W - m) want.x -= (s.p.x - (W - m)) / m * 1.6;
        if (s.p.y < m) want.y += (m - s.p.y) / m * 1.6;
        if (s.p.y > H - m) want.y -= (s.p.y - (H - m)) / m * 1.6;
        want.x += Math.sin(t * 1.3) * 0.35;
        want.y += Math.cos(t * 1.1) * 0.35;
        const speed = 70 + 70 * panic;
        const wl = len(want);
        s.v.x += ((want.x / wl) * speed - s.v.x) * Math.min(1, dt * 3);
        s.v.y += ((want.y / wl) * speed - s.v.y) * Math.min(1, dt * 3);
        s.p.x += s.v.x * dt;
        s.p.y += s.v.y * dt;
        clamp(s.p, S.s / 2);
      }

      // Zaid: head for Seif (or wander while chewing / waiting for the respawn)
      if (chew > 0) chew -= dt;
      const target = s.gone > 0 ? { x: W / 2 + Math.sin(t * 0.7) * W * 0.3, y: H / 2 + Math.cos(t * 0.5) * H * 0.3 } : s.p;
      const to = { x: target.x - z.p.x, y: target.y - z.p.y };
      const dz = len(to);
      const zs = chew > 0 ? 25 : 128;
      z.v.x += ((to.x / dz) * zs - z.v.x) * Math.min(1, dt * 4);
      z.v.y += ((to.y / dz) * zs - z.v.y) * Math.min(1, dt * 4);
      z.p.x += z.v.x * dt;
      z.p.y += z.v.y * dt;
      clamp(z.p, S.z / 2);
      if (Math.abs(z.v.x) > 8) z.flip = z.v.x < 0 ? -1 : 1;

      // the catch
      if (s.gone <= 0 && Math.hypot(s.p.x - z.p.x, s.p.y - z.p.y) < (S.z + S.s) * 0.38) {
        s.gone = 1.6;
        chew = 1.1;
        setEaten((n) => n + 1);
        setNom({ x: z.p.x, y: z.p.y - S.z * 0.7, k: now });
      }
      paint(t);
    };
    const start = () => {
      cancelAnimationFrame(raf);
      last = performance.now();
      raf = requestAnimationFrame(step);
    };
    const onVis = () => (document.hidden ? cancelAnimationFrame(raf) : start());
    const onResize = () => {
      W = window.innerWidth;
      H = window.innerHeight;
      S = sizes();
    };
    start();
    document.addEventListener("visibilitychange", onVis);
    window.addEventListener("resize", onResize);
    return () => {
      cancelAnimationFrame(raf);
      document.removeEventListener("visibilitychange", onVis);
      window.removeEventListener("resize", onResize);
    };
  }, []);

  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 z-30 overflow-hidden">
      <div ref={seif} className="santa-seif">
        <img src="/santa/f-seif.jpg" alt="" draggable={false} />
      </div>
      <div ref={zaid} className="santa-zaid">
        <span className="santa-mouth" />
        <span className="santa-jaw santa-jaw--top" />
        <span className="santa-jaw santa-jaw--bottom" />
      </div>
      {nom && (
        <span key={nom.k} className="santa-nom" style={{ left: nom.x, top: nom.y }}>
          nom
        </span>
      )}
      {eaten > 0 && (
        <span className="santa-tally">
          Zaid ate Seif ×{eaten}
        </span>
      )}
    </div>
  );
}
