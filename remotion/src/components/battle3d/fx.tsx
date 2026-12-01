// Battle effects (1 unit = 1 m): explosions, tracers, falling bombs, a fighter-bomber. All deterministic per frame.
// Fire and smoke only: never injuries or bodies.
import React, { useMemo } from "react";
import * as THREE from "three";
import { LAYER_FX, V3 } from "./Stage";
import { rng, shade } from "./tex";
import { SpriteCloud, Particle } from "./sprites";

const scorchTex = (() => {
  let t: THREE.Texture | null = null;
  return () => {
    if (t) return t;
    const c = document.createElement("canvas");
    c.width = c.height = 256;
    const g = c.getContext("2d")!;
    const r = rng(9);
    const grd = g.createRadialGradient(128, 128, 10, 128, 128, 126);
    grd.addColorStop(0, "rgba(20,16,12,0.95)");
    grd.addColorStop(0.55, "rgba(40,32,24,0.7)");
    grd.addColorStop(1, "rgba(60,48,36,0)");
    g.fillStyle = grd;
    g.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 60; i++) {
      g.fillStyle = `rgba(15,12,10,${0.2 + r() * 0.3})`;
      const a = r() * Math.PI * 2, d = 40 + r() * 80;
      g.beginPath();
      g.ellipse(128 + Math.cos(a) * d, 128 + Math.sin(a) * d, 4 + r() * 14, 2 + r() * 5, a, 0, Math.PI * 2);
      g.fill();
    }
    t = new THREE.CanvasTexture(c);
    return t;
  };
})();

/** Shell or bomb burst. t = seconds since impact (nothing before 0). size ~ 1 for a shell, 2.5 for a bomb. */
export const Blast: React.FC<{ at: V3; t: number; size?: number; seed?: number; dirt?: string; plate?: boolean }> = ({ at, t, size = 1, seed = 1, dirt = "#6E5A40", plate = false }) => {
  const P = useMemo(() => {
    const r = rng(seed);
    const chunks = Array.from({ length: 30 }).map(() => {
      const a = r() * Math.PI * 2, up = 0.55 + r() * 0.45;
      const sp = (8 + r() * 12) * Math.sqrt(size);
      return { v: [Math.cos(a) * sp * (1 - up), sp * up, Math.sin(a) * sp * (1 - up)] as V3, s: (0.06 + r() * 0.16) * size, rot: r() * 6 };
    });
    const fire = Array.from({ length: 26 }).map(() => ({ d: [(r() - 0.5) * 2.2, r() * 1.6, (r() - 0.5) * 2.2] as V3, s: 1.2 + r() * 1.6, k: r(), rot: r() * 6, v: Math.floor(r() * 4) }));
    const smoke = Array.from({ length: 70 }).map(() => ({ d: [(r() - 0.5) * 3, r() * 1.2, (r() - 0.5) * 3] as V3, s: 1.2 + r() * 1.8, delay: r() * 0.8, sh: 0.55 + r() * 0.45, rot: r() * 6, spin: (r() - 0.5) * 0.4, v: Math.floor(r() * 4), dust: r() < 0.35 }));
    const embers = Array.from({ length: 40 }).map(() => ({ v: [(r() - 0.5) * 6, 4 + r() * 9, (r() - 0.5) * 6] as V3, life: 1 + r() * 2 }));
    return { chunks, fire, smoke, embers };
  }, [seed, size]);
  if (t < -0.01) return null;
  const tt = Math.max(0, t);
  const flash = Math.exp(-tt * 14);
  const fireItems: Particle[] = [];
  for (const f of P.fire) {
    const life = 0.45 + f.k * 0.7;
    if (tt > life) continue;
    const u = tt / life;
    const col = new THREE.Color("#FFE0A0").lerp(new THREE.Color("#C24A14"), u).multiplyScalar(5 * (1 - u * 0.7));
    fireItems.push({ p: [at[0] + f.d[0] * size * (1 + u), at[1] + (f.d[1] + u * 2.2) * size, at[2] + f.d[2] * size * (1 + u)], size: f.s * size * (0.7 + 1.8 * u), rot: f.rot + u, alpha: 1 - u, variant: f.v, col });
  }
  for (const e of P.embers) {
    if (tt > e.life) continue;
    const y = e.v[1] * tt - 4.9 * tt * tt * 0.4;
    fireItems.push({ p: [at[0] + e.v[0] * tt * size * 0.5, at[1] + y * size * 0.5, at[2] + e.v[2] * tt * size * 0.5], size: 0.12 * size, rot: 0, alpha: 1 - tt / e.life, variant: 0, col: new THREE.Color("#FFB060").multiplyScalar(6) });
  }
  const smokeItems: Particle[] = [];
  for (const m of P.smoke) {
    const st = tt - m.delay;
    if (st <= 0 || st > 9) continue;
    const rise = (m.dust ? 1.5 : 10) * size * (1 - Math.exp(-st * 0.8));
    const spread = m.dust ? 1 + st * 1.6 : 1 + st * 0.35;
    const sc = m.s * size * (0.7 + 2.6 * (1 - Math.exp(-st * 0.6)));
    const a = Math.min(1, st * 4) * Math.max(0, 0.75 * (1 - st / 9));
    const base = m.dust ? new THREE.Color(dirt) : new THREE.Color("#6B655B");
    smokeItems.push({ p: [at[0] + m.d[0] * size * spread, at[1] + m.d[1] * size + rise, at[2] + m.d[2] * size * spread], size: sc, rot: m.rot + m.spin * st, alpha: a, variant: m.v, col: base.multiplyScalar(m.sh * 1.4) });
  }
  return (
    <group>
      {flash > 0.02 ? <pointLight position={[at[0], at[1] + 2 * size, at[2]]} intensity={5000 * flash * size} distance={70 * size} decay={2} color="#FFD7A0" /> : null}
      {flash > 0.02 ? (
        <SpriteCloud
          kind="fire"
          max={1}
          items={[{ p: [at[0], at[1] + 0.8 * size, at[2]], size: (2.5 + 3 * (1 - flash)) * size, rot: seed, alpha: flash * 0.9, variant: 0, col: new THREE.Color("#FFF1C8").multiplyScalar(6) }]}
        />
      ) : null}
      {/* scorched ground left behind */}
      <mesh position={[at[0], at[1] + 0.05, at[2]]} rotation={[-Math.PI / 2, 0, seed]} scale={Math.min(1, tt * 6) * 3.2 * size}>
        <planeGeometry args={[1, 1]} />
        <meshBasicMaterial map={scorchTex()} transparent depthWrite={false} polygonOffset polygonOffsetFactor={-4} />
      </mesh>
      {P.chunks.map((c, i) => {
        const y = c.v[1] * tt - 4.9 * tt * tt;
        if (y < -0.2 && tt > 0.3) return null;
        return (
          <mesh key={"c" + i} position={[at[0] + c.v[0] * tt, at[1] + Math.max(0, y), at[2] + c.v[2] * tt]} rotation={[c.rot + tt * 5, c.rot, 0]} scale={c.s} castShadow>
            <dodecahedronGeometry args={[1, 0]} />
            <meshStandardMaterial color={shade(dirt, 0.6 + (i % 4) * 0.12)} roughness={1} />
          </mesh>
        );
      })}
      {plate ? null : <SpriteCloud items={smokeItems} kind="smoke" max={80} />}
      {plate ? null : <SpriteCloud items={fireItems} kind="fire" max={80} />}
    </group>
  );
};

/** A tracer streak flying from a to b; t = seconds since it was fired. */
export const Tracer: React.FC<{ a: V3; b: V3; t: number; speed?: number; color?: string }> = ({ a, b, t, speed = 260, color = "#FFC870" }) => {
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b);
  const len = A.distanceTo(B);
  const d = t * speed;
  if (t < 0 || d > len) return null;
  const dir = B.clone().sub(A).normalize();
  const p = A.clone().addScaledVector(dir, d);
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
  return (
    <mesh position={p} quaternion={q} layers={LAYER_FX}>
      <cylinderGeometry args={[0.07, 0.07, 7, 5]} />
      <meshBasicMaterial color={new THREE.Color(color).multiplyScalar(5)} transparent opacity={0.95} depthWrite={false} toneMapped={false} />
    </mesh>
  );
};

/** Bomb: falls from release point with the plane's speed; returns null after impact (use Blast there). */
export const Bomb: React.FC<{ from: V3; vel: V3; t: number; ground: number }> = ({ from, vel, t, ground }) => {
  if (t < 0) return null;
  const y = from[1] + vel[1] * t - 4.9 * t * t;
  if (y < ground) return null;
  const x = from[0] + vel[0] * t, z = from[2] + vel[2] * t;
  const vy = vel[1] - 9.8 * t;
  const pitch = Math.atan2(vy, Math.hypot(vel[0], vel[2]));
  const yaw = Math.atan2(-vel[2], vel[0]);
  return (
    <group position={[x, y, z]} rotation={[0, yaw, pitch]}>
      <mesh rotation={[0, 0, -Math.PI / 2]} castShadow>
        <capsuleGeometry args={[0.18, 1.0, 4, 10]} />
        <meshStandardMaterial color="#3E4236" roughness={0.6} />
      </mesh>
      <mesh position={[-0.75, 0, 0]} rotation={[0, 0, -Math.PI / 2]}>
        <cylinderGeometry args={[0.22, 0.05, 0.4, 4]} />
        <meshStandardMaterial color="#3E4236" roughness={0.6} />
      </mesh>
    </group>
  );
};
export const bombImpact = (from: V3, vel: V3, ground: number) => {
  // solve from[1] + vy t - 4.9 t^2 = ground
  const a = -4.9, b = vel[1], c = from[1] - ground;
  const t = (-b - Math.sqrt(b * b - 4 * a * c)) / (2 * a);
  return { t, at: [from[0] + vel[0] * t, ground, from[2] + vel[2] * t] as V3 };
};

/** Generic single-engine fighter-bomber (radial engine, low wing, bubble canopy). Nose = +x. No markings. */
export const Fighter: React.FC<{ pos: V3; rot?: V3; prop?: number }> = ({ pos, rot = [0, 0, 0], prop = 0 }) => {
  const parts = useMemo(() => {
    const prof: [number, number][] = [[0, 4.6], [0.55, 4.4], [0.72, 3.9], [0.7, 2.5], [0.62, 0], [0.45, -2.4], [0.25, -4.0], [0, -4.3]];
    const fus = new THREE.LatheGeometry(prof.map(([r, y]) => new THREE.Vector2(r, y)), 24);
    fus.rotateZ(-Math.PI / 2);
    const wing = (sgn: number) => {
      const sh = new THREE.Shape();
      sh.moveTo(1.2, 0);
      sh.lineTo(-1.1, 0);
      sh.lineTo(-0.6, sgn * 5.3);
      sh.quadraticCurveTo(0, sgn * 5.6, 0.5, sgn * 5.3);
      sh.closePath();
      const g = new THREE.ExtrudeGeometry(sh, { depth: 0.14, bevelEnabled: true, bevelThickness: 0.04, bevelSize: 0.04, bevelSegments: 2 });
      g.rotateX(Math.PI / 2);
      g.rotateX(sgn * 0.1);
      return g;
    };
    const fin = new THREE.Shape();
    fin.moveTo(0.4, 0);
    fin.lineTo(-1.2, 0);
    fin.lineTo(-1.1, 1.6);
    fin.quadraticCurveTo(-0.7, 1.9, -0.3, 1.4);
    fin.closePath();
    const finG = new THREE.ExtrudeGeometry(fin, { depth: 0.08, bevelEnabled: false });
    finG.translate(0, 0, -0.04);
    return { fus, wl: wing(-1), wr: wing(1), fin: finG };
  }, []);
  const body = <meshStandardMaterial color="#6B6E5C" roughness={0.6} metalness={0.1} />;
  return (
    <group position={pos} rotation={rot}>
      <mesh geometry={parts.fus} castShadow>
        {body}
      </mesh>
      <mesh geometry={parts.wl} position={[0.6, -0.45, -0.3]} castShadow>
        {body}
      </mesh>
      <mesh geometry={parts.wr} position={[0.6, -0.45, 0.3]} castShadow>
        {body}
      </mesh>
      <mesh geometry={parts.fin} position={[-3.6, 0.3, 0]} castShadow>
        {body}
      </mesh>
      {[-1, 1].map((z) => (
        <mesh key={z} position={[-3.7, 0.1, z * 1.1]} scale={[1, 0.08, 1]} castShadow>
          <boxGeometry args={[0.9, 1, 2.0]} />
          {body}
        </mesh>
      ))}
      <mesh position={[0.9, 0.62, 0]} scale={[1.4, 0.7, 0.7]}>
        <sphereGeometry args={[0.45, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2]} />
        <meshStandardMaterial color="#25303A" roughness={0.1} metalness={0.5} />
      </mesh>
      <mesh position={[4.55, 0, 0]} rotation={[0, Math.PI / 2, 0]}>
        <torusGeometry args={[0.66, 0.08, 8, 20]} />
        <meshStandardMaterial color="#33352D" roughness={0.5} />
      </mesh>
      <mesh position={[4.75, 0, 0]} rotation={[0, 0, Math.PI / 2]} layers={LAYER_FX}>
        <cylinderGeometry args={[1.9, 1.9, 0.03, 32]} />
        <meshBasicMaterial color="#2A2A26" transparent opacity={0.16} depthWrite={false} />
      </mesh>
      {[0, 1, 2, 3].map((k) => (
        <mesh key={k} position={[4.75, 0, 0]} rotation={[prop * 7 + (k * Math.PI) / 2, 0, 0]}>
          <boxGeometry args={[0.05, 1.85, 0.18]} />
          <meshStandardMaterial color="#1F1F1C" />
        </mesh>
      ))}
    </group>
  );
};

/** A smoke column that keeps rising from something burning (deterministic emission). */
export const SmokeColumn: React.FC<{ at: V3; t: number; height?: number; width?: number; seed?: number; dark?: number; wind?: V3 }> = ({ at, t, height = 60, width = 6, seed = 3, dark = 0.5, wind = [1.5, 0, 0.5] }) => {
  const r = useMemo(() => rng(seed), [seed]);
  const P = useMemo(() => Array.from({ length: 60 }).map(() => ({ ph: r(), rot: r() * 6, v: Math.floor(r() * 4), sh: 0.8 + r() * 0.4, dx: (r() - 0.5) * 2 })), [r]);
  const life = 14;
  const items: Particle[] = P.map((p) => {
    const age = (((t + 100) / life + p.ph) % 1) * life;
    const u = age / life;
    return {
      p: [at[0] + p.dx * width * 0.3 + wind[0] * age * (0.4 + u), at[1] + u * height, at[2] + wind[2] * age * (0.4 + u)],
      size: width * (0.5 + u * 2.2),
      rot: p.rot + age * 0.05,
      alpha: Math.min(1, u * 6) * (1 - u) * 0.8,
      variant: p.v,
      col: new THREE.Color("#5A554D").lerp(new THREE.Color("#B8B0A0"), 1 - dark).multiplyScalar(p.sh * 1.3),
    };
  });
  return <SpriteCloud items={items} kind="smoke" max={60} />;
};
