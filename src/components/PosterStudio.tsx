"use client";

import { useEffect, useRef, useState } from "react";
import { Hood } from "./Hood";

export type WeekPoster = {
  label: string;
  dates: string;
  chapter: string;
  color: string;
  km: string;
  lifts: string;
  green: string;
  weight: string;
  delta: number | null;
  xp: number;
  quote: string;
  by: string | null;
  daysLeft: number;
};

type Lock = {
  daysLeft: number;
  progress: number;
  segments: { w: number; color: string; past: boolean; now: boolean }[];
  phase: string;
  color: string;
  quote: string;
  by: string | null;
  streak: number;
  level: number;
};

const DISPLAY = '"Inter Tight Variable", "Inter Tight", system-ui, sans-serif';
const MONO = '"Courier Prime", ui-monospace, monospace';

async function fontsReady() {
  try {
    await Promise.all([
      document.fonts.load(`800 200px ${DISPLAY}`),
      document.fonts.load(`700 40px ${MONO}`),
      document.fonts.load(`400 30px ${MONO}`),
    ]);
  } catch {}
}

async function runnerImage(svg: SVGSVGElement | null): Promise<HTMLImageElement | null> {
  if (!svg) return null;
  const xml = new XMLSerializer().serializeToString(svg);
  const img = new Image();
  img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(xml)}`;
  await img.decode().catch(() => {});
  return img;
}

function backdrop(g: CanvasRenderingContext2D, W: number, H: number, tint: string, horizon: number) {
  g.fillStyle = "#040506";
  g.fillRect(0, 0, W, H);
  // fog glow + a road vanishing into it
  const glow = g.createRadialGradient(W / 2, horizon, 10, W / 2, horizon, W * 0.9);
  glow.addColorStop(0, "rgba(150,170,190,0.22)");
  glow.addColorStop(0.5, "rgba(40,50,62,0.18)");
  glow.addColorStop(1, "rgba(0,0,0,0)");
  g.fillStyle = glow;
  g.fillRect(0, 0, W, H);
  g.strokeStyle = "rgba(255,255,255,0.10)";
  g.lineWidth = 3;
  g.beginPath();
  g.moveTo(W / 2 - 6, horizon);
  g.lineTo(W * 0.08, H);
  g.moveTo(W / 2 + 6, horizon);
  g.lineTo(W * 0.92, H);
  g.stroke();
  g.strokeStyle = "rgba(255,255,255,0.16)";
  for (let i = 0; i < 9; i++) {
    const t0 = Math.pow(i / 9, 1.8);
    const t1 = Math.pow((i + 0.45) / 9, 1.8);
    g.lineWidth = 2 + t1 * 10;
    g.beginPath();
    g.moveTo(W / 2, horizon + (H - horizon) * t0);
    g.lineTo(W / 2, horizon + (H - horizon) * t1);
    g.stroke();
  }
  // a faint colour of the current chapter
  const wash = g.createLinearGradient(0, 0, 0, H);
  wash.addColorStop(0, `${tint}22`);
  wash.addColorStop(0.5, "rgba(0,0,0,0)");
  g.fillStyle = wash;
  g.fillRect(0, 0, W, H);
  // vignette
  const v = g.createRadialGradient(W / 2, H * 0.45, W * 0.3, W / 2, H * 0.45, W * 1.1);
  v.addColorStop(0, "rgba(0,0,0,0)");
  v.addColorStop(1, "rgba(0,0,0,0.85)");
  g.fillStyle = v;
  g.fillRect(0, 0, W, H);
}

function grain(g: CanvasRenderingContext2D, W: number, H: number) {
  const n = Math.round((W * H) / 90);
  for (let i = 0; i < n; i++) {
    g.fillStyle = `rgba(255,255,255,${Math.random() * 0.05})`;
    g.fillRect(Math.random() * W, Math.random() * H, 1.5, 1.5);
  }
}

function wrap(g: CanvasRenderingContext2D, text: string, x: number, y: number, maxW: number, lh: number) {
  const words = text.split(" ");
  let line = "";
  let yy = y;
  for (const w of words) {
    const test = line ? `${line} ${w}` : w;
    if (g.measureText(test).width > maxW && line) {
      g.fillText(line, x, yy);
      line = w;
      yy += lh;
    } else line = test;
  }
  g.fillText(line, x, yy);
  return yy;
}

function paperQuote(g: CanvasRenderingContext2D, x: number, y: number, w: number, quote: string, by: string | null, size: number) {
  g.save();
  g.translate(x + w / 2, y);
  g.rotate(-0.012);
  g.font = `700 ${size}px ${MONO}`;
  const lines: string[] = [];
  let line = "";
  for (const word of quote.split(" ")) {
    const test = line ? `${line} ${word}` : word;
    if (g.measureText(test).width > w - 100 && line) {
      lines.push(line);
      line = word;
    } else line = test;
  }
  lines.push(line);
  const h = 70 + lines.length * size * 1.3 + (by ? size * 1.1 : 0);
  g.shadowColor = "rgba(0,0,0,0.7)";
  g.shadowBlur = 50;
  g.shadowOffsetY = 20;
  g.fillStyle = "#dcdad3";
  g.fillRect(-w / 2, 0, w, h);
  g.shadowColor = "transparent";
  g.fillStyle = "#111";
  g.textAlign = "left";
  g.textBaseline = "top";
  lines.forEach((l, i) => g.fillText(l, -w / 2 + 50, 38 + i * size * 1.3));
  if (by) {
    g.font = `400 ${Math.round(size * 0.55)}px ${MONO}`;
    g.fillStyle = "rgba(0,0,0,0.55)";
    g.fillText(`— ${by}`, -w / 2 + 50, 46 + lines.length * size * 1.3);
  }
  g.restore();
  return y + h;
}

async function drawWeek(c: HTMLCanvasElement, p: WeekPoster, runner: HTMLImageElement | null) {
  const W = 1080;
  const H = 1920;
  c.width = W;
  c.height = H;
  const g = c.getContext("2d")!;
  backdrop(g, W, H, p.color, 760);
  g.textBaseline = "alphabetic";
  g.fillStyle = "rgba(232,236,240,0.6)";
  g.font = `400 30px ${MONO}`;
  g.textAlign = "left";
  g.fillText("ROAD TO 42K", 80, 120);
  g.textAlign = "right";
  g.fillText(p.dates.toUpperCase(), W - 80, 120);
  g.textAlign = "left";
  g.fillStyle = "#ffffff";
  g.font = `800 380px ${DISPLAY}`;
  g.fillText(p.label, 60, 520);
  const lw = g.measureText(p.label).width;
  g.fillStyle = p.color;
  g.beginPath();
  g.arc(60 + lw + 40, 500, 26, 0, Math.PI * 2);
  g.fill();
  g.font = `400 32px ${MONO}`;
  g.fillStyle = p.color;
  g.fillText(p.chapter.toUpperCase(), 80, 600);

  const rows: [string, string][] = [
    ["km", p.km],
    ["lifts", p.lifts],
    ["green days", p.green],
    ["avg weight", p.weight + (p.delta != null ? `  ${p.delta > 0 ? "+" : ""}${p.delta}` : "")],
    ["xp", `+${p.xp.toLocaleString()}`],
  ];
  let y = 760;
  for (const [k, v] of rows) {
    g.font = `400 30px ${MONO}`;
    g.fillStyle = "rgba(232,236,240,0.5)";
    g.fillText(k.toUpperCase(), 80, y);
    g.font = `800 92px ${DISPLAY}`;
    g.fillStyle = "#ffffff";
    g.fillText(v, 80, y + 92);
    y += 150;
  }
  paperQuote(g, 80, 1520, W - 160, p.quote, p.by, 46);
  if (runner) g.drawImage(runner, W - 230, 560, 140, 210);
  g.font = `400 30px ${MONO}`;
  g.fillStyle = "rgba(232,236,240,0.6)";
  g.textAlign = "right";
  g.fillText(`${p.daysLeft} DAYS TO 42.2`, W - 80, H - 70);
  grain(g, W, H);
}

async function drawLock(c: HTMLCanvasElement, l: Lock, runner: HTMLImageElement | null) {
  const W = 1080;
  const H = 2400;
  c.width = W;
  c.height = H;
  const g = c.getContext("2d")!;
  backdrop(g, W, H, l.color, 980);
  // top ~40% left clear for the clock
  g.textAlign = "center";
  g.fillStyle = "#ffffff";
  g.font = `800 440px ${DISPLAY}`;
  g.fillText(String(l.daysLeft), W / 2, 1460);
  g.font = `400 40px ${MONO}`;
  g.fillStyle = "rgba(232,236,240,0.75)";
  g.fillText("DAYS TO 42.2", W / 2, 1550);
  // the block as a bar
  const bx = 110;
  const bw = W - 220;
  const by = 1680;
  let x = bx;
  for (const s of l.segments) {
    const w = s.w * bw - 6;
    g.globalAlpha = s.now ? 1 : s.past ? 0.3 : 0.55;
    g.fillStyle = s.color;
    g.beginPath();
    g.roundRect(x, by, Math.max(6, w), 14, 7);
    g.fill();
    x += s.w * bw;
  }
  g.globalAlpha = 1;
  const mx = bx + l.progress * bw;
  g.fillStyle = "#ffffff";
  g.fillRect(mx - 2, by - 14, 4, 42);
  if (runner) g.drawImage(runner, mx - 40, by - 140, 80, 120);
  g.font = `400 32px ${MONO}`;
  g.fillStyle = l.color;
  g.fillText(`NOW · ${l.phase.toUpperCase()}`, W / 2, by + 90);
  g.font = `700 44px ${MONO}`;
  g.fillStyle = "rgba(232,236,240,0.85)";
  const end = wrap(g, l.quote, W / 2, 1980, W - 240, 58);
  if (l.by) {
    g.font = `400 28px ${MONO}`;
    g.fillStyle = "rgba(232,236,240,0.5)";
    g.fillText(`— ${l.by}`, W / 2, end + 52);
  }
  grain(g, W, H);
}

export function PosterStudio({ weeks, lock }: { weeks: WeekPoster[]; lock: Lock }) {
  const [tab, setTab] = useState<"week" | "lock">(weeks.length ? "week" : "lock");
  const [wi, setWi] = useState(0);
  const [url, setUrl] = useState<string | null>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const runnerBox = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      await fontsReady();
      const svg = runnerBox.current?.querySelector("svg") ?? null;
      const runner = await runnerImage(svg);
      const c = canvas.current!;
      if (tab === "week" && weeks[wi]) await drawWeek(c, weeks[wi], runner);
      else await drawLock(c, lock, runner);
      if (!cancelled) setUrl(c.toDataURL("image/png"));
    })();
    return () => {
      cancelled = true;
    };
  }, [tab, wi, weeks, lock]);

  const name = tab === "week" ? `road-to-42k-${weeks[wi]?.label ?? "week"}.png` : `road-to-42k-lockscreen-${lock.daysLeft}d.png`;

  async function share() {
    const c = canvas.current;
    if (!c) return;
    const blob: Blob | null = await new Promise((r) => c.toBlob(r, "image/png"));
    if (!blob) return;
    const file = new File([blob], name, { type: "image/png" });
    const nav = navigator as Navigator & { canShare?: (d: { files: File[] }) => boolean };
    if (nav.canShare?.({ files: [file] })) {
      try {
        await navigator.share({ files: [file] });
        return;
      } catch {}
    }
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = name;
    a.click();
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[360px_1fr] lg:items-start">
      <div className="space-y-4">
        <div className="grid grid-cols-2 gap-2">
          {(["week", "lock"] as const).map((t) => (
            <button
              key={t}
              type="button"
              disabled={t === "week" && !weeks.length}
              onClick={() => setTab(t)}
              className={`rounded-xl border p-3 text-left text-sm font-bold disabled:opacity-40 ${tab === t ? "border-white/50 bg-white/[0.08]" : "border-white/[0.06]"}`}
            >
              {t === "week" ? "week poster" : "lock screen"}
              <div className="font-mono text-[11px] font-normal text-mute">{t === "week" ? "1080 × 1920" : "1080 × 2400"}</div>
            </button>
          ))}
        </div>
        {tab === "week" && weeks.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {weeks.map((w, i) => (
              <button
                key={w.label}
                type="button"
                onClick={() => setWi(i)}
                className={`rounded-full border px-3 py-1 font-mono text-xs ${i === wi ? "border-white/60 bg-white/10" : "border-white/10 text-mute"}`}
              >
                {w.label}
              </button>
            ))}
          </div>
        )}
        {tab === "week" && !weeks.length && <p className="font-mono text-xs text-mute">Your first poster lands after the first full week.</p>}
        <button type="button" onClick={share} disabled={!url} className="w-full rounded-xl bg-white py-3 font-bold text-ink transition hover:bg-gem disabled:opacity-50">
          save to phone
        </button>
        <p className="font-mono text-[11px] leading-relaxed text-mute">
          {tab === "lock"
            ? "Android: open the saved image → ⋮ → Set as wallpaper → Lock screen. Make a new one every Saturday."
            : "A private trophy for your gallery. Until it's done, tell none."}
        </p>
        <div ref={runnerBox} className="hidden" aria-hidden>
          <Hood pose="stand" mood="high" size={120} />
        </div>
      </div>
      <div className="flex justify-center">
        <canvas ref={canvas} className="hidden" />
        {url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={url} alt="poster preview" className="rise max-h-[78vh] w-auto rounded-xl border border-white/10 shadow-2xl" />
        ) : (
          <div className="grid h-[60vh] w-[34vh] place-items-center rounded-xl border border-white/10 font-mono text-xs text-mute">rendering…</div>
        )}
      </div>
    </div>
  );
}
