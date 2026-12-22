"use client";

// The 2027 room's sky: you stand inside a slowly turning celestial sphere — a few thousand stars that twinkle, a faint
// milky band, a gilt armillary sphere (the old astronomers' model of the heavens) turning in the upper right, and now
// and then a shooting star. Plain three.js, ~30 fps, dpr ≤ 1.5, paused when the tab is hidden, a single still frame
// under reduced motion or "still". If WebGL is missing, the SVG sky (Y27Sky) stays.
import { useEffect, useRef } from "react";
import * as THREE from "three";

type Mode = "on" | "still";

const starVert = /* glsl */ `
  attribute float size;
  attribute float phase;
  attribute float alpha;
  attribute vec3 tint;
  uniform float time;
  uniform float dpr;
  uniform float twinkle;
  varying vec3 vTint;
  varying float vA;
  varying float vSize;
  void main() {
    float tw = mix(1.0, 0.62 + 0.38 * sin(time * (0.6 + fract(phase * 7.13) * 1.6) + phase * 6.2831), twinkle);
    vTint = tint;
    vA = alpha * tw;
    vSize = size;
    gl_PointSize = size * dpr * (0.85 + 0.15 * tw);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;
const starFrag = /* glsl */ `
  varying vec3 vTint;
  varying float vA;
  varying float vSize;
  void main() {
    vec2 p = gl_PointCoord - 0.5;
    float d = length(p);
    // tiny points stay solid (else they vanish); bigger ones get a soft falloff
    float core = vSize < 3.2 ? smoothstep(0.5, 0.22, d) : pow(smoothstep(0.5, 0.0, d), 1.5);
    // the brightest stars get a faint four-point flare, like the stars on the dial
    float flare = vSize > 4.0 ? (max(0.0, 1.0 - abs(p.x) * 22.0) + max(0.0, 1.0 - abs(p.y) * 22.0)) * smoothstep(0.5, 0.0, d) * 0.55 : 0.0;
    float a = (core + flare) * vA;
    if (a < 0.003) discard;
    gl_FragColor = vec4(vTint, a);
  }
`;

const rand = (seed: number) => {
  let x = seed >>> 0;
  return () => {
    x = (x * 1664525 + 1013904223) >>> 0;
    return x / 4294967296;
  };
};

export default function Y27Night({ mode, onFail }: { mode: Mode; onFail: () => void }) {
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
      onFail();
      return;
    }
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    renderer.setPixelRatio(dpr);
    renderer.setClearColor(0x000000, 0);
    el.appendChild(renderer.domElement);
    renderer.domElement.style.cssText = "position:absolute;inset:0;width:100%;height:100%";

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(60, 1, 0.1, 400);
    camera.rotation.x = 0.12; // looking a little up, into the sky

    const r = rand(2027);
    const IVORY = new THREE.Color("#f1e9d6");
    const BLUE = new THREE.Color("#c6d2ff");
    const GILT = new THREE.Color("#e6c27a");
    const DAWN = new THREE.Color("#ec8a5e");
    const HAZE = new THREE.Color("#aeb7dc");

    const starMat = new THREE.ShaderMaterial({
      uniforms: { time: { value: 0 }, dpr: { value: dpr }, twinkle: { value: 1 } },
      vertexShader: starVert,
      fragmentShader: starFrag,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });

    /** A cloud of points on a sphere of radius R. */
    function cloud(n: number, pick: (i: number) => { dir: THREE.Vector3; size: number; alpha: number; tint: THREE.Color }) {
      const pos = new Float32Array(n * 3);
      const size = new Float32Array(n);
      const alpha = new Float32Array(n);
      const phase = new Float32Array(n);
      const tint = new Float32Array(n * 3);
      for (let i = 0; i < n; i++) {
        const s = pick(i);
        pos.set([s.dir.x * 120, s.dir.y * 120, s.dir.z * 120], i * 3);
        size[i] = s.size;
        alpha[i] = s.alpha;
        phase[i] = r();
        tint.set([s.tint.r, s.tint.g, s.tint.b], i * 3);
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
      g.setAttribute("size", new THREE.BufferAttribute(size, 1));
      g.setAttribute("alpha", new THREE.BufferAttribute(alpha, 1));
      g.setAttribute("phase", new THREE.BufferAttribute(phase, 1));
      g.setAttribute("tint", new THREE.BufferAttribute(tint, 3));
      return g;
    }
    const onSphere = () => {
      const u = r() * 2 - 1;
      const t = r() * Math.PI * 2;
      const s = Math.sqrt(1 - u * u);
      return new THREE.Vector3(s * Math.cos(t), u, s * Math.sin(t));
    };

    // the celestial sphere: tilted pole, turning slowly — a long exposure you can watch
    const tilt = new THREE.Group();
    tilt.rotation.set(0.62, 0, 0.28);
    const sky = new THREE.Group();
    tilt.add(sky);
    scene.add(tilt);

    const starGeo = cloud(4200, () => {
      const k = r();
      const big = Math.pow(r(), 10);
      return {
        dir: onSphere(),
        size: 1.8 + big * 7.5 + r() * 1.6,
        alpha: 0.5 + r() * 0.5,
        tint: k < 0.1 ? BLUE : k < 0.17 ? GILT : k < 0.175 ? DAWN : IVORY,
      };
    });
    sky.add(new THREE.Points(starGeo, starMat));

    // the milky band: a faint river of tiny points around one great circle, laid so it crosses the view at first
    sky.rotation.y = 0.4;
    scene.updateMatrixWorld(true);
    const toSky = sky.getWorldQuaternion(new THREE.Quaternion()).invert();
    const bandA = new THREE.Vector3(0.9, 0.42, -0.1).normalize();
    const bandB = new THREE.Vector3(0, 0.12, -1).addScaledVector(bandA, -new THREE.Vector3(0, 0.12, -1).dot(bandA)).normalize();
    const bandN = new THREE.Vector3().crossVectors(bandA, bandB);
    const bandGeo = cloud(9000, () => {
      const t = r() * Math.PI * 2;
      const g = (r() + r() + r() - 1.5) * 0.26; // ~gaussian distance from the band's centre line
      const dir = bandA.clone().multiplyScalar(Math.cos(t) * Math.cos(g)).addScaledVector(bandB, Math.sin(t) * Math.cos(g)).addScaledVector(bandN, Math.sin(g)).applyQuaternion(toSky);
      return { dir, size: 1.3 + r() * 1.9, alpha: (0.08 + r() * 0.3) * Math.max(0.15, 1 - Math.abs(g) * 2.4), tint: r() < 0.2 ? GILT : HAZE };
    });
    sky.add(new THREE.Points(bandGeo, starMat));

    // the armillary sphere, upper right: equator with ticks, a meridian, the ecliptic tilted 23.4°
    const armMat = new THREE.LineBasicMaterial({ color: GILT, transparent: true, opacity: 0.22, depthWrite: false });
    const armFaint = new THREE.LineBasicMaterial({ color: GILT, transparent: true, opacity: 0.12, depthWrite: false });
    const ring = (rad: number, mat: THREE.LineBasicMaterial) => {
      const pts = [...Array(129)].map((_, i) => {
        const a = (i / 128) * Math.PI * 2;
        return new THREE.Vector3(Math.cos(a) * rad, 0, Math.sin(a) * rad);
      });
      return new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), mat);
    };
    const arm = new THREE.Group();
    const inner = new THREE.Group();
    const equator = ring(1, armMat);
    const ticks: THREE.Vector3[] = [];
    for (let i = 0; i < 72; i++) {
      const a = (i / 72) * Math.PI * 2;
      const l = i % 6 ? 0.04 : 0.09;
      ticks.push(new THREE.Vector3(Math.cos(a), 0, Math.sin(a)), new THREE.Vector3(Math.cos(a) * (1 + l), 0, Math.sin(a) * (1 + l)));
    }
    const tickLines = new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(ticks), armMat);
    const meridian = ring(1, armMat);
    meridian.rotation.x = Math.PI / 2;
    const colure = ring(1, armFaint);
    colure.rotation.z = Math.PI / 2;
    const ecliptic = ring(0.96, armMat);
    ecliptic.rotation.x = (23.4 * Math.PI) / 180;
    const axis = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, -1.25, 0), new THREE.Vector3(0, 1.25, 0)]), armFaint);
    const coreDot = new THREE.Points(cloud(1, () => ({ dir: new THREE.Vector3(0, 0, 0), size: 9, alpha: 0.9, tint: DAWN })), starMat);
    inner.add(equator, tickLines, meridian, colure, ecliptic, axis);
    arm.add(inner, coreDot);
    arm.rotation.set(0.35, 0, -0.32);
    scene.add(arm);

    // a shooting star: a short trail of points, sent now and then
    const TRAIL = 70;
    const trailGeo = (() => {
      const g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(TRAIL * 3), 3));
      g.setAttribute("size", new THREE.BufferAttribute(new Float32Array(TRAIL).map((_, i) => 6 * Math.pow(1 - i / TRAIL, 1.4) + 1.2), 1));
      g.setAttribute("alpha", new THREE.BufferAttribute(new Float32Array(TRAIL), 1));
      g.setAttribute("phase", new THREE.BufferAttribute(new Float32Array(TRAIL), 1));
      g.setAttribute("tint", new THREE.BufferAttribute(new Float32Array(TRAIL * 3).map((_, i) => [IVORY.r, IVORY.g, IVORY.b][i % 3]), 3));
      return g;
    })();
    const meteorMat = starMat.clone();
    meteorMat.uniforms.twinkle.value = 0;
    const meteor = new THREE.Points(trailGeo, meteorMat);
    meteor.frustumCulled = false;
    scene.add(meteor);
    let shot: { start: number; from: THREE.Vector3; dir: THREE.Vector3 } | null = null;
    let nextShot = 2 + r() * 3; // the first one comes soon

    // layout: keep the armillary in the upper right at every screen shape
    let halfW = 40;
    let halfH = 40;
    const resize = () => {
      const w = el.clientWidth || window.innerWidth;
      const h = el.clientHeight || window.innerHeight;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      halfH = Math.tan((camera.fov * Math.PI) / 360) * 70;
      halfW = halfH * camera.aspect;
      const rad = Math.min(15, Math.max(7, halfW * 0.34));
      arm.scale.setScalar(rad);
      arm.position.set(halfW - rad * 1.05, halfH * 0.62 + 8, -70);
    };
    resize();

    // a little parallax on desktop: the sky leans toward the pointer
    const fine = window.matchMedia("(pointer: fine)").matches;
    const lean = { x: 0, y: 0, tx: 0, ty: 0 };
    const onPointer = (e: PointerEvent) => {
      lean.tx = (e.clientX / window.innerWidth - 0.5) * 0.05;
      lean.ty = (e.clientY / window.innerHeight - 0.5) * 0.035;
    };
    if (fine && !still) window.addEventListener("pointermove", onPointer, { passive: true });

    const t0 = performance.now();
    const frame = (now: number) => {
      const t = still ? 0 : (now - t0) / 1000;
      starMat.uniforms.time.value = t;
      starMat.uniforms.twinkle.value = still ? 0 : 1;
      sky.rotation.y = 0.4 + t * 0.012; // a full turn every ~9 minutes
      inner.rotation.y = t * 0.08;
      ecliptic.rotation.y = -t * 0.05;
      lean.x += (lean.tx - lean.x) * 0.05;
      lean.y += (lean.ty - lean.y) * 0.05;
      camera.rotation.set(0.12 - lean.y, -lean.x, 0);

      // shooting stars
      const pos = trailGeo.getAttribute("position") as THREE.BufferAttribute;
      const al = trailGeo.getAttribute("alpha") as THREE.BufferAttribute;
      if (!still && !shot && t > nextShot) {
        const from = new THREE.Vector3((r() * 1.4 - 0.2) * halfW * 1.6, (0.35 + r() * 0.5) * halfH * 1.6, -100);
        const dir = new THREE.Vector3(-(0.7 + r() * 0.5), -(0.35 + r() * 0.35), 0).normalize();
        shot = { start: t, from, dir };
      }
      if (shot) {
        const life = (t - shot.start) / 1.1;
        if (life >= 1) {
          shot = null;
          nextShot = t + 9 + r() * 14;
          al.array.fill(0);
        } else {
          const head = shot.from.clone().addScaledVector(shot.dir, life * 70);
          const fade = Math.sin(Math.PI * Math.min(1, life * 1.15));
          for (let i = 0; i < TRAIL; i++) {
            const p = head.clone().addScaledVector(shot.dir, -i * 0.38 * (0.5 + life));
            pos.setXYZ(i, p.x, p.y, p.z);
            al.setX(i, fade * (1 - i / TRAIL) * 0.95);
          }
        }
        pos.needsUpdate = true;
        al.needsUpdate = true;
      }
      renderer.render(scene, camera);
    };

    let raf = 0;
    let last = 0;
    const loop = (now: number) => {
      raf = requestAnimationFrame(loop);
      if (now - last < 32) return; // ~30 fps is plenty for a sky
      last = now;
      frame(now);
    };
    const start = () => {
      if (!raf && !still) raf = requestAnimationFrame(loop);
    };
    const stop = () => {
      cancelAnimationFrame(raf);
      raf = 0;
    };
    const onVis = () => (document.hidden ? stop() : start());
    const onResize = () => {
      resize();
      if (still) frame(performance.now());
    };
    document.addEventListener("visibilitychange", onVis);
    window.addEventListener("resize", onResize);
    frame(performance.now());
    start();

    return () => {
      stop();
      document.removeEventListener("visibilitychange", onVis);
      window.removeEventListener("resize", onResize);
      window.removeEventListener("pointermove", onPointer);
      scene.traverse((o) => {
        const g = (o as THREE.Points).geometry;
        if (g) g.dispose();
      });
      starMat.dispose();
      meteorMat.dispose();
      armMat.dispose();
      armFaint.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, [mode, onFail]);

  return <div ref={host} aria-hidden className="pointer-events-none fixed inset-0" />;
}
