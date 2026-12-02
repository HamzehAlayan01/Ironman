"use client";
// The quote's living background: slow indigo silk from the "90s night" palette. No scene — just the colours moving.
// One small WebGL canvas, rendered soft (low resolution), ~30 fps, paused off-screen / in hidden tabs,
// a single still frame under reduced motion or More → Background "still"/"off".
import { useEffect, useRef } from "react";
import * as THREE from "three";
import { MOTION_KEY, PREFS_EVENT } from "./Backdrop";

const FRAG = /* glsl */ `
  precision highp float;
  varying vec2 vUv;
  uniform float uTime;
  uniform vec2 uRes, uP;
  const vec3 C0 = vec3(0.016, 0.02, 0.043);  // #04050b
  const vec3 C1 = vec3(0.035, 0.047, 0.133); // #090c22
  const vec3 C2 = vec3(0.086, 0.125, 0.353); // #16205a
  const vec3 C3 = vec3(0.2, 0.275, 0.627);   // #3346a0
  const vec3 C4 = vec3(0.604, 0.651, 0.847); // #9aa6d8
  float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
  float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
  }
  float fbm(vec2 p) { float v = 0.0, a = 0.5; for (int i = 0; i < 4; i++) { v += a * noise(p); p *= 2.02; a *= 0.5; } return v; }
  void main() {
    vec2 uv = vUv * vec2(uRes.x / uRes.y, 1.0) * 1.35 + uP * 0.06;
    float t = uTime * 0.035;
    vec2 q = vec2(fbm(uv + vec2(0.0, t)), fbm(uv + vec2(5.2, 1.3) - t));
    vec2 r = vec2(fbm(uv + 2.6 * q + vec2(1.7, 9.2) + 0.6 * t), fbm(uv + 2.6 * q + vec2(8.3, 2.8) - 0.5 * t));
    float f = fbm(uv + 2.4 * r);
    vec3 col = mix(C1, C2, smoothstep(0.25, 0.75, f));
    col = mix(col, C3, smoothstep(0.55, 0.95, f * (0.6 + length(q))) * 0.55);
    col += C4 * pow(smoothstep(0.55, 1.0, r.y * f + 0.15), 3.0) * 0.3;
    col = mix(col, C0, (1.0 - smoothstep(0.0, 0.7, vUv.x + (1.0 - vUv.y) * 0.4)) * 0.3);
    col *= 1.0 - 0.7 * pow(distance(vUv, vec2(0.5)), 2.0);
    col += vec3(0.012, 0.014, 0.03);
    col += (hash(floor(gl_FragCoord.xy) + floor(uTime * 12.0)) - 0.5) * 0.05;
    gl_FragColor = vec4(col, 1.0);
  }`;

export default function QuoteSkyGL() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const host = canvas?.parentElement;
    if (!canvas || !host) return;
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false, powerPreference: "low-power" });
    } catch {
      return; // no WebGL: the CSS gradient underneath stays
    }
    const scene = new THREE.Scene();
    const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    const uni = { uTime: { value: 0 }, uRes: { value: new THREE.Vector2(1, 1) }, uP: { value: new THREE.Vector2() } };
    const mat = new THREE.ShaderMaterial({
      uniforms: uni,
      vertexShader: "varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }",
      fragmentShader: FRAG,
    });
    const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat);
    scene.add(quad);

    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    const still = () => {
      let m = "on";
      try { m = localStorage.getItem(MOTION_KEY) ?? "on"; } catch {}
      return reduced.matches || m !== "on";
    };
    const size = () => {
      const w = host.clientWidth, h = host.clientHeight;
      if (!w || !h) return;
      renderer.setPixelRatio(Math.min(devicePixelRatio, 2) * 0.5); // it's soft on purpose — half resolution is plenty
      renderer.setSize(w, h, false);
      uni.uRes.value.set(w, h);
    };
    const ro = new ResizeObserver(() => { size(); frame(performance.now()); });
    ro.observe(host);
    size();

    const target = new THREE.Vector2();
    const onMove = (e: PointerEvent) => {
      const r = host.getBoundingClientRect();
      target.set(((e.clientX - r.left) / r.width) * 2 - 1, -(((e.clientY - r.top) / r.height) * 2 - 1));
    };
    const onLeave = () => target.set(0, 0);
    host.addEventListener("pointermove", onMove);
    host.addEventListener("pointerleave", onLeave);

    let visible = true, raf = 0, last = 0, shown = false;
    const t0 = performance.now() - 40_000; // start mid-flow, not from a flat first frame
    function frame(now: number) {
      uni.uTime.value = still() ? 40 : (now - t0) / 1000;
      uni.uP.value.lerp(target, 0.04);
      renderer.render(scene, camera);
      if (!shown) { shown = true; canvas!.style.opacity = "1"; }
    }
    const loop = (now: number) => {
      raf = 0;
      if (!visible || document.hidden || still()) return;
      if (now - last > 33) { last = now; frame(now); }
      raf = requestAnimationFrame(loop);
    };
    const kick = () => { frame(performance.now()); if (!raf) raf = requestAnimationFrame(loop); };
    const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) kick(); });
    io.observe(host);
    document.addEventListener("visibilitychange", kick);
    window.addEventListener(PREFS_EVENT, kick);
    kick();

    return () => {
      cancelAnimationFrame(raf);
      io.disconnect(); ro.disconnect();
      document.removeEventListener("visibilitychange", kick);
      window.removeEventListener(PREFS_EVENT, kick);
      host.removeEventListener("pointermove", onMove);
      host.removeEventListener("pointerleave", onLeave);
      mat.dispose(); quad.geometry.dispose(); renderer.dispose();
    };
  }, []);

  return <canvas ref={ref} aria-hidden className="absolute inset-0 h-full w-full opacity-0 transition-opacity duration-1000" />;
}
