// Code-drawn textures and noise for the battle 3D sets. No downloaded images.
// rng/shade/canvas-texture cache adapted from the "animated-shorts" reference skill (src/engine/tex.ts).
import * as THREE from "three";

export const rng = (seed: number) => {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};

// ---------- value noise ----------
const hash2 = (i: number, j: number, seed: number) => {
  let h = Math.imul(seed + 0x9e3779b9, 0x2c1b3c6d) ^ Math.imul(i, 0x27d4eb2d);
  h = Math.imul(h ^ (h >>> 15), 0x85ebca6b);
  h ^= Math.imul(j, 0x165667b1);
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
};
export const vnoise = (x: number, z: number, seed = 0) => {
  const i = Math.floor(x), j = Math.floor(z);
  const fx = x - i, fz = z - j;
  const u = fx * fx * (3 - 2 * fx), v = fz * fz * (3 - 2 * fz);
  const a = hash2(i, j, seed), b = hash2(i + 1, j, seed), c = hash2(i, j + 1, seed), d = hash2(i + 1, j + 1, seed);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
};
export const fbm = (x: number, z: number, seed = 0, oct = 4) => {
  let s = 0, amp = 0.5, f = 1, norm = 0;
  for (let o = 0; o < oct; o++) {
    s += vnoise(x * f, z * f, seed + o * 17) * amp;
    norm += amp;
    amp *= 0.5;
    f *= 2.03;
  }
  return s / norm;
};
export const smooth = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

export const shade = (h: string, k: number) => {
  const c = new THREE.Color(h);
  const hsl = { h: 0, s: 0, l: 0 };
  c.getHSL(hsl);
  c.setHSL(hsl.h, hsl.s, Math.max(0, Math.min(1, hsl.l * k)));
  return c;
};

// ---------- canvas textures ----------
const cache = new Map<string, THREE.Texture>();
const make = (key: string, w: number, h: number, draw: (g: CanvasRenderingContext2D, r: () => number) => void, repeat: [number, number] = [1, 1], srgb = true) => {
  const k = key + repeat.join("x");
  const hit = cache.get(k);
  if (hit) return hit;
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const g = c.getContext("2d")!;
  let seed = 0;
  for (const ch of key) seed = (seed * 31 + ch.charCodeAt(0)) >>> 0;
  draw(g, rng(seed));
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(repeat[0], repeat[1]);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  cache.set(k, t);
  return t;
};

/** Painted sky dome: slate at the top, cream haze at the horizon, a few soft bands of cloud. */
export const skyTex = (top = "#7F96A8", mid = "#C9C8BD", horizon = "#E9E1CF") =>
  make("sky" + top + mid + horizon, 2048, 1024, (g, r) => {
    const grd = g.createLinearGradient(0, 0, 0, 1024);
    grd.addColorStop(0, top);
    grd.addColorStop(0.38, mid);
    grd.addColorStop(0.5, horizon);
    grd.addColorStop(1, horizon);
    g.fillStyle = grd;
    g.fillRect(0, 0, 2048, 1024);
    for (let c = 0; c < 26; c++) {
      const cx = r() * 2048, cy = 330 + r() * 150, sc = 0.6 + r() * 1.4;
      for (let i = 0; i < 8; i++) {
        g.fillStyle = "#F4EEE0";
        g.globalAlpha = 0.18 + r() * 0.25;
        g.beginPath();
        g.ellipse(cx + (r() - 0.5) * 260 * sc, cy + (r() - 0.5) * 20 * sc, (60 + r() * 120) * sc, (8 + r() * 14) * sc, 0, 0, Math.PI * 2);
        g.fill();
      }
    }
    g.globalAlpha = 1;
  });

/** Soft mist blobs (alpha) for drifting mist layers. */
export const mistTex = () =>
  make("mist", 1024, 1024, (g, r) => {
    g.clearRect(0, 0, 1024, 1024);
    for (let i = 0; i < 70; i++) {
      const cx = r() * 1024, cy = r() * 1024, rr = 80 + r() * 220;
      const sg = g.createRadialGradient(cx, cy, 0, cx, cy, rr);
      sg.addColorStop(0, `rgba(255,255,255,${0.25 + r() * 0.3})`);
      sg.addColorStop(1, "rgba(255,255,255,0)");
      g.fillStyle = sg;
      g.beginPath();
      g.ellipse(cx, cy, rr * 1.6, rr * 0.6, 0, 0, Math.PI * 2);
      g.fill();
    }
  });

/** Pierced steel planking (the airstrip surface): rows of holes, rust and dust. */
export const pspTex = (rep: [number, number]) =>
  make("psp", 512, 512, (g, r) => {
    g.fillStyle = "#77736A";
    g.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 600; i++) {
      g.fillStyle = r() < 0.5 ? `rgba(120,80,50,${0.12 * r()})` : `rgba(210,200,180,${0.1 * r()})`;
      g.fillRect(r() * 512, r() * 512, 10 + r() * 50, 4 + r() * 10);
    }
    for (let y = 0; y < 8; y++) {
      g.fillStyle = "rgba(30,27,24,0.55)";
      g.fillRect(0, y * 64, 512, 3);
      for (let x = 0; x < 8; x++) {
        g.fillStyle = "rgba(30,27,24,0.7)";
        g.beginPath();
        g.ellipse(x * 64 + 32 + (y % 2) * 16, y * 64 + 32, 18, 9, 0, 0, Math.PI * 2);
        g.fill();
      }
    }
  }, rep);

/** Churned earth with tracks, for the cleared ground of the base. */
export const earthTex = (base = "#9C8460", rep: [number, number] = [8, 8]) =>
  make("earth" + base, 1024, 1024, (g, r) => {
    g.fillStyle = base;
    g.fillRect(0, 0, 1024, 1024);
    for (let i = 0; i < 1800; i++) {
      const c = shade(base, 0.8 + r() * 0.35);
      g.fillStyle = "#" + c.getHexString();
      g.globalAlpha = 0.35;
      g.beginPath();
      g.ellipse(r() * 1024, r() * 1024, 6 + r() * 30, 3 + r() * 10, r() * Math.PI, 0, Math.PI * 2);
      g.fill();
    }
    g.globalAlpha = 1;
    for (let i = 0; i < 40; i++) {
      g.strokeStyle = "rgba(40,30,20,0.12)";
      g.lineWidth = 4 + r() * 6;
      g.beginPath();
      const x = r() * 1024;
      g.moveTo(x, 0);
      g.bezierCurveTo(x + (r() - 0.5) * 200, 340, x + (r() - 0.5) * 200, 680, x + (r() - 0.5) * 100, 1024);
      g.stroke();
    }
  }, rep);

/** French TAP 47 "lizard" camouflage, drawn in code: horizontal brush strokes of brown and green on light khaki. */
export const lizardTex = () =>
  make("lizard", 512, 512, (g, r) => {
    g.fillStyle = "#86865E";
    g.fillRect(0, 0, 512, 512);
    const stroke = (c: string, n: number, w0: number, w1: number) => {
      g.fillStyle = c;
      for (let i = 0; i < n; i++) {
        const x = r() * 512, y = r() * 512, w = w0 + r() * (w1 - w0), h = 5 + r() * 9;
        g.save();
        g.translate(x, y);
        g.rotate((r() - 0.5) * 0.25);
        g.beginPath();
        g.moveTo(-w / 2, 0);
        g.quadraticCurveTo(-w / 4, -h, 0, -h * 0.4);
        g.quadraticCurveTo(w / 3, -h * 0.9, w / 2, 0);
        g.quadraticCurveTo(0, h * 0.6, -w / 2, 0);
        g.fill();
        g.restore();
      }
    };
    stroke("#4C5833", 140, 40, 110);
    stroke("#5E3F26", 120, 35, 100);
  }, [1, 1]);
