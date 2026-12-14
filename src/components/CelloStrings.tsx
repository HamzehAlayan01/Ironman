"use client";

// The cello room's background: four strings stretched across the dark wood at a slight angle — close together at
// the nut (left), spread at the bridge (right). An invisible player bows them one after another in a slow phrase;
// a bowed string blurs into the lens shape a real vibrating string makes, glows, and sheds rosin dust near the bow.
// Right answers pluck a string (lib/cello/pluck.ts). Plain three.js, ~30 fps, paused when hidden, one still frame
// under reduced motion or "still".
import { useEffect, useRef } from "react";
import * as THREE from "three";
import { PLUCK_EVENT } from "@/lib/cello/pluck";

const STRINGS = [
  { core: 1.7, color: new THREE.Color("#b9a07a") }, // C — wound, silvery brass
  { core: 1.45, color: new THREE.Color("#c4a46c") }, // G
  { core: 1.2, color: new THREE.Color("#d39a52") }, // D
  { core: 1.0, color: new THREE.Color("#e0a860") }, // A — brightest
];

const stringVert = /* glsl */ `
  attribute float u;
  attribute float side;
  uniform vec2 p0;
  uniform vec2 p1;
  uniform float amp;     // envelope half-width at the middle, px
  uniform float pad;     // extra width for the glow, px
  varying float vU;
  varying float vPx;     // signed distance across the string, px
  varying float vEnv;
  void main() {
    vec2 dir = normalize(p1 - p0);
    vec2 nrm = vec2(-dir.y, dir.x);
    float env = amp * sin(3.14159265 * u);
    float w = env + pad;
    vec2 pos = mix(p0, p1, u) + nrm * side * w;
    vU = u;
    vPx = side * w;
    vEnv = env;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 0.0, 1.0);
  }
`;

const stringFrag = /* glsl */ `
  uniform vec3 color;
  uniform float core;
  uniform float time;
  uniform float freq;
  uniform float glow;
  uniform float fade;
  varying float vU;
  varying float vPx;
  varying float vEnv;
  void main() {
    float d = abs(vPx);
    // the visible core moves inside the envelope (blurred at 30 fps, like the eye sees a bowed string)
    float off = vEnv * 0.85 * sin(time * freq * 6.2831853 + vU * 3.0);
    float c = smoothstep(core + 0.9, 0.0, abs(vPx - off));
    // the lens-shaped blur of a vibrating string
    float band = vEnv > 0.25 ? (1.0 - smoothstep(vEnv * 0.6, vEnv + 0.8, d)) * 0.22 : 0.0;
    float halo = exp(-d / (6.0 + vEnv * 1.5)) * (0.10 + glow * 0.35);
    // fade at both ends: nut and bridge are off-screen, but keep it soft anyway
    float ends = smoothstep(0.0, 0.06, vU) * smoothstep(1.0, 0.94, vU);
    float a = (c * (0.45 + glow * 0.45) + band * (0.5 + glow * 0.8) + halo) * ends * fade;
    gl_FragColor = vec4(color * (0.9 + glow * 0.6), a);
  }
`;

const dustVert = /* glsl */ `
  attribute float size;
  attribute float alpha;
  uniform float dpr;
  varying float vA;
  void main() {
    vA = alpha;
    gl_PointSize = size * dpr;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;
const dustFrag = /* glsl */ `
  varying float vA;
  void main() {
    vec2 p = gl_PointCoord - 0.5;
    float r = length(p);
    float a = smoothstep(0.5, 0.0, r);
    gl_FragColor = vec4(vec3(1.0, 0.86, 0.62), a * a * vA);
  }
`;

// a warm pool of lamplight that follows the bow, very faint
const lightFrag = /* glsl */ `
  uniform vec2 res;
  uniform vec2 at;
  uniform float k;
  void main() {
    vec2 p = gl_FragCoord.xy / res.y;
    vec2 c = at / res.y;
    float d = length(p - c);
    float a = exp(-d * d * 5.0) * (0.06 + k * 0.05);
    gl_FragColor = vec4(vec3(0.85, 0.52, 0.22), a);
  }
`;

type Mode = "on" | "still";

export default function CelloStrings({ mode }: { mode: Mode }) {
  const host = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = host.current;
    if (!el) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const still = reduced || mode === "still";

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "low-power" });
    } catch {
      return; // no WebGL: the CSS wood stays
    }
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    renderer.setPixelRatio(dpr);
    renderer.setClearColor(0x000000, 0);
    el.appendChild(renderer.domElement);
    renderer.domElement.style.cssText = "position:absolute;inset:0;width:100%;height:100%";

    const scene = new THREE.Scene();
    const camera = new THREE.OrthographicCamera(0, 1, 1, 0, -10, 10);

    // light pool
    const lightMat = new THREE.ShaderMaterial({
      uniforms: { res: { value: new THREE.Vector2(1, 1) }, at: { value: new THREE.Vector2(0, 0) }, k: { value: 0 } },
      vertexShader: "void main(){ gl_Position = vec4(position.xy, 0.0, 1.0); }",
      fragmentShader: lightFrag,
      transparent: true,
      depthTest: false,
      blending: THREE.AdditiveBlending,
    });
    const lightMesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), lightMat);
    lightMesh.frustumCulled = false;
    scene.add(lightMesh);

    // strings: a strip of quads along u, two sides across
    const SEG = 160;
    const geo = new THREE.BufferGeometry();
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
    geo.setAttribute("position", new THREE.Float32BufferAttribute(new Array(us.length * 3).fill(0), 3));
    geo.setAttribute("u", new THREE.Float32BufferAttribute(us, 1));
    geo.setAttribute("side", new THREE.Float32BufferAttribute(sides, 1));
    geo.setIndex(idx);

    const strings = STRINGS.map((s, i) => {
      const mat = new THREE.ShaderMaterial({
        uniforms: {
          p0: { value: new THREE.Vector2() },
          p1: { value: new THREE.Vector2() },
          amp: { value: 0 },
          pad: { value: 22 },
          color: { value: s.color },
          core: { value: s.core },
          time: { value: 0 },
          freq: { value: 5.1 + i * 1.3 },
          glow: { value: 0 },
          fade: { value: 1 },
        },
        vertexShader: stringVert,
        fragmentShader: stringFrag,
        side: THREE.DoubleSide,
        transparent: true,
        depthTest: false,
        blending: THREE.AdditiveBlending,
      });
      const m = new THREE.Mesh(geo, mat);
      m.frustumCulled = false;
      scene.add(m);
      return { mat, bow: 0, pluck: 0 };
    });

    // rosin dust
    const N = 260;
    const pos = new Float32Array(N * 3);
    const size = new Float32Array(N);
    const alpha = new Float32Array(N);
    const vel = new Float32Array(N * 2);
    const life = new Float32Array(N);
    const age = new Float32Array(N);
    const dustGeo = new THREE.BufferGeometry();
    dustGeo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    dustGeo.setAttribute("size", new THREE.BufferAttribute(size, 1));
    dustGeo.setAttribute("alpha", new THREE.BufferAttribute(alpha, 1));
    const dustMat = new THREE.ShaderMaterial({
      uniforms: { dpr: { value: dpr } },
      vertexShader: dustVert,
      fragmentShader: dustFrag,
      transparent: true,
      depthTest: false,
      blending: THREE.AdditiveBlending,
    });
    const dust = new THREE.Points(dustGeo, dustMat);
    dust.frustumCulled = false;
    scene.add(dust);

    let W = 1;
    let H = 1;
    const ends: { a: THREE.Vector2; b: THREE.Vector2 }[] = STRINGS.map(() => ({ a: new THREE.Vector2(), b: new THREE.Vector2() }));

    /** Lay the strings out for this screen: they cross the top third, rising slightly to the left toward the nut. */
    const layout = () => {
      W = el.clientWidth || window.innerWidth;
      H = el.clientHeight || window.innerHeight;
      renderer.setSize(W, H, false);
      camera.left = 0;
      camera.right = W;
      camera.top = H;
      camera.bottom = 0;
      camera.updateProjectionMatrix();
      lightMat.uniforms.res.value.set(W * dpr, H * dpr);
      // through the empty band above the title and tabs (measured from the top, in CSS px): high at the nut on the
      // left, lower at the bridge on the right, never across the text
      const phone = W < 700;
      const nutGap = phone ? 6 : 9;
      const bridgeGap = phone ? 13 : 46;
      const topNut = phone ? 30 : 28;
      const topBridge = phone ? 132 : 300;
      STRINGS.forEach((_, i) => {
        const k = 1.5 - i; // the A string highest, like looking down at the instrument from the player's side
        ends[i].a.set(-W * 0.08, H - topNut + k * nutGap);
        ends[i].b.set(W * 1.08, H - topBridge + k * bridgeGap);
        strings[i].mat.uniforms.p0.value.copy(ends[i].a);
        strings[i].mat.uniforms.p1.value.copy(ends[i].b);
      });
    };

    /** Where the bow crosses string i — near the bridge end, like a player's contact point. */
    const bowPoint = (i: number, out: THREE.Vector2) => out.copy(ends[i].a).lerp(ends[i].b, 0.78);

    const spawn = (j: number, i: number, scatter = false) => {
      const p = new THREE.Vector2();
      if (scatter) p.set(Math.random() * W, Math.random() * H);
      else bowPoint(i, p).add(new THREE.Vector2((Math.random() - 0.5) * 70, (Math.random() - 0.5) * 10));
      pos[j * 3] = p.x;
      pos[j * 3 + 1] = p.y;
      vel[j * 2] = (Math.random() - 0.5) * 6;
      vel[j * 2 + 1] = 4 + Math.random() * 10;
      life[j] = 5 + Math.random() * 7;
      age[j] = scatter ? Math.random() * life[j] : 0;
      size[j] = 1.2 + Math.random() * 2.6;
    };

    layout();
    for (let j = 0; j < N; j++) spawn(j, j % 4, true);

    // the phantom phrase: bow each string in turn, a breath of silence between phrases
    const phrase = [3, 2, 3, 1, 2, 0, 1, 2];
    const NOTE = 3.4;
    const onPluck = (e: Event) => {
      const d = (e as CustomEvent).detail;
      if (d === "all") strings.forEach((s, i) => (s.pluck = Math.max(s.pluck, 1 - i * 0.08)));
      else if (typeof d === "number" && strings[d]) strings[d].pluck = 1;
      if (still) frame(performance.now());
    };
    window.addEventListener(PLUCK_EVENT, onPluck);

    const t0 = performance.now();
    let last = t0;
    let raf = 0;
    let running = false;
    const bp = new THREE.Vector2();

    function frame(now: number) {
      const t = (now - t0) / 1000;
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;

      const step = Math.floor(t / NOTE);
      const inNote = (t % NOTE) / NOTE;
      const cycle = step % (phrase.length + 2); // two notes of rest
      const active = cycle < phrase.length ? phrase[cycle] : -1;
      // bow envelope: swell in, sustain, release
      const env = active < 0 ? 0 : Math.sin(Math.PI * Math.min(1, inNote * 1.15)) ** 1.4;

      let lightK = 0;
      strings.forEach((s, i) => {
        const target = still ? (i === 3 ? 0.6 : 0) : i === active ? env : 0;
        s.bow += (target - s.bow) * Math.min(1, dt * 3);
        s.pluck *= Math.exp(-dt * 1.6);
        const a = s.bow * 3.2 + s.pluck * 6;
        const g = Math.min(1, s.bow * 0.9 + s.pluck * 0.7);
        s.mat.uniforms.amp.value = a;
        s.mat.uniforms.glow.value = g;
        s.mat.uniforms.time.value = t;
        s.mat.uniforms.pad.value = 18 + a * 2;
        if (g > lightK) {
          lightK = g;
          bowPoint(i, bp);
        }
      });
      if (lightK > 0) lightMat.uniforms.at.value.lerp(bp.clone().multiplyScalar(dpr), still ? 1 : Math.min(1, dt * 2));
      lightMat.uniforms.k.value = lightK;

      // dust: rises from the bowed string, drifts and fades
      for (let j = 0; j < N; j++) {
        age[j] += still ? 0 : dt;
        if (age[j] > life[j]) {
          const src = strings.findIndex((s) => s.bow + s.pluck > 0.3);
          spawn(j, src < 0 ? j % 4 : src, src < 0 || Math.random() < 0.35);
        }
        const k = age[j] / life[j];
        pos[j * 3] += (vel[j * 2] + Math.sin(t * 0.7 + j) * 3) * (still ? 0 : dt);
        pos[j * 3 + 1] += vel[j * 2 + 1] * (still ? 0 : dt);
        alpha[j] = Math.sin(Math.PI * k) * (0.18 + 0.3 * ((j * 7919) % 10) / 10);
      }
      dustGeo.attributes.position.needsUpdate = true;
      dustGeo.attributes.alpha.needsUpdate = true;
      dustGeo.attributes.size.needsUpdate = true;

      renderer.render(scene, camera);
    }

    // ~30 fps is plenty for something this slow
    let lastDraw = 0;
    const loop = (now: number) => {
      raf = requestAnimationFrame(loop);
      if (now - lastDraw < 32) return;
      lastDraw = now;
      frame(now);
    };
    const start = () => {
      if (running || still) return;
      running = true;
      last = performance.now();
      raf = requestAnimationFrame(loop);
    };
    const stop = () => {
      running = false;
      cancelAnimationFrame(raf);
    };
    const onVis = () => (document.hidden ? stop() : start());
    const onResize = () => {
      layout();
      if (still) frame(performance.now());
    };

    if (still) frame(t0 + NOTE * 0.5 * 1000);
    else start();
    document.addEventListener("visibilitychange", onVis);
    window.addEventListener("resize", onResize);

    return () => {
      stop();
      document.removeEventListener("visibilitychange", onVis);
      window.removeEventListener("resize", onResize);
      window.removeEventListener(PLUCK_EVENT, onPluck);
      geo.dispose();
      dustGeo.dispose();
      strings.forEach((s) => s.mat.dispose());
      dustMat.dispose();
      lightMat.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, [mode]);

  return <div ref={host} aria-hidden className="pointer-events-none fixed inset-0" />;
}
