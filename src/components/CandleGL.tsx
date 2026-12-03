"use client";
// The reading candle, in three.js: dark room, warm wax, a shader flame that sways and breathes, a light that flickers
// on the wax and the table. It burns down over an hour of reading. Themes are unlocked by reading (never bought).
// Light on the phone: one small canvas, ~30 fps only while lit, paused off-screen / in hidden tabs, a still frame
// under reduced motion.
import { useEffect, useRef } from "react";
import * as THREE from "three";

type Holder = "dish" | "stick" | "fanous" | "cup";
type Look = { wax: string; core: string; edge: string; light: string; r: number; h: number; holder: Holder; power: number; flame: number };

export const LOOKS: Record<string, Look> = {
  beeswax: { wax: "#e3d2b4", core: "#fff1cf", edge: "#f2a64a", light: "#ffb867", r: 0.32, h: 1.55, holder: "dish", power: 1, flame: 1 },
  taper: { wax: "#7a1527", core: "#fff0cc", edge: "#f39a45", light: "#ffae62", r: 0.15, h: 2.2, holder: "stick", power: 0.9, flame: 0.85 },
  ghost: { wax: "#d8dae3", core: "#eef3ff", edge: "#6d78ff", light: "#8f9cff", r: 0.3, h: 1.45, holder: "dish", power: 0.85, flame: 1 },
  ink: { wax: "#151013", core: "#fff4da", edge: "#d9aa52", light: "#e9bb69", r: 0.34, h: 1.35, holder: "dish", power: 0.9, flame: 1 },
  fanous: { wax: "#efe2c8", core: "#fff2d2", edge: "#f2a24a", light: "#ffb565", r: 0.17, h: 0.75, holder: "fanous", power: 1.1, flame: 0.75 },
  ember: { wax: "#e9dcc4", core: "#ffe2b0", edge: "#ff6a22", light: "#ff7a34", r: 0.46, h: 0.32, holder: "cup", power: 0.75, flame: 0.9 },
};

const FLAME_FRAG = /* glsl */ `
  varying vec2 vUv;
  uniform float uT, uOn;
  uniform vec3 uCore, uEdge;
  float n(float x) { return sin(x) * 0.5 + sin(x * 2.31 + 1.1) * 0.3 + sin(x * 5.73 + 2.0) * 0.2; }
  void main() {
    float y = vUv.y;
    float sway = n(uT * 2.7 + y * 2.2) * 0.07 * y * y;
    float x = vUv.x - 0.5 - sway;
    float r = 0.4 * sqrt(clamp(y * 1.7, 0.0, 1.0)) * (1.0 - smoothstep(0.22, 1.0, y));
    r *= 1.0 + n(uT * 6.3) * 0.05;
    float d = abs(x) / max(r, 1e-3);
    float body = (1.0 - smoothstep(0.5, 1.0, d)) * smoothstep(0.0, 0.07, y);
    float core = (1.0 - smoothstep(0.0, 0.6, d)) * (1.0 - smoothstep(0.12, 0.62, y));
    vec3 col = mix(uEdge, uCore, core);
    col += vec3(0.08, 0.12, 0.55) * (1.0 - smoothstep(0.02, 0.2, y)) * body * 0.7;
    float a = body * uOn;
    gl_FragColor = vec4(col * a * 1.35, a);
  }`;

const GLOW_FRAG = /* glsl */ `
  varying vec2 vUv;
  uniform float uI;
  uniform vec3 uC;
  void main() {
    float d = distance(vUv, vec2(0.5));
    float a = pow(1.0 - smoothstep(0.0, 0.5, d), 2.2) * uI;
    gl_FragColor = vec4(uC * a, a);
  }`;

const VERT = "varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }";

/** Wax that glows warm just under the flame. */
function waxMaterial(look: Look, top: { value: number }, glow: { value: number }) {
  const m = new THREE.MeshStandardMaterial({ color: look.wax, roughness: 0.62, metalness: 0 });
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uTop = top;
    sh.uniforms.uGlow = glow;
    sh.uniforms.uGlowCol = { value: new THREE.Color(look.edge) };
    sh.vertexShader = sh.vertexShader
      .replace("#include <common>", "#include <common>\nvarying float vY;")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nvY = (modelMatrix * vec4(transformed, 1.0)).y;");
    sh.fragmentShader = sh.fragmentShader
      .replace("#include <common>", "#include <common>\nvarying float vY; uniform float uTop; uniform float uGlow; uniform vec3 uGlowCol;")
      .replace(
        "#include <emissivemap_fragment>",
        "#include <emissivemap_fragment>\ntotalEmissiveRadiance += uGlowCol * uGlow * (0.22 * smoothstep(uTop - 0.45, uTop, vY) + 0.05 * smoothstep(uTop - 1.4, uTop, vY));",
      );
  };
  return m;
}

function holder(look: Look, g: THREE.Group) {
  const metal = new THREE.MeshStandardMaterial({ color: "#2a1c18", metalness: 0.75, roughness: 0.38 });
  const brass = new THREE.MeshStandardMaterial({ color: "#8a6a3a", metalness: 0.85, roughness: 0.32 });
  let base = 0;
  if (look.holder === "dish") {
    const dish = new THREE.Mesh(new THREE.CylinderGeometry(look.r * 2, look.r * 2.3, 0.07, 48), metal);
    dish.position.y = 0.035;
    g.add(dish);
    base = 0.07;
  } else if (look.holder === "stick") {
    const pts = [
      [0.5, 0], [0.5, 0.05], [0.18, 0.12], [0.1, 0.3], [0.13, 0.42], [0.07, 0.55], [0.07, 0.75], [0.2, 0.8], [0.22, 0.84], [0.0, 0.84],
    ].map(([x, y]) => new THREE.Vector2(x, y));
    g.add(new THREE.Mesh(new THREE.LatheGeometry(pts, 40), brass));
    base = 0.84;
  } else if (look.holder === "cup") {
    const cup = new THREE.Mesh(new THREE.CylinderGeometry(look.r + 0.04, look.r + 0.03, look.h + 0.06, 40, 1, true), new THREE.MeshStandardMaterial({ color: "#9a9a9e", metalness: 0.9, roughness: 0.3, side: THREE.DoubleSide }));
    cup.position.y = (look.h + 0.06) / 2;
    g.add(cup);
    base = 0.0;
  } else if (look.holder === "fanous") {
    // a Ramadan lantern: brass frame, coloured glass
    const plate = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.66, 0.08, 6), brass);
    plate.position.y = 0.04;
    g.add(plate);
    const colors = ["#8a2c3a", "#1f6f6a", "#b8862a", "#8a2c3a", "#1f6f6a", "#b8862a"];
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + Math.PI / 6;
      const pane = new THREE.Mesh(
        new THREE.PlaneGeometry(0.6, 1.25),
        new THREE.MeshStandardMaterial({ color: colors[i], transparent: true, opacity: 0.32, side: THREE.DoubleSide, emissive: colors[i], emissiveIntensity: 0.35, roughness: 0.2 }),
      );
      pane.position.set(Math.cos(a) * 0.52, 0.72, Math.sin(a) * 0.52);
      pane.lookAt(0, 0.72, 0);
      g.add(pane);
      const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 1.3, 6), brass);
      const b = a + Math.PI / 6;
      bar.position.set(Math.cos(b) * 0.6, 0.72, Math.sin(b) * 0.6);
      g.add(bar);
    }
    const cap = new THREE.Mesh(new THREE.ConeGeometry(0.66, 0.5, 6), brass);
    cap.position.y = 1.6;
    g.add(cap);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.09, 0.018, 8, 24), brass);
    ring.position.y = 1.93;
    g.add(ring);
    base = 0.08;
  }
  return base;
}

export default function CandleGL({ theme, lit, burn }: { theme: string; lit: boolean; burn: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const state = useRef({ lit, burn });
  state.current = { lit, burn };
  const kick = useRef<() => void>(() => {});

  useEffect(() => kick.current(), [lit, burn]);

  useEffect(() => {
    const canvas = ref.current;
    const host = canvas?.parentElement;
    if (!canvas || !host) return;
    const look = LOOKS[theme] ?? LOOKS.beeswax;
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "low-power" });
    } catch {
      return;
    }
    renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    const scene = new THREE.Scene();
    const tall = look.holder === "fanous" ? 2.1 : look.holder === "stick" ? 3.3 : Math.max(1.6, look.h + 0.6);
    const camera = new THREE.PerspectiveCamera(26, 1, 0.1, 60);
    camera.position.set(0, tall * 0.62, tall * 2.65 + 2.2);
    camera.lookAt(0, tall * 0.46, 0);

    scene.fog = new THREE.Fog("#0c0607", tall * 2.2 + 2, tall * 4 + 8);
    scene.add(new THREE.HemisphereLight("#5a2a2e", "#120808", 0.9));
    const fill = new THREE.DirectionalLight("#5a2a34", 0.35);
    fill.position.set(-3, 4, 2);
    scene.add(fill);

    // the table the light falls on
    const table = new THREE.Mesh(new THREE.CircleGeometry(40, 48), new THREE.MeshStandardMaterial({ color: "#1a0d10", roughness: 0.92 }));
    table.rotation.x = -Math.PI / 2;
    scene.add(table);

    const g = new THREE.Group();
    scene.add(g);
    const base = holder(look, g);

    const top = { value: base + look.h };
    const glowU = { value: 0 };
    const geo = new THREE.CylinderGeometry(look.r, look.r * 1.03, look.h, 48, 8);
    geo.translate(0, look.h / 2, 0);
    const wax = new THREE.Mesh(geo, waxMaterial(look, top, glowU));
    wax.position.y = base;
    g.add(wax);
    const pool = new THREE.Mesh(new THREE.CircleGeometry(look.r * 0.86, 40), new THREE.MeshStandardMaterial({ color: look.wax, roughness: 0.25, emissive: look.edge, emissiveIntensity: 0 }));
    pool.rotation.x = -Math.PI / 2;
    g.add(pool);
    const wick = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.12, 8), new THREE.MeshStandardMaterial({ color: "#1b120e", emissive: "#ff5a1a", emissiveIntensity: 0 }));
    g.add(wick);

    const flameU = { uT: { value: 0 }, uOn: { value: 1 }, uCore: { value: new THREE.Color(look.core) }, uEdge: { value: new THREE.Color(look.edge) } };
    const flame = new THREE.Mesh(
      new THREE.PlaneGeometry(0.36 * look.flame, 0.82 * look.flame),
      new THREE.ShaderMaterial({ uniforms: flameU, vertexShader: VERT, fragmentShader: FLAME_FRAG, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }),
    );
    g.add(flame);
    const glowM = { uI: { value: 0.35 }, uC: { value: new THREE.Color(look.light) } };
    const glow = new THREE.Mesh(
      new THREE.PlaneGeometry(2.6, 2.6),
      new THREE.ShaderMaterial({ uniforms: glowM, vertexShader: VERT, fragmentShader: GLOW_FRAG, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }),
    );
    g.add(glow);
    const light = new THREE.PointLight(look.light, 0, 9, 1.6);
    g.add(light);
    // the flame's light on the front of the wax (the side we see)
    const front = new THREE.PointLight(look.light, 0, 8, 1.4);
    g.add(front);

    let ember = 0;
    let wasLit = state.current.lit;
    const place = (t: number) => {
      const { lit, burn } = state.current;
      const s = 1 - 0.82 * Math.min(1, Math.max(0, burn));
      wax.scale.y = s;
      const y = base + look.h * s;
      top.value = y;
      pool.position.y = y + 0.002;
      wick.position.y = y + 0.05;
      const flick = 1 + Math.sin(t * 7.1) * 0.05 + Math.sin(t * 13.7 + 1.3) * 0.04 + Math.sin(t * 2.3) * 0.06;
      if (wasLit && !lit) ember = 1;
      wasLit = lit;
      const on = lit ? 1 : 0;
      flameU.uT.value = t;
      flameU.uOn.value = on;
      flame.position.y = y + 0.06 + (0.82 * look.flame) / 2;
      glow.position.set(0, flame.position.y, 0.05);
      glowM.uI.value = on * 0.3 * flick * look.power;
      light.position.set(0, y + 0.35, 0.15);
      light.intensity = on * 5.5 * flick * look.power + ember * 0.6;
      front.position.set(0.35, y * 0.55 + 0.2, 1.7);
      front.intensity = (on * 2.6 * flick + 0.9) * look.power;
      glowU.value = on * flick;
      (pool.material as THREE.MeshStandardMaterial).emissiveIntensity = on * 0.55 * flick;
      (wick.material as THREE.MeshStandardMaterial).emissiveIntensity = ember * 2.5;
      ember = Math.max(0, ember - 0.02);
    };

    const resize = () => {
      const w = host.clientWidth || 1;
      const h = host.clientHeight || 1;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    };
    resize();

    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let visible = true;
    let raf = 0;
    let last = 0;
    const t0 = performance.now();
    const frame = (now: number) => {
      raf = 0;
      const t = reduce ? 1.3 : (now - t0) / 1000;
      if (now - last >= 33) {
        last = now;
        place(t);
        renderer.render(scene, camera);
      }
      if (!reduce && visible && !document.hidden && (state.current.lit || ember > 0)) raf = requestAnimationFrame(frame);
    };
    const go = () => {
      if (!raf) raf = requestAnimationFrame(frame);
    };
    kick.current = go;
    go();

    const ro = new ResizeObserver(() => {
      resize();
      go();
    });
    ro.observe(host);
    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      if (visible) go();
    });
    io.observe(host);
    const onVis = () => !document.hidden && go();
    document.addEventListener("visibilitychange", onVis);

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      document.removeEventListener("visibilitychange", onVis);
      kick.current = () => {};
      scene.traverse((o) => {
        const m = o as THREE.Mesh;
        m.geometry?.dispose?.();
        const mat = m.material as THREE.Material | THREE.Material[] | undefined;
        if (Array.isArray(mat)) mat.forEach((x) => x.dispose());
        else mat?.dispose?.();
      });
      renderer.dispose();
    };
  }, [theme]);

  return <canvas ref={ref} className="block h-full w-full" aria-hidden />;
}
