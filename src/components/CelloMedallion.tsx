import type { Composer } from "@/lib/cello/types";

const SMALL = new Set(["de", "da", "von", "van", "di", "del", "la", "le"]);

/** "Johann Sebastian Bach" → "JSB"; particles (da, von…) skipped; at most three letters. */
export function monogram(name: string) {
  const w = name.replace(/\(.*?\)/g, "").split(/[\s-]+/).filter((x) => x && !SMALL.has(x.toLowerCase()));
  const pick = w.length > 3 ? [w[0], w[w.length - 2], w[w.length - 1]] : w;
  return pick.map((x) => x[0].toUpperCase()).join("");
}

/** A laurel wreath (two branches of leaves) around a monogram — gilt when met, faint when ahead. */
export function Medallion({ c, locked }: { c: Composer; locked: boolean }) {
  const leaves = [...Array(9)].map((_, i) => {
    const t = (i / 9) * Math.PI * 0.82 + Math.PI * 0.62;
    return { x: 68 + Math.cos(t) * 54, y: 68 + Math.sin(t) * 54, a: (t * 180) / Math.PI + 90 };
  });
  return (
    <div className={`c-med ${locked ? "locked" : ""}`}>
      <svg viewBox="0 0 136 136" aria-hidden>
        <circle className="wreath draw" cx="68" cy="68" r="46" />
        <circle className="wreath" cx="68" cy="68" r="42" strokeOpacity=".35" />
        {[1, -1].map((side) => (
          <g key={side} transform={side === -1 ? "translate(136 0) scale(-1 1)" : undefined}>
            <path className="wreath draw" d="M60 122 C30 112 14 86 18 52 C20 38 26 28 34 20" />
            {leaves.map((l, i) => (
              <ellipse key={i} className="leaf" cx={l.x} cy={l.y} rx="3.2" ry="8" transform={`rotate(${l.a - 28} ${l.x} ${l.y})`} />
            ))}
          </g>
        ))}
        <path className="wreath" d="M58 124 L68 118 L78 124" />
        <text className="mono" x="68" y="80" textAnchor="middle">
          {monogram(c.name)}
        </text>
      </svg>
      <p className="nm">{c.name.split(" ").slice(-1)[0]}</p>
      <p className="yr">
        {c.years} · {c.from}
      </p>
      {!locked && <p className="kn">{c.known.length > 90 ? c.known.slice(0, 88).replace(/[ ,;]+\S*$/, "") + "…" : c.known}</p>}
    </div>
  );
}
