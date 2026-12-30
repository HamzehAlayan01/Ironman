"use client";

// The cello room's background: a cello built in code (lib/cello/model.ts), lit like a studio product shot — a soft
// warm room reflected in the varnish, one lamp as the key, an amber rim behind — over the CSS burnt wood.
//
// One eased scroll value drives everything. On the path page the instrument sits large in the hero
// ([data-cello-stage]) and moves with it; as you scroll on, the camera pushes in and travels down the strings from
// the nut to the bridge while the light dims, so the cards stay readable. Other cello pages open on the close-up.
// It answers: leans toward the mouse, turns when dragged in the hero, and a tap on a string plucks it (with sound).
// An invisible player still bows a slow phrase; right answers elsewhere pluck a string (lib/cello/pluck.ts).
//
// Sturdy on purpose (the 3D skill's checklist): sharpness capped and lowered when frames are slow, paused when the
// tab is hidden, ~30 fps on phones when nothing is moving, compiled before it fades in, no smoothing or idle motion
// under reduced motion ("still" draws only when something changes), and a lost GPU context leaves the CSS wood.
import { useEffect, useRef } from "react";
import * as THREE from "three";
import { BRIDGE_Y, buildCello, NUT_Y, stringZ } from "@/lib/cello/model";
import { PLUCK_EVENT, type PluckDetail } from "@/lib/cello/pluck";
import { playString } from "@/lib/cello/sound";

// A vibrating string: a ribbon in the plane of the top, as wide as the string's swing. The bright core moves inside
// the lens-shaped blur, the way the eye sees a bowed string. Distances in mm.
const ribbonVert = /* glsl */ `
  attribute float u;
  attribute float side;
  uniform vec3 p0;
  uniform vec3 p1;
  uniform vec3 across;
  uniform float amp;
  uniform float pad;
  varying float vU;
  varying float vMm;
  varying float vEnv;
  void main() {
    float env = amp * sin(3.14159265 * u);
    float w = env + pad;
    vec3 pos = mix(p0, p1, u) + across * side * w * 0.001;
    vU = u;
    vMm = side * w;
    vEnv = env;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
  }
`;
const ribbonFrag = /* glsl */ `
  uniform vec3 color;
  uniform float core;
  uniform float time;
  uniform float freq;
  uniform float glow;
  varying float vU;
  varying float vMm;
  varying float vEnv;
  void main() {
    float d = abs(vMm);
    float off = vEnv * 0.85 * sin(time * freq * 6.2831853 + vU * 3.0);
    float c = smoothstep(core * 1.6, 0.0, abs(vMm - off)) * step(0.05, vEnv);
    float band = vEnv > 0.05 ? (1.0 - smoothstep(vEnv * 0.55, vEnv + 0.35, d)) * 0.3 : 0.0;
    float halo = exp(-d / (1.4 + vEnv * 0.8)) * glow * 0.5;
    float ends = smoothstep(0.0, 0.03, vU) * smoothstep(1.0, 0.97, vU);
    float a = (c * glow * 0.8 + band * glow + halo) * ends;
    gl_FragColor = vec4(color * (1.0 + glow), a);
  }
`;

const dustVert = /* glsl */ `
  attribute float size;
  attribute float alpha;
  uniform float px;
  varying float vA;
  void main() {
    vA = alpha;
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    gl_PointSize = clamp(size * px / -mv.z, 1.0, 9.0);
    gl_Position = projectionMatrix * mv;
  }
`;
const dustFrag = /* glsl */ `
  varying float vA;
  void main() {
    float r = length(gl_PointCoord - 0.5);
    float a = smoothstep(0.5, 0.0, r);
    gl_FragColor = vec4(1.0, 0.86, 0.62, a * a * vA);
  }
`;

// the amber glow behind the instrument, so dark wood never sits on dark wood
const glowFrag = /* glsl */ `
  uniform float k;
  varying vec2 vUv;
  void main() {
    vec2 p = vUv - 0.5;
    p.y *= 0.8;
    float a = exp(-dot(p, p) * 14.0) * k;
    gl_FragColor = vec4(0.95, 0.5, 0.18, a);
  }
`;

type Mode = "on" | "still";

const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const smooth = (x: number) => x * x * (3 - 2 * x);
const mix = (a: number, b: number, t: number) => a + (b - a) * t;

export default function CelloScene({ mode }: { mode: Mode }) {
  const host = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = host.current;
    if (!el) return;
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const reduced = () => media.matches;
    const idle = () => mode === "on" && !reduced(); // bowing + sway

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" });
    } catch {
      return; // no WebGL: the CSS wood stays
    }
    const canvas = renderer.domElement;
    canvas.style.cssText = "position:absolute;inset:0;width:100%;height:100%;opacity:0;transition:opacity 1.1s ease";
    el.appendChild(canvas);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.setClearColor(0x000000, 0);

    const phoneAt = () => window.innerWidth < 768;
    let ratio = Math.min(window.devicePixelRatio || 1, phoneAt() ? 1.3 : 1.6);
    const minRatio = 0.7;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(26, 1, 0.01, 30);

    // the studio, baked into an environment map: a big warm softbox above, a tall panel at the side, a thin amber
    // strip behind. This is what the varnish and the strings reflect.
    const pmrem = new THREE.PMREMGenerator(renderer);
    const studio = new THREE.Scene();
    const panel = (w: number, h: number, rgb: [number, number, number], pos: [number, number, number], look: [number, number, number] = [0, 0, 0]) => {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, color: new THREE.Color().setRGB(...rgb) }));
      m.position.set(...pos);
      m.lookAt(...look);
      studio.add(m);
      return m;
    };
    panel(5, 3, [3.2, 2.1, 1.25], [-0.6, 3, 1.6]);
    panel(1.2, 5, [1.4, 1.05, 0.8], [-3.2, 0.4, 0.8]);
    panel(6, 0.35, [2.6, 1.2, 0.4], [0.5, 0.6, -3]);
    panel(2, 2, [0.35, 0.18, 0.08], [2.8, -1.4, 1.4]);
    const env = pmrem.fromScene(studio, 0.035);
    studio.traverse((o) => {
      const m = o as THREE.Mesh;
      if (m.isMesh) {
        m.geometry.dispose();
        (m.material as THREE.Material).dispose();
      }
    });
    scene.environment = env.texture;
    scene.environmentIntensity = 1.0;

    // a lamp as the key, an amber rim from behind, very little fill
    const key = new THREE.DirectionalLight(new THREE.Color("#ffc890"), 2.6);
    key.position.set(-1.4, 1.6, 2.0);
    const rim = new THREE.DirectionalLight(new THREE.Color("#ff8a3a"), 3.2);
    rim.position.set(1.6, 0.8, -1.8);
    const fill = new THREE.HemisphereLight(new THREE.Color("#ffdcb0"), new THREE.Color("#1a0d06"), 0.18);
    scene.add(key, rim, fill);

    // glow behind
    const glowMat = new THREE.ShaderMaterial({
      uniforms: { k: { value: 0.3 } },
      vertexShader: "varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
      fragmentShader: glowFrag,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const glow = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), glowMat);
    glow.renderOrder = -1;
    scene.add(glow);

    // the instrument and the groups that pose it: roll (on screen) → tilt → turn → offset (centre on the target)
    const cello = buildCello();
    const rollG = new THREE.Group();
    const tiltG = new THREE.Group();
    const turnG = new THREE.Group();
    const offsetG = new THREE.Group();
    scene.add(rollG);
    rollG.add(tiltG);
    tiltG.add(turnG);
    turnG.add(offsetG);
    offsetG.add(cello.root);

    // vibrating strings
    const ribbonGeo = (() => {
      const SEG = 120;
      const g = new THREE.BufferGeometry();
      const us: number[] = [];
      const sides: number[] = [];
      const idx: number[] = [];
      for (let i = 0; i <= SEG; i++) {
        us.push(i / SEG, i / SEG);
        sides.push(-1, 1);
        if (i < SEG) {
          const a = i * 2;
          idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
        }
      }
      g.setAttribute("position", new THREE.Float32BufferAttribute(new Array(us.length * 3).fill(0), 3));
      g.setAttribute("u", new THREE.Float32BufferAttribute(us, 1));
      g.setAttribute("side", new THREE.Float32BufferAttribute(sides, 1));
      g.setIndex(idx);
      return g;
    })();
    const COLORS = ["#d8c6a2", "#e0c28e", "#efb468", "#ffc178"];
    const strings = cello.strings.map((s, i) => {
      const dir = s.bridge.clone().sub(s.nut).normalize();
      const mat = new THREE.ShaderMaterial({
        uniforms: {
          p0: { value: s.nut },
          p1: { value: s.bridge },
          across: { value: new THREE.Vector3().crossVectors(dir, new THREE.Vector3(0, 0, 1)).normalize() },
          amp: { value: 0 },
          pad: { value: 1.2 },
          color: { value: new THREE.Color(COLORS[i]) },
          core: { value: s.radius * 1000 },
          time: { value: 0 },
          freq: { value: 5.1 + i * 1.3 },
          glow: { value: 0 },
        },
        vertexShader: ribbonVert,
        fragmentShader: ribbonFrag,
        side: THREE.DoubleSide,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      });
      const m = new THREE.Mesh(ribbonGeo, mat);
      m.frustumCulled = false;
      m.renderOrder = 2;
      cello.root.add(m);
      return { mat, bow: 0, pluck: 0 };
    });

    // rosin dust, shed where the bow plays
    const N = 140;
    const pos = new Float32Array(N * 3);
    const size = new Float32Array(N);
    const alpha = new Float32Array(N);
    const vel = new Float32Array(N * 3);
    const life = new Float32Array(N);
    const age = new Float32Array(N);
    const dustGeo = new THREE.BufferGeometry();
    dustGeo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    dustGeo.setAttribute("size", new THREE.BufferAttribute(size, 1));
    dustGeo.setAttribute("alpha", new THREE.BufferAttribute(alpha, 1));
    const dustMat = new THREE.ShaderMaterial({
      uniforms: { px: { value: 1 } },
      vertexShader: dustVert,
      fragmentShader: dustFrag,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const dust = new THREE.Points(dustGeo, dustMat);
    dust.frustumCulled = false;
    cello.root.add(dust);
    const spawn = (j: number, i: number, scatter: boolean) => {
      const s = cello.strings[i];
      const t = (NUT_Y - cello.bowY) / (NUT_Y - BRIDGE_Y);
      const p = s.nut.clone().lerp(s.bridge, t);
      pos[j * 3] = p.x + (Math.random() - 0.5) * 0.05;
      pos[j * 3 + 1] = p.y + (Math.random() - 0.5) * (scatter ? 0.4 : 0.02);
      pos[j * 3 + 2] = p.z + (scatter ? Math.random() * 0.15 : 0);
      vel[j * 3] = (Math.random() - 0.5) * 0.006;
      vel[j * 3 + 1] = (Math.random() - 0.5) * 0.006;
      vel[j * 3 + 2] = 0.006 + Math.random() * 0.014;
      life[j] = 4 + Math.random() * 6;
      age[j] = scatter ? Math.random() * life[j] : 0;
      size[j] = 0.6 + Math.random() * 1.6;
    };
    for (let j = 0; j < N; j++) spawn(j, j % 4, true);

    // ---------------------------------------------------------------------------------------- input
    const pointer = { x: 0, y: 0, tx: 0, ty: 0 };
    const drag = { on: false, id: -1, x0: 0, y0: 0, x: 0, t0: 0, moved: 0, turn: 0, vel: 0, last: 0 };
    let dirty = true;
    let busyUntil = 0;
    const bump = (ms = 600) => {
      dirty = true;
      busyUntil = performance.now() + ms;
      wake();
    };

    const stageEl = () => document.querySelector<HTMLElement>("[data-cello-stage]");

    const onMove = (e: PointerEvent) => {
      if (e.pointerType === "mouse") {
        pointer.tx = (e.clientX / window.innerWidth) * 2 - 1;
        pointer.ty = (e.clientY / window.innerHeight) * 2 - 1;
        if (!idle()) bump(400);
      }
      if (drag.on && e.pointerId === drag.id) {
        const dx = e.clientX - drag.x;
        drag.x = e.clientX;
        drag.moved = Math.max(drag.moved, Math.hypot(e.clientX - drag.x0, e.clientY - drag.y0));
        const now = performance.now();
        const dt = Math.max(1, now - drag.last) / 1000;
        drag.last = now;
        drag.turn += dx * 0.0075;
        drag.vel = (dx * 0.0075) / dt;
        bump(900);
      }
    };
    const onDown = (e: PointerEvent) => {
      const st = (e.target as Element | null)?.closest?.("[data-cello-stage]") as HTMLElement | null;
      if (!st) return;
      drag.on = true;
      drag.id = e.pointerId;
      drag.x0 = drag.x = e.clientX;
      drag.y0 = e.clientY;
      drag.t0 = drag.last = performance.now();
      drag.moved = 0;
      drag.vel = 0;
      try {
        st.setPointerCapture(e.pointerId);
      } catch {}
    };
    const v3 = new THREE.Vector3();
    const toScreen = (p: THREE.Vector3) => {
      v3.copy(p).applyMatrix4(cello.root.matrixWorld).project(camera);
      return [((v3.x + 1) / 2) * window.innerWidth, ((1 - v3.y) / 2) * window.innerHeight] as const;
    };
    const nearestString = (x: number, y: number) => {
      let best = -1;
      let bestD = 34;
      cello.strings.forEach((s, i) => {
        const [ax, ay] = toScreen(s.nut);
        const [bx, by] = toScreen(s.bridge);
        const vx = bx - ax;
        const vy = by - ay;
        const t = clamp01(((x - ax) * vx + (y - ay) * vy) / (vx * vx + vy * vy || 1));
        const d = Math.hypot(ax + vx * t - x, ay + vy * t - y);
        if (d < bestD) {
          bestD = d;
          best = i;
        }
      });
      return best;
    };
    const onUp = (e: PointerEvent) => {
      if (!drag.on || e.pointerId !== drag.id) return;
      drag.on = false;
      if (e.type === "pointerup" && drag.moved < 8 && performance.now() - drag.t0 < 450) {
        const i = nearestString(e.clientX, e.clientY);
        if (i >= 0) {
          strings[i].pluck = 1;
          playString(i);
          bump(2500);
        }
      }
      drag.last = performance.now();
      bump(1500);
    };
    const onPluck = (e: Event) => {
      const raw = (e as CustomEvent).detail as PluckDetail | number | "all";
      const d = typeof raw === "object" ? raw : { s: raw, sound: false };
      if (d.s === "all") strings.forEach((s, i) => (s.pluck = Math.max(s.pluck, 1 - i * 0.08)));
      else if (typeof d.s === "number" && strings[d.s]) {
        strings[d.s].pluck = 1;
        if (d.sound) playString(d.s);
      }
      bump(2500);
    };
    const onScroll = () => bump(500);
    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("pointerdown", onDown);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onUp);
    window.addEventListener(PLUCK_EVENT, onPluck);
    window.addEventListener("scroll", onScroll, { passive: true });

    // ---------------------------------------------------------------------------------------- size
    let W = 1;
    let H = 1;
    const fit = () => {
      W = window.innerWidth;
      H = window.innerHeight;
      renderer.setPixelRatio(ratio);
      renderer.setSize(W, H, false);
      camera.aspect = W / H;
      camera.fov = phoneAt() ? 30 : 26;
      camera.updateProjectionMatrix();
      dustMat.uniforms.px.value = H * ratio * 0.012;
      dirty = true;
    };
    fit();

    // ---------------------------------------------------------------------------------------- the frame
    const s = { h: -1, q: -1, hT: 0, qT: 0 }; // eased scroll values and their targets
    const target = new THREE.Vector3();
    const closeT = new THREE.Vector3();
    const phrase = [3, 2, 3, 1, 2, 0, 1, 2];
    const NOTE = 3.4;
    let time = 0;

    function frame(dt: number) {
      const red = reduced();
      const phone = phoneAt();
      const stage = stageEl();
      const tanH = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
      const maxScroll = Math.max(1, document.documentElement.scrollHeight - H);
      const y = window.scrollY;

      // scroll → h (hero → close-up) and q (nut → bridge)
      let hT = 1;
      let qT = clamp01(y / maxScroll);
      let rect: DOMRect | null = null;
      if (stage) {
        rect = stage.getBoundingClientRect();
        const absTop = rect.top + y;
        const end = absTop + rect.height * 0.75;
        hT = clamp01(y / end);
        qT = clamp01((y - end) / Math.max(1, maxScroll - end));
      }
      s.hT = hT;
      s.qT = qT;
      const k = 1 - Math.exp(-dt * 6);
      s.h = s.h < 0 || red ? hT : s.h + (hT - s.h) * k;
      s.q = s.q < 0 || red ? qT : s.q + (qT - s.q) * k;
      const e = smooth(s.h);

      // the hero pose: whole instrument, large, in the stage (beside the caption on desktop, above it on phones)
      let dHero = 2;
      let cxH = W / 2;
      let cyH = H / 2;
      if (rect) {
        const kpx = phone ? Math.min((rect.height * 0.92) / 1.3, (rect.width * 0.96) / 1.2) : Math.min((rect.height * 0.94) / 0.66, (rect.width * 0.78) / 1.5);
        dHero = H / (2 * kpx * tanH);
        cxH = rect.left + rect.width * (phone ? 0.5 : 0.58);
        cyH = rect.top + rect.height * (phone ? 0.5 : 0.5);
      }
      // the close-up: looking down the strings, the target sliding from the nut to the bridge
      const yAlong = mix(NUT_Y - 0.05, BRIDGE_Y + 0.06, smooth(s.q));
      closeT.set(0, yAlong, stringZ(yAlong) - 0.012);
      target.copy(cello.centre).lerp(closeT, e);
      const dClose = phone ? 0.46 : 0.58;
      const dist = Math.exp(mix(Math.log(dHero), Math.log(dClose), e));
      let roll = mix(phone ? -0.62 : 1.22, phone ? 0.16 : 0.5, e);
      let tilt = mix(0.12, -1.02, e);
      let turn = mix(-0.42, -0.2, e);
      const cx = mix(cxH, W * (phone ? 0.5 : 0.56), e);
      const cy = mix(cyH, H * 0.52, e);

      // answers: lean toward the mouse, the drag, a small idle sway
      pointer.x += (pointer.tx - pointer.x) * (1 - Math.exp(-dt * 4));
      pointer.y += (pointer.ty - pointer.y) * (1 - Math.exp(-dt * 4));
      if (!drag.on) {
        drag.turn += drag.vel * dt;
        drag.vel *= Math.exp(-dt * 3.5);
        if (performance.now() - drag.last > 1600) drag.turn *= Math.exp(-dt * 0.9);
      }
      turn += pointer.x * 0.14 + drag.turn;
      tilt += pointer.y * 0.06;
      if (idle()) {
        time += dt;
        roll += Math.sin(time * 0.31) * 0.012;
        turn += Math.sin(time * 0.23) * 0.035;
      }

      rollG.rotation.z = roll;
      tiltG.rotation.x = tilt;
      turnG.rotation.y = turn;
      offsetG.position.copy(target).multiplyScalar(-1);
      camera.position.set(0, 0, dist);
      camera.lookAt(0, 0, 0);
      camera.setViewOffset(W, H, W / 2 - cx, H / 2 - cy, W, H);
      renderer.toneMappingExposure = mix(1.05, 0.44, e);
      glow.position.set(0, 0, -0.45);
      glow.scale.setScalar(cello.length * 1.5);
      glowMat.uniforms.k.value = mix(0.2, 0.06, e);

      // the phantom bow: each string in turn, a breath of rest between phrases
      const t = performance.now() / 1000;
      const step = Math.floor(t / NOTE);
      const inNote = (t % NOTE) / NOTE;
      const cycle = step % (phrase.length + 2);
      const active = idle() && cycle < phrase.length ? phrase[cycle] : -1;
      const env = active < 0 ? 0 : Math.sin(Math.PI * Math.min(1, inNote * 1.15)) ** 1.4;
      strings.forEach((st, i) => {
        st.bow += ((i === active ? env : 0) - st.bow) * Math.min(1, dt * 3);
        st.pluck *= Math.exp(-dt * 1.5);
        const a = red ? 0 : st.bow * 1.4 + st.pluck * 3.2;
        st.mat.uniforms.amp.value = a;
        st.mat.uniforms.glow.value = Math.min(1, st.bow * 0.85 + st.pluck * 0.9);
        st.mat.uniforms.time.value = t;
        st.mat.uniforms.pad.value = 1 + a * 1.4;
      });

      // dust drifts off the bowed string
      const src = strings.findIndex((st) => st.bow + st.pluck > 0.3);
      for (let j = 0; j < N; j++) {
        const live = !red && (idle() || src >= 0);
        if (live) age[j] += dt;
        if (age[j] > life[j]) spawn(j, src < 0 ? j % 4 : src, src < 0 && Math.random() < 0.6);
        const kk = age[j] / life[j];
        if (live) {
          pos[j * 3] += vel[j * 3] * dt;
          pos[j * 3 + 1] += vel[j * 3 + 1] * dt;
          pos[j * 3 + 2] += vel[j * 3 + 2] * dt;
        }
        alpha[j] = Math.sin(Math.PI * kk) * (0.16 + 0.26 * (((j * 7919) % 10) / 10)) * (src >= 0 ? 1 : 0.12) * (1 - e * 0.85);
      }
      dustGeo.attributes.position.needsUpdate = true;
      dustGeo.attributes.alpha.needsUpdate = true;
      dustGeo.attributes.size.needsUpdate = true;

      renderer.render(scene, camera);
    }

    // ---------------------------------------------------------------------------------------- the loop
    let raf = 0;
    let last = 0;
    let lastDraw = 0;
    let lost = false;
    let slow = 0;
    let seen = 0;
    const settling = () =>
      Math.abs(s.h - s.hT) > 1e-4 ||
      Math.abs(s.q - s.qT) > 1e-4 ||
      strings.some((st) => st.pluck > 0.01) ||
      Math.abs(drag.vel) > 1e-3 ||
      Math.abs(drag.turn) > 1e-3 ||
      Math.abs(pointer.tx - pointer.x) > 1e-3;
    const watch = (ms: number) => {
      if (++seen < 40 || ms > 250) return;
      slow = ms > 24 ? slow + 1 : Math.max(0, slow - 0.5);
      if (slow > 30 && ratio > minRatio) {
        ratio = Math.max(minRatio, ratio * 0.8);
        slow = 0;
        seen = 0;
        fit();
      }
    };
    function loop(now: number) {
      raf = 0;
      if (document.hidden || lost) return;
      const ms = last ? now - last : 16;
      const busy = now < busyUntil || drag.on;
      const animate = idle() || busy || settling();
      if (!animate && !dirty) return; // still: sleep until something wakes us
      // phones: ~30 fps unless you're touching or scrolling
      if (phoneAt() && !busy && now - lastDraw < 31) {
        raf = requestAnimationFrame(loop);
        return;
      }
      last = now;
      lastDraw = now;
      dirty = false;
      frame(Math.min(ms / 1000, 0.05));
      watch(ms);
      raf = requestAnimationFrame(loop);
    }
    function wake() {
      if (!raf && !lost) {
        last = 0;
        raf = requestAnimationFrame(loop);
      }
    }

    const onVis = () => {
      seen = 0;
      if (!document.hidden) bump(100);
    };
    const onResize = () => {
      ratio = Math.min(ratio, window.devicePixelRatio || 1, phoneAt() ? 1.3 : 1.6);
      fit();
      bump(300);
    };
    const onLost = (e: Event) => {
      e.preventDefault();
      lost = true;
      canvas.style.display = "none";
    };
    document.addEventListener("visibilitychange", onVis);
    window.addEventListener("resize", onResize);
    media.addEventListener("change", onResize);
    canvas.addEventListener("webglcontextlost", onLost);

    // compile first, draw once, then fade in — no stutter on the first scroll, no black flash
    let cancelled = false;
    const begin = () => {
      if (cancelled || lost) return;
      frame(1 / 60);
      requestAnimationFrame(() => {
        if (!cancelled) canvas.style.opacity = "1";
      });
      wake();
    };
    const compiled = renderer.compileAsync?.(scene, camera);
    if (compiled) compiled.then(begin, begin);
    else begin();

    return () => {
      cancelled = true;
      lost = true;
      cancelAnimationFrame(raf);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerdown", onDown);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
      window.removeEventListener(PLUCK_EVENT, onPluck);
      window.removeEventListener("scroll", onScroll);
      document.removeEventListener("visibilitychange", onVis);
      window.removeEventListener("resize", onResize);
      media.removeEventListener("change", onResize);
      canvas.removeEventListener("webglcontextlost", onLost);
      cello.dispose();
      ribbonGeo.dispose();
      strings.forEach((st) => st.mat.dispose());
      dustGeo.dispose();
      dustMat.dispose();
      glow.geometry.dispose();
      glowMat.dispose();
      env.dispose();
      pmrem.dispose();
      renderer.dispose();
      canvas.remove();
    };
  }, [mode]);

  return <div ref={host} aria-hidden className="pointer-events-none fixed inset-0" />;
}
