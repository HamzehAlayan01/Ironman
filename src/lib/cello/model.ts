// The cello room's instrument, built entirely in code (no model file): an arched spruce top with purfling and
// f-holes drawn into its texture, flamed maple ribs and back, an ebony fingerboard that floats over the body, neck,
// pegbox, a spiral scroll, pegs, a maple bridge with its cut-outs, tailpiece with fine tuners, endpin and four strings.
// Units are metres on a real cello's proportions: y runs along the instrument (endpin −, scroll +), z out of the top.
// Client-only (three.js). The scene (components/CelloScene.tsx) lights it, poses it and makes the strings sing.
import * as THREE from "three";

export const STRING_NAMES = ["C", "G", "D", "A"] as const;

const Y0 = -0.378; // bottom of the body
const Y1 = 0.377; // top of the body (neck button)
const MAXW = 0.222; // half of the lower bout
const RIB = 0.122; // rib height
export const NUT_Y = 0.655;
export const BRIDGE_Y = -0.03;
const TAIL_Y = -0.085;

/** Half-width of the body at y. Corners are sharp peaks; a monotone cubic keeps the curves from overshooting. */
const OUTLINE: [number, number][] = [
  [Y0, 0],
  [-0.373, 0.07],
  [-0.362, 0.118],
  [-0.338, 0.163],
  [-0.3, 0.197],
  [-0.25, 0.216],
  [-0.19, 0.222],
  [-0.13, 0.214],
  [-0.085, 0.197],
  [-0.05, 0.181],
  [-0.031, 0.186],
  [-0.019, 0.152],
  [0.004, 0.126],
  [0.034, 0.116],
  [0.061, 0.127],
  [0.083, 0.158],
  [0.094, 0.169],
  [0.108, 0.158],
  [0.148, 0.168],
  [0.19, 0.172],
  [0.24, 0.163],
  [0.288, 0.141],
  [0.328, 0.107],
  [0.354, 0.07],
  [0.37, 0.034],
  [Y1, 0],
];

function monotone(keys: [number, number][]) {
  const n = keys.length;
  const x = keys.map((k) => k[0]);
  const y = keys.map((k) => k[1]);
  const d: number[] = [];
  const m = new Array(n).fill(0);
  for (let i = 0; i < n - 1; i++) d[i] = (y[i + 1] - y[i]) / (x[i + 1] - x[i]);
  m[0] = d[0];
  m[n - 1] = d[n - 2];
  for (let i = 1; i < n - 1; i++) {
    if (d[i - 1] * d[i] <= 0) continue;
    const a = x[i] - x[i - 1];
    const b = x[i + 1] - x[i];
    m[i] = (3 * (a + b)) / ((2 * b + a) / d[i - 1] + (b + 2 * a) / d[i]);
  }
  return (p: number) => {
    if (p <= x[0]) return y[0];
    if (p >= x[n - 1]) return y[n - 1];
    let i = 0;
    while (p > x[i + 1]) i++;
    const h = x[i + 1] - x[i];
    const t = (p - x[i]) / h;
    const t2 = t * t;
    const t3 = t2 * t;
    return (2 * t3 - 3 * t2 + 1) * y[i] + (t3 - 2 * t2 + t) * h * m[i] + (3 * t2 - 2 * t3) * y[i + 1] + (t3 - t2) * h * m[i + 1];
  };
}
const hw = monotone(OUTLINE);

/** Height of the arched top above the rib line at (x, y). */
function arch(x: number, y: number) {
  const w = hw(y);
  if (w <= 1e-5) return 0.004;
  const s = Math.min(1, Math.abs(x) / w);
  const along = Math.pow(Math.sin(Math.PI * ((y - Y0) / (Y1 - Y0))), 0.55);
  // a long, full arch with a little scoop (the recurve) before the edge
  const across = Math.pow(1 - s * s, 1.15) - 0.06 * Math.sin(Math.PI * Math.min(1, Math.max(0, (s - 0.78) / 0.22)));
  return 0.004 + 0.025 * along * Math.max(0, across);
}

/** The line the strings sit on, from the nut down to the bridge (centre). Everything on the neck hangs off it. */
const NUT_Z = 0.03;
const BRIDGE_FOOT_Z = arch(0, BRIDGE_Y) - 0.0012;
const BRIDGE_TOP = 0.092; // bridge height at its centre
export const stringZ = (y: number) => NUT_Z + ((NUT_Y - y) / (NUT_Y - BRIDGE_Y)) * (BRIDGE_FOOT_Z + BRIDGE_TOP + 0.0008 - NUT_Z);

/** Row positions along the body, denser at the round ends. */
function rows(n: number) {
  const out: number[] = [];
  for (let j = 0; j <= n; j++) out.push(Y0 + (Y1 - Y0) * (0.5 - 0.5 * Math.cos((Math.PI * j) / n)));
  return out;
}

// ---------------------------------------------------------------------------------------------- textures

const tx = (x: number, W: number) => ((x / MAXW + 1) / 2) * W;
const ty = (y: number, H: number) => (1 - (y - Y0) / (Y1 - Y0)) * H;

function outlinePath(ctx: CanvasRenderingContext2D, W: number, H: number) {
  const ys = rows(240);
  ctx.beginPath();
  ys.forEach((y, k) => (k ? ctx.lineTo(tx(hw(y), W), ty(y, H)) : ctx.moveTo(tx(hw(y), W), ty(y, H))));
  for (let k = ys.length - 1; k >= 0; k--) ctx.lineTo(tx(-hw(ys[k]), W), ty(ys[k], H));
  ctx.closePath();
}

/** Seeded so the grain is the same on every load. */
function rng(seed: number) {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}

function fHole(ctx: CanvasRenderingContext2D, W: number, H: number, side: 1 | -1) {
  const P = (x: number, y: number) => [tx(side * x, W), ty(y, H)] as const;
  const px = W / (2 * MAXW); // canvas px per metre
  const top = P(0.057, 0.046);
  const bot = P(0.083, -0.1);
  const ctrl1 = P(0.048, 0.0);
  const ctrl2 = P(0.094, -0.05);
  ctx.save();
  ctx.fillStyle = "#0b0402";
  ctx.strokeStyle = "#0b0402";
  ctx.lineCap = "round";
  // the stem, thick in the middle and thin at both ends
  const seg = 40;
  for (let i = 0; i < seg; i++) {
    const a = i / seg;
    const b = (i + 1) / seg;
    const at = (t: number) => {
      const u = 1 - t;
      return [
        u * u * u * top[0] + 3 * u * u * t * ctrl1[0] + 3 * u * t * t * ctrl2[0] + t * t * t * bot[0],
        u * u * u * top[1] + 3 * u * u * t * ctrl1[1] + 3 * u * t * t * ctrl2[1] + t * t * t * bot[1],
      ];
    };
    const [x0, y0] = at(a);
    const [x1, y1] = at(b);
    ctx.lineWidth = px * (0.0024 + 0.0046 * Math.sin(Math.PI * (a + b) * 0.5));
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.lineTo(x1, y1);
    ctx.stroke();
  }
  // the eyes, and the little wings that curl off them
  ctx.beginPath();
  ctx.arc(top[0], top[1], px * 0.0072, 0, Math.PI * 2);
  ctx.moveTo(bot[0] + px * 0.0086, bot[1]);
  ctx.arc(bot[0], bot[1], px * 0.0086, 0, Math.PI * 2);
  ctx.fill();
  ctx.lineWidth = px * 0.0022;
  ctx.beginPath();
  ctx.moveTo(top[0], top[1]);
  ctx.quadraticCurveTo(top[0] + side * px * 0.004, top[1] + px * 0.016, top[0] - side * px * 0.008, top[1] + px * 0.022);
  ctx.moveTo(bot[0], bot[1]);
  ctx.quadraticCurveTo(bot[0] - side * px * 0.004, bot[1] - px * 0.018, bot[0] + side * px * 0.009, bot[1] - px * 0.026);
  ctx.stroke();
  // the notches, level with the bridge
  const n = P(0.071, BRIDGE_Y + 0.006);
  ctx.lineWidth = px * 0.0016;
  ctx.beginPath();
  ctx.moveTo(n[0] - px * 0.009, n[1]);
  ctx.lineTo(n[0] + px * 0.009, n[1]);
  ctx.stroke();
  ctx.restore();
}

function topTexture() {
  const W = 1024;
  const H = Math.round((W * (Y1 - Y0)) / (2 * MAXW) / 64) * 64;
  const c = document.createElement("canvas");
  c.width = W;
  c.height = H;
  const ctx = c.getContext("2d")!;
  const r = rng(7);

  // the varnish "burst": warm amber in the middle, deep red-brown toward the edges
  ctx.fillStyle = "#3a1508";
  ctx.fillRect(0, 0, W, H);
  ctx.save();
  ctx.translate(W / 2, ty(-0.06, H));
  ctx.scale(1, 1.55);
  const g = ctx.createRadialGradient(0, 0, 0, 0, 0, W * 0.6);
  g.addColorStop(0, "#bd682a");
  g.addColorStop(0.35, "#93461a");
  g.addColorStop(0.7, "#5e220b");
  g.addColorStop(1, "#331206");
  ctx.fillStyle = g;
  ctx.fillRect(-W, -H, W * 2, H * 2);
  ctx.restore();

  // spruce: straight, fine grain, a little wavy, darker winter lines
  let x = 0;
  while (x < W) {
    const step = 2.5 + r() * 6;
    x += step;
    const dark = r() < 0.6;
    ctx.strokeStyle = dark ? `rgba(38,12,3,${0.1 + r() * 0.22})` : `rgba(255,205,150,${0.03 + r() * 0.05})`;
    ctx.lineWidth = 0.8 + r() * (dark ? 2.2 : 1.2);
    ctx.beginPath();
    const wob = r() * 1.6;
    const ph = r() * 6;
    for (let yy = 0; yy <= H; yy += 32) ctx.lineTo(x + Math.sin(yy * 0.004 + ph) * wob, yy);
    ctx.stroke();
  }
  // medullary rays: faint silky flecks across the grain
  for (let i = 0; i < 900; i++) {
    ctx.fillStyle = `rgba(255,214,170,${0.02 + r() * 0.04})`;
    ctx.fillRect(r() * W, r() * H, 6 + r() * 26, 1);
  }

  // rosin haze where the bow plays, and a little wear under it
  const rz = ctx.createRadialGradient(W / 2, ty(0.03, H), 0, W / 2, ty(0.03, H), W * 0.16);
  rz.addColorStop(0, "rgba(255,236,205,0.16)");
  rz.addColorStop(1, "rgba(255,236,205,0)");
  ctx.fillStyle = rz;
  ctx.fillRect(0, 0, W, H);

  // purfling: black–white–black, a few millimetres in from the edge
  const ring = (a: number, b: number, color: string) => {
    const o = document.createElement("canvas");
    o.width = W;
    o.height = H;
    const k = o.getContext("2d")!;
    const px = W / (2 * MAXW);
    outlinePath(k, W, H);
    k.save();
    k.clip();
    k.strokeStyle = color;
    k.lineWidth = 2 * b * px;
    k.stroke();
    k.globalCompositeOperation = "destination-out";
    k.lineWidth = 2 * a * px;
    k.stroke();
    k.restore();
    ctx.drawImage(o, 0, 0);
  };
  ring(0.0042, 0.0062, "rgba(14,5,2,0.95)");
  ring(0.0049, 0.0055, "rgba(214,170,112,0.55)");
  // the edge itself: darker, worn varnish
  ring(0, 0.0035, "rgba(20,6,2,0.55)");

  fHole(ctx, W, H, 1);
  fHole(ctx, W, H, -1);

  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

/** Flamed maple: soft stripes that catch the light. Stripes run along the canvas x. */
function flameTexture(base: [string, string]) {
  const W = 512;
  const H = 128;
  const c = document.createElement("canvas");
  c.width = W;
  c.height = H;
  const ctx = c.getContext("2d")!;
  const r = rng(3);
  ctx.fillStyle = base[0];
  ctx.fillRect(0, 0, W, H);
  for (let x = 0; x < W; x++) {
    const v = 0.5 + 0.5 * Math.sin(x * 0.11 + Math.sin(x * 0.013) * 3);
    ctx.fillStyle = `rgba(255,190,120,${0.04 + 0.18 * Math.pow(v, 3)})`;
    ctx.fillRect(x, 0, 1, H);
  }
  for (let i = 0; i < 200; i++) {
    ctx.fillStyle = `rgba(30,8,2,${0.05 + r() * 0.1})`;
    ctx.fillRect(r() * W, r() * H, 1 + r() * 2, 2 + r() * 30);
  }
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, "rgba(0,0,0,0)");
  g.addColorStop(1, base[1]);
  ctx.fillStyle = g;
  ctx.globalAlpha = 0.25;
  ctx.fillRect(0, 0, W, H);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 4;
  return t;
}

// ---------------------------------------------------------------------------------------------- geometry

/** An arched plate as a grid: columns across, rows along. sign = +1 top, −1 back. */
function plate(sign: 1 | -1, NU = 44) {
  const ys = rows(140);
  const pos: number[] = [];
  const uv: number[] = [];
  const idx: number[] = [];
  ys.forEach((y) => {
    const w = hw(y);
    for (let i = 0; i <= NU; i++) {
      const s = (i / NU) * 2 - 1;
      // the last column steps down onto the rib: a small rounded edge that catches the light
      const edge = Math.abs(s) > 0.999;
      const x = s * w * (edge ? 1 : 0.985);
      const z = edge ? 0 : arch(x, y);
      pos.push(x, y, sign > 0 ? z : -RIB - z * 0.8);
      uv.push((x / MAXW + 1) / 2, (y - Y0) / (Y1 - Y0));
    }
  });
  const C = NU + 1;
  for (let j = 0; j < ys.length - 1; j++)
    for (let i = 0; i < NU; i++) {
      const a = j * C + i;
      const b = a + 1;
      const c = a + C;
      const d = c + 1;
      if (sign > 0) idx.push(a, b, d, a, d, c);
      else idx.push(a, d, b, a, c, d);
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

/** The ribs: a band around the outline, from the top's edge down to the back's. */
function ribs() {
  const ys = rows(220);
  const ring: [number, number][] = [...ys.map((y) => [hw(y), y] as [number, number]), ...[...ys].reverse().map((y) => [-hw(y), y] as [number, number])];
  const pos: number[] = [];
  const uv: number[] = [];
  const idx: number[] = [];
  let run = 0;
  ring.forEach(([x, y], k) => {
    if (k) run += Math.hypot(x - ring[k - 1][0], y - ring[k - 1][1]);
    pos.push(x, y, 0, x, y, -RIB);
    uv.push(run * 3, 0, run * 3, 1);
  });
  for (let k = 0; k < ring.length - 1; k++) {
    const a = k * 2;
    idx.push(a, a + 1, a + 3, a, a + 3, a + 2);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

/** Loft closed cross-sections along t ∈ [0, 1]. section(t) gives the ring in (x, y, z), counter-clockwise. */
function loft(section: (t: number) => THREE.Vector3[], steps: number, caps = true) {
  const rings = Array.from({ length: steps + 1 }, (_, k) => section(k / steps));
  const n = rings[0].length;
  const pos: number[] = [];
  const idx: number[] = [];
  rings.forEach((r) => r.forEach((p) => pos.push(p.x, p.y, p.z)));
  for (let k = 0; k < steps; k++)
    for (let i = 0; i < n; i++) {
      const a = k * n + i;
      const b = k * n + ((i + 1) % n);
      const c = a + n;
      const d = b + n;
      idx.push(a, c, b, b, c, d);
    }
  // caps get their own vertices, so their flat normals don't smear into the sides
  if (caps)
    for (const k of [0, steps]) {
      const centre = rings[k].reduce((s, p) => s.add(p), new THREE.Vector3()).multiplyScalar(1 / n);
      const ci = pos.length / 3;
      pos.push(centre.x, centre.y, centre.z);
      rings[k].forEach((p) => pos.push(p.x, p.y, p.z));
      for (let i = 0; i < n; i++) idx.push(ci, ci + 1 + i, ci + 1 + ((i + 1) % n));
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

/** Box-ish UVs for lofted wood so the flame texture has something to hold on to. */
function woodUV(g: THREE.BufferGeometry, scale = 6) {
  const p = g.getAttribute("position");
  const uv: number[] = [];
  for (let i = 0; i < p.count; i++) uv.push((p.getY(i) + p.getZ(i)) * scale, p.getX(i) * scale);
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  return g;
}

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

export type CelloString = {
  nut: THREE.Vector3;
  bridge: THREE.Vector3;
  tail: THREE.Vector3;
  radius: number;
};

/** Everything you need to pose and play the instrument. Call dispose() when done. */
export function buildCello() {
  const root = new THREE.Group();
  const disposables: { dispose(): void }[] = [];
  const keep = <T extends { dispose(): void }>(x: T) => (disposables.push(x), x);

  const top = keep(topTexture());
  const flame = keep(flameTexture(["#6a260b", "rgba(20,6,2,0.9)"]));
  const flameBack = keep(flame.clone());
  flameBack.needsUpdate = true;
  flameBack.repeat.set(1, 1);

  const varnish = (map: THREE.Texture | null, color = "#ffffff") =>
    keep(
      new THREE.MeshPhysicalMaterial({
        map,
        color,
        roughness: 0.34,
        clearcoat: 1,
        clearcoatRoughness: 0.14,
        sheen: 0.25,
        sheenColor: new THREE.Color("#ff9a4a"),
        sheenRoughness: 0.5,
        side: THREE.DoubleSide,
      }),
    );
  const ebony = keep(new THREE.MeshPhysicalMaterial({ color: "#0d0a08", roughness: 0.32, clearcoat: 0.45, clearcoatRoughness: 0.3, side: THREE.DoubleSide }));
  const maple = keep(new THREE.MeshPhysicalMaterial({ color: "#d9b07a", roughness: 0.62, sheen: 0.4, sheenColor: new THREE.Color("#ffd9a0"), side: THREE.DoubleSide }));
  const metal = keep(new THREE.MeshStandardMaterial({ color: "#d8d0c2", metalness: 1, roughness: 0.26 }));
  const silver = keep(new THREE.MeshStandardMaterial({ color: "#bdb6ac", metalness: 1, roughness: 0.34 }));

  // body
  const topMesh = new THREE.Mesh(keep(plate(1)), varnish(top));
  const back = new THREE.Mesh(keep(plate(-1)), varnish(flameBack, "#d9a27c"));
  const ribMesh = new THREE.Mesh(keep(ribs()), varnish(flame, "#e0aa80"));
  root.add(topMesh, back, ribMesh);

  // fingerboard: floats above the top, following the string line
  const FB_END = 0.075;
  const fbTop = (y: number, t: number) => stringZ(y) - lerp(0.0022, 0.0075, t);
  const fingerboard = loft((t) => {
    const y = lerp(NUT_Y, FB_END, t);
    const w = lerp(0.0158, 0.0225, t);
    const z = fbTop(y, t);
    const th = lerp(0.011, 0.017, t);
    const ring: THREE.Vector3[] = [];
    for (let i = 0; i <= 10; i++) {
      const s = 1 - (i / 10) * 2;
      ring.push(new THREE.Vector3(s * w, y, z - 0.0026 * s * s));
    }
    ring.push(new THREE.Vector3(-w * 0.9, y, z - th), new THREE.Vector3(w * 0.9, y, z - th));
    return ring;
  }, 24);
  root.add(new THREE.Mesh(keep(fingerboard), ebony));

  // neck: a rounded D under the fingerboard, deepening into the heel
  const NECK_END = 0.35;
  const neck = loft((t) => {
    const y = lerp(NUT_Y, NECK_END, t);
    const ft = (NUT_Y - y) / (NUT_Y - FB_END);
    const zt = fbTop(y, ft) - lerp(0.011, 0.017, ft) + 0.0005;
    const w = lerp(0.0148, 0.02, t);
    const depth = lerp(0.03, 0.07, t * t);
    const ring: THREE.Vector3[] = [];
    for (let i = 0; i <= 14; i++) {
      const a = (i / 14) * Math.PI;
      ring.push(new THREE.Vector3(Math.cos(a) * w, y, zt - Math.sin(a) * depth));
    }
    return ring;
  }, 20);
  root.add(new THREE.Mesh(keep(woodUV(neck)), varnish(flame, "#e8b48a")));

  // nut
  const nut = new THREE.Mesh(keep(new THREE.BoxGeometry(0.034, 0.006, 0.008)), ebony);
  nut.position.set(0, NUT_Y + 0.003, NUT_Z - 0.003);
  root.add(nut);

  // pegbox: up and leaning back, with a dark well where the strings wind
  const PB0 = new THREE.Vector3(0, NUT_Y + 0.004, NUT_Z - 0.016);
  const PB1 = new THREE.Vector3(0, 0.79, -0.035);
  const pegbox = loft((t) => {
    const c = PB0.clone().lerp(PB1, t);
    const w = lerp(0.0175, 0.0155, t);
    const d = lerp(0.034, 0.03, t);
    return [new THREE.Vector3(-w, c.y, c.z + d / 2), new THREE.Vector3(w, c.y, c.z + d / 2), new THREE.Vector3(w, c.y, c.z - d / 2), new THREE.Vector3(-w, c.y, c.z - d / 2)].reverse();
  }, 6);
  root.add(new THREE.Mesh(keep(woodUV(pegbox)), varnish(flame, "#e8b48a")));
  const wellLen = PB0.distanceTo(PB1) * 0.8;
  const well = new THREE.Mesh(keep(new THREE.BoxGeometry(0.022, wellLen, 0.002)), keep(new THREE.MeshBasicMaterial({ color: "#050302" })));
  well.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), PB1.clone().sub(PB0).normalize());
  well.position
    .copy(PB0.clone().lerp(PB1, 0.55))
    .add(new THREE.Vector3(0, 0, 1).applyQuaternion(well.quaternion).multiplyScalar(0.0162));
  root.add(well);

  // the scroll: a tapering spiral, wider than it is deep, with a boss at its eye
  const SC = new THREE.Vector3(0, 0.815, -0.06);
  const TURNS = 2.15 * Math.PI;
  class Spiral extends THREE.Curve<THREE.Vector3> {
    constructor() {
      super();
    }
    getPoint(t: number, out = new THREE.Vector3()) {
      const a = t * TURNS;
      const r = 0.037 * Math.exp(-0.29 * a);
      return out.set(0, SC.y - r * Math.cos(a + 0.35), SC.z + r * Math.sin(a + 0.35));
    }
  }
  const spiral = new Spiral();
  const SEG = 90;
  const RAD = 12;
  const tube = new THREE.TubeGeometry(spiral, SEG, 0.0125, RAD, false);
  {
    const p = tube.getAttribute("position");
    const v = new THREE.Vector3();
    const c = new THREE.Vector3();
    for (let i = 0; i <= SEG; i++) {
      spiral.getPoint(i / SEG, c);
      const k = lerp(1, 0.3, Math.pow(i / SEG, 0.7));
      for (let j = 0; j <= RAD; j++) {
        const n = i * (RAD + 1) + j;
        v.fromBufferAttribute(p, n).sub(c).multiplyScalar(k);
        v.x *= 1.25;
        v.add(c);
        p.setXYZ(n, v.x, v.y, v.z);
      }
    }
    tube.computeVertexNormals();
  }
  root.add(new THREE.Mesh(keep(woodUV(tube, 9)), varnish(flame, "#e0a676")));
  const boss = new THREE.Mesh(keep(new THREE.CylinderGeometry(0.0085, 0.0085, 0.03, 24)), varnish(flame, "#c98d5f"));
  boss.rotation.z = Math.PI / 2;
  boss.position.copy(SC).add(new THREE.Vector3(0, -0.002, 0.001));
  root.add(boss);

  // pegs, alternating sides
  const shaft = keep(new THREE.CylinderGeometry(0.0038, 0.0045, 0.058, 12));
  const head = keep(new THREE.SphereGeometry(0.0155, 20, 14));
  [0.688, 0.718, 0.745, 0.77].forEach((y, i) => {
    const c = PB0.clone().lerp(PB1, (y - PB0.y) / (PB1.y - PB0.y));
    const side = i % 2 ? 1 : -1;
    const s = new THREE.Mesh(shaft, ebony);
    s.rotation.z = Math.PI / 2;
    s.position.set(side * 0.012, y, c.z);
    const h = new THREE.Mesh(head, ebony);
    h.scale.set(0.36, 1.05, 0.85);
    h.position.set(side * 0.047, y, c.z);
    root.add(s, h);
  });

  // bridge: maple, standing on the top, with its heart and kidneys cut out
  const sh = new THREE.Shape();
  const B = BRIDGE_TOP;
  sh.moveTo(-0.047, 0);
  sh.lineTo(-0.029, 0);
  sh.quadraticCurveTo(-0.02, 0.016, 0, 0.019);
  sh.quadraticCurveTo(0.02, 0.016, 0.029, 0);
  sh.lineTo(0.047, 0);
  sh.lineTo(0.047, 0.0045);
  sh.quadraticCurveTo(0.033, 0.012, 0.034, 0.024);
  sh.lineTo(0.034, 0.05);
  sh.quadraticCurveTo(0.038, 0.068, 0.034, 0.082);
  sh.quadraticCurveTo(0, B + 0.006, -0.034, 0.082);
  sh.quadraticCurveTo(-0.038, 0.068, -0.034, 0.05);
  sh.lineTo(-0.034, 0.024);
  sh.quadraticCurveTo(-0.033, 0.012, -0.047, 0.0045);
  sh.closePath();
  const heart = new THREE.Path();
  heart.absellipse(0, 0.047, 0.0055, 0.0075, 0, Math.PI * 2, false, 0);
  const kidL = new THREE.Path();
  kidL.absellipse(-0.019, 0.033, 0.0075, 0.0034, 0, Math.PI * 2, false, 0.5);
  const kidR = new THREE.Path();
  kidR.absellipse(0.019, 0.033, 0.0075, 0.0034, 0, Math.PI * 2, false, -0.5);
  sh.holes.push(heart, kidL, kidR);
  const bridgeGeo = keep(new THREE.ExtrudeGeometry(sh, { depth: 0.0042, bevelEnabled: true, bevelThickness: 0.0006, bevelSize: 0.0006, bevelSegments: 2, curveSegments: 18 }));
  const bridge = new THREE.Mesh(bridgeGeo, maple);
  bridge.rotation.x = Math.PI / 2;
  bridge.position.set(0, BRIDGE_Y + 0.0021, BRIDGE_FOOT_Z);
  root.add(bridge);

  // tailpiece + fine tuners
  const TP0 = -0.072;
  const TP1 = -0.34;
  const tail = loft((t) => {
    const y = lerp(TP0, TP1, t);
    const w = lerp(0.029, 0.0155, Math.pow(t, 0.8));
    const z = lerp(stringZ(TP0) - 0.03, 0.043, t);
    const ring: THREE.Vector3[] = [];
    for (let i = 0; i <= 8; i++) {
      const s = 1 - (i / 8) * 2;
      ring.push(new THREE.Vector3(s * w, y, z - 0.004 * s * s));
    }
    ring.push(new THREE.Vector3(-w * 0.85, y, z - 0.011), new THREE.Vector3(w * 0.85, y, z - 0.011));
    return ring;
  }, 16);
  root.add(new THREE.Mesh(keep(tail), ebony));
  const tuner = keep(new THREE.CylinderGeometry(0.0026, 0.0026, 0.012, 12));
  const knob = keep(new THREE.SphereGeometry(0.0034, 12, 10));

  // strings: C G D A, wound metal, from the nut over the bridge to the tailpiece
  const nutX = [0.0108, 0.0036, -0.0036, -0.0108];
  const bridgeX = [0.0205, 0.0069, -0.0069, -0.0205];
  const tailX = [0.0165, 0.0055, -0.0055, -0.0165];
  const radius = [0.00102, 0.00084, 0.0007, 0.0006];
  const bridgeZ = (x: number) => BRIDGE_FOOT_Z + B - 6.2 * x * x + 0.0008;
  const tailZ = lerp(stringZ(TP0) - 0.03, 0.043, (TAIL_Y - TP0) / (TP1 - TP0)) + 0.0006;
  const strings: CelloString[] = nutX.map((nx, i) => ({
    nut: new THREE.Vector3(nx, NUT_Y, NUT_Z + 0.0012),
    bridge: new THREE.Vector3(bridgeX[i], BRIDGE_Y, bridgeZ(bridgeX[i])),
    tail: new THREE.Vector3(tailX[i], TAIL_Y, tailZ),
    radius: radius[i],
  }));
  const rod = (a: THREE.Vector3, b: THREE.Vector3, r: number, mat: THREE.Material) => {
    const g = keep(new THREE.CylinderGeometry(r, r, a.distanceTo(b), 8, 1, true));
    const m = new THREE.Mesh(g, mat);
    m.position.copy(a).lerp(b, 0.5);
    m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize());
    return m;
  };
  strings.forEach((s, i) => {
    const mat = i < 2 ? silver : metal;
    root.add(rod(s.nut, s.bridge, s.radius, mat), rod(s.bridge, s.tail, s.radius, mat));
    // fine tuner where the string meets the tailpiece
    const tu = new THREE.Mesh(tuner, metal);
    tu.position.set(s.tail.x, s.tail.y - 0.004, s.tail.z + 0.002);
    const kn = new THREE.Mesh(knob, metal);
    kn.position.set(s.tail.x, s.tail.y - 0.004, s.tail.z + 0.009);
    root.add(tu, kn);
    // and wound round the peg
    const pegY = [0.77, 0.745, 0.718, 0.688][i];
    const c = PB0.clone().lerp(PB1, (pegY - PB0.y) / (PB1.y - PB0.y));
    root.add(rod(s.nut, new THREE.Vector3(s.nut.x * 0.6, pegY, c.z + 0.004), s.radius, mat));
  });

  // endpin and its collar
  const collar = new THREE.Mesh(keep(new THREE.CylinderGeometry(0.014, 0.017, 0.03, 24)), ebony);
  collar.position.set(0, Y0 - 0.012, -RIB / 2);
  const pin = new THREE.Mesh(keep(new THREE.CylinderGeometry(0.0042, 0.0042, 0.2, 12)), metal);
  pin.position.set(0, Y0 - 0.12, -RIB / 2);
  const saddle = new THREE.Mesh(keep(new THREE.BoxGeometry(0.03, 0.008, 0.01)), ebony);
  saddle.position.set(0, Y0 + 0.002, 0.004);
  root.add(collar, pin, saddle);

  root.traverse((o) => {
    if ((o as THREE.Mesh).isMesh) o.frustumCulled = false;
  });

  return {
    root,
    strings,
    /** The middle of the whole instrument (endpin tip to scroll), for framing. */
    centre: new THREE.Vector3(0, 0.13, -0.04),
    length: 1.42,
    width: 2 * MAXW,
    bowY: 0.035,
    dispose() {
      disposables.forEach((d) => d.dispose());
    },
  };
}

export type Cello = ReturnType<typeof buildCello>;
