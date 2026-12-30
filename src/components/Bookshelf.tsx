"use client";

// The reading room's shelf (his pick, 30 Dec — after the VHS Archive design, its method, not its look): books stand on a
// curved arc that recedes into depth, spines smaller, darker and tighter toward both edges; the one in front turns 90°
// to show its cover. Drag, the arrows, ←/→ or a sideways scroll move it; a click on another book brings it forward; a
// click on the front book grows a sheet of paper out of its cover and opens the book's page.
// Plain CSS 3D (no three.js), one requestAnimationFrame loop while it's on screen, a spring toward the target, no fades.
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { CLOTH, type ShelfBook } from "@/lib/shelf";

const MON = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"];
const fmt = (n: number) => n.toLocaleString("en-US");
const sstep = (x: number) => x * x * (3 - 2 * x);
const B = (r: number) => (Math.abs(r) < 1 ? (r + Math.sin(Math.PI * r) / Math.PI) / 2 : Math.sign(r) * 0.5);
const surname = (a: string | null) => (a ? a.split(" ").slice(-1)[0] : "");
/** Spine thickness as a share of the book's height: page count decides, like a real shelf. */
const thick = (b: ShelfBook) => (b.unit === "min" ? 0.11 : Math.min(0.2, 0.075 + 0.11 * Math.min(1, b.pages / 1000)));

function statusLine(b: ShelfBook) {
  if (b.state === "done") return b.note;
  if (b.state === "reading")
    return `${b.note} · ${b.unit === "min" ? `${fmt(b.current)} of ${fmt(b.pages)} min` : `page ${fmt(b.current)} of ${fmt(b.pages)}`} — ${Math.round((b.current / b.pages) * 100)}%`;
  return `${b.note} · ${b.state === "next" ? "up next" : "not started"} — ${fmt(b.pages)} ${b.unit}`;
}

function Emblem({ i, color }: { i: number; color: string }) {
  const s = [
    <g key="a">
      <circle cx="50" cy="50" r="34" fill="none" stroke={color} strokeWidth="2" />
      <circle cx="50" cy="50" r="20" fill={color} />
    </g>,
    <path key="b" d="M50 10 L60 40 L92 40 L66 58 L76 90 L50 70 L24 90 L34 58 L8 40 L40 40Z" fill="none" stroke={color} strokeWidth="2.2" />,
    <g key="c" fill="none" stroke={color}>
      <path d="M10 60 Q30 30 50 60 T90 60" strokeWidth="2.4" />
      <path d="M10 74 Q30 44 50 74 T90 74" strokeWidth="1.4" />
    </g>,
    <g key="d">
      <rect x="22" y="22" width="56" height="56" transform="rotate(45 50 50)" fill="none" stroke={color} strokeWidth="2" />
      <circle cx="50" cy="50" r="6" fill={color} />
    </g>,
  ][i % 4];
  return (
    <svg viewBox="0 0 100 100" className="bs-emb" aria-hidden>
      {s}
    </svg>
  );
}

/** The front cover: his chosen cover if there is one, else a typeset cloth cover (three styles). */
export function ShelfCover({ b, className = "" }: { b: ShelfBook; className?: string }) {
  const [c, g] = CLOTH[b.cloth];
  if (b.cover)
    return (
      <div className={`bs-cv bs-img ${className}`} style={{ ["--c" as string]: c }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={b.cover} alt="" draggable={false} loading="lazy" />
      </div>
    );
  if (b.tpl === 1)
    return (
      <div className={`bs-cv t1 ${className}`} style={{ ["--c" as string]: c, ["--g" as string]: g }}>
        <div className="in">
          <span className="pub">htc library</span>
          <span />
          <span className="au2">{b.author}</span>
        </div>
        <div className="bandc">
          <span className="ti">{b.title}</span>
        </div>
      </div>
    );
  if (b.tpl === 2)
    return (
      <div className={`bs-cv t3 ${className}`} style={{ ["--c" as string]: c, ["--g" as string]: g }}>
        <div className="in">
          <span className="pub">{b.unit === "min" ? "audiobook" : `${fmt(b.pages)} pages`}</span>
          <span className="ti">{b.title}</span>
          <span className="au2">{b.author}</span>
        </div>
      </div>
    );
  return (
    <div className={`bs-cv t2 ${className}`} style={{ ["--c" as string]: c, ["--g" as string]: g }}>
      <div className="in">
        <span className="au2">{b.author}</span>
        <span className="ti">{b.title}</span>
        <Emblem i={b.cloth} color={g} />
      </div>
    </div>
  );
}

type Swap = { i: number; dir: number; n: number };

export function Bookshelf({
  books,
  start,
  ruler,
  status,
  todayAt,
}: {
  books: ShelfBook[];
  start: number;
  ruler: "pages" | "year";
  status?: ReactNode;
  /** Where today sits on the year ruler, 0–1 (0 before 2027 — December counts toward it). */
  todayAt?: number;
}) {
  const router = useRouter();
  const root = useRef<HTMLElement>(null);
  const shelfEl = useRef<HTMLDivElement>(null);
  const probe = useRef<HTMLDivElement>(null);
  const nodes = useRef<(HTMLDivElement | null)[]>([]);
  const ring = useRef<HTMLAnchorElement>(null);
  const cur = useRef<HTMLDivElement>(null);
  const st = useRef({ s: start, T: start, drag: false, moved: false, x0: 0, T0: 0, mx: 0, my: 0, tx: 0, ty: 0, cx: 0, cy: 0, hover: false });
  const [active, setActive] = useState(start);
  const [cap, setCap] = useState<{ now: Swap; old: Swap | null }>({ now: { i: start, dir: 1, n: 0 }, old: null });
  const [ready, setReady] = useState(false);
  const n = books.length;

  const go = (i: number) => {
    st.current.T = Math.max(0, Math.min(n - 1, i));
  };

  const open = (i: number) => {
    const b = books[i];
    const face = nodes.current[i]?.querySelector(".bs-cv") as HTMLElement | null;
    const r = face?.getBoundingClientRect();
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!r || reduce) return router.push(b.href);
    const sheet = document.createElement("div");
    sheet.className = "bs-sheet";
    document.body.appendChild(sheet);
    sheet.animate(
      [
        { clipPath: `inset(${r.top}px ${innerWidth - r.right}px ${innerHeight - r.bottom}px ${r.left}px round 3px)` },
        { clipPath: "inset(0 round 0)" },
      ],
      { duration: 720, easing: "cubic-bezier(.76,0,.18,1)", fill: "forwards" },
    ).onfinish = () => {
      router.push(b.href);
      // the book's page paints over it; take the sheet away a moment later either way
      setTimeout(() => sheet.remove(), 1800);
    };
  };

  useEffect(() => {
    const el = root.current;
    const sh = shelfEl.current;
    if (!el || !sh) return;
    const s = st.current;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
    let H = 1;
    let W = 1;
    let d = 1;
    let gap = 1;
    let U = 1;
    const P = 1400;
    let XS: number[] = [];
    let ws: number[] = [];
    let centres: number[] = [];
    const measure = () => {
      H = probe.current?.getBoundingClientRect().height || 300;
      W = el.clientWidth || innerWidth;
      d = H * 0.667;
      gap = H * 0.028;
      U = H * (W < 768 ? 1.05 : 1.3);
      XS = [];
      let acc = 0;
      for (let u = 0; u <= 3 * U; u += 2) {
        XS.push(acc);
        acc += 2 / (1 + Math.pow(u / U, 1.6));
      }
      ws = books.map((b) => H * thick(b));
      centres = [];
      let c = 0;
      ws.forEach((w) => {
        centres.push(c + w / 2);
        c += w + gap;
      });
    };
    const xsc = (u: number) => Math.sign(u) * (XS[Math.min(XS.length - 1, Math.round(Math.abs(u) / 2))] ?? 0);
    const scl = (u: number) => 1 / (1 + Math.pow(Math.abs(u) / U, 1.6));
    measure();

    let raf = 0;
    let last = 0;
    let on = true;
    let shown = -1;
    let tiltX = 0;
    let tiltY = 0;
    const frame = (now: number) => {
      raf = 0;
      if (!on || document.hidden) return;
      const dt = Math.min(0.05, last ? (now - last) / 1000 : 0.016);
      last = now;
      const instant = reduce.matches;
      s.s = instant ? s.T : s.s + (s.T - s.s) * (1 - Math.exp(-dt * (s.drag ? 18 : 5.2)));
      const i0 = Math.max(0, Math.min(n - 1, Math.floor(s.s)));
      const i1 = Math.min(n - 1, i0 + 1);
      const f = s.s - i0;
      const cs = centres[i0] + (centres[i1] - centres[i0]) * f;
      const wa = ws[i0] + (ws[i1] - ws[i0]) * f;
      const box = sh.getBoundingClientRect();
      const cy = box.top + box.height / 2;
      const cxs = box.left + box.width / 2;
      const onCover = s.hover && Math.abs(s.mx - cxs) < d * 0.55 && Math.abs(s.my - cy) < H * 0.55 && Math.abs(s.T - s.s) < 0.3;
      const k7 = instant ? 1 : 1 - Math.exp(-dt * 7);
      tiltY += ((onCover ? ((s.mx - cxs) / (d * 0.55)) * 8 : s.hover ? ((s.mx - cxs) / W) * 4 : 0) - tiltY) * k7;
      tiltX += ((onCover ? (-(s.my - cy) / (H / 2)) * 5 : 0) - tiltX) * k7;
      nodes.current.forEach((node, i) => {
        if (!node) return;
        const r = i - s.s;
        const o = sstep(Math.max(0, 1 - Math.abs(r)));
        const u = centres[i] - cs + (d - wa + 1.4 * gap) * B(r);
        if (Math.abs(u) > U * 1.95) {
          node.style.visibility = "hidden";
          return;
        }
        node.style.visibility = "";
        const sc = scl(u);
        const k = 1 / sc;
        const z = P * (1 - k) + o * H * 0.1;
        const x = xsc(u) * k;
        const y = (H * 0.5 * (1 - sc) * 0.42 + o * H * 0.012) * k;
        const ry = Math.sign(u) * Math.min(1, Math.abs(u) / U) * 26 * (1 - o) - 90 * o + tiltY * o;
        node.style.transform = `translate3d(${x}px,${y}px,${z}px) rotateX(${tiltX * o}deg) rotateY(${ry}deg)`;
        node.style.zIndex = String(Math.round(3000 + z));
        (node.children[0] as HTMLElement).style.setProperty("--shade", String(Math.min(0.6, o * 0.55 + (1 - sc) * 0.34)));
        (node.children[1] as HTMLElement).style.setProperty("--shade", String((1 - o) * 0.82));
      });
      const ri = Math.round(s.s);
      if (ri !== shown) {
        const dir = Math.sign(s.T - s.s) || 1;
        if (shown >= 0) setCap((c) => ({ now: { i: ri, dir, n: c.now.n + 1 }, old: { ...c.now, dir } }));
        shown = ri;
        setActive(ri);
      }
      if (ring.current) {
        ring.current.style.left = `${cxs - d / 2 - 8}px`;
        ring.current.style.top = `${box.top - el.getBoundingClientRect().top + box.height / 2 + H * 0.36}px`;
        ring.current.style.setProperty("--k", String(books[ri]?.state === "reading" ? sstep(Math.max(0, 1 - Math.abs(s.T - s.s) * 3)) : 0));
      }
      if (cur.current) {
        const k16 = 1 - Math.exp(-16 * dt);
        s.cx += (s.mx - s.cx) * k16;
        s.cy += (s.my - s.cy) * k16;
        cur.current.style.transform = `translate(${s.cx}px,${s.cy}px)`;
        cur.current.classList.toggle("open", onCover);
        cur.current.classList.toggle("on", s.hover);
      }
      raf = requestAnimationFrame(frame);
    };
    const wake = () => {
      if (!raf && on) {
        last = 0;
        raf = requestAnimationFrame(frame);
      }
    };

    // input
    const down = (e: PointerEvent) => {
      s.drag = true;
      s.moved = false;
      s.x0 = e.clientX;
      s.T0 = s.T;
    };
    const move = (e: PointerEvent) => {
      s.mx = e.clientX;
      s.my = e.clientY;
      if (!s.drag) return;
      const dx = e.clientX - s.x0;
      if (Math.abs(dx) > 5) s.moved = true;
      if (s.moved) s.T = Math.max(0, Math.min(n - 1, s.T0 - dx / (H * 0.14 + gap)));
    };
    const up = () => {
      if (!s.drag) return;
      s.drag = false;
      s.T = Math.round(s.T);
      setTimeout(() => (s.moved = false), 0);
    };
    let wt: ReturnType<typeof setTimeout> | undefined;
    const wheel = (e: WheelEvent) => {
      // only sideways scrolling (trackpads, shift+wheel) moves the shelf; up/down scrolls the page as usual
      const dx = e.shiftKey ? e.deltaY : e.deltaX;
      if (Math.abs(dx) < Math.abs(e.deltaY) && !e.shiftKey) return;
      e.preventDefault();
      s.T = Math.max(0, Math.min(n - 1, s.T + (dx / (H * 0.14 + gap)) * 0.5));
      clearTimeout(wt);
      wt = setTimeout(() => (s.T = Math.round(s.T)), 160);
    };
    const enter = () => (s.hover = true);
    const leave = () => (s.hover = false);
    const key = (e: KeyboardEvent) => {
      if (!s.hover && !el.contains(document.activeElement)) return;
      if (e.key === "ArrowLeft") go(Math.round(s.T) - 1);
      else if (e.key === "ArrowRight") go(Math.round(s.T) + 1);
      else return;
      e.preventDefault();
    };
    sh.addEventListener("pointerdown", down);
    window.addEventListener("pointermove", move, { passive: true });
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
    sh.addEventListener("wheel", wheel, { passive: false });
    sh.addEventListener("pointerenter", enter);
    sh.addEventListener("pointerleave", leave);
    window.addEventListener("keydown", key);
    const ro = new ResizeObserver(() => {
      measure();
      wake();
    });
    ro.observe(el);
    const io = new IntersectionObserver(([e]) => {
      on = e.isIntersecting;
      if (on) wake();
    });
    io.observe(el);
    const vis = () => !document.hidden && wake();
    document.addEventListener("visibilitychange", vis);
    wake();
    setReady(true);
    return () => {
      on = false;
      cancelAnimationFrame(raf);
      sh.removeEventListener("pointerdown", down);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
      sh.removeEventListener("wheel", wheel);
      sh.removeEventListener("pointerenter", enter);
      sh.removeEventListener("pointerleave", leave);
      window.removeEventListener("keydown", key);
      ro.disconnect();
      io.disconnect();
      document.removeEventListener("visibilitychange", vis);
      document.querySelectorAll(".bs-sheet").forEach((x) => x.remove());
    };
    // books only change on a new page render
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [books]);

  // the old caption leaves after its slide
  useEffect(() => {
    if (!cap.old) return;
    const t = setTimeout(() => setCap((c) => ({ ...c, old: null })), 680);
    return () => clearTimeout(t);
  }, [cap.old]);

  const b = books[active] ?? books[0];
  if (!b) return null;
  const lines = (x: Swap, cls: string) => {
    const bk = books[x.i];
    return {
      t: <span key={`t${x.n}`} className={`bs-ln ${cls}`} style={{ ["--dir" as string]: x.dir }}>{bk.title}</span>,
      s: (
        <span key={`s${x.n}`} className={`bs-ln ${cls}`} style={{ ["--dir" as string]: x.dir }}>
          {bk.author ?? ""}
        </span>
      ),
      y: (
        <span key={`y${x.n}`} className={`bs-ln ${cls}`} style={{ ["--dir" as string]: x.dir }}>
          {statusLine(bk)}
        </span>
      ),
    };
  };
  const now = lines(cap.now, cap.old ? "in" : "");
  const old = cap.old ? lines(cap.old, "out") : null;

  return (
    <section ref={root} className={`bs ${ready ? "ready" : ""}`} aria-label="the shelf" tabIndex={-1}>
      <div ref={probe} className="bs-probe" aria-hidden />
      <div className="bs-floor" aria-hidden />
      <div ref={shelfEl} className="bs-shelf">
        <div className="bs-stage">
          {books.map((bk, i) => {
            const [c, g] = CLOTH[bk.cloth];
            const name = bk.title.length > 24 ? bk.title.replace(/^The /, "") : bk.title;
            return (
              <div
                key={bk.key}
                ref={(x) => {
                  nodes.current[i] = x;
                }}
                className="bs-bk"
                style={{ ["--f" as string]: thick(bk), ["--len" as string]: Math.max(6, name.length) }}
                onClick={() => {
                  if (st.current.moved) return;
                  // any book opens its page: one further along comes to the front first, then opens
                  if (Math.abs(i - st.current.s) < 0.5) open(i);
                  else {
                    go(i);
                    router.prefetch(bk.href);
                    setTimeout(() => open(i), window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 560);
                  }
                }}
                onPointerEnter={() => Math.abs(i - st.current.s) < 0.5 && router.prefetch(bk.href)}
              >
                <div className={`bs-face bs-sp ${bk.state === "proof" ? "proof" : ""}`} style={{ ["--c" as string]: c, ["--g" as string]: g }}>
                  {bk.state === "reading" && <i className="rib" />}
                  <i className="band" />
                  <b className="st">{name}</b>
                  <span className="au">{surname(bk.author)}</span>
                  <i className="mk">htc</i>
                </div>
                <ShelfCover b={bk} className="bs-face" />
              </div>
            );
          })}
        </div>
      </div>
      <Link ref={ring} href={b.href} className="bs-ring" aria-label={`log ${b.unit} for ${b.title}`}>
        +
      </Link>

      <div className="bs-cap">
        <div className="bs-mask bs-t">
          {old?.t}
          {now.t}
        </div>
        <div className="bs-mask bs-s">
          {old?.s}
          {now.s}
        </div>
        <div className="bs-rule" />
        <div className="bs-mask bs-y">
          {old?.y}
          {now.y}
        </div>
      </div>
      <button type="button" className="bs-arw l" aria-label="previous book" onClick={() => go(Math.round(st.current.T) - 1)}>
        <svg width="24" height="12" viewBox="0 0 24 12" fill="none" stroke="currentColor" strokeWidth="1.2">
          <path d="M6 1L1 6l5 5M1 6h23" />
        </svg>
      </button>
      <button type="button" className="bs-arw r" aria-label="next book" onClick={() => go(Math.round(st.current.T) + 1)}>
        <svg width="24" height="12" viewBox="0 0 24 12" fill="none" stroke="currentColor" strokeWidth="1.2">
          <path d="M18 1l5 5-5 5M23 6H0" />
        </svg>
      </button>

      {status && <div className="bs-status">{status}</div>}
      {ruler === "pages" ? <PagesRuler b={b} /> : <YearRuler b={b} books={books} todayAt={todayAt ?? 0} onPick={go} />}

      <div ref={cur} className="bs-cur" aria-hidden>
        <div className="rg" />
        <div className="dt" />
        <div className="lb">
          OPEN
          <br />
          افتح
        </div>
      </div>
    </section>
  );
}

function PagesRuler({ b }: { b: ShelfBook }) {
  const p = b.pages;
  const step = p > 900 ? 50 : p > 300 ? 25 : p > 120 ? 10 : 5;
  const lab = step * 4;
  const ticks: ReactNode[] = [];
  for (let k = 0; k <= p; k += step)
    ticks.push(<i key={`t${k}`} className={`tk ${k % lab ? "" : "big"}`} style={{ left: `${(k / p) * 100}%` }} />);
  const labels: ReactNode[] = [];
  for (let k = 0; k <= p; k += lab)
    if (k / p < 0.93) labels.push(<span key={`l${k}`} className={`yl ${(k / lab) % 2 ? "odd" : ""}`} style={{ left: `${(k / p) * 100}%` }}>{k === 0 ? (b.unit === "min" ? "0 MIN" : "P. 0") : fmt(k)}</span>);
  const at = (Math.min(b.current, p) / p) * 100;
  return (
    <div className="bs-ruler" aria-label={`${b.current} of ${p} ${b.unit}`}>
      <div className="line" />
      {ticks}
      {labels}
      <span className="yl end">{fmt(p)}</span>
      <div className="done" style={{ width: `${at}%` }} />
      <div className="dot" style={{ left: `${at}%` }} />
      {b.mark != null && b.mark > b.current && (
        <>
          <div className="goal" style={{ left: `${(b.mark / p) * 100}%` }} />
          <span className="now" style={{ left: `${(b.mark / p) * 100}%` }}>
            TODAY&apos;S MARK
          </span>
        </>
      )}
    </div>
  );
}

function YearRuler({ b, books, todayAt, onPick }: { b: ShelfBook; books: ShelfBook[]; todayAt: number; onPick: (i: number) => void }) {
  const pos = (s: ShelfBook["slot"]) => (s ? ((s.month - 1) * 2 + (s.part === 0 ? 1 : s.part === 1 ? 0.5 : 1.5)) / 24 : 0);
  const ticks = [...Array(25)].map((_, k) => <i key={k} className={`tk ${k % 2 ? "" : "big"}`} style={{ left: `${(k / 24) * 100}%` }} />);
  const done = books.filter((x) => x.state === "done");
  return (
    <div
      className="bs-ruler year"
      onClick={(e) => {
        const r = e.currentTarget.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width;
        let best = 0;
        books.forEach((bk, i) => {
          if (Math.abs(pos(bk.slot) - x) < Math.abs(pos(books[best].slot) - x)) best = i;
        });
        onPick(best);
      }}
    >
      <div className="line" />
      {ticks}
      {MON.map((m, k) => (
        <span key={m} className={`yl ${k % 2 ? "odd" : ""}`} style={{ left: `${((k + 0.5) / 12) * 100}%` }}>
          {m}
        </span>
      ))}
      {done.map((x) => (
        <i key={x.key} className="lit" style={{ left: `${pos(x.slot) * 100}%` }} />
      ))}
      <div className="dot" style={{ left: `${pos(b.slot) * 100}%` }} />
      <span className="now" style={{ left: `${todayAt * 100}%` }}>
        TODAY
      </span>
    </div>
  );
}
