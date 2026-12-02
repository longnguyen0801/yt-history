// Night ground targets north of Hà Nội for the "after the bombs fall" cuts (owner / CLAUDE.md R17): a rail yard in the
// style of Yên Viên and an airfield in the style of Hòa Lạc, generic and unlabelled (no unit markings, no people), and a
// B-52 bomb string walking across them. Local metres, own origin per set. Everything is a pure function of time.
//
// Bomb string: one aircraft's load released in a ripple; impacts land in a line along the track at ground speed × release
// interval. B-52D loads (visual-spec §1.4: 84 × Mk 82 500 lb in the bay or 42 × M117 750 lb, + 24 under the wings) — the
// shot shows 20–40 impacts of one string; the number on screen is illustrative, not a count.
// Flash safety: every burst ramps up over ≥ 0.12 s (no single-frame white), then decays; run tools/flash_check.py.
import React, { useMemo } from "react";
import * as THREE from "three";
import { V3 } from "../Stage";
import { rng } from "../tex";
import { SpriteCloud, Particle } from "../sprites";
import { Glow, Glows, LightEvent, Streak, Streaks } from "./sky";
import { paddyTex, GlbInstances } from "./fields";
import { Img, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { CamKeys, camPose } from "../Stage";
import { PLATES } from "../plate";

// ---------------------------------------------------------------------------------------------------------------
// Bomb string timing

export type Impact = { at: V3; t: number; size: number; seed: number; burns: boolean };

/** Impacts of one bomb string: `n` bombs from `from` along unit direction `dir` (xz), spacing `step` m, starting at `t0`,
 *  one every `dt` s. Small random scatter; some impacts leave a fire burning (`fireRate`). */
export const bombString = (o: { from: [number, number]; dir: [number, number]; n?: number; step?: number; t0?: number; dt?: number; scatter?: number; size?: number; fireRate?: number; seed?: number; y?: (x: number, z: number) => number }): Impact[] => {
  const r = rng((o.seed ?? 1) * 1009 + 7);
  const n = o.n ?? 30, step = o.step ?? 24, dt = o.dt ?? 0.1, sc = o.scatter ?? 9;
  const L = Math.hypot(o.dir[0], o.dir[1]) || 1;
  const dx = o.dir[0] / L, dz = o.dir[1] / L;
  return Array.from({ length: n }, (_, i) => {
    const along = i * step + (r() - 0.5) * step * 0.4, side = (r() - 0.5) * 2 * sc;
    const x = o.from[0] + dx * along - dz * side, z = o.from[1] + dz * along + dx * side;
    return { at: [x, o.y ? o.y(x, z) : 0, z] as V3, t: (o.t0 ?? 0) + i * dt + (r() - 0.5) * dt * 0.3, size: (o.size ?? 1) * (0.85 + r() * 0.3), seed: i * 31 + (o.seed ?? 1), burns: r() < (o.fireRate ?? 0.3) };
  });
};

/** Flash level 0..1 of a burst `a` seconds after impact: ≥ 0.12 s rise (flash-safe), ~0.45 s decay. */
export const burstFlash = (a: number) => {
  if (a <= 0) return 0;
  const up = Math.min(1, a / 0.12);
  return up * up * (3 - 2 * up) * Math.exp(-Math.max(0, a - 0.12) / 0.45);
};

/** Light events for a CloudDeck / ground: cool-white flash per impact, plus a steady orange glow for burning ones. */
export const impactEvents = (imps: Impact[], k = 0.5): LightEvent[] =>
  imps.flatMap((m) => {
    const ev: LightEvent[] = [{ pos: [m.at[0], m.at[1] + 20, m.at[2]], t: m.t, intensity: k * m.size, color: "#F2F0FF", dur: 0.45, radius: 900 }];
    if (m.burns) ev.push({ pos: [m.at[0], m.at[1] + 8, m.at[2]], t: m.t + 0.6, intensity: 0.06 * m.size, color: "#FF9A48", radius: 260, kind: "steady", dur: 1e9 });
    return ev;
  });

/** Camera shake (Stage `shake` amount at a frame): each impact sends a jolt that arrives after distance / 340 m/s. */
export const impactShake = (imps: Impact[], cam: V3, fps = 30, k = 0.05) => (f: number) => {
  const t = f / fps;
  let s = 0;
  for (const m of imps) {
    const d = Math.hypot(m.at[0] - cam[0], m.at[1] - cam[1], m.at[2] - cam[2]);
    const a = t - m.t - d / 340;
    if (a > 0 && a < 1.2) s += Math.exp(-a * 5) * Math.min(1, a / 0.05) * (400 / Math.max(200, d));
  }
  return Math.min(0.12, s * k);
};

// ---------------------------------------------------------------------------------------------------------------
// The bursts themselves: all impacts in ONE fire cloud, ONE smoke cloud, ONE glow set, ONE debris streak set (cheap)

export const BombImpacts: React.FC<{ impacts: Impact[]; t: number; dirt?: string; maxLights?: number; scale?: number; wind?: [number, number] }> = ({ impacts, t, dirt = "#5E5244", maxLights = 4, scale = 1, wind = [3, -1] }) => {
  const parts = useMemo(
    () =>
      impacts.map((m) => {
        const r = rng(m.seed * 13 + 5);
        return {
          fire: Array.from({ length: 14 }, () => ({ d: [(r() - 0.5) * 2, r() * 0.8, (r() - 0.5) * 2] as V3, s: 0.8 + r() * 0.8, k: r(), v: Math.floor(r() * 4), rot: r() * 6 })),
          ring: Array.from({ length: 16 }, (_, k) => ({ a: (k / 16) * Math.PI * 2 + r() * 0.3, s: 0.8 + r() * 0.6, v: Math.floor(r() * 4), rot: r() * 6 })),
          smoke: Array.from({ length: 22 }, () => ({ d: [(r() - 0.5) * 2.4, r(), (r() - 0.5) * 2.4] as V3, s: 0.8 + r() * 1.2, delay: r() * 0.5, sh: 0.6 + r() * 0.4, v: Math.floor(r() * 4), rot: r() * 6, dust: r() < 0.45, col: r() < 0.6 })),
          debris: Array.from({ length: 16 }, () => {
            const a = r() * Math.PI * 2, up = 0.45 + r() * 0.55, sp = 25 + r() * 45;
            return { v: [Math.cos(a) * sp * (1 - up), sp * up, Math.sin(a) * sp * (1 - up)] as V3, hot: r() < 0.35 };
          }),
          burn: Array.from({ length: 6 }, () => ({ d: [(r() - 0.5) * 10, 0, (r() - 0.5) * 10] as V3, ph: r(), v: Math.floor(r() * 4) })),
        };
      }),
    [impacts],
  );
  const fire: Particle[] = [], smoke: Particle[] = [], glows: Glow[] = [], streaks: Streak[] = [];
  const lights: { p: V3; k: number; col: string }[] = [];
  const dirtC = new THREE.Color(dirt);
  impacts.forEach((m, i) => {
    const a = t - m.t;
    if (a < 0) return;
    const S = 9 * m.size * scale; // fireball radius scale (m) for a 500–750 lb bomb seen from hundreds of metres
    const P = parts[i];
    const fl = burstFlash(a);
    if (fl > 0.01) {
      glows.push({ p: [m.at[0], m.at[1] + S * 0.6, m.at[2]], size: S * 1.5, color: new THREE.Color("#FFF2D8"), intensity: 2.4 * fl, minPx: 4, core: 0.7 });
      glows.push({ p: [m.at[0], m.at[1] + S * 0.4, m.at[2]], size: S * 4, color: new THREE.Color("#FFD9A8"), intensity: 0.18 * fl, minPx: 10, core: 0 });
      // the flash lights the whole yard for an instant: an elevated light (also lights the cloud base via events)
      lights.push({ p: [m.at[0], m.at[1] + 160, m.at[2]], k: fl * m.size * 1.6, col: "#F4F0FF" });
    }
    // fireball: white-yellow core turning orange, rising and swelling, gone in ~1 s
    for (const f of P.fire) {
      const life = 0.55 + f.k * 0.6;
      if (a > life) continue;
      const u = a / life;
      const rise = Math.min(1, a / 0.12);
      fire.push({
        p: [m.at[0] + f.d[0] * S * (0.6 + u), m.at[1] + (f.d[1] + u * 1.6) * S, m.at[2] + f.d[2] * S * (0.6 + u)],
        size: S * f.s * (0.6 + 1.6 * u),
        rot: f.rot + u,
        alpha: (1 - u) * rise,
        variant: f.v,
        col: new THREE.Color("#FFE6B0").lerp(new THREE.Color("#D8561A"), Math.min(1, u * 3)).multiplyScalar(2.6 * (1 - 0.5 * u)),
      });
    }
    // smoke and dust: a brown dust skirt + a grey column, lit warm from below while the fire lives
    for (const s of P.smoke) {
      const st = a - s.delay;
      if (st <= 0 || st > 14) continue;
      const rise = s.dust ? S * 0.6 * (1 - Math.exp(-st)) : S * 7 * (1 - Math.exp(-st * 0.35));
      const spread = s.dust ? 1 + st * 0.9 : 1 + st * 0.25;
      const sz = S * s.s * (0.6 + 2.2 * (1 - Math.exp(-st * 0.5)));
      const al = Math.min(1, st * 3) * Math.max(0, 0.8 * (1 - st / 14));
      const base = s.dust ? dirtC.clone() : new THREE.Color("#3E3A35");
      const under = Math.exp(-st * 1.5) * 0.9 + (m.burns ? 0.25 : 0);
      base.lerp(new THREE.Color("#9A5E34"), Math.min(0.5, under * (s.col ? 0.7 : 0.25)));
      const lean = s.dust ? 0.3 : 1; // columns lean downwind as they rise
      smoke.push({ p: [m.at[0] + s.d[0] * S * spread + wind[0] * st * lean, m.at[1] + s.d[1] * S * 0.5 + rise, m.at[2] + s.d[2] * S * spread + wind[1] * st * lean], size: sz, rot: s.rot + st * 0.05, alpha: al, variant: s.v, col: base.multiplyScalar(s.sh * 0.8) });
    }
    // expanding dust ring along the ground (base surge), brown, fades in ~4 s
    for (const g2 of P.ring) {
      if (a > 5) break;
      const rr = S * (0.8 + 4.5 * (1 - Math.exp(-a * 1.6)));
      smoke.push({ p: [m.at[0] + Math.cos(g2.a) * rr, m.at[1] + S * 0.25 * g2.s, m.at[2] + Math.sin(g2.a) * rr], size: S * g2.s * (0.8 + a * 0.5), rot: g2.rot, alpha: Math.min(1, a * 6) * Math.max(0, 0.7 * (1 - a / 5)), variant: g2.v, col: dirtC.clone().multiplyScalar(0.9 + 0.5 * Math.exp(-a * 2)) });
    }
    // debris and ballast: ballistic streaks (some glowing) for ~2 s
    for (const d of P.debris) {
      if (a > 2.4) break;
      const p = (tt: number): V3 => [m.at[0] + d.v[0] * tt, m.at[1] + d.v[1] * tt - 4.9 * tt * tt, m.at[2] + d.v[2] * tt];
      const b = p(a), aa = p(Math.max(0, a - 0.05));
      if (b[1] < m.at[1] - 0.5) continue;
      streaks.push({ a: aa, b, color: d.hot ? new THREE.Color("#FFB060").multiplyScalar(3) : new THREE.Color("#3A342C"), alpha: d.hot ? 0.9 * Math.max(0, 1 - a / 1.6) : 0.0, width: 0.25, minPx: 1.2 });
    }
    // secondary fire where something caught (wagons, fuel): stays burning, flickering, orange
    if (m.burns && a > 0.5) {
      const up = Math.min(1, (a - 0.5) / 1.5);
      for (const b of P.burn) {
        const u = ((t * 0.9 + b.ph) % 1 + 1) % 1;
        fire.push({ p: [m.at[0] + b.d[0], m.at[1] + 1 + u * 7, m.at[2] + b.d[2]], size: (3 + 2.5 * (1 - u)) * scale, rot: u * 2 + b.ph * 6, alpha: (1 - u) * up * 0.9, variant: b.v, col: new THREE.Color(u < 0.3 ? "#FFC070" : "#F07A2A").multiplyScalar(3) });
        smoke.push({ p: [m.at[0] + b.d[0] + u * wind[0] * 5, m.at[1] + 8 + u * 50, m.at[2] + b.d[2] + u * wind[1] * 5], size: (6 + u * 22) * scale, rot: b.ph * 6, alpha: up * (1 - u) * 0.45, variant: b.v, col: new THREE.Color("#3A3430").lerp(new THREE.Color("#A0603A"), (1 - u) * 0.6) });
      }
      glows.push({ p: [m.at[0], m.at[1] + 3, m.at[2]], size: 10 * scale, color: new THREE.Color("#FFA050"), intensity: 1.3 * up * (1 + 0.1 * Math.sin(t * 7 + m.seed)), minPx: 2, core: 0.5 });
      lights.push({ p: [m.at[0], m.at[1] + 6, m.at[2]], k: 0.15 * up, col: "#FF9A48" });
    }
  });
  lights.sort((x, y) => y.k - x.k);
  const L = lights.slice(0, maxLights);
  return (
    <>
      <SpriteCloud items={smoke} kind="smoke" max={1600} selfLit />
      <SpriteCloud items={fire} kind="fire" max={900} />
      <Glows items={glows} max={200} />
      <Streaks items={streaks} max={700} />
      {Array.from({ length: maxLights }, (_, i) => {
        const l = L[i];
        return <pointLight key={i} position={l ? l.p : [0, -1000, 0]} color={l ? l.col : "#000"} intensity={l ? l.k * 2.5e4 : 0} distance={0} decay={2} />;
      })}
    </>
  );
};

// ---------------------------------------------------------------------------------------------------------------
// Textures (drawn in code)

let yardC: THREE.CanvasTexture | null = null;
/** ballast and sleepers of 1 track (repeats along the track; across = 4.5 m tile) */
const yardTex = () => {
  if (yardC) return yardC;
  const W = 128, H = 256, c = document.createElement("canvas");
  c.width = W;
  c.height = H;
  const g = c.getContext("2d")!;
  const r = rng(5);
  g.fillStyle = "#3E3B36";
  g.fillRect(0, 0, W, H);
  // ballast bed (lighter grey stones) in the middle 60 %
  g.fillStyle = "#5C5850";
  g.fillRect(W * 0.18, 0, W * 0.64, H);
  for (let i = 0; i < 1600; i++) {
    g.fillStyle = r() < 0.5 ? "rgba(30,28,25,0.4)" : "rgba(140,135,125,0.3)";
    g.fillRect(W * 0.18 + r() * W * 0.64, r() * H, 1 + r() * 2, 1 + r() * 2);
  }
  // sleepers every ~0.65 m (tile 256 px = 10 m along)
  for (let y = 0; y < H; y += 16.6) {
    g.fillStyle = "rgba(38,30,24,0.9)";
    g.fillRect(W * 0.24, y, W * 0.52, 6);
  }
  // oil / soot stains between the rails
  for (let i = 0; i < 12; i++) {
    g.fillStyle = "rgba(15,14,12,0.35)";
    g.beginPath();
    g.ellipse(W * 0.5 + (r() - 0.5) * 20, r() * H, 6 + r() * 10, 10 + r() * 30, 0, 0, Math.PI * 2);
    g.fill();
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  yardC = t;
  return t;
};
let concC: THREE.CanvasTexture | null = null;
/** runway concrete slabs with dark joints and tyre marks (tile = 4 × 5 slabs) */
const concreteTex = () => {
  if (concC) return concC;
  const S = 512, c = document.createElement("canvas");
  c.width = c.height = S;
  const g = c.getContext("2d")!;
  const r = rng(9);
  g.fillStyle = "#6E6C66";
  g.fillRect(0, 0, S, S);
  for (let i = 0; i < 20; i++) {
    const x = (i % 4) * 128, y = Math.floor(i / 4) * 102.4;
    const k = 0.85 + r() * 0.25;
    g.fillStyle = `rgb(${Math.round(110 * k)},${Math.round(108 * k)},${Math.round(102 * k)})`;
    g.fillRect(x + 2, y + 2, 124, 98);
  }
  g.fillStyle = "rgba(20,20,18,0.8)";
  for (let x = 0; x < S; x += 128) g.fillRect(x, 0, 3, S);
  for (let y = 0; y < S; y += 102.4) g.fillRect(0, y, S, 3);
  for (let i = 0; i < 40; i++) {
    g.fillStyle = "rgba(25,24,22,0.18)";
    g.fillRect(S * 0.3 + (r() - 0.5) * 60, r() * S, 8 + r() * 10, 40 + r() * 120); // tyre marks along the runway
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  concC = t;
  return t;
};

let plankC: THREE.CanvasTexture | null = null;
/** goods-wagon side: vertical planks, iron strapping, a sliding door outline (one wagon = u 0..1) */
const plankTex = () => {
  if (plankC) return plankC;
  const W = 512, H = 128, c = document.createElement("canvas");
  c.width = W;
  c.height = H;
  const g = c.getContext("2d")!;
  const r = rng(12);
  g.fillStyle = "#6A5646";
  g.fillRect(0, 0, W, H);
  for (let x = 0; x < W; x += 9) {
    const k = 0.75 + r() * 0.4;
    g.fillStyle = `rgb(${Math.round(106 * k)},${Math.round(86 * k)},${Math.round(70 * k)})`;
    g.fillRect(x, 0, 8, H);
    g.fillStyle = "rgba(20,14,10,0.6)";
    g.fillRect(x + 8, 0, 1, H);
  }
  g.fillStyle = "rgba(25,22,20,0.9)"; // iron frame and diagonal braces
  g.fillRect(0, 0, W, 6);
  g.fillRect(0, H - 8, W, 8);
  for (const x0 of [0, W * 0.62]) {
    g.save();
    g.translate(x0, 0);
    g.beginPath();
    g.moveTo(4, H - 8);
    g.lineTo(W * 0.38 - 4, 6);
    g.lineWidth = 5;
    g.strokeStyle = "rgba(25,22,20,0.85)";
    g.stroke();
    g.restore();
  }
  g.strokeStyle = "rgba(20,16,12,0.95)"; // sliding door
  g.lineWidth = 4;
  g.strokeRect(W * 0.4, 8, W * 0.2, H - 18);
  g.fillStyle = "rgba(20,16,12,0.9)";
  g.fillRect(W * 0.38, 4, W * 0.24, 4); // door rail
  for (let i = 0; i < 30; i++) {
    g.fillStyle = "rgba(15,12,10,0.25)";
    g.fillRect(r() * W, r() * H, 2 + r() * 10, 2 + r() * 30); // grime
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  plankC = t;
  return t;
};
let corrC: THREE.CanvasTexture | null = null;
const corrugatedTex = () => {
  if (corrC) return corrC;
  const c = document.createElement("canvas");
  c.width = 64;
  c.height = 256;
  const g = c.getContext("2d")!;
  const r = rng(33);
  for (let x = 0; x < 64; x++) {
    const k = 0.6 + 0.4 * Math.sin((x / 64) * Math.PI * 8);
    g.fillStyle = `rgb(${Math.round(80 * k)},${Math.round(78 * k)},${Math.round(72 * k)})`;
    g.fillRect(x, 0, 1, 256);
  }
  for (let i = 0; i < 40; i++) {
    g.fillStyle = `rgba(${90 + r() * 40},${50 + r() * 20},30,0.25)`; // rust streaks
    g.fillRect(r() * 64, r() * 256, 2 + r() * 4, 10 + r() * 60);
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  corrC = t;
  return t;
};
let mudC: THREE.CanvasTexture | null = null;
/** yard-side ground: trodden mud and cinders, ruts, scattered ballast, puddles, tufts of dry grass (tile 40 m) */
const mudTex = () => {
  if (mudC) return mudC;
  const S = 1024, c = document.createElement("canvas");
  c.width = c.height = S;
  const g = c.getContext("2d")!;
  const r = rng(71);
  g.fillStyle = "#4A443A";
  g.fillRect(0, 0, S, S);
  for (let i = 0; i < 900; i++) {
    const k = r();
    g.fillStyle = k < 0.4 ? "rgba(30,27,22,0.25)" : k < 0.75 ? "rgba(95,88,74,0.2)" : "rgba(60,64,44,0.3)";
    g.beginPath();
    g.ellipse(r() * S, r() * S, 6 + r() * 60, 4 + r() * 30, r() * 3, 0, Math.PI * 2);
    g.fill();
  }
  for (let i = 0; i < 9000; i++) {
    g.fillStyle = r() < 0.5 ? "rgba(140,134,120,0.5)" : "rgba(25,22,18,0.5)"; // ballast stones, cinders
    g.fillRect(r() * S, r() * S, 1 + r() * 3, 1 + r() * 3);
  }
  for (let i = 0; i < 6; i++) {
    // cart ruts
    const y = r() * S;
    g.strokeStyle = "rgba(22,20,16,0.45)";
    g.lineWidth = 6 + r() * 6;
    g.beginPath();
    g.moveTo(0, y);
    g.bezierCurveTo(S * 0.3, y + (r() - 0.5) * 200, S * 0.7, y + (r() - 0.5) * 200, S, y + (r() - 0.5) * 100);
    g.stroke();
  }
  for (let i = 0; i < 10; i++) {
    // puddles: dark, with a lighter rim that will catch flashes
    const x = r() * S, y = r() * S, a = 20 + r() * 70, b = 8 + r() * 30;
    g.fillStyle = "rgba(70,76,84,0.55)";
    g.beginPath();
    g.ellipse(x, y, a + 3, b + 3, r(), 0, Math.PI * 2);
    g.fill();
    g.fillStyle = "rgba(12,14,18,0.85)";
    g.beginPath();
    g.ellipse(x, y, a, b, r(), 0, Math.PI * 2);
    g.fill();
  }
  for (let i = 0; i < 400; i++) {
    g.strokeStyle = `rgba(${110 + r() * 40},${100 + r() * 30},60,0.4)`; // dry grass tufts
    g.lineWidth = 1;
    const x = r() * S, y = r() * S;
    for (let k = 0; k < 5; k++) {
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(x + (r() - 0.5) * 8, y - 4 - r() * 8);
      g.stroke();
    }
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  mudC = t;
  return t;
};

const boxGeo = new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0);
const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), SV = new THREE.Vector3(), PV = new THREE.Vector3(), EU = new THREE.Euler();
const place = (im: THREE.InstancedMesh, i: number, p: V3, s: V3, ry = 0, col?: THREE.Color) => {
  im.setMatrixAt(i, M4.compose(PV.set(...p), Q.setFromEuler(EU.set(0, ry, 0)), SV.set(...s)));
  if (col) im.setColorAt(i, col);
};
const finish = (...ims: THREE.InstancedMesh[]) => ims.forEach((im) => { im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true; });

const fieldsFloor = (size: number, color: string) => {
  const t = paddyTex().clone();
  t.needsUpdate = true;
  t.repeat.set(size / 240, size / 240);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(size, size).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: t, color, roughness: 0.95 }));
  m.position.y = -0.8; // well below the yard bed / runway: at 1 km a 24-bit depth step is ~0.1 m (no z-fighting)
  return m;
};

// ---------------------------------------------------------------------------------------------------------------
// Rail yard (Yên Viên-style, generic): tracks along x, centre at origin

export const YARD = { tracks: 30, gauge: 1.0, spacing: 4.6, length: 1400 };

type Wagon = { x: number; z: number; parts: [THREE.InstancedMesh, number, V3, V3][] };

/** Rail yard. With `impacts` + `t`, wagons within ~16 m of a burst are thrown: lifted, slewed and tilted, and stay
 *  tilted/derailed afterwards (no people). */
export const RailYard: React.FC<{ seed?: number; t?: number; impacts?: Impact[] }> = ({ seed = 3, t = 0, impacts = [] }) => {
  const set = useMemo(() => {
    const r = rng(seed * 101 + 9);
    const g = new THREE.Group();
    const W = YARD.tracks * YARD.spacing;
    // surrounding fields and the yard floor
    // the yard sits in drained paddies (as at Yên Viên, on the plain north-east of the city); round the yard itself:
    // trodden mud, cinders, ruts, puddles, dry grass
    const floor = fieldsFloor(6000, "#8A8678");
    const mt = mudTex().clone();
    mt.needsUpdate = true;
    mt.repeat.set(1800 / 40, 900 / 40);
    const mud = new THREE.Mesh(new THREE.PlaneGeometry(1800, 900).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: mt, color: "#B0A898", roughness: 0.95 }));
    mud.position.set(0, -0.3, 200);
    g.add(mud);
    const bedT = yardTex().clone();
    bedT.needsUpdate = true;
    bedT.repeat.set(YARD.tracks, YARD.length / 10);
    const bed = new THREE.Mesh(new THREE.PlaneGeometry(W, YARD.length).rotateX(-Math.PI / 2).rotateY(Math.PI / 2), new THREE.MeshStandardMaterial({ map: bedT, roughness: 1, color: "#B8B2A6" }));
    bed.position.y = 0.02;
    g.add(floor, bed);
    // rails: two per track, slightly shiny steel (moonlit lines)
    const railM = new THREE.MeshStandardMaterial({ color: "#7C7A76", roughness: 0.35, metalness: 0.7 });
    const rails = new THREE.InstancedMesh(boxGeo, railM, YARD.tracks * 2);
    for (let k = 0; k < YARD.tracks; k++) {
      const z = -W / 2 + (k + 0.5) * YARD.spacing;
      place(rails, k * 2, [0, 0.02, z - YARD.gauge / 2 * 1.435], [YARD.length, 0.16, 0.07]);
      place(rails, k * 2 + 1, [0, 0.02, z + YARD.gauge / 2 * 1.435], [YARD.length, 0.16, 0.07]);
    }
    // wagons: boxcars, open wagons, a few tank wagons, in rakes with gaps
    const boxM = new THREE.MeshStandardMaterial({ map: plankTex(), color: "#A89888", roughness: 0.9 });
    const roofWM = new THREE.MeshStandardMaterial({ color: "#3A3532", roughness: 0.85 });
    const tankM = new THREE.MeshStandardMaterial({ color: "#2C2C2A", roughness: 0.6, metalness: 0.3 });
    const nMax = YARD.tracks * 120;
    const boxes = new THREE.InstancedMesh(boxGeo, boxM, nMax), roofs = new THREE.InstancedMesh(new THREE.CylinderGeometry(1, 1, 1, 12, 1, false, 0, Math.PI).rotateZ(Math.PI / 2).rotateY(Math.PI / 2), roofWM, nMax);
    const couplers = new THREE.InstancedMesh(boxGeo, new THREE.MeshStandardMaterial({ color: "#1A1817", roughness: 0.7, metalness: 0.4 }), nMax);
    let nc = 0;
    const tanks = new THREE.InstancedMesh(new THREE.CylinderGeometry(1, 1, 1, 14).rotateZ(Math.PI / 2), tankM, nMax);
    const wheels = new THREE.InstancedMesh(boxGeo, new THREE.MeshStandardMaterial({ color: "#151413", roughness: 1 }), nMax);
    let nb = 0, nr = 0, nt = 0, nw = 0;
    const wagons: Wagon[] = [];
    const col = new THREE.Color();
    for (let k = 0; k < YARD.tracks; k++) {
      const z = -W / 2 + (k + 0.5) * YARD.spacing;
      let x = -YARD.length / 2 + 60 + r() * 80;
      while (x < YARD.length / 2 - 60) {
        if (r() < 0.25) { x += 30 + r() * 120; continue; } // gap in the rake
        const rake = 4 + Math.floor(r() * 14);
        for (let w = 0; w < rake && x < YARD.length / 2 - 60; w++) {
          const kind = r();
          const len = 12 + r() * 2;
          col.setHSL(0.06 + r() * 0.04, 0.25 + r() * 0.15, 0.16 + r() * 0.1);
          const rec: Wagon = { x: x + len / 2, z, parts: [] };
          if (kind < 0.62) {
            rec.parts.push([boxes, nb, [0, 1.1, 0], [len, 2.6, 2.8]], [roofs, nr, [0, 3.7, 0], [len, 0.35, 1.45]]);
            place(boxes, nb++, [x + len / 2, 1.1, z], [len, 2.6, 2.8], 0, col);
            place(roofs, nr++, [x + len / 2, 3.7, z], [len, 0.35, 1.45], 0, col);
          } else if (kind < 0.85) {
            rec.parts.push([boxes, nb, [0, 1.1, 0], [len, 1.4, 2.8]]);
            place(boxes, nb++, [x + len / 2, 1.1, z], [len, 1.4, 2.8], 0, col); // open wagon
          } else {
            rec.parts.push([tanks, nt, [0, 2.4, 0], [len - 1.5, 1.3, 1.3]], [boxes, nb, [0, 1.05, 0], [len, 0.35, 2.4]]);
            place(tanks, nt++, [x + len / 2, 2.4, z], [len - 1.5, 1.3, 1.3]);
            place(boxes, nb++, [x + len / 2, 1.05, z], [len, 0.35, 2.4], 0, col.setRGB(0.12, 0.11, 0.1));
          }
          rec.parts.push([wheels, nw, [0, 0.15, 0], [len - 2, 0.9, 2.2]]);
          wagons.push(rec);
          place(wheels, nw++, [x + len / 2, 0.15, z], [len - 2, 0.9, 2.2]);
          place(couplers, nc++, [x + len + 0.45, 0.85, z], [1.0, 0.25, 0.35]); // coupler / buffers between wagons
          x += len + 0.9;
        }
        x += 8 + r() * 30;
      }
    }
    boxes.count = nb; roofs.count = nr; tanks.count = nt; wheels.count = nw; couplers.count = nc;
    (g.userData as { wagons: Wagon[] }).wagons = wagons;
    finish(rails, boxes, roofs, tanks, wheels, couplers);
    g.add(rails, boxes, roofs, tanks, wheels, couplers);
    // sheds (long, gabled), a station building, a water tower, signal posts, embankment on the north side
    const shedM = new THREE.MeshStandardMaterial({ color: "#5A544A", roughness: 0.95 });
    const roofM = new THREE.MeshStandardMaterial({ color: "#3A3530", roughness: 0.8, metalness: 0.2 });
    const corr = corrugatedTex().clone();
    corr.needsUpdate = true;
    corr.repeat.set(30, 1);
    const roofCM = new THREE.MeshStandardMaterial({ map: corr, color: "#9A948A", roughness: 0.7, metalness: 0.3, side: THREE.DoubleSide });
    const trussM = new THREE.MeshStandardMaterial({ color: "#26231F", roughness: 0.8 });
    const sheds: [number, number, number, number, number][] = [[-380, -W / 2 - 40, 140, 26, 9], [-120, -W / 2 - 34, 90, 18, 7], [260, -W / 2 - 46, 180, 30, 11], [520, W / 2 + 30, 60, 16, 6]];
    for (const [x, z, l, w, h] of sheds) {
      const b = new THREE.Mesh(boxGeo, shedM);
      b.scale.set(l, h, w);
      b.position.set(x, 0, z);
      // pitched corrugated roof on visible steel trusses (the end bays are open: trusses show against the sky)
      const pitch = 0.42;
      for (const sd of [-1, 1]) {
        const sl = new THREE.Mesh(new THREE.PlaneGeometry(l + 2, (w / 2) / Math.cos(pitch)), roofCM);
        sl.rotation.set(-Math.PI / 2 + sd * pitch, 0, 0, "XYZ");
        sl.rotation.x = sd > 0 ? -Math.PI / 2 + pitch : -Math.PI / 2 - pitch;
        sl.position.set(x, h + (w / 4) * Math.tan(pitch), z + sd * (w / 4));
        g.add(sl);
      }
      for (let k = 0; k <= Math.floor(l / 8); k++) {
        const tx = x - l / 2 + k * 8;
        const tie = new THREE.Mesh(boxGeo, trussM);
        tie.scale.set(0.25, 0.25, w);
        tie.position.set(tx, h - 0.1, z);
        const king = new THREE.Mesh(boxGeo, trussM);
        king.scale.set(0.2, (w / 2) * Math.tan(pitch), 0.2);
        king.position.set(tx, h, z);
        g.add(tie, king);
      }
      g.add(b);
    }
    const tower = new THREE.Group();
    for (const [dx, dz] of [[-2, -2], [2, -2], [-2, 2], [2, 2]]) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.3, 14, 6), shedM);
      leg.position.set(dx, 7, dz);
      tower.add(leg);
    }
    const tank = new THREE.Mesh(new THREE.CylinderGeometry(4, 4, 5, 20), roofM);
    tank.position.y = 16.5;
    const cap = new THREE.Mesh(new THREE.ConeGeometry(4.3, 1.6, 20), roofM);
    cap.position.y = 19.8;
    tower.add(tank, cap);
    tower.position.set(40, 0, -W / 2 - 22);
    g.add(tower);
    const posts = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.12, 0.15, 1, 5).translate(0, 0.5, 0), shedM, 40);
    const arms = new THREE.InstancedMesh(boxGeo, roofM, 40);
    for (let i = 0; i < 40; i++) {
      const x = -YARD.length / 2 + (i / 40) * YARD.length + (r() - 0.5) * 20, z = -W / 2 + Math.floor(r() * YARD.tracks) * YARD.spacing + 0.1;
      place(posts, i, [x, 0, z], [1, 6.5, 1]);
      place(arms, i, [x + 0.6, 5.6, z], [1.3, 0.22, 0.18], 0);
    }
    finish(posts, arms);
    g.add(posts, arms);
    // embankment (raised line) along the south edge where the main line enters, with a low road on it
    const emb = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 4, 1).rotateZ(Math.PI / 2).rotateX(Math.PI / 4), new THREE.MeshStandardMaterial({ color: "#3A352C", roughness: 1 }));
    emb.scale.set(YARD.length + 400, 4.2, 9);
    emb.position.set(0, -1.2, W / 2 + 26);
    void emb; // (embankment removed: read as a pipe from above)
    return g;
  }, [seed]);
  // throw the wagons near the bursts (pure function of t: recomputed from the rest pose every frame)
  const wagons = (set.userData as { wagons: Wagon[] }).wagons;
  const touched = new Set<THREE.InstancedMesh>();
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), pv = new THREE.Vector3(), sv = new THREE.Vector3(), off = new THREE.Vector3();
  for (const w of wagons) {
    let best: Impact | null = null, bd = 1e9;
    for (const m of impacts) {
      if (t < m.t) continue;
      const d = Math.hypot(m.at[0] - w.x, m.at[2] - w.z);
      if (d < 16 && d < bd) { best = m; bd = d; }
    }
    const k = best ? (1 - bd / 16) * best.size : 0;
    const a = best ? t - best.t : 0;
    const v0 = 9 * k;
    const hop = best ? Math.max(0, v0 * Math.min(a, 2 * v0 / 9.81) - 4.9 * Math.min(a, 2 * v0 / 9.81) ** 2) : 0;
    const settle = Math.min(1, a / 0.6);
    const away = best ? Math.sign(w.z - best.at[2] || 1) : 0;
    const tilt = away * k * 0.55 * settle; // roll onto its side away from the burst, stays tilted
    const slew = best ? (w.x - best.at[0] > 0 ? 1 : -1) * k * 0.25 * settle : 0;
    const shove = away * k * 2.5 * settle;
    for (const [im, idx, lp, sc] of w.parts) {
      e.set(tilt, slew, 0);
      q.setFromEuler(e);
      off.set(...lp).applyQuaternion(q);
      pv.set(w.x + off.x, off.y + hop, w.z + off.z + shove);
      sv.set(...sc);
      im.setMatrixAt(idx, m4.compose(pv, q, sv));
      touched.add(im);
    }
  }
  touched.forEach((im) => (im.instanceMatrix.needsUpdate = true));
  return <primitive object={set} />;
};

// ---------------------------------------------------------------------------------------------------------------
// Airfield (Hòa Lạc-style, generic): runway along x, centre at origin

export const AIRFIELD = { length: 2400, width: 45 };

export const Airfield: React.FC<{ seed?: number }> = ({ seed = 5 }) => {
  const set = useMemo(() => {
    const r = rng(seed * 77 + 3);
    const g = new THREE.Group();
    const grass = fieldsFloor(8000, "#7E8272");
    g.add(grass);
    const strip = (len: number, w: number, x: number, z: number, ry = 0) => {
      const t = concreteTex().clone();
      t.needsUpdate = true;
      t.repeat.set(len / 25, w / 20);
      const m = new THREE.Mesh(new THREE.PlaneGeometry(len, w).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: t, roughness: 0.85, color: "#CFCABE" }));
      m.position.set(x, 0.02, z);
      m.rotation.y = ry;
      g.add(m);
    };
    strip(AIRFIELD.length, AIRFIELD.width, 0, 0);
    strip(AIRFIELD.length * 0.8, 18, 0, -170); // parallel taxiway
    for (const x of [-800, -300, 300, 800]) strip(150, 16, x, -85, Math.PI / 2); // link taxiways
    // revetments: U-shaped earth berms along the taxiway (aircraft shelters), empty
    const berm = new THREE.MeshStandardMaterial({ color: "#3C362B", roughness: 1 });
    const bermGeo = new THREE.CylinderGeometry(1, 1, 1, 4, 1).rotateZ(Math.PI / 2).rotateX(Math.PI / 4);
    for (let i = 0; i < 16; i++) {
      const x = -900 + i * 120 + (r() - 0.5) * 20, z = -240 - r() * 30;
      for (const [dx, dz, l, ry] of [[-14, 0, 30, Math.PI / 2], [14, 0, 30, Math.PI / 2], [0, -14, 30, 0]] as const) {
        const b = new THREE.Mesh(bermGeo, berm);
        b.scale.set(l, 3.4, 6);
        b.position.set(x + dx, -0.6, z + dz);
        b.rotation.y = ry;
        g.add(b);
      }
    }
    // hangars: arched (half-cylinder) shapes, and a low control building
    const hangM = new THREE.MeshStandardMaterial({ color: "#4A4842", roughness: 0.7, metalness: 0.3 });
    for (const [x, z] of [[-500, -420], [-380, -430], [600, -410]]) {
      const h = new THREE.Mesh(new THREE.CylinderGeometry(14, 14, 50, 20, 1, false, -Math.PI / 2, Math.PI).rotateZ(Math.PI / 2), hangM);
      h.position.set(x, 0, z);
      h.rotation.y = Math.PI / 2;
      g.add(h);
    }
    const ctl = new THREE.Mesh(boxGeo, hangM);
    ctl.scale.set(30, 8, 12);
    ctl.position.set(100, 0, -330);
    g.add(ctl);
    return g;
  }, [seed]);
  return <primitive object={set} />;
};

// ---------------------------------------------------------------------------------------------------------------
// Blender bomb plates (tools/blender/explosion_vfx.py, PLATES.bomb) for the tall dark earth-and-ballast plumes, composited
// over the Stage (place right AFTER <Stage>, like <Plate>). Night version: darkened, warm only near the ground, and the
// plate's first frames (a bright sphere that reads as a toy ball, error log #16) are skipped: the 3D flash covers them.

export const NightBombPlates: React.FC<{ impacts: Impact[]; cam: CamKeys; dur: number; skip?: number; scale?: number; near?: number; far?: number; dark?: number }> = ({
  impacts,
  cam,
  dur,
  skip = 9,
  scale = 1.7,
  near = 0.5,
  far = 80000,
  dark = 0.42,
}) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const plate = PLATES.bomb;
  const pose = camPose(cam, frame, dur, fps);
  const c = new THREE.PerspectiveCamera(pose.fov, width / height, near, far);
  c.position.copy(pose.pos);
  c.lookAt(pose.look);
  c.updateMatrixWorld();
  // far impacts drawn first (painter's order)
  const list = impacts
    .map((m) => ({ m, d: pose.pos.distanceTo(new THREE.Vector3(...m.at)) }))
    .sort((a, b) => b.d - a.d);
  return (
    <>
      {list.map(({ m, d }, k) => {
        const f0 = Math.round(m.t * fps);
        if (frame <= f0) return null;
        const vr = rng(m.seed * 7 + 3);
        const sk = skip + Math.floor(vr() * 6), flip = vr() < 0.5 ? -1 : 1, var1 = 0.75 + vr() * 0.6, rate = 0.85 + vr() * 0.3;
        const i = Math.floor(((frame - f0) / fps) * plate.fps * rate) + sk;
        if (i >= plate.frames) return null;
        const v = new THREE.Vector3(...m.at).project(c);
        if (v.z > 1) return null;
        const x = ((v.x + 1) / 2) * width, y = ((1 - v.y) / 2) * height;
        const pxPerMeter = height / 2 / Math.tan((pose.fov * Math.PI) / 360) / d;
        const kk = ((plate.worldHeightMeters * pxPerMeter) / plate.plumeHeightPx) * scale * m.size * var1;
        // fade in over 3 frames (the 3D fireball is on top at first), out over the last 15
        const fin = Math.min(1, (frame - f0) / 3), fout = Math.min(1, (plate.frames - i) / 15);
        const src = staticFile(`${plate.dir}/${plate.pattern.replace(/%0(\d)d/, (_, n) => String(plate.firstFrame + i).padStart(Number(n), "0"))}`);
        return (
          <Img
            key={k}
            src={src}
            style={{
              position: "absolute",
              left: x - plate.groundPx[0] * kk,
              top: y - plate.groundPx[1] * kk,
              width: plate.width * kk,
              height: plate.height * kk,
              opacity: fin * fout * 0.92,
              pointerEvents: "none",
              filter: `brightness(${dark}) sepia(0.35) saturate(0.7)`,
              transform: `scaleX(${flip})`,
            }}
          />
        );
      })}
    </>
  );
};

// ---------------------------------------------------------------------------------------------------------------
// Foreground near a low camera beside the yard: a siding on a low ballast embankment (rails + sleepers), a drainage
// ditch with standing water, scrub. `at` = camera ground position, the siding runs along x.

export const YardForeground: React.FC<{ at: [number, number]; seed?: number; ahead?: number; wagons?: boolean }> = ({ at, seed = 7, ahead = 30, wagons = false }) => {
  const g = useMemo(() => {
    const r = rng(seed * 17 + 1);
    const grp = new THREE.Group();
    const mt = mudTex().clone();
    mt.needsUpdate = true;
    mt.repeat.set(4, 2);
    // low ballast bank under the siding (0.6 m), its slope of loose stones
    const bankT = yardTex().clone();
    bankT.needsUpdate = true;
    bankT.repeat.set(1, 40);
    const bank = new THREE.Mesh(new THREE.BoxGeometry(400, 0.6, 4.2).translate(0, 0.3 - 0.35, 0), new THREE.MeshStandardMaterial({ map: bankT, color: "#B4AEA2", roughness: 1 }));
    bank.position.set(0, 0, -ahead);
    grp.add(bank);
    const railM = new THREE.MeshStandardMaterial({ color: "#8A8884", roughness: 0.3, metalness: 0.75 });
    for (const dz of [-0.72, 0.72]) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(400, 0.15, 0.07), railM);
      rail.position.set(0, 0.33, -ahead + dz);
      grp.add(rail);
    }
    const sl = new THREE.InstancedMesh(new THREE.BoxGeometry(0.24, 0.14, 2.4), new THREE.MeshStandardMaterial({ color: "#3A2E24", roughness: 1 }), 620);
    for (let i = 0; i < 620; i++) {
      M4.compose(PV.set(-200 + i * 0.65 + (r() - 0.5) * 0.05, 0.22, -ahead), Q.setFromEuler(EU.set(0, (r() - 0.5) * 0.06, 0)), SV.set(1, 1, 1));
      sl.setMatrixAt(i, M4);
    }
    sl.instanceMatrix.needsUpdate = true;
    grp.add(sl);
    // drainage ditch between the camera and the siding: a dark water strip with muddy banks
    const ditch = new THREE.Mesh(new THREE.PlaneGeometry(400, 1.6).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: "#1C2026", roughness: 0.08, metalness: 0.2 }));
    ditch.position.set(0, -0.32, -ahead + 4);
    grp.add(ditch);
    // rough ground patches and stones close to the lens
    // a post-and-wire fence along the yard boundary, a signal post, puddles that catch the flashes
    const postM = new THREE.MeshStandardMaterial({ color: "#2E2822", roughness: 1 });
    const wire: number[] = [];
    for (let i = 0; i < 70; i++) {
      const x = -175 + i * 5 + (r() - 0.5) * 0.6, z = -ahead - 9 + (r() - 0.5) * 0.4;
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 1.6, 5), postM);
      post.position.set(x, 0.5, z);
      post.rotation.z = (r() - 0.5) * 0.12;
      grp.add(post);
      if (i > 0) for (const y of [0.6, 1.0, 1.35]) wire.push(x - 5, y + (r() - 0.5) * 0.05, z, x, y, z);
    }
    const wg = new THREE.BufferGeometry();
    wg.setAttribute("position", new THREE.Float32BufferAttribute(wire, 3));
    grp.add(new THREE.LineSegments(wg, new THREE.LineBasicMaterial({ color: "#121110" })));
    const sig = new THREE.Group();
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.16, 7.5, 6).translate(0, 3.75, 0), postM);
    const arm = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.25, 0.12), postM);
    arm.position.set(0.7, 6.8, 0);
    arm.rotation.z = -0.5;
    const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.5, 0.3), postM);
    lamp.position.set(0, 6.0, 0.1);
    sig.add(mast, arm, lamp);
    sig.position.set(-30, 0, -ahead - 4);
    grp.add(sig);
    const puddleM = new THREE.MeshStandardMaterial({ color: "#0E1116", roughness: 0.06, metalness: 0.1 });
    for (let i = 0; i < 18; i++) {
      const pd = new THREE.Mesh(new THREE.CircleGeometry(1, 20).rotateX(-Math.PI / 2), puddleM);
      pd.scale.set(2 + r() * 7, 1, 1 + r() * 3);
      pd.position.set((r() - 0.5) * 180, -0.27, -6 - r() * (ahead + 30));
      grp.add(pd);
    }
    // a rake of goods wagons standing on the siding (planked sides, couplers), with gaps
    const wm = new THREE.MeshStandardMaterial({ map: plankTex(), color: "#A89888", roughness: 0.9 });
    const rm = new THREE.MeshStandardMaterial({ color: "#2E2A27", roughness: 0.85 });
    let x = -130;
    // (off by default: the 2D plume plates cannot be hidden behind near geometry)
    for (let i = 0; i < (wagons ? 9 : 0); i++) {
      if (r() < 0.25) x += 20 + r() * 25;
      const len = 12 + r() * 2;
      const body = new THREE.Mesh(boxGeo, wm);
      body.scale.set(len, 2.7, 2.8);
      body.position.set(x + len / 2, 1.25, -ahead);
      const roof = new THREE.Mesh(new THREE.CylinderGeometry(1.45, 1.45, len, 12, 1, false, 0, Math.PI).rotateZ(Math.PI / 2).rotateX(-Math.PI / 2), rm);
      roof.rotation.set(0, 0, 0);
      roof.position.set(x + len / 2, 3.95, -ahead);
      roof.scale.set(1, 0.22, 1);
      const under = new THREE.Mesh(boxGeo, new THREE.MeshStandardMaterial({ color: "#141312", roughness: 1 }));
      under.scale.set(len - 2, 0.9, 2.2);
      under.position.set(x + len / 2, 0.35, -ahead);
      grp.add(body, roof, under);
      x += len + 0.9;
    }
    grp.position.set(at[0], 0, at[1]);
    return grp;
  }, [at, seed, ahead, wagons]);
  const scrub = useMemo(() => {
    const r = rng(seed * 5 + 2);
    return Array.from({ length: 60 }, () => ({ x: at[0] + (r() - 0.5) * 220, y: -0.3, z: at[1] - 5 - r() * (ahead + 20), s: 0.9 + r() * 1.8, ry: r() * 6 }));
  }, [at, seed, ahead]);
  return (
    <>
      <primitive object={g} />
      <GlbInstances file="battle3d/models/bush.glb" points={scrub} tint="#4A5440" />
    </>
  );
};
