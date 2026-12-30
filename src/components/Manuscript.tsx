// Handwritten music manuscripts hung around the cello room (his ask, 30 Dec: "like musicians keep old hand-written rare
// pieces of music as paintings"). Real music, copied out by hand for the room — never a forged autograph or signature:
// the label under each one says what it is and that it's a copy. Drawn in SVG: deckled, foxed paper; sepia ink that
// wobbles like a quill (a displacement filter); staves, clef, key, notes. The ink writes itself in when it scrolls into
// view (CReveal adds .in). Server component — no state.
import type { ReactNode } from "react";

type Dur = 16 | 8 | 4 | "4." | 2 | 1;
type N = [string, Dur];
type Piece = {
  title: string;
  label: string;
  key: number[]; // staff steps that carry a sharp
  time?: [number, number];
  bars: N[][];
  w: number;
  h: number;
  chant?: boolean;
};

// bass clef steps: G2 = bottom line (0) … C4 = first ledger line above (10)
const STEP: Record<string, number> = { E2: -2, F2: -1, G2: 0, A2: 1, B2: 2, C3: 3, D3: 4, E3: 5, F3: 6, "F#3": 6, G3: 7, A3: 8, B3: 9, C4: 10, "C#3": 3 };

const PIECES: Record<string, Piece> = {
  bach: {
    title: "Prélude",
    label: "J. S. Bach · Suite No. 1 in G for cello, the Prelude, opening bars · copied out by hand for the room",
    key: [6],
    time: [4, 4],
    bars: [
      ["G2", "D3", "B3", "A3", "B3", "D3", "B3", "D3", "G2", "D3", "B3", "A3", "B3", "D3", "B3", "D3"].map((p) => [p, 16] as N),
      ["G2", "E3", "C4", "B3", "C4", "E3", "C4", "E3", "G2", "E3", "C4", "B3", "C4", "E3", "C4", "E3"].map((p) => [p, 16] as N),
      ["G2", "F#3", "C4", "B3", "C4", "F#3", "C4", "F#3", "G2", "F#3", "C4", "B3", "C4", "F#3", "C4", "F#3"].map((p) => [p, 16] as N),
    ],
    w: 920,
    h: 330,
  },
  ode: {
    title: "Freude",
    label: "Beethoven · Symphony No. 9, the finale's theme, as the cellos and basses first play it · a copy by hand",
    key: [6, 3],
    time: [4, 4],
    bars: [
      [["F#3", 4], ["F#3", 4], ["G3", 4], ["A3", 4]],
      [["A3", 4], ["G3", 4], ["F#3", 4], ["E3", 4]],
      [["D3", 4], ["D3", 4], ["E3", 4], ["F#3", 4]],
      [["F#3", "4."], ["E3", 8], ["E3", 2]],
    ],
    w: 620,
    h: 260,
  },
  largo: {
    title: "Largo",
    label: "Dvořák · Symphony No. 9 'From the New World', the Largo's theme, transposed · a copy by hand",
    key: [],
    time: [4, 4],
    bars: [
      [["E3", 4], ["G3", 4], ["G3", 2]],
      [["E3", 4], ["D3", 4], ["C3", 2]],
      [["D3", 4], ["E3", 4], ["G3", 4], ["E3", 4]],
      [["D3", 1]],
    ],
    w: 620,
    h: 260,
  },
  chant: {
    title: "Kyrie",
    label: "In the manner of a chant book — square notes on a four-line red staff · drawn for the room, not a real folio",
    key: [],
    bars: [],
    w: 560,
    h: 300,
    chant: true,
  },
};

/** A tiny seeded random, so every fragment is hand-drawn the same way on every load. */
function rng(seed: number) {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}

function paper(id: string, w: number, h: number, r: () => number) {
  // a deckled, slightly uneven edge
  const pts: string[] = [];
  const j = (n: number) => (r() - 0.5) * n;
  for (let x = 0; x <= w; x += 14) pts.push(`${x},${3 + j(5)}`);
  for (let y = 0; y <= h; y += 14) pts.push(`${w - 3 + j(5)},${y}`);
  for (let x = w; x >= 0; x -= 14) pts.push(`${x},${h - 3 + j(5)}`);
  for (let y = h; y >= 0; y -= 14) pts.push(`${3 + j(5)},${y}`);
  const stains = [...Array(6)].map(() => ({ x: r() * w, y: r() * h, rx: 20 + r() * 70, ry: 14 + r() * 50, a: r() * 180, o: 0.05 + r() * 0.07 }));
  return (
    <>
      <defs>
        <clipPath id={`${id}-edge`}>
          <polygon points={pts.join(" ")} />
        </clipPath>
        <linearGradient id={`${id}-pp`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#efe2c3" />
          <stop offset="0.55" stopColor="#e4d2a8" />
          <stop offset="1" stopColor="#d3bb8a" />
        </linearGradient>
        <radialGradient id={`${id}-burn`} cx="50%" cy="50%" r="70%">
          <stop offset="0.6" stopColor="#6b4320" stopOpacity="0" />
          <stop offset="1" stopColor="#5a3412" stopOpacity="0.55" />
        </radialGradient>
        <filter id={`${id}-ink`} x="-5%" y="-5%" width="110%" height="110%">
          <feTurbulence type="fractalNoise" baseFrequency="0.035" numOctaves="2" seed={Math.round(r() * 99)} />
          <feDisplacementMap in="SourceGraphic" scale="3.4" />
        </filter>
        <filter id={`${id}-blot`} x="-50%" y="-50%" width="200%" height="200%">
          <feTurbulence type="fractalNoise" baseFrequency="0.04" numOctaves="2" seed="3" />
          <feDisplacementMap in="SourceGraphic" scale="40" />
          <feGaussianBlur stdDeviation="9" />
        </filter>
        <filter id={`${id}-grain`}>
          <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" />
          <feColorMatrix values="0 0 0 0 0.35  0 0 0 0 0.24  0 0 0 0 0.12  0 0 0 0.22 0" />
          <feComposite in2="SourceGraphic" operator="in" />
        </filter>
      </defs>
      <g clipPath={`url(#${id}-edge)`}>
        <rect width={w} height={h} fill={`url(#${id}-pp)`} />
        <g filter={`url(#${id}-blot)`}>
          {stains.map((s, i) => (
            <ellipse key={i} cx={s.x} cy={s.y} rx={s.rx} ry={s.ry} transform={`rotate(${s.a} ${s.x} ${s.y})`} fill="#8a5a22" opacity={s.o} />
          ))}
        </g>
        <rect width={w} height={h} fill="#fff" filter={`url(#${id}-grain)`} />
        <rect width={w} height={h} fill={`url(#${id}-burn)`} />
      </g>
    </>
  );
}

function staffMusic(p: Piece, r: () => number) {
  const out: ReactNode[] = [];
  const gap = 17;
  const left = 34;
  const right = p.w - 30;
  const base = p.h * 0.66;
  const y = (s: number) => base - (s * gap) / 2;
  let k = 0;
  const ink = (el: ReactNode) => out.push(el);
  const delay = () => `${(0.3 + (k++ * 0.045)).toFixed(2)}s`;
  // staff, each line a little uneven
  for (let i = 0; i < 5; i++) {
    const yy = base - i * gap;
    ink(<path key={`l${i}`} className="ms-line" pathLength={1} d={`M${left} ${yy + (r() - 0.5)} Q${(left + right) / 2} ${yy + (r() - 0.5) * 2.4} ${right} ${yy + (r() - 0.5)}`} fill="none" stroke="currentColor" strokeWidth="0.9" style={{ animationDelay: `${i * 0.06}s` }} />);
  }
  // bass clef and its two dots
  const cx = left + 18;
  const cy = base - gap * 3;
  ink(
    <path key="clef" className="ms-line" pathLength={1} d={`M${cx - 8} ${cy + 2} C${cx - 9} ${cy - 13} ${cx + 16} ${cy - 13} ${cx + 15} ${cy + 6} C${cx + 14} ${cy + 24} ${cx} ${cy + 34} ${cx - 13} ${cy + 40}`} fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" style={{ animationDelay: "0.3s" }} />,
  );
  ink(<circle key="cd" className="ms-dot" cx={cx - 6.5} cy={cy + 1.5} r={3.6} fill="currentColor" style={{ animationDelay: "0.5s" }} />);
  ink(<circle key="c1" className="ms-dot" cx={cx + 22} cy={cy - 6} r={1.8} fill="currentColor" style={{ animationDelay: "0.5s" }} />);
  ink(<circle key="c2" className="ms-dot" cx={cx + 22} cy={cy + 8} r={1.8} fill="currentColor" style={{ animationDelay: "0.5s" }} />);
  let x = cx + 34;
  p.key.forEach((s, i) => {
    ink(
      <text key={`k${i}`} className="ms-dot" x={x + i * 9} y={y(s) + 5} fontSize="17" fontFamily="var(--font-garamond)" fill="currentColor" style={{ animationDelay: "0.55s" }}>
        ♯
      </text>,
    );
  });
  x += p.key.length * 9 + 10;
  if (p.time)
    ink(
      <g key="ts" className="ms-dot" style={{ animationDelay: "0.6s" }} fill="currentColor" fontFamily="var(--font-garamond)" fontWeight="600" fontSize={gap * 2.7}>
        <text x={x} y={base - gap * 2 + 1}>
          {p.time[0]}
        </text>
        <text x={x} y={base + 1}>
          {p.time[1]}
        </text>
      </g>,
    );
  x += 28;
  const barW = (right - x) / p.bars.length;
  const len = (d: Dur) => (d === 1 ? 4 : d === 2 ? 2 : d === "4." ? 1.5 : d === 4 ? 1 : d === 8 ? 0.5 : 0.25);
  p.bars.forEach((bar, b) => {
    const bx = x + b * barW;
    const total = bar.reduce((a, [, d]) => a + len(d), 0);
    let at = 0;
    const pos = bar.map(([n, d]) => {
      const nx = bx + 10 + ((at + len(d) / 2) / total) * (barW - 22) - (len(d) / total) * (barW - 22) * 0.3;
      at += len(d);
      return { n, d, x: nx + (r() - 0.5) * 2, y: y(STEP[n]), s: STEP[n] };
    });
    const head = (q: (typeof pos)[number], hollow: boolean) => {
      const dl = delay();
      if (q.s >= 10) ink(<path key={`lg${b}-${q.x}`} className="ms-line" pathLength={1} d={`M${q.x - 9} ${y(10)}H${q.x + 9}`} stroke="currentColor" strokeWidth="0.9" style={{ animationDelay: dl }} />);
      if (q.s <= -2) ink(<path key={`lgb${b}-${q.x}`} className="ms-line" pathLength={1} d={`M${q.x - 9} ${y(-2)}H${q.x + 9}`} stroke="currentColor" strokeWidth="0.9" style={{ animationDelay: dl }} />);
      ink(
        <ellipse
          key={`h${b}-${q.x}`}
          className="ms-dot"
          cx={q.x}
          cy={q.y}
          rx={5.4 + r() * 0.8}
          ry={3.9 + r() * 0.5}
          transform={`rotate(${-24 + (r() - 0.5) * 14} ${q.x} ${q.y})`}
          fill={hollow ? "none" : "currentColor"}
          stroke="currentColor"
          strokeWidth={hollow ? 1.7 : 0.6}
          style={{ animationDelay: dl }}
        />,
      );
      return dl;
    };
    if (bar.every(([, d]) => d === 16)) {
      // beamed sixteenths in fours: one direction per group, the beams a quick slanted stroke
      for (let g = 0; g < bar.length / 4; g++) {
        const grp = pos.slice(g * 4, g * 4 + 4);
        const down = grp.reduce((a, q) => a + q.s, 0) / 4 >= 4;
        const by = down ? Math.max(...grp.map((q) => q.y)) + gap * 3 : Math.min(...grp.map((q) => q.y)) - gap * 3;
        let dl = "0s";
        grp.forEach((q) => {
          dl = head(q, false);
          const sx = down ? q.x - 5 : q.x + 5;
          ink(<path key={`s${b}-${q.x}`} className="ms-line" pathLength={1} d={`M${sx} ${q.y}L${sx + (r() - 0.5)} ${by}`} stroke="currentColor" strokeWidth="1.1" style={{ animationDelay: dl }} />);
        });
        const ax = down ? grp[0].x - 5 : grp[0].x + 5;
        const zx = down ? grp[3].x - 5 : grp[3].x + 5;
        const t = down ? -1 : 1;
        ink(<path key={`b1${b}-${g}`} className="ms-dot" d={`M${ax - 1} ${by}L${zx + 1} ${by - 1.5}l0 ${t * 4.5}L${ax - 1} ${by + t * 4.5}z`} fill="currentColor" style={{ animationDelay: dl }} />);
        ink(<path key={`b2${b}-${g}`} className="ms-dot" d={`M${ax - 1} ${by + t * 8.5}L${zx + 1} ${by + t * 8.5 - 1.5}l0 ${t * 4.5}L${ax - 1} ${by + t * 13}z`} fill="currentColor" style={{ animationDelay: dl }} />);
      }
    } else {
      pos.forEach((q) => {
        const hollow = q.d === 2 || q.d === 1;
        const dl = head(q, hollow);
        if (q.d === 1) return;
        const down = q.s >= 4;
        const sx = down ? q.x - 5 : q.x + 5;
        const ey = down ? q.y + gap * 3.3 : q.y - gap * 3.3;
        ink(<path key={`s${b}-${q.x}`} className="ms-line" pathLength={1} d={`M${sx} ${q.y}L${sx} ${ey}`} stroke="currentColor" strokeWidth="1.1" style={{ animationDelay: dl }} />);
        if (q.d === 8) ink(<path key={`f${b}-${q.x}`} className="ms-line" pathLength={1} d={down ? `M${sx} ${ey}c6 -4 10 -10 9 -18` : `M${sx} ${ey}c6 4 10 10 9 18`} fill="none" stroke="currentColor" strokeWidth="1.4" style={{ animationDelay: dl }} />);
        if (q.d === "4.") ink(<circle key={`dd${b}-${q.x}`} className="ms-dot" cx={q.x + 9} cy={q.y - (q.s % 2 === 0 ? 3 : 0)} r={1.7} fill="currentColor" style={{ animationDelay: dl }} />);
      });
    }
    // bar line
    const lx = bx + barW - 2;
    ink(<path key={`bl${b}`} className="ms-line" pathLength={1} d={`M${lx} ${base + (r() - 0.5)}L${lx + (r() - 0.5)} ${base - 4 * gap}`} stroke="currentColor" strokeWidth={b === p.bars.length - 1 ? 2 : 1} style={{ animationDelay: delay() }} />);
  });
  return out;
}

function chantMusic(p: Piece, r: () => number) {
  const out: ReactNode[] = [];
  const left = 120;
  const right = p.w - 28;
  const gap = 17;
  const base = p.h * 0.62;
  // a red four-line staff
  for (let i = 0; i < 4; i++) {
    const yy = base - i * gap;
    out.push(<path key={`l${i}`} className="ms-line" pathLength={1} d={`M${left - 12} ${yy + (r() - 0.5)}L${right} ${yy + (r() - 0.5) * 2}`} stroke="#9a2a1c" strokeWidth="1.1" style={{ animationDelay: `${i * 0.06}s` }} />);
  }
  // C clef: two stacked squares on the top line
  out.push(<path key="cc" className="ms-dot" d={`M${left} ${base - 3 * gap - 9}h7v7h-7zM${left} ${base - 3 * gap + 2}h7v7h-7zM${left - 2} ${base - 3 * gap - 11}v24`} fill="currentColor" stroke="currentColor" strokeWidth="1.5" style={{ animationDelay: "0.3s" }} />);
  // square notes, some stacked (a podatus), a few with a tail
  const pitch = [2, 3, 4, 3, 2, 2, 4, 5, 4, 3, 2, 1, 2, 3, 3, 2];
  let x = left + 26;
  pitch.forEach((s, i) => {
    const yy = base - (s * gap) / 2 - 4;
    const dl = `${(0.4 + i * 0.07).toFixed(2)}s`;
    const sz = 9 + r() * 1.2;
    out.push(<rect key={`n${i}`} className="ms-dot" x={x} y={yy - sz / 2} width={sz} height={sz} fill="currentColor" style={{ animationDelay: dl }} />);
    if (i % 5 === 2) out.push(<rect key={`p${i}`} className="ms-dot" x={x} y={yy - sz / 2 - gap} width={sz} height={sz} fill="currentColor" style={{ animationDelay: dl }} />);
    if (i % 7 === 4) out.push(<path key={`t${i}`} className="ms-line" pathLength={1} d={`M${x + sz} ${yy}v${gap * 1.4}`} stroke="currentColor" strokeWidth="1.3" style={{ animationDelay: dl }} />);
    x += (right - left - 40) / pitch.length;
  });
  // the words under it, and a red initial
  out.push(
    <text key="w" className="ms-dot" x={left + 24} y={base + 30} fontFamily="var(--font-garamond)" fontStyle="italic" fontSize="19" fill="currentColor" style={{ animationDelay: "1.4s" }}>
      Ky — ri — e e — lé — i — son
    </text>,
  );
  out.push(
    <g key="ini" className="ms-dot" style={{ animationDelay: "0.2s" }}>
      <rect x="26" y={base - 3 * gap - 22} width="70" height="86" fill="none" stroke="#9a2a1c" strokeWidth="1.4" />
      <rect x="31" y={base - 3 * gap - 17} width="60" height="76" fill="#9a2a1c" opacity="0.12" />
      <text x="61" y={base - 3 * gap + 50} textAnchor="middle" fontFamily="var(--font-instrument)" fontSize="80" fill="#9a2a1c">
        K
      </text>
      <path d={`M30 ${base + 40}c18 -10 30 6 46 -4s20 8 30 2`} fill="none" stroke="#9a2a1c" strokeWidth="1" />
    </g>,
  );
  return out;
}

/** One manuscript page. `frame` hangs it in gilt; otherwise it's pinned paper with a soft shadow. */
export function Manuscript({
  piece,
  className = "",
  tilt = 0,
  frame = false,
  label = true,
}: {
  piece: keyof typeof PIECES;
  className?: string;
  tilt?: number;
  frame?: boolean;
  label?: boolean;
}) {
  const p = PIECES[piece];
  const id = `ms-${piece}`;
  const r = rng(piece.length * 7919 + p.w);
  const music = p.chant ? chantMusic(p, r) : staffMusic(p, r);
  return (
    <figure className={`ms ${frame ? "ms-framed" : "ms-pinned"} ${className}`} style={{ ["--tilt" as string]: `${tilt}deg` }}>
      <div className="ms-sheet">
        <svg viewBox={`0 0 ${p.w} ${p.h}`} role="img" aria-label={p.label}>
          {paper(id, p.w, p.h, r)}
          <g filter={`url(#${id}-ink)`} style={{ color: "#3b2313" }} opacity="0.9">
            {!p.chant && (
              <text x={p.w / 2} y={36} textAnchor="middle" fontFamily="var(--font-garamond)" fontStyle="italic" fontSize="26" fill="currentColor" className="ms-dot">
                {p.title}
              </text>
            )}
            {!p.chant && <path className="ms-line" pathLength={1} d={`M${p.w / 2 - 70} 46 q70 9 140 0`} fill="none" stroke="currentColor" strokeWidth="0.8" />}
            {music}
          </g>
        </svg>
      </div>
      {label && <figcaption className="ms-label">{p.label}</figcaption>}
    </figure>
  );
}

export type ManuscriptPiece = keyof typeof PIECES;
