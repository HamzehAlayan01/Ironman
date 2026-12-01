"use client";

// A night road disappearing into fog, drifting past like an early run.
// `clarity` (0–1, today's habit score / 9) thins the fog and brightens the lamps:
// the fog lifts as you show up.

import { useEffect, useRef } from "react";
import * as THREE from "three";

export type SceneId = "night" | "dawn" | "rain" | "desert";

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
  rain: {
    fog: "#0b1015", density: [0.05, 0.028], hemi: ["#3e4b5a", "#020304", 0.9],
    road: "#1a2027", verge: "#030405", lamps: 1.1, props: "trees", propColor: "#020303",
    particles: "rain", particleColor: "#9fb0c2",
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

export default function FogRoad({ clarity, still, scene: sceneId = "night" }: { clarity: number; still?: boolean; scene?: SceneId }) {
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
    const FOG = new THREE.Color(P.fog);
    const scene = new THREE.Scene();
    scene.background = FOG;
    const fog = new THREE.FogExp2(FOG, P.density[0]);
    scene.fog = fog;

    const camera = new THREE.PerspectiveCamera(58, window.innerWidth / window.innerHeight, 0.1, 400);
    camera.position.set(0.6, 1.55, 0);
    camera.lookAt(0.2, 1.3, -40);

    scene.add(new THREE.HemisphereLight(P.hemi[0], P.hemi[1], P.hemi[2]));

    // road + verges
    const road = new THREE.Mesh(
      new THREE.PlaneGeometry(9, 600),
      new THREE.MeshLambertMaterial({ color: P.road }),
    );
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
        color: "#ffd9a8",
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
      lamp.position.z = -i * SEGMENT - 6;
      scene.add(lamp);
      movers.push(lamp);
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

    // drifting mist / drizzle
    const rain = P.particles === "rain";
    const pCount = (small ? 350 : 700) * (rain ? 2 : 1);
    const pos = new Float32Array(pCount * 3);
    for (let i = 0; i < pCount; i++) {
      pos[i * 3] = (Math.random() - 0.5) * 30;
      pos[i * 3 + 1] = Math.random() * 9;
      pos[i * 3 + 2] = -Math.random() * 60;
    }
    const pGeo = new THREE.BufferGeometry();
    pGeo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    const pMat = new THREE.PointsMaterial({
      color: P.particleColor,
      size: rain ? 0.05 : 0.09,
      map: glowTex,
      transparent: true,
      opacity: 0.35,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const points = new THREE.Points(pGeo, pMat);
    scene.add(points);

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

    function frame(now: number) {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      t += dt;
      c += (target.current - c) * Math.min(1, dt * 1.5);
      fog.density = P.density[0] - c * (P.density[0] - P.density[1]);
      for (const g of glowMats) g.opacity = Math.min(1, (0.55 + c * 0.4) * P.lamps);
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
      for (let i = 0; i < pCount; i++) {
        let z = a.getZ(i) + step + dt * 0.6;
        let y = a.getY(i) - dt * (rain ? 14 : P.particles === "dust" ? 0.1 : 0.35);
        if (z > 2) z -= 60;
        if (y < 0) y += 9;
        a.setZ(i, z);
        a.setY(i, y);
      }
      a.needsUpdate = true;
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
  }, [still, sceneId]);

  return <div ref={mount} aria-hidden className="fixed inset-0 z-0" />;
}
