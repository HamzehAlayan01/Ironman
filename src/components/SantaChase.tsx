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
    const s = {
      p: { x: W * 0.75, y: H * 0.3 } as V,
      v: { x: -60, y: 40 } as V,
      gone: 0,
      scale: 1,
      flip: 1,
      goal: { x: W * 0.3, y: H * 0.3 } as V, // where he jogs to while Zaid is far
      goalAt: 0,
      stamina: 1, // sprinting burns it; low stamina = slower, so Zaid can still catch him
      tired: 0,
      stride: 0, // running bob phase
    };
    let chew = 0; // seconds of chewing left after a catch

    const paint = (t: number) => {
      const zc = zaid.current;
      const sc = seif.current;
      if (!zc || !sc) return;
      zc.style.width = zc.style.height = `${S.z}px`;
      sc.style.width = sc.style.height = `${S.s}px`;
      zc.style.transform = `translate3d(${z.p.x - S.z / 2}px, ${z.p.y - S.z / 2}px, 0) scaleX(${z.flip})`;
      // running: bob up and down and lean into the stride, faster legs when sprinting
      const bob = Math.abs(Math.sin(s.stride)) * -S.s * 0.12;
      const lean = Math.sin(s.stride) * 9;
      sc.style.transform = `translate3d(${s.p.x - S.s / 2}px, ${s.p.y - S.s / 2 + bob}px, 0) rotate(${lean}deg) scale(${s.scale * s.flip}, ${s.scale})`;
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

      // Seif: jogs to random spots while Zaid is far; when Zaid is close he sprints toward whichever direction has the
      // most room (straight away, or veering left/right along a wall) so he never parks in a corner; sprinting burns
      // stamina, and a tired Seif is slower — that's when Zaid gets him
      if (s.gone > 0) {
        s.gone -= dt;
        if (s.gone <= 0) {
          // run back in from the edge farthest from Zaid
          const left = z.p.x > W / 2;
          s.p = { x: left ? -S.s : W + S.s, y: S.s + Math.random() * (H - 2 * S.s) };
          s.v = { x: left ? 160 : -160, y: 0 };
          s.scale = 1;
          s.stamina = 1;
          s.goalAt = 0;
        }
      } else {
        const away = { x: s.p.x - z.p.x, y: s.p.y - z.p.y };
        const d = len(away);
        const danger = d < 300;
        // room ahead: distance to the screen edge along a direction
        const room = (dx: number, dy: number) => {
          const tx = dx > 0 ? (W - s.p.x) / dx : dx < 0 ? -s.p.x / dx : 1e9;
          const ty = dy > 0 ? (H - s.p.y) / dy : dy < 0 ? -s.p.y / dy : 1e9;
          return Math.min(tx, ty);
        };
        let want: V;
        if (danger) {
          const base = Math.atan2(away.y, away.x);
          let best = { a: base, score: -1e9 };
          for (const off of [0, 0.7, -0.7, 1.3, -1.3, 1.9, -1.9]) {
            const a = base + off;
            const dx = Math.cos(a);
            const dy = Math.sin(a);
            // prefer room, prefer heading away from Zaid
            const score = Math.min(room(dx, dy), 400) - Math.abs(off) * 60;
            if (score > best.score) best = { a, score };
          }
          want = { x: Math.cos(best.a), y: Math.sin(best.a) };
        } else {
          if (now > s.goalAt || Math.hypot(s.goal.x - s.p.x, s.goal.y - s.p.y) < 40) {
            s.goal = { x: S.s + Math.random() * (W - 2 * S.s), y: S.s + Math.random() * (H - 2 * S.s) };
            s.goalAt = now + 2500 + Math.random() * 2500;
          }
          want = { x: s.goal.x - s.p.x, y: s.goal.y - s.p.y };
          const wl0 = len(want);
          want = { x: want.x / wl0, y: want.y / wl0 };
        }
        // stamina: drains while sprinting, refills while jogging; empty → tired for a moment
        if (s.tired > 0) s.tired -= dt;
        else if (danger) {
          s.stamina -= dt / 2.6;
          if (s.stamina <= 0) (s.stamina = 0, (s.tired = 1.4));
        } else s.stamina = Math.min(1, s.stamina + dt / 3);
        const k = Math.max(0.85, Math.min(1, W / 1000));
        const speed = (s.tired > 0 ? 85 : danger ? 120 + 70 * s.stamina : 105) * k;
        const turn = danger ? 5 : 2.5;
        s.v.x += (want.x * speed - s.v.x) * Math.min(1, dt * turn);
        s.v.y += (want.y * speed - s.v.y) * Math.min(1, dt * turn);
        s.p.x += s.v.x * dt;
        s.p.y += s.v.y * dt;
        // entering from off-screen is allowed; once in, stay in
        if (s.p.x > S.s / 2 && s.p.x < W - S.s / 2) clamp(s.p, S.s / 2);
        else s.p.y = Math.min(Math.max(s.p.y, S.s / 2), H - S.s / 2);
        const sp = Math.hypot(s.v.x, s.v.y);
        s.stride += dt * (6 + sp * 0.09);
        if (Math.abs(s.v.x) > 10) s.flip = s.v.x < 0 ? -1 : 1;
      }

      // Zaid: head for Seif (or wander while chewing / waiting for the respawn)
      if (chew > 0) chew -= dt;
      const target = s.gone > 0 ? { x: W / 2 + Math.sin(t * 0.7) * W * 0.3, y: H / 2 + Math.cos(t * 0.5) * H * 0.3 } : s.p;
      const to = { x: target.x - z.p.x, y: target.y - z.p.y };
      const dz = len(to);
      // small screens leave Seif less room: slow Zaid down more than Seif there
      const zs = chew > 0 ? 25 : 140 * Math.max(0.7, Math.min(1, W / 1000));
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
