"use client";

// A night road disappearing into fog, drifting past like an early run.
// `clarity` (0–1, today's habit score / 9) thins the fog and brightens the lamps:
// the fog lifts as you show up.

import { useEffect, useRef } from "react";
import * as THREE from "three";

export type SceneId = "night" | "dawn" | "rain" | "desert";
export type Season = "none" | "snow" | "ramadan" | "eid" | "peak";

type Preset = {
  fog: string;
  density: [number, number]; // at score 0 → score 9
  hemi: [string, string, number];
  road: string;
  verge: string;
  lamps: number; // lamp brightness, 0 = no lamps
  props: "trees" | "rocks";
  propColor: string;
  particles: "mist" | "rain" | "dust";
  particleColor: string;
  /** a daylight sky dome with slow clouds (top, horizon, cloud) instead of a flat colour */
  sky?: [string, string, string];
  /** wet tarmac: a sheen toward the horizon, lamp light smeared on the road, puddles */
  wet?: boolean;
};

const PRESETS: Record<SceneId, Preset> = {
  night: {
    fog: "#0f151c", density: [0.042, 0.02], hemi: ["#4a596b", "#020304", 1.0],
    road: "#20262d", verge: "#040506", lamps: 1, props: "trees", propColor: "#030405",
    particles: "mist", particleColor: "#b8c4d2",
  },
  dawn: {
    fog: "#27323f", density: [0.036, 0.016], hemi: ["#7f93ab", "#06080a", 1.2],
    road: "#2b323b", verge: "#0b0e12", lamps: 0.45, props: "trees", propColor: "#080b0f",
    particles: "mist", particleColor: "#d6e0ea",
  },
  // "overcast" (id kept as rain): a grey December afternoon — low cloud, wet road, lamps just coming on (his ask, 6 Dec)
  rain: {
    fog: "#5f6870", density: [0.032, 0.018], hemi: ["#a3acb4", "#1d2024", 1.1],
    road: "#24292e", verge: "#1d2124", lamps: 0.6, props: "trees", propColor: "#14181b",
    particles: "rain", particleColor: "#c3ccd4",
    sky: ["#353e46", "#68717a", "#8b939a"], wet: true,
  },
  desert: {
    fog: "#231a15", density: [0.03, 0.014], hemi: ["#8a6a55", "#0a0605", 1.1],
    road: "#2a221d", verge: "#2b1d15", lamps: 0, props: "rocks", propColor: "#140d0a",
    particles: "dust", particleColor: "#d8b08a",
  },
};
const SEGMENT = 24; // metres between lamps
const LAMPS = 14;
const LENGTH = SEGMENT * LAMPS;

function glowTexture(): THREE.Texture {
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const g = c.getContext("2d")!;
  const grd = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  grd.addColorStop(0, "rgba(255,236,205,1)");
  grd.addColorStop(0.25, "rgba(255,214,160,0.45)");
  grd.addColorStop(1, "rgba(255,200,140,0)");
  g.fillStyle = grd;
  g.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function textTexture(lines: string[], w = 512, h = 160, bg = "#0b1410", fg = "#e8ecf0"): THREE.Texture {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const g = c.getContext("2d")!;
  g.fillStyle = bg;
  g.fillRect(0, 0, w, h);
  g.strokeStyle = "rgba(232,236,240,0.7)";
  g.lineWidth = 4;
  g.strokeRect(8, 8, w - 16, h - 16);
  g.fillStyle = fg;
  g.textAlign = "center";
  g.textBaseline = "middle";
  lines.forEach((line, i) => {
    g.font = i === 0 ? "bold 58px 'Courier Prime', monospace" : "bold 40px 'Courier Prime', monospace";
    g.fillText(line, w / 2, lines.length === 1 ? h / 2 : h * (0.36 + i * 0.34));
  });
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export default function FogRoad({
  clarity,
  still,
  scene: sceneId = "night",
  sign,
  drizzle,
  finish,
  season = "none",
}: {
  clarity: number;
  still?: boolean;
  scene?: SceneId;
  /** roadside sign, e.g. ["RAMADAN", "17 DAYS"] */
  sign?: string[];
  /** light rain the day after a missed day */
  drizzle?: boolean;
  /** race week: a finish arch on the road */
  finish?: boolean;
  /** seasonal dressing: winter snow, Ramadan lanterns + crescent, Eid lights, red peak sky */
  season?: Season;
}) {
  const mount = useRef<HTMLDivElement>(null);
  const target = useRef(clarity);
  target.current = clarity;

  useEffect(() => {
    const el = mount.current;
    if (!el) return;
    const small = window.innerWidth < 768;
    const renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: "low-power" });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, small ? 1.25 : 1.5));
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    el.appendChild(renderer.domElement);

    const P = PRESETS[sceneId] ?? PRESETS.night;
    const FOG = new THREE.Color(season === "peak" ? "#1a0b0f" : P.fog);
    const scene = new THREE.Scene();
    scene.background = FOG;
    const fog = new THREE.FogExp2(FOG, P.density[0]);
    scene.fog = fog;

    const camera = new THREE.PerspectiveCamera(58, window.innerWidth / window.innerHeight, 0.1, 400);
    camera.position.set(0.6, 1.55, 0);
    camera.lookAt(0.2, 1.3, -40);

    scene.add(
      season === "peak"
        ? new THREE.HemisphereLight("#7a3a44", "#050203", 1.0)
        : new THREE.HemisphereLight(P.hemi[0], P.hemi[1], P.hemi[2]),
    );
    const lampTint = season === "ramadan" ? "#ffb05c" : "#ffd9a8";
    const festive = ["#ffd166", "#ef476f", "#06d6a0", "#5fb4ff", "#a78bfa"];
    const twinkle: THREE.SpriteMaterial[] = [];

    // a daylight sky: grey gradient with slow, soft clouds
    const skyU = { uT: { value: 0 }, uTop: { value: new THREE.Color(P.sky?.[0] ?? P.fog) }, uHor: { value: new THREE.Color(P.sky?.[1] ?? P.fog) }, uCloud: { value: new THREE.Color(P.sky?.[2] ?? P.fog) } };
    if (P.sky && season !== "peak") {
      scene.background = new THREE.Color(P.sky[1]);
      const dome = new THREE.Mesh(
        new THREE.SphereGeometry(320, 32, 16),
        new THREE.ShaderMaterial({
          uniforms: skyU,
          side: THREE.BackSide,
          depthWrite: false,
          fog: false,
          vertexShader: "varying vec3 vD; void main(){ vD = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
          fragmentShader: `
            varying vec3 vD; uniform float uT; uniform vec3 uTop, uHor, uCloud;
            float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
            float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f);
              return mix(mix(h(i), h(i+vec2(1,0)), f.x), mix(h(i+vec2(0,1)), h(i+vec2(1,1)), f.x), f.y); }
            float fbm(vec2 p){ float v = 0.0, a = 0.5; for (int i = 0; i < 5; i++){ v += a*n(p); p *= 2.03; a *= 0.5; } return v; }
            void main(){
              float y = max(vD.y, 0.0);
              vec3 base = mix(uHor, uTop, smoothstep(0.0, 0.55, y));
              vec2 uv = vD.xz / (y + 0.18) * 1.4 + vec2(uT * 0.006, uT * 0.012);
              float c = fbm(uv);
              float puff = smoothstep(0.42, 0.78, c);
              float under = smoothstep(0.55, 0.9, fbm(uv * 1.7 + 3.1));
              vec3 col = mix(base, uCloud, puff * 0.55);
              col = mix(col, uTop * 0.85, under * 0.35 * puff);
              col = mix(uHor, col, smoothstep(0.0, 0.12, y)); // melt into the haze at the horizon
              gl_FragColor = vec4(col, 1.0);
            }`,
        }),
      );
      scene.add(dome);
    }

    // road + verges (wet: a sheen toward the bright horizon)
    const road = new THREE.Mesh(
      new THREE.PlaneGeometry(9, 600),
      P.wet
        ? new THREE.MeshPhongMaterial({ color: P.road, specular: "#9aa4ad", shininess: 38 })
        : new THREE.MeshLambertMaterial({ color: P.road }),
    );
    if (P.wet) {
      const sheen = new THREE.DirectionalLight("#dfe5ea", 1.1);
      sheen.position.set(0, 7, -140);
      sheen.target.position.set(0, 0, 0);
      scene.add(sheen, sheen.target);
    }
    road.rotation.x = -Math.PI / 2;
    road.position.z = -280;
    scene.add(road);
    const verge = new THREE.Mesh(
      new THREE.PlaneGeometry(200, 600),
      new THREE.MeshLambertMaterial({ color: P.verge }),
    );
    verge.rotation.x = -Math.PI / 2;
    verge.position.set(0, -0.02, -280);
    scene.add(verge);

    const movers: THREE.Object3D[] = [];
    const glowTex = glowTexture();

    // centre dashes
    const dashGeo = new THREE.PlaneGeometry(0.12, 2.2);
    const dashMat = new THREE.MeshBasicMaterial({ color: "#a9adb2" });
    for (let i = 0; i < LENGTH / 6; i++) {
      const d = new THREE.Mesh(dashGeo, dashMat);
      d.rotation.x = -Math.PI / 2;
      d.position.set(0, 0.01, -i * 6);
      scene.add(d);
      movers.push(d);
    }

    // street lamps with a warm pool of light on the road
    const poleGeo = new THREE.CylinderGeometry(0.05, 0.07, 6, 6);
    const poleMat = new THREE.MeshLambertMaterial({ color: "#0d1014" });
    const glowMats: THREE.SpriteMaterial[] = [];
    const poolMats: THREE.MeshBasicMaterial[] = [];
    for (let i = 0; i < (P.lamps > 0 ? LAMPS : 0); i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const lamp = new THREE.Group();
      const pole = new THREE.Mesh(poleGeo, poleMat);
      pole.position.set(side * 4.9, 3, 0);
      lamp.add(pole);
      const head = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.08, 0.25), poleMat);
      head.position.set(side * 4.5, 6, 0);
      lamp.add(head);
      const gm = new THREE.SpriteMaterial({
        map: glowTex,
        color: lampTint,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        fog: false,
      });
      glowMats.push(gm);
      const glow = new THREE.Sprite(gm);
      glow.position.set(side * 4.2, 5.85, 0);
      glow.scale.setScalar(4.5);
      lamp.add(glow);
      const pm = new THREE.MeshBasicMaterial({
        map: glowTex,
        color: "#ffcf96",
        transparent: true,
        opacity: 0.35,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        fog: true,
      });
      poolMats.push(pm);
      const pool = new THREE.Mesh(new THREE.PlaneGeometry(9, 9), pm);
      pool.rotation.x = -Math.PI / 2;
      pool.position.set(side * 2.6, 0.02, 0);
      lamp.add(pool);
      if (P.wet) {
        // the lamp smeared on wet tarmac, stretched toward you
        const streak = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 11), pm);
        streak.rotation.x = -Math.PI / 2;
        streak.position.set(side * 3.9, 0.025, 5);
        lamp.add(streak);
      }
      if (season === "ramadan") {
        // a fanous hanging under each lamp head
        const lantern = new THREE.Mesh(
          new THREE.CylinderGeometry(0.16, 0.22, 0.5, 6),
          new THREE.MeshBasicMaterial({ color: "#ffb05c", fog: true }),
        );
        lantern.position.set(side * 4.25, 5.35, 0);
        lamp.add(lantern);
        const cap = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.25, 6), new THREE.MeshBasicMaterial({ color: "#3a2a12", fog: true }));
        cap.position.set(side * 4.25, 5.72, 0);
        lamp.add(cap);
      }
      if (season === "eid") {
        // string lights from the lamp towards the middle of the road
        for (let k = 0; k < 7; k++) {
          const sm = new THREE.SpriteMaterial({
            map: glowTex,
            color: festive[(k + i) % festive.length],
            transparent: true,
            depthWrite: false,
            blending: THREE.AdditiveBlending,
          });
          twinkle.push(sm);
          const bulb = new THREE.Sprite(sm);
          const tx = side * (4.2 - k * 0.62);
          bulb.position.set(tx, 5.6 - Math.sin((k / 6) * Math.PI) * 0.7, 0);
          bulb.scale.setScalar(0.55);
          lamp.add(bulb);
        }
      }
      lamp.position.z = -i * SEGMENT - 6;
      scene.add(lamp);
      movers.push(lamp);
    }

    // a crescent over the road in Ramadan
    if (season === "ramadan") {
      const c = document.createElement("canvas");
      c.width = c.height = 256;
      const g = c.getContext("2d")!;
      g.fillStyle = "#f6e7c1";
      g.beginPath();
      g.arc(128, 128, 90, 0, Math.PI * 2);
      g.fill();
      g.globalCompositeOperation = "destination-out";
      g.beginPath();
      g.arc(165, 105, 82, 0, Math.PI * 2);
      g.fill();
      const tex = new THREE.CanvasTexture(c);
      tex.colorSpace = THREE.SRGBColorSpace;
      const moon = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, fog: false, transparent: true, opacity: 0.85 }));
      moon.position.set(20, 22, -80);
      moon.scale.setScalar(7);
      scene.add(moon);
    }

    // roadside signposts with the next station
    const extraTex: THREE.Texture[] = [];
    if (sign && sign.length) {
      const tex = textTexture(sign);
      extraTex.push(tex);
      for (let k = 0; k < 2; k++) {
        const post = new THREE.Group();
        const legMat = new THREE.MeshLambertMaterial({ color: "#0d1014" });
        for (const dx of [-1.2, 1.2]) {
          const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 2.6, 6), legMat);
          leg.position.set(dx, 1.3, 0);
          post.add(leg);
        }
        const board = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 1.0), new THREE.MeshBasicMaterial({ map: tex, fog: true }));
        board.position.set(0, 2.9, 0);
        post.add(board);
        post.position.set(6.2, 0, -LENGTH / 2 - k * (LENGTH / 2) + 30);
        post.rotation.y = -0.18;
        scene.add(post);
        movers.push(post);
      }
    }

    // race week: a finish arch
    if (finish) {
      const tex = textTexture(["FINISH · 42.2"], 1024, 140, "#1a1608", "#facc15");
      extraTex.push(tex);
      const arch = new THREE.Group();
      const m2 = new THREE.MeshLambertMaterial({ color: "#14161a" });
      for (const dx of [-5, 5]) {
        const pole = new THREE.Mesh(new THREE.BoxGeometry(0.3, 6, 0.3), m2);
        pole.position.set(dx, 3, 0);
        arch.add(pole);
      }
      const banner = new THREE.Mesh(new THREE.PlaneGeometry(10.3, 1.3), new THREE.MeshBasicMaterial({ map: tex, fog: true }));
      banner.position.set(0, 5.6, 0);
      arch.add(banner);
      arch.position.z = -LENGTH * 0.75;
      scene.add(arch);
      movers.push(arch);
    }

    // puddles holding the grey sky
    if (P.wet) {
      const pudMat = new THREE.MeshBasicMaterial({ map: glowTex, color: P.sky?.[2] ?? "#8a939b", transparent: true, opacity: 0.2, depthWrite: false, fog: true });
      for (let i = 0; i < (small ? 18 : 30); i++) {
        const pud = new THREE.Mesh(new THREE.CircleGeometry(1, 20), pudMat);
        pud.rotation.x = -Math.PI / 2;
        pud.scale.set(0.6 + Math.random() * 1.6, 0.4 + Math.random() * 1.2, 1);
        pud.position.set((Math.random() - 0.5) * 7.5, 0.015, -Math.random() * LENGTH);
        scene.add(pud);
        movers.push(pud);
      }
    }

    // trees: dark cones either side
    const treeCount = small ? 70 : 140;
    const rocks = P.props === "rocks";
    const trees = new THREE.InstancedMesh(
      rocks ? new THREE.DodecahedronGeometry(3, 0) : new THREE.ConeGeometry(1.6, 7, 6),
      new THREE.MeshBasicMaterial({ color: P.propColor }),
      treeCount,
    );
    const treeZ: number[] = [];
    const treeX: number[] = [];
    const treeS: number[] = [];
    const m = new THREE.Matrix4();
    for (let i = 0; i < treeCount; i++) {
      const side = Math.random() < 0.5 ? -1 : 1;
      treeX.push(side * ((rocks ? 14 : 8) + Math.random() * (rocks ? 40 : 26)));
      treeZ.push(-Math.random() * LENGTH);
      treeS.push(0.7 + Math.random() * 1.1);
    }
    scene.add(trees);

    // drifting mist / snow / dust as soft points; rain (and the after-a-miss drizzle) as thin falling streaks
    const snow = season === "snow" && P.particles !== "dust";
    const rain = !snow && (P.particles === "rain" || !!drizzle);
    const pCount = rain ? (P.particles === "rain" ? (small ? 500 : 1000) : small ? 200 : 380) : small ? 350 : 700;
    const pos = new Float32Array(pCount * 3);
    for (let i = 0; i < pCount; i++) {
      pos[i * 3] = (Math.random() - 0.5) * (rain ? 24 : 30);
      pos[i * 3 + 1] = Math.random() * 9;
      pos[i * 3 + 2] = -Math.random() * (rain ? 40 : 60);
    }
    const pGeo = new THREE.BufferGeometry();
    pGeo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    const DROP = 0.42; // streak length (m)
    const lPos = new Float32Array(rain ? pCount * 6 : 3);
    const lGeo = new THREE.BufferGeometry();
    lGeo.setAttribute("position", new THREE.BufferAttribute(lPos, 3));
    if (rain) {
      const lines = new THREE.LineSegments(
        lGeo,
        new THREE.LineBasicMaterial({ color: P.particleColor, transparent: true, opacity: P.particles === "rain" ? 0.26 : 0.2, depthWrite: false }),
      );
      lines.frustumCulled = false;
      scene.add(lines);
    } else {
      const pMat = new THREE.PointsMaterial({
        color: snow ? "#f2f6fa" : P.particleColor,
        size: snow ? 0.12 : 0.09,
        map: glowTex,
        transparent: true,
        opacity: 0.35,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      });
      scene.add(new THREE.Points(pGeo, pMat));
    }

    let c = target.current;
    let raf = 0;
    let last = performance.now();
    let t = 0;
    let running = true;

    function placeTrees() {
      for (let i = 0; i < treeCount; i++) {
        if (rocks) {
          m.makeScale(treeS[i] * 2.2, treeS[i] * 1.6, treeS[i] * 2);
          m.setPosition(treeX[i], 1.2 * treeS[i], treeZ[i]);
        } else {
          m.makeScale(treeS[i], treeS[i], treeS[i]);
          m.setPosition(treeX[i], 3.5 * treeS[i], treeZ[i]);
        }
        trees.setMatrixAt(i, m);
      }
      trees.instanceMatrix.needsUpdate = true;
    }

    let flare = 0;
    const onFlare = () => {
      flare = 2.4;
      if (still) {
        last = performance.now();
        raf = requestAnimationFrame(frameFlare);
      }
    };
    function frameFlare(now: number) {
      frame(now);
      if (flare > 0) raf = requestAnimationFrame(frameFlare);
    }
    window.addEventListener("r42k-flare", onFlare);

    function frame(now: number) {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      t += dt;
      c += (target.current - c) * Math.min(1, dt * 1.5);
      fog.density = P.density[0] - c * (P.density[0] - P.density[1]);
      const f = flare > 0 ? Math.sin(Math.min(1, flare / 2.4) * Math.PI) : 0; // level-up: lamps flare, fog parts
      flare = Math.max(0, flare - dt);
      fog.density = Math.max(0.006, fog.density * (1 - f * 0.6));
      for (const g of glowMats) g.opacity = Math.min(1, (0.55 + c * 0.4) * P.lamps + f * 0.6);
      for (const p of poolMats) p.opacity = Math.min(1, (0.35 + c * 0.3) * P.lamps);

      const speed = still ? 0 : 3.2; // m/s, an easy jog
      const step = speed * dt;
      for (const o of movers) {
        o.position.z += step;
        if (o.position.z > 8) o.position.z -= LENGTH;
      }
      for (let i = 0; i < treeCount; i++) {
        treeZ[i] += step;
        if (treeZ[i] > 10) treeZ[i] -= LENGTH;
      }
      placeTrees();
      const a = pGeo.attributes.position as THREE.BufferAttribute;
      const fall = rain ? (P.particles === "rain" ? 9 : 7) : snow ? 0.9 : P.particles === "dust" ? 0.1 : 0.35;
      const span = rain ? 40 : 60;
      for (let i = 0; i < pCount; i++) {
        let z = a.getZ(i) + step + dt * (rain ? 0 : 0.6);
        let y = a.getY(i) - dt * fall;
        if (snow) a.setX(i, a.getX(i) + Math.sin(t * 0.8 + i) * dt * 0.25);
        if (z > 2) z -= span;
        if (y < 0) y += 9;
        a.setZ(i, z);
        a.setY(i, y);
        if (rain) {
          // a streak from the drop up along its path (a little slant from running into it)
          const x = a.getX(i);
          const k = i * 6;
          lPos[k] = x;
          lPos[k + 1] = y;
          lPos[k + 2] = z;
          lPos[k + 3] = x + 0.03;
          lPos[k + 4] = y + DROP;
          lPos[k + 5] = z - DROP * (speed / Math.max(1, fall)) * 0.6;
        }
      }
      a.needsUpdate = true;
      if (rain) (lGeo.attributes.position as THREE.BufferAttribute).needsUpdate = true;
      skyU.uT.value = t;
      for (let k = 0; k < twinkle.length; k++) twinkle[k].opacity = 0.55 + 0.45 * Math.sin(t * 2.2 + k * 1.7);
      if (!still) {
        camera.position.y = 1.55 + Math.sin(t * 5.2) * 0.025; // stride
        camera.position.x = 0.6 + Math.sin(t * 2.6) * 0.03;
      }
      renderer.render(scene, camera);
      if (running && !still) raf = requestAnimationFrame(frame);
    }

    placeTrees();
    raf = requestAnimationFrame(frame);

    const onResize = () => {
      camera.aspect = window.innerWidth / window.innerHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(window.innerWidth, window.innerHeight);
      if (still) renderer.render(scene, camera);
    };
    const onVis = () => {
      running = !document.hidden;
      if (running && !still) {
        last = performance.now();
        raf = requestAnimationFrame(frame);
      } else cancelAnimationFrame(raf);
    };
    window.addEventListener("resize", onResize);
    document.addEventListener("visibilitychange", onVis);

    return () => {
      window.removeEventListener("r42k-flare", onFlare);
      extraTex.forEach((t) => t.dispose());
      running = false;
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", onResize);
      document.removeEventListener("visibilitychange", onVis);
      scene.traverse((o) => {
        const mesh = o as THREE.Mesh;
        mesh.geometry?.dispose();
        const mat = mesh.material as THREE.Material | THREE.Material[] | undefined;
        if (Array.isArray(mat)) mat.forEach((x) => x.dispose());
        else mat?.dispose();
      });
      glowTex.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, [still, sceneId, sign?.join("|"), drizzle, finish, season]); // eslint-disable-line react-hooks/exhaustive-deps

  return <div ref={mount} aria-hidden className="fixed inset-0 z-0" />;
}
