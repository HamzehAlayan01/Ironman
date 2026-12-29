"use client";

// The reading room's backdrop: a canal in St Petersburg during the white nights — a dusk that never gets dark. You look
// down the water between granite embankments; 36 gas lamps line the banks, one for each book on the 2027 list, and a
// lamp lights when its book is finished. Milestones change the scene: the moon at 18 books, a boat with a lantern at
// 24, the drawbridge raised at 36. Plain three.js, ~30 fps, dpr ≤ 1.5, paused when the tab is hidden, one still frame
// under reduced motion or "still". If WebGL is missing, the CSS gradient (.nights) stays.
import { useEffect, useRef } from "react";
import * as THREE from "three";

type Mode = "on" | "still";

const skyVert = /* glsl */ `
  varying float vY;
  void main() {
    vY = (modelMatrix * vec4(position, 1.0)).y;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;
const skyFrag = /* glsl */ `
  varying float vY;
  void main() {
    vec3 glow = vec3(1.0, 0.62, 0.76);   // the pale band on the horizon
    vec3 lav  = vec3(0.55, 0.42, 0.88);
    vec3 dusk = vec3(0.24, 0.24, 0.66);
    vec3 deep = vec3(0.09, 0.11, 0.38);
    vec3 top  = vec3(0.04, 0.05, 0.16);
    float y = vY;
    vec3 c = mix(glow, lav, smoothstep(0.0, 16.0, y));
    c = mix(c, dusk, smoothstep(14.0, 42.0, y));
    c = mix(c, deep, smoothstep(40.0, 80.0, y));
    c = mix(c, top, smoothstep(78.0, 130.0, y));
    gl_FragColor = vec4(c, 1.0);
  }
`;
const waterVert = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vW;
  void main() {
    vUv = uv;
    vW = (modelMatrix * vec4(position, 1.0)).xyz;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;
const waterFrag = /* glsl */ `
  uniform float time;
  varying vec2 vUv;
  varying vec3 vW;
  void main() {
    float t = vUv.y;                                  // 0 near the camera, 1 at the far end
    vec3 nearC = vec3(0.04, 0.05, 0.17);
    vec3 midC  = vec3(0.17, 0.18, 0.52);
    vec3 farC  = vec3(0.92, 0.55, 0.80);              // the horizon glow, reflected
    vec3 c = mix(nearC, midC, smoothstep(0.0, 0.6, t));
    c = mix(c, farC, pow(smoothstep(0.45, 1.0, t), 1.6));
    // slow ripples: soft bands across the water, fainter far away
    float r = sin(vW.z * 2.6 + time * 1.1 + sin(vW.x * 1.7 + time * 0.6) * 1.4);
    r += 0.5 * sin(vW.z * 6.1 - time * 1.7 + vW.x * 0.8);
    c *= 0.93 + 0.07 * r * (1.0 - t * 0.7);
    // thin glints near the walls
    float wall = smoothstep(4.2, 5.8, abs(vW.x));
    c += vec3(0.08, 0.07, 0.12) * wall * max(0.0, r - 0.9);
    gl_FragColor = vec4(c, 1.0);
  }
`;
const streakFrag = /* glsl */ `
  uniform float time;
  uniform float seed;
  varying vec2 vUv;
  varying vec3 vW;
  void main() {
    // a lamp's reflection: bright at the bank, breaking up toward the camera
    float along = vUv.y;                  // 1 at the lamp, 0 toward the camera
    float across = 1.0 - abs(vUv.x - 0.5) * 2.0;
    float broken = 0.55 + 0.45 * sin(vW.z * 9.0 + time * 2.3 + seed * 7.0) * sin(vW.z * 3.7 - time * 1.3 + seed);
    float a = pow(across, 2.0) * smoothstep(0.0, 0.9, along) * clamp(broken, 0.0, 1.0) * 0.9;
    gl_FragColor = vec4(vec3(0.98, 0.72, 0.38) * a, a);
  }
`;

const rand = (seed: number) => {
  let x = seed >>> 0;
  return () => {
    x = (x * 1664525 + 1013904223) >>> 0;
    return x / 4294967296;
  };
};

function glowTexture(inner: string, outer: string) {
  const c = document.createElement("canvas");
  c.width = c.height = 64;
  const g = c.getContext("2d")!;
  const grd = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  grd.addColorStop(0, inner);
  grd.addColorStop(0.25, outer);
  grd.addColorStop(1, "rgba(0,0,0,0)");
  g.fillStyle = grd;
  g.fillRect(0, 0, 64, 64);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export default function ReadCanal({ mode, lit, onFail }: { mode: Mode; lit: number; onFail: () => void }) {
  const host = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = host.current;
    if (!el) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const still = reduced || mode === "still";
    const n = Math.max(0, Math.min(36, Math.round(lit)));
    // phones: lower resolution and no antialias — it's a soft backdrop, and the page should stay quick
    const coarse = window.matchMedia("(pointer: coarse)").matches;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: !coarse, alpha: false, powerPreference: "low-power" });
    } catch {
      onFail();
      return;
    }
    const dpr = Math.min(window.devicePixelRatio || 1, coarse ? 0.85 : 1.25);
    renderer.setPixelRatio(dpr);
    renderer.setClearColor(0x0a0d26, 1);
    el.appendChild(renderer.domElement);
    renderer.domElement.style.cssText = "position:absolute;inset:0;width:100%;height:100%";

    const scene = new THREE.Scene();
    scene.fog = new THREE.Fog(0x4a3f9f, 26, 220);
    const camera = new THREE.PerspectiveCamera(55, 1, 0.1, 400);
    const r = rand(1827);
    const textures: THREE.Texture[] = [];

    // the sky: a gradient wall far away, pale at the horizon
    const sky = new THREE.Mesh(new THREE.PlaneGeometry(700, 260), new THREE.ShaderMaterial({ vertexShader: skyVert, fragmentShader: skyFrag, fog: false, depthWrite: false }));
    sky.position.set(0, 100, -175);
    scene.add(sky);

    // the far city: low blocks, a few domes and spires, hazy in the fog
    const cityMat = new THREE.MeshBasicMaterial({ color: 0x241f6a });
    const city = new THREE.Group();
    for (let i = 0; i < 70; i++) {
      const w = 3 + r() * 7;
      const h = 2 + r() * 7;
      const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, 4), cityMat);
      b.position.set(-150 + i * 4.4 + r() * 3, h / 2, -150 - r() * 12);
      city.add(b);
      if (r() < 0.12) {
        const dome = new THREE.Mesh(new THREE.SphereGeometry(1.6 + r() * 1.6, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), cityMat);
        dome.position.set(b.position.x, h, b.position.z);
        city.add(dome);
      } else if (r() < 0.08) {
        const spire = new THREE.Mesh(new THREE.ConeGeometry(0.5, 9 + r() * 8, 6), cityMat);
        spire.position.set(b.position.x, h + 5, b.position.z);
        city.add(spire);
      }
    }
    scene.add(city);

    // the water between the embankments
    const waterMat = new THREE.ShaderMaterial({ vertexShader: waterVert, fragmentShader: waterFrag, uniforms: { time: { value: 0 } }, fog: false });
    const water = new THREE.Mesh(new THREE.PlaneGeometry(12, 170), waterMat);
    water.rotation.x = -Math.PI / 2;
    water.position.set(0, 0, -73);
    scene.add(water);

    // granite embankments, a walkway, then the facades
    const granite = new THREE.MeshBasicMaterial({ color: 0x272f78 });
    const walk = new THREE.MeshBasicMaterial({ color: 0x323c94 });
    const facade = new THREE.MeshBasicMaterial({ color: 0x181d5a });
    for (const side of [-1, 1]) {
      const wall = new THREE.Mesh(new THREE.BoxGeometry(0.6, 1.1, 170), granite);
      wall.position.set(side * 6.3, 0.5, -73);
      const path = new THREE.Mesh(new THREE.BoxGeometry(4, 0.12, 170), walk);
      path.position.set(side * 8.6, 1.06, -73);
      scene.add(wall, path);
      for (let z = 10; z > -150; ) {
        const depth = 6 + r() * 7;
        const h = 5 + r() * 7;
        const f = new THREE.Mesh(new THREE.BoxGeometry(5, h, depth - 0.4), facade);
        f.position.set(side * 13.6, h / 2 + 1, z - depth / 2);
        scene.add(f);
        z -= depth;
      }
    }

    // a few warm windows in the facades
    const winTex = glowTexture("rgba(255,214,150,1)", "rgba(242,180,92,0.5)");
    textures.push(winTex);
    const winMat = new THREE.PointsMaterial({ map: winTex, size: 0.55, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, color: 0xffc77a, opacity: 0.75 });
    const winPts: number[] = [];
    for (let i = 0; i < 90; i++) {
      const side = r() < 0.5 ? -1 : 1;
      winPts.push(side * 11.05, 2.4 + r() * 7.5, 6 - r() * 140);
    }
    const winGeo = new THREE.BufferGeometry();
    winGeo.setAttribute("position", new THREE.Float32BufferAttribute(winPts, 3));
    scene.add(new THREE.Points(winGeo, winMat));

    // 36 gas lamps: 18 a side, lit in order, nearest first, alternating banks
    const lampTex = glowTexture("rgba(255,226,170,1)", "rgba(255,170,60,0.6)");
    const deadTex = glowTexture("rgba(167,169,201,0.5)", "rgba(80,84,130,0.15)");
    textures.push(lampTex, deadTex);
    const post = new THREE.MeshBasicMaterial({ color: 0x0c0e1b });
    const glows: { s: THREE.Sprite; phase: number }[] = [];
    const streaks: THREE.ShaderMaterial[] = [];
    for (let i = 0; i < 36; i++) {
      const side = i % 2 ? 1 : -1;
      const z = 4 - Math.floor(i / 2) * 6.2;
      const x = side * 7.0;
      const p = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.08, 2.6, 6), post);
      p.position.set(x, 2.35, z);
      scene.add(p);
      const on = i < n;
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: on ? lampTex : deadTex, transparent: true, depthWrite: false, blending: on ? THREE.AdditiveBlending : THREE.NormalBlending, fog: !on }));
      s.position.set(x, 3.75, z);
      s.scale.setScalar(on ? 2.2 : 0.55);
      scene.add(s);
      if (on) {
        glows.push({ s, phase: r() * 6.28 });
        const m = new THREE.ShaderMaterial({ vertexShader: waterVert, fragmentShader: streakFrag, uniforms: { time: { value: 0 }, seed: { value: r() } }, transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending, fog: false });
        streaks.push(m);
        const st = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 10), m);
        st.renderOrder = 2;
        st.rotation.x = -Math.PI / 2;
        st.position.set(side * 5.1, 0.02, z + 5.1);
        scene.add(st);
      }
    }

    // the drawbridge across the canal; at 36 books its two leaves are raised for the night
    const bridgeMat = new THREE.MeshBasicMaterial({ color: 0x141850 });
    const bz = -64;
    for (const side of [-1, 1]) {
      const pier = new THREE.Mesh(new THREE.BoxGeometry(1.6, 4, 3), bridgeMat);
      pier.position.set(side * 6.6, 1.2, bz);
      scene.add(pier);
      const pivot = new THREE.Group();
      pivot.position.set(side * 5.8, 3.2, bz);
      const leaf = new THREE.Mesh(new THREE.BoxGeometry(5.8, 0.45, 2.6), bridgeMat);
      leaf.position.set(-side * 2.9, 0, 0);
      pivot.add(leaf);
      if (n >= 36) pivot.rotation.z = side * -1.05;
      scene.add(pivot);
      const bl = new THREE.Sprite(new THREE.SpriteMaterial({ map: lampTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
      bl.position.set(side * 6.6, 4.4, bz + 1.2);
      bl.scale.setScalar(1.3);
      scene.add(bl);
    }

    // the moon, from 18 books: low, pale, in the white-night sky
    if (n >= 18) {
      const moonTex = glowTexture("rgba(255,250,236,1)", "rgba(233,226,250,0.35)");
      textures.push(moonTex);
      const moon = new THREE.Sprite(new THREE.SpriteMaterial({ map: moonTex, transparent: true, depthWrite: false, fog: false }));
      moon.position.set(-34, 26, -165);
      moon.scale.setScalar(16);
      scene.add(moon);
    }

    // a boat with a lantern, from 24 books, drifting toward you now and then
    let boat: THREE.Group | null = null;
    if (n >= 24) {
      boat = new THREE.Group();
      const hull = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.45, 4), new THREE.MeshBasicMaterial({ color: 0x0b0d19 }));
      hull.position.y = 0.2;
      const lantern = new THREE.Sprite(new THREE.SpriteMaterial({ map: lampTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
      lantern.position.set(0, 1.2, 1.6);
      lantern.scale.setScalar(1.2);
      boat.add(hull, lantern);
      boat.position.set(-2.2, 0, -110);
      scene.add(boat);
    }

    // a low band of mist over the far water
    const mist = new THREE.Mesh(
      new THREE.PlaneGeometry(400, 16),
      new THREE.MeshBasicMaterial({ color: 0xff9ec4, transparent: true, opacity: 0.1, depthWrite: false, fog: false }),
    );
    mist.position.set(0, 5, -120);
    scene.add(mist);

    const resize = () => {
      const w = el.clientWidth || window.innerWidth;
      const h = el.clientHeight || window.innerHeight;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      // a narrow phone screen sees a little more of the banks
      camera.fov = w / h < 0.8 ? 68 : 55;
      camera.updateProjectionMatrix();
    };
    resize();

    const look = new THREE.Vector3(0, 2.4, -60);
    const t0 = performance.now();
    const frame = (now: number) => {
      const t = still ? 4 : (now - t0) / 1000;
      camera.position.set(Math.sin(t * 0.05) * 0.5, 2.6 + Math.sin(t * 0.07) * 0.08, 11);
      camera.lookAt(look);
      waterMat.uniforms.time.value = t;
      for (const m of streaks) m.uniforms.time.value = t;
      for (const g of glows) g.s.scale.setScalar(2.2 * (still ? 1 : 0.94 + 0.06 * Math.sin(t * 3.1 + g.phase) * Math.sin(t * 1.7 + g.phase * 2)));
      if (boat) {
        const cycle = 140; // seconds for one pass
        const k = still ? 0.55 : ((t + 30) % cycle) / cycle;
        boat.position.z = -120 + k * 135;
        boat.position.y = still ? 0 : Math.sin(t * 1.3) * 0.04;
      }
      renderer.render(scene, camera);
    };

    let raf = 0;
    let last = 0;
    let scrolledAt = 0;
    const onScroll = () => (scrolledAt = performance.now());
    window.addEventListener("scroll", onScroll, { passive: true });
    const loop = (now: number) => {
      raf = requestAnimationFrame(loop);
      if (now - last < 42) return; // ~24 fps is plenty for a slow canal
      if (now - scrolledAt < 180) return; // let scrolling have the GPU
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
      window.removeEventListener("scroll", onScroll);
      scene.traverse((o) => {
        const m = o as THREE.Mesh;
        if (m.geometry) m.geometry.dispose();
        const mat = m.material as THREE.Material | THREE.Material[] | undefined;
        if (Array.isArray(mat)) mat.forEach((x) => x.dispose());
        else if (mat) mat.dispose();
      });
      textures.forEach((t) => t.dispose());
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, [mode, lit, onFail]);

  return <div ref={host} aria-hidden className="pointer-events-none fixed inset-0" />;
}
