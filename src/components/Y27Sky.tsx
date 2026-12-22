/** The 2027 room's sky: a fixed star field, a faint constellation and astrolabe rings. Drawn once, server-side. */
function rand(seed: number) {
  let x = seed;
  return () => {
    x = (x * 1664525 + 1013904223) % 4294967296;
    return x / 4294967296;
  };
}

export function Y27Sky() {
  const r = rand(2027);
  const stars = [...Array(170)].map((_, i) => ({
    x: r() * 1600,
    y: r() * 1000 * (0.35 + 0.65 * r()), // denser toward the top, like a sky over a horizon
    s: 0.35 + r() * r() * 1.5,
    o: 0.18 + r() * 0.55,
    tw: i % 13 === 0,
    d: (r() * 5).toFixed(2),
  }));
  // a small made-up constellation in the upper right, its lines barely there
  const con = [
    [1180, 150],
    [1262, 118],
    [1330, 176],
    [1418, 140],
    [1462, 232],
    [1372, 266],
  ];
  const cx = 1460;
  const cy = -60;
  return (
    <svg aria-hidden className="pointer-events-none fixed inset-0 h-full w-full" viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMid slice">
      <g fill="none" stroke="#d8b46a" strokeOpacity="0.06">
        {[260, 380, 520].map((rad) => (
          <circle key={rad} cx={cx} cy={cy} r={rad} />
        ))}
        {[...Array(48)].map((_, i) => {
          const a = (i / 48) * Math.PI * 2;
          return (
            <line
              key={i}
              x1={cx + Math.cos(a) * 520}
              y1={cy + Math.sin(a) * 520}
              x2={cx + Math.cos(a) * (i % 4 ? 506 : 492)}
              y2={cy + Math.sin(a) * (i % 4 ? 506 : 492)}
            />
          );
        })}
      </g>
      <polyline points={con.map((p) => p.join(",")).join(" ")} fill="none" stroke="#f1e9d6" strokeOpacity="0.08" strokeWidth="1" />
      {con.map(([x, y], i) => (
        <circle key={`c${i}`} cx={x} cy={y} r={1.6} fill="#f1e9d6" fillOpacity="0.55" />
      ))}
      {stars.map((s, i) => (
        <circle
          key={i}
          cx={s.x.toFixed(1)}
          cy={s.y.toFixed(1)}
          r={s.s.toFixed(2)}
          fill={i % 9 === 0 ? "#d8b46a" : "#f1e9d6"}
          fillOpacity={s.o.toFixed(2)}
          className={s.tw ? "y-tw" : undefined}
          style={s.tw ? { animationDelay: `${s.d}s` } : undefined}
        />
      ))}
    </svg>
  );
}
