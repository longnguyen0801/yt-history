// b03 Part 2 · GENERIC 1950s conference room (atmosphere only, NOT the real Palais des Nations room; no people, no flags, no
// emblems, no clocks, no microphones; nameplates blank). A tall panelled hall: five tall windows on one long wall (z = z0),
// oak wainscot + painted plaster panels, coffered ceiling, herringbone parquet with a large muted carpet, a U-shaped table
// under a floor-length green baize cloth, 40 chairs (instanced), blank nameplate blocks, blotters, paper stacks, folders,
// pencils, carafes and glasses; a dark-wood secretariat desk inside the U with a desk lamp (the only light at night).
// Light presets: afternoon (warm raking sun through the windows, volumetric shafts that creep), evening (flat, NO sun),
// morning (cool window light, weak sun), dawn (cool, no sun), night (desk lamp pool + faint window light).
// Everything is drawn in code (canvas textures). Canvas/instance colour rules (SKILL A26 / instanced lesson): detail maps
// neutral (white base) when the material carries the hue; instanced colours on WHITE materials.
import React, { useMemo } from "react";
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { rng, fbm } from "../../../../components/battle3d/tex";
import { V3, Look, LAYER_FX } from "../../../../components/battle3d/Stage";
import { useStaticJson } from "../../../../components/battle3d/map/mapKit";
import { Delegates, DelegateOpts, DSeat } from "./delegates";

// ---------------------------------------------------------------- canvas textures
const cache = new Map<string, THREE.Texture>();
const ctex = (key: string, w: number, h: number, draw: (g: CanvasRenderingContext2D, r: () => number) => void, rep: [number, number] = [1, 1], srgb = true, off: [number, number] = [0, 0]) => {
  const k = key + "@" + rep.join("x") + "@" + off.join("x");
  const hit = cache.get(k);
  if (hit) return hit;
  const base = cache.get(key + "@base");
  let t: THREE.Texture;
  if (base) t = base.clone();
  else {
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    const g = c.getContext("2d")!;
    let seed = 0;
    for (const ch of key) seed = (seed * 31 + ch.charCodeAt(0)) >>> 0;
    draw(g, rng(seed));
    t = new THREE.CanvasTexture(c);
    cache.set(key + "@base", t);
  }
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(rep[0], rep[1]);
  t.offset.set(off[0], off[1]);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  t.needsUpdate = true;
  cache.set(k, t);
  return t;
};
/** low-frequency mottling + speckle over a filled canvas */
const mottle = (g: CanvasRenderingContext2D, w: number, h: number, r: () => number, k = 0.06, n = 4000, seed = 1, scale = 90) => {
  const img = g.getImageData(0, 0, w, h);
  const d = img.data;
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const m = (fbm(x / scale, y / scale, seed, 4) - 0.5) * k * 2.2;
      const i = (y * w + x) * 4;
      for (let c = 0; c < 3; c++) d[i + c] = Math.max(0, Math.min(255, d[i + c] * (1 + m)));
    }
  g.putImageData(img, 0, 0);
  for (let i = 0; i < n; i++) {
    g.fillStyle = `rgba(${r() < 0.5 ? "0,0,0" : "255,255,255"},${0.02 + r() * 0.04})`;
    g.fillRect(r() * w, r() * h, 1 + r() * 2, 1 + r() * 2);
  }
};

/** herringbone oak parquet, 1 tile = 1.2 m */
const parquetTex = (rep: [number, number]) =>
  ctex("gr-parquet", 1024, 1024, (g, r) => {
    g.fillStyle = "#6E4A2C";
    g.fillRect(0, 0, 1024, 1024);
    const L = 256, W = 64;
    for (let row = -4; row < 20; row++)
      for (let col = -2; col < 10; col++)
        for (const dir of [0, 1]) {
          const x0 = col * 2 * W + (dir ? W : 0), y0 = row * W * 2 - col * 2 * W + (dir ? W : 0);
          g.save();
          g.translate(x0, y0 + 512);
          g.rotate(dir ? Math.PI / 4 : -Math.PI / 4);
          const tone = 0.8 + r() * 0.32;
          g.fillStyle = `rgb(${(104 * tone) | 0},${(76 * tone) | 0},${(52 * tone) | 0})`;
          g.fillRect(0, 0, L, W - 3);
          for (let s = 0; s < 14; s++) {
            g.strokeStyle = `rgba(40,24,12,${0.08 + r() * 0.12})`;
            g.lineWidth = 0.8 + r();
            g.beginPath();
            const yy = r() * (W - 3);
            g.moveTo(0, yy);
            g.bezierCurveTo(L * 0.3, yy + (r() - 0.5) * 6, L * 0.7, yy + (r() - 0.5) * 6, L, yy + (r() - 0.5) * 4);
            g.stroke();
          }
          g.fillStyle = "rgba(25,15,8,0.55)";
          g.fillRect(0, W - 3, L, 3);
          g.fillRect(L - 2, 0, 2, W);
          g.restore();
        }
    mottle(g, 1024, 1024, r, 0.05, 3000, 4);
  }, rep);

/** wall bay, 3.2 m wide x 6.0 m high (160 px/m), canvas bottom = floor. Oak wainscot to 2.4 m (two raised panels), dado cap,
 *  painted plaster above with one tall moulded panel centred on the bay (the bays are centred on the piers between windows),
 *  frieze under the cornice. Colours are in the map (two materials in one), material colour stays white. */
const PXM = 160;
const wallTex = (paint: string, rep: [number, number], off: [number, number]) =>
  ctex("gr-wall-" + paint, 512, 960, (g, r) => {
    const W = 512, H = 960;
    const Y = (m: number) => H - m * PXM; // metres from the floor -> canvas y
    // plaster
    g.fillStyle = paint;
    g.fillRect(0, 0, W, H);
    mottle(g, W, H, r, 0.03, 1500, 21, 120);
    // tall moulded panel (1.0 m wide, 2.75 .. 5.3 m)
    const panel = (x: number, y: number, w: number, h: number, light: string, dark: string) => {
      for (const [ins, a] of [[0, 1], [7, 0.55]] as [number, number][]) {
        g.lineWidth = 4;
        g.strokeStyle = light.replace("A", String(0.55 * a));
        g.beginPath();
        g.moveTo(x + ins, y + h - ins);
        g.lineTo(x + ins, y + ins);
        g.lineTo(x + w - ins, y + ins);
        g.stroke();
        g.strokeStyle = dark.replace("A", String(0.42 * a));
        g.beginPath();
        g.moveTo(x + w - ins, y + ins);
        g.lineTo(x + w - ins, y + h - ins);
        g.lineTo(x + ins, y + h - ins);
        g.stroke();
      }
    };
    panel(W / 2 - 0.5 * PXM, Y(5.3), 1.0 * PXM, (5.3 - 2.75) * PXM, "rgba(255,252,242,A)", "rgba(60,54,44,A)");
    // frieze band + shadow under cornice
    g.fillStyle = "rgba(255,250,238,0.35)";
    g.fillRect(0, Y(6.0), W, 0.32 * PXM);
    g.fillStyle = "rgba(50,44,36,0.35)";
    g.fillRect(0, Y(5.68), W, 3);
    // oak wainscot 0 .. 2.4 m
    const oakY0 = Y(2.4);
    g.fillStyle = "#6B4A2E";
    g.fillRect(0, oakY0, W, 2.4 * PXM);
    for (let i = 0; i < 220; i++) {
      g.strokeStyle = `rgba(40,24,12,${0.05 + r() * 0.12})`;
      g.lineWidth = 0.8 + r() * 1.8;
      const x = r() * W;
      g.beginPath();
      g.moveTo(x, oakY0);
      for (let y = oakY0; y <= H; y += 24) g.lineTo(x + Math.sin(y / 60 + i) * 3 + (r() - 0.5) * 1.5, y);
      g.stroke();
    }
    // two raised oak panels per bay, 0.3 .. 2.2 m
    for (const cx of [W * 0.25, W * 0.75]) {
      const pw = 1.25 * PXM, ph = 1.75 * PXM, px = cx - pw / 2, py = Y(2.15);
      const grd = g.createLinearGradient(px, py, px + pw, py + ph);
      grd.addColorStop(0, "rgba(255,230,190,0.10)");
      grd.addColorStop(1, "rgba(0,0,0,0.12)");
      g.fillStyle = grd;
      g.fillRect(px, py, pw, ph);
      panel(px, py, pw, ph, "rgba(255,226,180,A)", "rgba(20,10,4,A)");
      panel(px + 14, py + 14, pw - 28, ph - 28, "rgba(20,10,4,A)", "rgba(255,226,180,A)");
    }
    // stiles between panels
    g.fillStyle = "rgba(20,10,4,0.25)";
    g.fillRect(W / 2 - 1, oakY0, 2, 2.4 * PXM);
    g.fillRect(0, oakY0, 2, 2.4 * PXM);
    // dado cap 2.4 m
    g.fillStyle = "#4E331E";
    g.fillRect(0, Y(2.47), W, 0.07 * PXM);
    g.fillStyle = "rgba(255,226,180,0.3)";
    g.fillRect(0, Y(2.47), W, 2);
    // skirting
    g.fillStyle = "#3E2818";
    g.fillRect(0, Y(0.2), W, 0.2 * PXM);
    g.fillStyle = "rgba(255,226,180,0.25)";
    g.fillRect(0, Y(0.2), W, 2);
    mottle(g, W, H, r, 0.025, 800, 23, 60);
  }, rep, true, off);

/** woven cloth detail, NEUTRAL (the material colour carries the hue, A26) */
const weaveTex = (key: string, rep: [number, number], fine = 2) =>
  ctex("gr-weave-" + key + fine, 256, 256, (g, r) => {
    g.fillStyle = "#FFFFFF";
    g.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 256; i += fine) {
      g.fillStyle = `rgba(0,0,0,${0.035 + r() * 0.035})`;
      g.fillRect(0, i, 256, 1);
      g.fillStyle = `rgba(0,0,0,${0.02 + r() * 0.02})`;
      g.fillRect(i, 0, 1, 256);
    }
    mottle(g, 256, 256, r, 0.05, 1500, 9, 40);
  }, rep);

/** carpet: muted slate-olive field, a plain darker border and a thin cream inner rule; one image over the whole carpet,
 *  with a fine weave detail map repeated separately (no visible tile) */
const carpetTex = (w: number, d: number) =>
  ctex("gr-carpet", 2048, Math.round((2048 * d) / w), (g, r) => {
    const W = 2048, H = Math.round((2048 * d) / w), px = W / w;
    g.fillStyle = "#59604F";
    g.fillRect(0, 0, W, H);
    const b = 0.45 * px;
    g.fillStyle = "#3F463B";
    g.fillRect(0, 0, W, b);
    g.fillRect(0, H - b, W, b);
    g.fillRect(0, 0, b, H);
    g.fillRect(W - b, 0, b, H);
    g.strokeStyle = "rgba(214,204,176,0.55)";
    g.lineWidth = 0.035 * px;
    g.strokeRect(b + 0.12 * px, b + 0.12 * px, W - 2 * b - 0.24 * px, H - 2 * b - 0.24 * px);
    g.strokeStyle = "rgba(214,204,176,0.3)";
    g.lineWidth = 0.02 * px;
    g.strokeRect(0.12 * px, 0.12 * px, W - 0.24 * px, H - 0.24 * px);
    mottle(g, W, H, r, 0.07, 9000, 31, 160);
    // traffic wear: lighter, softer lanes around the table outline (soft radial blobs)
    for (let i = 0; i < 40; i++) {
      const x = r() * W, y = r() < 0.5 ? r() * H * 0.2 : H - r() * H * 0.2;
      const gr = g.createRadialGradient(x, y, 0, x, y, 0.8 * px);
      gr.addColorStop(0, "rgba(255,250,235,0.05)");
      gr.addColorStop(1, "rgba(255,250,235,0)");
      g.fillStyle = gr;
      g.fillRect(x - px, y - px, 2 * px, 2 * px);
    }
  });

/** ceiling plaster between beams, neutral with a soft panel moulding; 1 tile = one coffer */
const cofferTex = () =>
  ctex("gr-coffer", 512, 512, (g, r) => {
    g.fillStyle = "#FFFFFF";
    g.fillRect(0, 0, 512, 512);
    for (const [ins, a] of [[40, 1], [58, 0.6]] as [number, number][]) {
      g.lineWidth = 5;
      g.strokeStyle = `rgba(255,255,255,${0.6 * a})`;
      g.strokeRect(ins, ins, 512 - 2 * ins, 512 - 2 * ins);
      g.lineWidth = 3;
      g.strokeStyle = `rgba(70,62,52,${0.28 * a})`;
      g.strokeRect(ins + 5, ins + 5, 512 - 2 * ins - 10, 512 - 2 * ins - 10);
    }
    const rad = g.createRadialGradient(256, 256, 80, 256, 256, 360);
    rad.addColorStop(0, "rgba(0,0,0,0)");
    rad.addColorStop(1, "rgba(40,34,28,0.18)");
    g.fillStyle = rad;
    g.fillRect(0, 0, 512, 512);
    mottle(g, 512, 512, r, 0.03, 1200, 41);
  });

/** typed pages: grey type lines, unreadable at any distance (no real text) */
const pageTex = (key: string) =>
  ctex("gr-page" + key, 512, 700, (g, r) => {
    g.fillStyle = "#EFEADC";
    g.fillRect(0, 0, 512, 700);
    g.fillStyle = "rgba(40,38,36,0.5)";
    g.fillRect(150, 40, 210, 8);
    let y = 90;
    while (y < 650) {
      if (r() < 0.12) {
        y += 16;
        continue;
      }
      let x = 48 + (r() < 0.15 ? 30 : 0);
      const end = 470 - r() * (r() < 0.2 ? 200 : 20);
      while (x < end) {
        const w = 6 + r() * 28;
        g.fillStyle = `rgba(35,33,32,${0.3 + r() * 0.25})`;
        g.fillRect(x, y, Math.min(w, end - x), 5);
        x += w + 5;
      }
      y += 13;
    }
    mottle(g, 512, 700, r, 0.03, 600, 12);
  });
/** blank writing pad (faint ruled lines only) */
const padTex = () =>
  ctex("gr-pad", 256, 360, (g, r) => {
    g.fillStyle = "#F1EDE2";
    g.fillRect(0, 0, 256, 360);
    g.fillStyle = "rgba(90,110,130,0.18)";
    for (let y = 50; y < 350; y += 14) g.fillRect(14, y, 228, 1);
    mottle(g, 256, 360, r, 0.025, 300, 13);
  });

export type Sky = "afternoon" | "evening" | "morning" | "dawn" | "night";
/** what the tall windows look onto: sky over a park (generic), painted per light preset; never a sun disc */
const outsideTex = (kind: Sky) =>
  ctex("gr-out-" + kind, 2048, 1024, (g, r) => {
    const P: Record<Sky, { top: string; hor: string; trees: string; far: string; lawn: string }> = {
      afternoon: { top: "#B9C6CF", hor: "#F4E8D0", trees: "#5E6650", far: "rgba(140,146,138,0.55)", lawn: "#9AA07A" },
      morning: { top: "#AFC0CC", hor: "#E9EEEE", trees: "#4F5A50", far: "rgba(130,140,140,0.55)", lawn: "#87937A" },
      evening: { top: "#7D8894", hor: "#B7BAB7", trees: "#3B423C", far: "rgba(95,102,104,0.6)", lawn: "#5C6354" },
      dawn: { top: "#8D9AA8", hor: "#CBD0D2", trees: "#3E4842", far: "rgba(110,118,122,0.6)", lawn: "#66705F" },
      night: { top: "#0F1622", hor: "#26303C", trees: "#0B0F12", far: "rgba(30,38,46,0.7)", lawn: "#12171A" },
    };
    const p = P[kind];
    const sky = g.createLinearGradient(0, 0, 0, 720);
    sky.addColorStop(0, p.top);
    sky.addColorStop(1, p.hor);
    g.fillStyle = sky;
    g.fillRect(0, 0, 2048, 1024);
    // soft clouds
    for (let i = 0; i < 26; i++) {
      const x = r() * 2048, y = 80 + r() * 420, rx = 120 + r() * 260;
      const gr = g.createRadialGradient(x, y, 0, x, y, rx);
      gr.addColorStop(0, kind === "night" ? "rgba(60,70,84,0.25)" : "rgba(255,255,255,0.22)");
      gr.addColorStop(1, "rgba(255,255,255,0)");
      g.fillStyle = gr;
      g.fillRect(x - rx, y - rx, 2 * rx, 2 * rx);
    }
    // far tree line
    g.fillStyle = p.far;
    for (let x = 0; x < 2048; x += 4) g.fillRect(x, 640 - fbm(x / 70, 1, 3, 4) * 140, 4, 400);
    // near park trees: canopies from soft blobs
    for (let i = 0; i < 9; i++) {
      const cx = 100 + i * 230 + r() * 80, base = 820, hh = 260 + r() * 160;
      g.fillStyle = p.trees;
      g.fillRect(cx - 6, base - hh * 0.4, 12, hh * 0.45);
      for (let k = 0; k < 70; k++) {
        const a = r() * Math.PI * 2, rr = Math.sqrt(r()) * 110;
        const x = cx + Math.cos(a) * rr, y = base - hh * 0.62 + Math.sin(a) * rr * 0.9;
        g.globalAlpha = 0.35 + r() * 0.4;
        g.beginPath();
        g.arc(x, y, 18 + r() * 30, 0, Math.PI * 2);
        g.fill();
      }
      g.globalAlpha = 1;
    }
    g.fillStyle = p.lawn;
    g.fillRect(0, 820, 2048, 204);
    mottle(g, 2048, 1024, r, 0.04, 3000, 17, 70);
  });

// ---------------------------------------------------------------- layout
export const ROOM = { x0: -9, x1: 7.5, z0: -6, z1: 6, h: 6 };
const WALL_T = 0.45;
export const WINDOWS = [-7.15, -3.95, -0.75, 2.45, 5.65];
export const WIN = { w: 1.8, y0: 0.85, y1: 5.0 };
/** U table, open toward +x. TOPY = cloth top surface. */
export const TABLE = { bx0: -6.3, bx1: -5.4, ax1: 4.6, zo: 2.85, zi: 1.95, h: 0.76 };
export const TOPY = TABLE.h + 0.006;
/** secretariat desk inside the U (dark wood), with the lamp */
export const DESK = { x: 2.3, z: 0.0, w: 1.5, d: 0.8, h: 0.75 };
export const LAMP = { x: DESK.x + 0.5, z: DESK.z - 0.18 };

export type Seat = { x: number; z: number; rotY: number; kind: "arm" | "base" | "back"; i: number };
/** 40 chairs: 12 on the outside of each arm, 6 at the base, 5 + 5 in the advisers' rows behind the arms */
export const SEATS: Seat[] = (() => {
  const s: Seat[] = [];
  let i = 0;
  for (const side of [-1, 1])
    for (let k = 0; k < 12; k++) s.push({ x: -4.95 + k * 0.8, z: side * (TABLE.zo + 0.36), rotY: side === 1 ? 0 : Math.PI, kind: "arm", i: i++ });
  for (let k = 0; k < 6; k++) s.push({ x: TABLE.bx0 - 0.36, z: -2.0 + k * 0.8, rotY: -Math.PI / 2, kind: "base", i: i++ });
  for (const side of [-1, 1])
    for (let k = 0; k < 5; k++) s.push({ x: -3.6 + k * 1.6, z: side * 4.35, rotY: side === 1 ? 0 : Math.PI, kind: "back", i: i++ });
  return s;
})();
/** facing direction (toward the table) and right-hand direction of a seat */
export const seatFrame = (rotY: number) => ({ f: [-Math.sin(rotY), -Math.cos(rotY)] as [number, number], r: [-Math.cos(rotY), Math.sin(rotY)] as [number, number] });
/** world point of a place-setting coordinate: u to the sitter's right, v into the table from its edge */
export const seatPoint = (s: Seat, u: number, v: number, y = TOPY): V3 => {
  const { f, r } = seatFrame(s.rotY);
  const ex = s.x + f[0] * 0.36, ez = s.z + f[1] * 0.36;
  return [ex + r[0] * u + f[0] * v, y, ez + r[1] * u + f[1] * v];
};

/** two secretaries' side desks against the far wall (z1), chair behind each facing the room */
export const SIDE_DESKS = [{ x: -6.9, z: 4.95 }, { x: 5.3, z: 4.95 }];
const SIDE_SEATS: DSeat[] = SIDE_DESKS.map((d, k) => ({ i: 100 + k, x: d.x, z: d.z + 0.3 + 0.36, rotY: 0, table: true }));
/** every chair a delegate may take (table seats, advisers' rows, side desks) */
export const DELEGATE_SEATS: DSeat[] = [...SEATS.map((s) => ({ i: s.i, x: s.x, z: s.z, rotY: s.rotY, table: s.kind !== "back" })), ...SIDE_SEATS];
/** delegates' anchors: u = metres to the SITTER'S right (seatPoint's `u` runs to his left; the props were laid out with it:
 *  pad and paper stack lie on the sitter's right, pencil and glass on his left) */
export const seatPointD = (s: DSeat, u: number, v: number, y = TOPY): V3 => seatPoint({ x: s.x, z: s.z, rotY: s.rotY, kind: "arm", i: s.i }, -u, v, y);
export const LISTEN_AT: V3 = [-6.6, 1.25, 0];

// ---------------------------------------------------------------- materials
const mat = (o: THREE.MeshStandardMaterialParameters) => new THREE.MeshStandardMaterial({ roughness: 0.7, metalness: 0, ...o });
const woodGrain = (key: string, rep: [number, number] = [1, 1]) =>
  ctex("gr-grain-" + key, 512, 512, (g, r) => {
    g.fillStyle = "#FFFFFF";
    g.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 160; i++) {
      g.strokeStyle = `rgba(70,45,25,${0.05 + r() * 0.12})`;
      g.lineWidth = 1 + r() * 2.5;
      g.beginPath();
      const y = r() * 512;
      g.moveTo(0, y);
      for (let x = 0; x <= 512; x += 32) g.lineTo(x, y + Math.sin(x / 70 + i) * 5 + (r() - 0.5) * 2);
      g.stroke();
    }
  }, rep);
const woodMat = (color: string, rough = 0.42, rep: [number, number] = [1, 1]) => mat({ color, roughness: rough, map: woodGrain(color, rep) });

// ---------------------------------------------------------------- geometry helpers
const nonIdx = (g: THREE.BufferGeometry) => (g.index ? g.toNonIndexed() : g);
const placed = (g: THREE.BufferGeometry, p: V3, rot: V3 = [0, 0, 0]) => {
  const m = new THREE.Matrix4().compose(new THREE.Vector3(...p), new THREE.Quaternion().setFromEuler(new THREE.Euler(...rot)), new THREE.Vector3(1, 1, 1));
  const out = nonIdx(g.clone());
  out.applyMatrix4(m);
  return out;
};
/** a box with rounded vertical edges and bevelled top/bottom (upholstery) */
const softBox = (w: number, h: number, d: number, r: number) => {
  const s = new THREE.Shape();
  const x0 = -w / 2 + r, x1 = w / 2 - r, z0 = -d / 2 + r, z1 = d / 2 - r;
  s.moveTo(x0, -d / 2);
  s.lineTo(x1, -d / 2);
  s.quadraticCurveTo(w / 2, -d / 2, w / 2, z0);
  s.lineTo(w / 2, z1);
  s.quadraticCurveTo(w / 2, d / 2, x1, d / 2);
  s.lineTo(x0, d / 2);
  s.quadraticCurveTo(-w / 2, d / 2, -w / 2, z1);
  s.lineTo(-w / 2, z0);
  s.quadraticCurveTo(-w / 2, -d / 2, x0, -d / 2);
  const bev = Math.min(r * 0.8, h * 0.45);
  const g = new THREE.ExtrudeGeometry(s, { depth: Math.max(0.001, h - 2 * bev), bevelEnabled: true, bevelThickness: bev, bevelSize: bev * 0.9, bevelSegments: 3, curveSegments: 5 });
  // extruded along +z: turn so the extrusion is vertical (y), centred
  g.translate(0, 0, -(h - 2 * bev) / 2);
  g.rotateX(-Math.PI / 2);
  g.computeVertexNormals();
  return g;
};
const lathe = (pts: [number, number][], seg = 28) => new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), seg);

/** 1950s conference armchair (local: sitter faces -z, back at +z). Two merged geometries: wood frame, upholstery. */
const chairGeos = () => {
  const wood: THREE.BufferGeometry[] = [];
  const up: THREE.BufferGeometry[] = [];
  const leg = new THREE.BoxGeometry(0.042, 0.44, 0.042);
  for (const [x, z] of [[-0.23, -0.22], [0.23, -0.22]] as [number, number][]) wood.push(placed(leg, [x, 0.22, z], [0.03 * Math.sign(z), 0, 0]));
  // rear legs run up into the back posts, raked
  const post = new THREE.BoxGeometry(0.044, 0.98, 0.046);
  for (const x of [-0.23, 0.23]) wood.push(placed(post, [x, 0.48, 0.24], [-0.1, 0, 0]));
  // seat rails
  wood.push(placed(new THREE.BoxGeometry(0.5, 0.07, 0.04), [0, 0.42, -0.22]));
  wood.push(placed(new THREE.BoxGeometry(0.5, 0.07, 0.04), [0, 0.42, 0.22]));
  for (const x of [-0.23, 0.23]) wood.push(placed(new THREE.BoxGeometry(0.04, 0.07, 0.46), [x, 0.42, 0]));
  // stretchers
  for (const x of [-0.23, 0.23]) wood.push(placed(new THREE.BoxGeometry(0.022, 0.022, 0.44), [x, 0.12, 0.01]));
  // arms: front support + armrest
  const sup = new THREE.CylinderGeometry(0.016, 0.019, 0.24, 10);
  for (const x of [-0.25, 0.25]) {
    wood.push(placed(sup, [x, 0.56, -0.17]));
    wood.push(placed(softBox(0.058, 0.03, 0.46, 0.02), [x, 0.685, 0.03], [-0.05, 0, 0]));
  }
  // top rail of the back
  wood.push(placed(softBox(0.5, 0.05, 0.045, 0.018), [0, 0.95, 0.335], [-0.1, 0, 0]));
  // upholstery: seat cushion with a rounded front, back pad
  up.push(placed(softBox(0.47, 0.085, 0.46, 0.05), [0, 0.49, -0.005]));
  up.push(placed(softBox(0.42, 0.4, 0.06, 0.035), [0, 0.7, 0.3], [-0.1, 0, 0]));
  const fix = (gs: THREE.BufferGeometry[]) => {
    const clean = gs.map((g) => {
      const n = nonIdx(g);
      for (const k of Object.keys(n.attributes)) if (!["position", "normal", "uv"].includes(k)) n.deleteAttribute(k);
      return n;
    });
    const m = mergeGeometries(clean, false)!;
    m.computeBoundingSphere();
    return m;
  };
  return { wood: fix(wood), up: fix(up) };
};

// ---------------------------------------------------------------- instanced helper
type InstItem = { p: V3; rotY?: number; rot?: V3; s?: V3; color?: string };
const Inst: React.FC<{ geo: THREE.BufferGeometry; material: THREE.Material; items: InstItem[]; cast?: boolean; receive?: boolean; order?: number }> = ({ geo, material, items, cast = true, receive = true, order }) => {
  const mesh = useMemo(() => {
    const m = new THREE.InstancedMesh(geo, material, Math.max(1, items.length));
    const o = new THREE.Object3D();
    items.forEach((it, i) => {
      o.position.set(...it.p);
      if (it.rot) o.rotation.set(...it.rot);
      else o.rotation.set(0, it.rotY ?? 0, 0);
      o.scale.set(...(it.s ?? [1, 1, 1]));
      o.updateMatrix();
      m.setMatrixAt(i, o.matrix);
      if (it.color) m.setColorAt(i, new THREE.Color(it.color));
    });
    m.count = items.length;
    m.instanceMatrix.needsUpdate = true;
    if (m.instanceColor) m.instanceColor.needsUpdate = true;
    m.castShadow = cast;
    m.receiveShadow = receive;
    m.frustumCulled = false;
    if (order !== undefined) m.renderOrder = order;
    return m;
  }, [geo, material, items, cast, receive, order]);
  return <primitive object={mesh} />;
};

// ---------------------------------------------------------------- walls
/** a wall plane (inner face) with rectangular holes, UV in metres (texture repeat 1/3.2, 1/6) */
const holeWallGeo = (len: number, h: number, holes: { x: number; w: number; y0: number; y1: number }[]) => {
  const s = new THREE.Shape();
  s.moveTo(0, 0);
  s.lineTo(len, 0);
  s.lineTo(len, h);
  s.lineTo(0, h);
  s.closePath();
  for (const ho of holes) {
    const p = new THREE.Path();
    p.moveTo(ho.x - ho.w / 2, ho.y0);
    p.lineTo(ho.x - ho.w / 2, ho.y1);
    p.lineTo(ho.x + ho.w / 2, ho.y1);
    p.lineTo(ho.x + ho.w / 2, ho.y0);
    p.closePath();
    s.holes.push(p);
  }
  return new THREE.ShapeGeometry(s, 4);
};

/** tall window: deep plaster reveal, painted frame, transom, glazing bars (cast shadow stripes), faint glass, stone sill */
const TallWindow: React.FC<{ x: number; frame: THREE.Material; reveal: THREE.Material; glass: THREE.Material; sill: THREE.Material }> = ({ x, frame, reveal, glass, sill }) => {
  const { w, y0, y1 } = WIN;
  const z0 = ROOM.z0, hgt = y1 - y0, zf = z0 - WALL_T * 0.62; // frame sits deep in the reveal
  const tr = y0 + hgt * 0.8; // transom
  const parts: React.ReactNode[] = [];
  const bar = (k: string, p: V3, s: V3) =>
    parts.push(
      <mesh key={k} position={p} material={frame} castShadow receiveShadow>
        <boxGeometry args={s} />
      </mesh>,
    );
  bar("t", [x, y1 - 0.05, zf], [w, 0.1, 0.1]);
  bar("b", [x, y0 + 0.06, zf], [w, 0.12, 0.12]);
  bar("l", [x - w / 2 + 0.05, (y0 + y1) / 2, zf], [0.1, hgt, 0.1]);
  bar("r", [x + w / 2 - 0.05, (y0 + y1) / 2, zf], [0.1, hgt, 0.1]);
  bar("m", [x, (y0 + tr) / 2, zf], [0.09, tr - y0, 0.1]);
  bar("tr", [x, tr, zf], [w, 0.09, 0.11]);
  for (let k = 1; k < 5; k++) bar("g" + k, [x, y0 + ((tr - y0) * k) / 5, zf], [w - 0.1, 0.028, 0.045]);
  bar("gv1", [x - w / 4, (y0 + tr) / 2, zf], [0.028, tr - y0, 0.045]);
  bar("gv2", [x + w / 4, (y0 + tr) / 2, zf], [0.028, tr - y0, 0.045]);
  for (let k = 1; k < 4; k++) bar("tg" + k, [x - w / 2 + (w * k) / 4, (tr + y1) / 2, zf], [0.028, y1 - tr, 0.045]);
  return (
    <group>
      {parts}
      <mesh position={[x, (y0 + y1) / 2, zf - 0.02]} material={glass}>
        <planeGeometry args={[w, hgt]} />
      </mesh>
      {/* reveal: left/right/top inner faces of the wall opening */}
      <mesh position={[x - w / 2, (y0 + y1) / 2, z0 - WALL_T / 2]} rotation-y={Math.PI / 2} material={reveal} receiveShadow castShadow>
        <planeGeometry args={[WALL_T, hgt]} />
      </mesh>
      <mesh position={[x + w / 2, (y0 + y1) / 2, z0 - WALL_T / 2]} rotation-y={-Math.PI / 2} material={reveal} receiveShadow castShadow>
        <planeGeometry args={[WALL_T, hgt]} />
      </mesh>
      <mesh position={[x, y1, z0 - WALL_T / 2]} rotation-x={Math.PI / 2} material={reveal} receiveShadow castShadow>
        <planeGeometry args={[w, WALL_T]} />
      </mesh>
      {/* sill: stone ledge projecting into the room */}
      <mesh position={[x, y0 - 0.03, z0 - WALL_T / 2 + 0.06]} material={sill} castShadow receiveShadow>
        <boxGeometry args={[w + 0.16, 0.06, WALL_T + 0.12]} />
      </mesh>
      {/* architrave around the opening (inner face) */}
      {[
        [x - w / 2 - 0.07, (y0 + y1) / 2, 0.14, hgt + 0.14],
        [x + w / 2 + 0.07, (y0 + y1) / 2, 0.14, hgt + 0.14],
        [x, y1 + 0.07, w + 0.28, 0.14],
      ].map(([ax, ay, aw, ah], i) => (
        <mesh key={"a" + i} position={[ax, ay, z0 + 0.025]} material={frame} castShadow receiveShadow>
          <boxGeometry args={[aw, ah, 0.05]} />
        </mesh>
      ))}
    </group>
  );
};

/** heavy drape with folds (castShadow=false: saw-tooth self-shadow hem, SKILL Part 1 lesson) */
const Drape: React.FC<{ x: number; z: number; w: number; h: number; m: THREE.Material; t: number; seed: number }> = ({ x, z, w, h, m, t, seed }) => {
  const NX = 90, NY = 30;
  const geo = useMemo(() => new THREE.PlaneGeometry(w, h, NX, NY), [w, h]);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  for (let j = 0; j <= NY; j++)
    for (let i = 0; i <= NX; i++) {
      const k = j * (NX + 1) + i;
      const u = i / NX, v = j / NY; // v = 0 at the top
      const zz = Math.sin(u * Math.PI * 2 * 5 + seed) * 0.06 * (0.75 + 0.25 * v) + Math.sin(u * 31 + seed * 2) * 0.008 + v * v * 0.02 * Math.sin(t * 0.5 + seed + u * 3);
      pos.setXYZ(k, (u - 0.5) * w * (1 + v * 0.06), h / 2 - v * h, zz);
    }
  pos.needsUpdate = true;
  geo.computeVertexNormals();
  return <mesh geometry={geo} material={m} position={[x, h / 2 + 0.02, z]} castShadow={false} receiveShadow />;
};

// ---------------------------------------------------------------- U table under a floor-length cloth
const uOutline = (): [number, number][] => {
  const { bx0, bx1, ax1, zo, zi } = TABLE;
  return [[bx0, -zo], [ax1, -zo], [ax1, -zi], [bx1, -zi], [bx1, zi], [ax1, zi], [ax1, zo], [bx0, zo]];
};
const UTable: React.FC<{ cloth: THREE.Material }> = ({ cloth }) => {
  const top = useMemo(() => {
    const s = new THREE.Shape();
    uOutline().forEach(([x, z], i) => (i ? s.lineTo(x, -z) : s.moveTo(x, -z)));
    s.closePath();
    const g = new THREE.ShapeGeometry(s);
    g.rotateX(-Math.PI / 2);
    g.translate(0, TOPY, 0);
    return g;
  }, []);
  const skirt = useMemo(() => {
    // per edge strip (polygon is counter-clockwise seen from above with -z up in shape space, so outward = left normal flipped)
    const pts = uOutline();
    const P: number[] = [], U: number[] = [], I: number[] = [];
    const drop = TOPY - 0.005;
    let base = 0, sAcc = 0;
    const NJ = 9;
    // signed area to find orientation (x,z plane)
    let area = 0;
    for (let i = 0; i < pts.length; i++) {
      const a = pts[i], b = pts[(i + 1) % pts.length];
      area += a[0] * b[1] - b[0] * a[1];
    }
    const sg = area > 0 ? -1 : 1;
    for (let e = 0; e < pts.length; e++) {
      const a = pts[e], b = pts[(e + 1) % pts.length];
      const dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz);
      const tx = dx / L, tz = dz / L;
      const nx = -tz * sg, nz = tx * sg; // outward
      const N = Math.max(8, Math.round(L * 40));
      for (let i = 0; i <= N; i++) {
        const s = i / N;
        const ext = 0.03; // run each strip a little past its corners so the corners close
        const along = -ext + s * (L + 2 * ext);
        const sa = sAcc + along;
        const fold = Math.sin(sa * 7.3) * 0.55 + Math.sin(sa * 17.9 + 1) * 0.3 + Math.sin(sa * 2.1) * 0.25 + Math.sin(sa * 31.0 + 2) * 0.12;
        for (let j = 0; j <= NJ; j++) {
          const v = j / NJ;
          // rounded table edge: first ring wraps 1.5 cm out and down
          const edge = j === 0 ? 0 : 0.014 + 0.004 * Math.min(1, v * 4);
          const out = edge + v * v * 0.045 * (1 + fold) + v * 0.006;
          const y = j === 0 ? TOPY : TOPY - 0.012 - (v - 1 / NJ) / (1 - 1 / NJ) * (drop - 0.012);
          P.push(a[0] + tx * along + nx * out, y, a[1] + tz * along + nz * out);
          U.push((sAcc + along) / 0.5, (TOPY - y) / 0.5);
        }
      }
      for (let i = 0; i < N; i++)
        for (let j = 0; j < NJ; j++) {
          const p0 = base + i * (NJ + 1) + j, p1 = p0 + NJ + 1;
          I.push(p0, p1, p0 + 1, p1, p1 + 1, p0 + 1);
        }
      base += (N + 1) * (NJ + 1);
      sAcc += L;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(U, 2));
    g.setIndex(I);
    g.computeVertexNormals();
    return g;
  }, []);
  const skirtMat = useMemo(() => {
    const m = (cloth as THREE.MeshStandardMaterial).clone();
    m.side = THREE.DoubleSide;
    return m;
  }, [cloth]);
  return (
    <group>
      <mesh geometry={top} material={cloth} receiveShadow castShadow />
      <mesh geometry={skirt} material={skirtMat} receiveShadow castShadow />
    </group>
  );
};

// ---------------------------------------------------------------- place settings
export type RoomOpts = {
  /** seat indices whose chairs are pulled back from the table edge (and turned a little); their settings are bare */
  pulled?: number[];
  /** papers squared exactly (dawn, after the session) instead of left as people left them */
  squared?: boolean;
  /** desk lamp 0..1 */
  lamp?: number;
  /** show the aged Indochina sheet + pencil on the desk */
  sheet?: boolean;
  /** coast + borders GeoJSON for the sheet: load OUTSIDE the canvas (useSheetData) so the still waits for it */
  sheetData?: GJ[] | null;
  /** (opt-in) seated anonymous delegates; undefined = empty room (sets/delegates.tsx) */
  delegates?: DelegateOpts;
};
const PAGE_KEYS = ["a", "b", "c"];
const FOLDER_COLS = ["#6C7680", "#A8946A", "#70706A", "#8C8A7A"]; // slate, buff, grey, stone (no red)

const Settings: React.FC<{ opts: RoomOpts }> = ({ opts }) => {
  const pulled = opts.pulled ?? [];
  const sq = !!opts.squared;
  const geos = useMemo(() => {
    const blot = new THREE.BoxGeometry(0.5, 0.006, 0.36);
    const corner = new THREE.BoxGeometry(0.42, 0.0008, 0.29); // blotting-paper insert inside the leather frame
    const pad = new THREE.PlaneGeometry(0.15, 0.21);
    pad.rotateX(-Math.PI / 2);
    const page = new THREE.PlaneGeometry(0.21, 0.297);
    page.rotateX(-Math.PI / 2);
    const stack = new THREE.BoxGeometry(0.21, 1, 0.297);
    const folder = new THREE.BoxGeometry(0.245, 0.01, 0.325);
    // pencil: hexagonal body, sharpened wood cone + graphite point (along local x)
    const pBody = new THREE.CylinderGeometry(0.0038, 0.0038, 0.16, 6);
    pBody.rotateZ(Math.PI / 2);
    const pCone = new THREE.CylinderGeometry(0.0006, 0.0038, 0.018, 6);
    pCone.rotateZ(Math.PI / 2);
    pCone.translate(0.089, 0, 0);
    const lead = new THREE.CylinderGeometry(0.0001, 0.0009, 0.004, 6);
    lead.rotateZ(Math.PI / 2);
    lead.translate(0.0995, 0, 0);
    const glass = lathe([[0.0, 0], [0.03, 0], [0.032, 0.004], [0.031, 0.01], [0.036, 0.11], [0.034, 0.11], [0.029, 0.012], [0.0, 0.012]]);
    const water = lathe([[0, 0.012], [0.031, 0.012], [0.0338, 0.075], [0, 0.075]]);
    const carafe = lathe([[0, 0], [0.06, 0], [0.075, 0.06], [0.07, 0.14], [0.03, 0.2], [0.022, 0.26], [0.028, 0.275], [0.0, 0.275]], 32);
    const carWater = lathe([[0, 0.004], [0.06, 0.004], [0.073, 0.06], [0.069, 0.13], [0, 0.13]], 32);
    const tray = lathe([[0, 0], [0.1, 0], [0.11, 0.008], [0.106, 0.009], [0.098, 0.004], [0, 0.004]], 32);
    // nameplate: a wooden wedge block with a blank card face on its sloped front (front = local -z)
    const wedgeS = new THREE.Shape();
    wedgeS.moveTo(-0.035, 0);
    wedgeS.lineTo(0.035, 0);
    wedgeS.lineTo(0.035, 0.012);
    wedgeS.lineTo(0.012, 0.065);
    wedgeS.lineTo(-0.012, 0.065);
    wedgeS.lineTo(-0.035, 0.012);
    wedgeS.closePath();
    const wedge = new THREE.ExtrudeGeometry(wedgeS, { depth: 0.26, bevelEnabled: false });
    wedge.translate(0, 0, -0.13);
    wedge.rotateY(Math.PI / 2); // shape plane x->z (depth along x)
    const card = new THREE.PlaneGeometry(0.24, 0.052);
    // sloped face between (z=-0.035,y=0.012) and (z=-0.012,y=0.065): angle
    const ang = Math.atan2(0.065 - 0.012, 0.035 - 0.012);
    card.rotateX(-(Math.PI / 2 - ang));
    card.rotateY(Math.PI);
    card.translate(0, (0.012 + 0.065) / 2, -0.0245);
    return { blot, corner, pad, page, stack, folder, pBody, pCone, lead, glass, water, carafe, carWater, tray, wedge, card };
  }, []);
  const mats = useMemo(() => {
    const white = (o: THREE.MeshStandardMaterialParameters = {}) => mat({ color: "#FFFFFF", ...o });
    return {
      blot: mat({ color: "#3A3329", roughness: 0.62, map: weaveTex("blot", [2, 2], 3) }),
      corner: mat({ color: "#C9C4B0", roughness: 0.95, map: weaveTex("blotpaper", [2, 2], 3) }),
      pad: mat({ map: padTex(), roughness: 0.88 }),
      pages: PAGE_KEYS.map((k) => mat({ map: pageTex(k), roughness: 0.85 })),
      stack: mat({ color: "#E2DCCC", roughness: 0.9 }),
      folder: white({ roughness: 0.82, map: weaveTex("card", [1, 1], 2) }),
      pBody: mat({ color: "#C8B27A", roughness: 0.45 }),
      pCone: mat({ color: "#D9C3A0", roughness: 0.8 }),
      lead: mat({ color: "#2A2A2C", roughness: 0.4, metalness: 0.4 }),
      glass: new THREE.MeshPhysicalMaterial({ color: "#E8EEF0", roughness: 0.05, transparent: true, opacity: 0.26, depthWrite: false, side: THREE.DoubleSide, envMapIntensity: 1 }),
      water: new THREE.MeshPhysicalMaterial({ color: "#C8D6DA", roughness: 0.05, transparent: true, opacity: 0.2, depthWrite: false }),
      tray: mat({ color: "#B9B3A6", roughness: 0.3, metalness: 0.75 }),
      wedge: woodMat("#4A3020", 0.4),
      card: mat({ color: "#EDE7D8", roughness: 0.75 }),
    };
  }, []);
  const items = useMemo(() => {
    const out = { blot: [] as InstItem[], corner: [] as InstItem[], pad: [] as InstItem[], pages: PAGE_KEYS.map(() => [] as InstItem[]), stack: [] as InstItem[], folder: [] as InstItem[], pencil: [] as InstItem[], glass: [] as InstItem[], carafe: [] as InstItem[], tray: [] as InstItem[], wedge: [] as InstItem[] };
    const tableSeats = SEATS.filter((s) => s.kind !== "back");
    tableSeats.forEach((s, n) => {
      const R = rng(1000 + s.i * 7);
      const jr = () => (sq ? 0 : (R() - 0.5) * 2);
      const ry = s.rotY;
      const bare = pulled.includes(s.i);
      // nameplate block, card face toward the table centre (blank)
      out.wedge.push({ p: seatPoint(s, 0, 0.62, TOPY + 0.0005), rotY: ry + (sq ? 0 : jr() * 0.02) });
      if (bare) return;
      const bp = seatPoint(s, 0, 0.21, TOPY + 0.0005);
      out.blot.push({ p: [bp[0], bp[1] + 0.003, bp[2]], rotY: ry });
      out.corner.push({ p: [bp[0], bp[1] + 0.0063, bp[2]], rotY: ry });
      const BT = TOPY + 0.0005 + 0.0067; // blotter top (insert)
      const pp = seatPoint(s, -0.06 + jr() * 0.02, 0.2 + jr() * 0.02, BT + 0.0006);
      out.pad.push({ p: pp, rotY: ry + jr() * 0.08 });
      // paper stack: some seats on the folder, some on the blotter edge
      const nPages = 8 + Math.floor(R() * 60);
      const hgt = Math.max(0.002, nPages * 0.0001);
      const onFolder = n % 3 !== 1;
      const fp = seatPoint(s, -0.36 + jr() * 0.015, 0.3 + jr() * 0.02, TOPY + 0.0005);
      const fr = ry + (sq ? 0 : 0.06 + jr() * 0.1);
      if (onFolder) {
        out.folder.push({ p: [fp[0], fp[1] + 0.005, fp[2]], rotY: fr, color: FOLDER_COLS[n % FOLDER_COLS.length] });
        const sp: V3 = [fp[0], fp[1] + 0.0105, fp[2]];
        const sr = fr + (sq ? 0 : jr() * 0.06);
        out.stack.push({ p: [sp[0], sp[1] + hgt / 2, sp[2]], rotY: sr, s: [1, hgt, 1] });
        out.pages[n % 3].push({ p: [sp[0], sp[1] + hgt + 0.0006, sp[2]], rotY: sr });
      } else {
        const sp = seatPoint(s, -0.36, 0.3, TOPY + 0.0005);
        const sr = ry + (sq ? 0 : jr() * 0.12);
        out.stack.push({ p: [sp[0], sp[1] + hgt / 2, sp[2]], rotY: sr, s: [1, hgt, 1] });
        out.pages[n % 3].push({ p: [sp[0], sp[1] + hgt + 0.0006, sp[2]], rotY: sr });
      }
      // pencil on the blotter, to the right
      const pc = seatPoint(s, 0.15 + jr() * 0.02, 0.2, BT + 0.0039);
      out.pencil.push({ p: pc, rotY: ry + Math.PI / 2 + (sq ? 0 : jr() * 0.25) });
      // glass, upper right
      out.glass.push({ p: seatPoint(s, 0.33 + jr() * 0.01, 0.46, TOPY + 0.0005), rotY: 0 });
      // carafe on a tray every third seat on the arms, every other at the base
      if ((s.kind === "arm" && n % 3 === 1) || (s.kind === "base" && n % 2 === 0)) {
        const cp = seatPoint(s, 0.4, 0.68, TOPY + 0.0005);
        out.tray.push({ p: cp, rotY: 0 });
        out.carafe.push({ p: [cp[0], cp[1] + 0.0045, cp[2]], rotY: 0 });
      }
    });
    return out;
  }, [pulled.join(","), sq]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <group>
      <Inst geo={geos.blot} material={mats.blot} items={items.blot} />
      <Inst geo={geos.corner} material={mats.corner} items={items.corner} cast={false} />
      <Inst geo={geos.pad} material={mats.pad} items={items.pad} cast={false} />
      {PAGE_KEYS.map((k, i) => (
        <Inst key={k} geo={geos.page} material={mats.pages[i]} items={items.pages[i]} cast={false} />
      ))}
      <Inst geo={geos.stack} material={mats.stack} items={items.stack} />
      <Inst geo={geos.folder} material={mats.folder} items={items.folder} />
      <Inst geo={geos.pBody} material={mats.pBody} items={items.pencil} />
      <Inst geo={geos.pCone} material={mats.pCone} items={items.pencil} />
      <Inst geo={geos.lead} material={mats.lead} items={items.pencil} cast={false} />
      <Inst geo={geos.wedge} material={mats.wedge} items={items.wedge} />
      <Inst geo={geos.card} material={mats.card} items={items.wedge} cast={false} />
      <Inst geo={geos.tray} material={mats.tray} items={items.tray} />
      <Inst geo={geos.glass} material={mats.glass} items={items.glass} cast={false} receive={false} order={2} />
      <Inst geo={geos.water} material={mats.water} items={items.glass} cast={false} receive={false} order={1} />
      <Inst geo={geos.carafe} material={mats.glass} items={items.carafe} cast={false} receive={false} order={2} />
      <Inst geo={geos.carWater} material={mats.water} items={items.carafe} cast={false} receive={false} order={1} />
    </group>
  );
};

const Chairs: React.FC<{ pulled: number[] }> = ({ pulled }) => {
  const g = useMemo(chairGeos, []);
  const wood = useMemo(() => mat({ color: "#4A2F1E", roughness: 0.36 }), []);
  const up = useMemo(() => mat({ color: "#5A4A38", roughness: 0.55, map: weaveTex("leather", [3, 3], 4) }), []);
  const items = useMemo(
    () =>
      [...SEATS, ...SIDE_SEATS.map((d) => ({ ...d, kind: "back" as const }))].map((s): InstItem => {
        if (!pulled.includes(s.i)) return { p: [s.x, 0, s.z], rotY: s.rotY };
        const { f } = seatFrame(s.rotY);
        const k = pulled.indexOf(s.i);
        const back = 0.5 + k * 0.12;
        return { p: [s.x - f[0] * back + (k ? 0.08 : -0.05), 0, s.z - f[1] * back], rotY: s.rotY + (k ? -0.28 : 0.2) };
      }),
    [pulled.join(",")], // eslint-disable-line react-hooks/exhaustive-deps
  );
  return (
    <group>
      <Inst geo={g.wood} material={wood} items={items} />
      <Inst geo={g.up} material={up} items={items} />
    </group>
  );
};

// ---------------------------------------------------------------- secretariat desk, lamp, the Indochina sheet
type LL = number[];
export type GJ = { features: { geometry: { type: string; coordinates: unknown } }[] };
const linesOf = (fc: GJ): LL[][] => {
  const out: LL[][] = [];
  for (const f of fc.features) {
    const g = f.geometry;
    if (!g) continue;
    if (g.type === "LineString") out.push(g.coordinates as LL[]);
    else if (g.type === "MultiLineString" || g.type === "Polygon") out.push(...(g.coordinates as LL[][]));
    else if (g.type === "MultiPolygon") for (const p of g.coordinates as LL[][][]) out.push(...p);
  }
  return out;
};
/** aged printed sheet of Indochina and the East Sea: coast and modern borders, NO zone or demarcation lines, NO graticule.
 *  Owner 4/12/2026 (P2 1:24): the sheet must show Hoàng Sa and Trường Sa, labelled "Hoàng Sa (Vietnam)", "Trường Sa (Vietnam)",
 *  and the sea "East Sea" (CLAUDE.md channel safety). Extent 100.3–117.5 E, 6.9–23.6 N (square, ~equal scale at 15°N). */
export const SHEET = { w: 0.56, d: 0.56, lon0: 100.3, lon1: 117.5, lat0: 6.9, lat1: 23.6 };
// approximate island positions (± 0.2°), drawn as small dots, as on the shared war-room map
const PARACELS: LL[] = [[111.62, 16.53], [112.33, 16.83], [111.2, 15.78], [112.03, 16.0], [111.75, 16.25], [112.73, 16.67], [111.5, 16.45], [112.25, 16.95]];
const SPRATLYS: LL[] = [[114.35, 11.43], [114.9, 10.38], [112.9, 8.65], [115.8, 10.72], [113.85, 9.9], [116.0, 9.3], [114.4, 8.88], [111.92, 8.65], [114.28, 10.92], [115.3, 9.95], [113.2, 9.5]];
const sheetTex = (coast: LL[][], borders: LL[][]) => {
  const key = "gr-sheet-v3";
  return ctex(key, 1600, 1600, (g, r) => {
    const W = 1600, H = 1600;
    // paper: aged, sepia, darker edges, foxing
    g.fillStyle = "#E3D3B0";
    g.fillRect(0, 0, W, H);
    mottle(g, W, H, r, 0.08, 9000, 51, 140);
    const ed = g.createRadialGradient(W / 2, H / 2, W * 0.35, W / 2, H / 2, W * 0.95);
    ed.addColorStop(0, "rgba(0,0,0,0)");
    ed.addColorStop(1, "rgba(90,60,20,0.35)");
    g.fillStyle = ed;
    g.fillRect(0, 0, W, H);
    for (let i = 0; i < 40; i++) {
      const x = r() * W, y = r() * H, rr = 4 + r() * 18;
      const fx = g.createRadialGradient(x, y, 0, x, y, rr);
      fx.addColorStop(0, "rgba(120,80,30,0.16)");
      fx.addColorStop(1, "rgba(120,80,30,0)");
      g.fillStyle = fx;
      g.fillRect(x - rr, y - rr, 2 * rr, 2 * rr);
    }
    // fold creases (sheet was folded in four)
    for (const [x0, y0, x1, y1] of [[W / 2, 0, W / 2, H], [0, H / 2, W, H / 2]]) {
      g.strokeStyle = "rgba(255,250,235,0.35)";
      g.lineWidth = 3;
      g.beginPath();
      g.moveTo(x0 + 2, y0 + 2);
      g.lineTo(x1 + 2, y1 + 2);
      g.stroke();
      g.strokeStyle = "rgba(90,64,30,0.22)";
      g.lineWidth = 2;
      g.beginPath();
      g.moveTo(x0, y0);
      g.lineTo(x1, y1);
      g.stroke();
    }
    // map frame (neat line), map area inset
    const mx = 90, my = 110, mw = W - 180, mh = H - 220;
    g.strokeStyle = "rgba(60,44,28,0.85)";
    g.lineWidth = 4;
    g.strokeRect(mx, my, mw, mh);
    g.lineWidth = 1.5;
    g.strokeRect(mx - 12, my - 12, mw + 24, mh + 24);
    const { lon0, lon1, lat0, lat1 } = SHEET;
    const P = (p: LL): [number, number] => [mx + ((p[0] - lon0) / (lon1 - lon0)) * mw, my + ((lat1 - p[1]) / (lat1 - lat0)) * mh];
    g.save();
    g.beginPath();
    g.rect(mx, my, mw, mh);
    g.clip();
    // sea tone: hachured water lines along the coast (printed-map style), drawn as offset faint strokes
    g.lineJoin = "round";
    g.lineCap = "round";
    for (const [w, a] of [[30, 0.07], [16, 0.09]] as [number, number][]) {
      g.strokeStyle = `rgba(70,90,100,${a})`;
      g.lineWidth = w;
      for (const ln of coast) {
        g.beginPath();
        ln.forEach((p, i) => (i ? g.lineTo(...P(p)) : g.moveTo(...P(p))));
        g.stroke();
      }
    }
    // coast
    g.strokeStyle = "rgba(42,30,20,0.95)";
    g.lineWidth = 4.2;
    for (const ln of coast) {
      g.beginPath();
      ln.forEach((p, i) => (i ? g.lineTo(...P(p)) : g.moveTo(...P(p))));
      g.stroke();
    }
    // borders: dash-dot, thin
    g.strokeStyle = "rgba(56,40,28,0.8)";
    g.lineWidth = 3.0;
    g.setLineDash([18, 7, 4, 7]);
    for (const ln of borders) {
      g.beginPath();
      ln.forEach((p, i) => (i ? g.lineTo(...P(p)) : g.moveTo(...P(p))));
      g.stroke();
    }
    g.setLineDash([]);
    // archipelagos and sea name (owner rule: always on maps)
    g.fillStyle = "rgba(42,30,20,0.95)";
    for (const p of [...PARACELS, ...SPRATLYS]) {
      const [x, y] = P(p);
      g.beginPath();
      g.arc(x, y, 7, 0, Math.PI * 2);
      g.fill();
    }
    g.textAlign = "center";
    g.fillStyle = "rgba(30,20,12,1)";
    g.font = "700 46px Georgia, 'Times New Roman', serif";
    { const [x, y] = P([112.0, 17.45]); g.fillText("Hoàng Sa (Vietnam)", x, y); }
    { const [x, y] = P([114.0, 12.15]); g.fillText("Trường Sa (Vietnam)", x, y); }
    g.font = "italic 700 64px Georgia, 'Times New Roman', serif";
    g.fillStyle = "rgba(40,56,72,0.95)";
    { const [x, y] = P([114.2, 14.6]); g.fillText("East Sea", x, y); }
    g.restore();
    // print wear: ink slightly broken
    for (let i = 0; i < 2500; i++) {
      g.fillStyle = `rgba(227,211,176,${0.3 + r() * 0.4})`;
      g.fillRect(r() * W, r() * H, 1 + r() * 2, 1 + r() * 2);
    }
  });
};
/** load the sheet's map data (call in the shot component, outside <Stage>) */
export const useSheetData = () => useStaticJson<GJ>(["battle3d/map/coast.geojson", "battle3d/map/borders_modern.geojson"]);
const Sheet: React.FC<{ p: V3; rotY: number; data: GJ[] | null | undefined }> = ({ p, rotY, data }) => {
  const m = useMemo(() => (data ? mat({ map: sheetTex(linesOf(data[0]), linesOf(data[1])), roughness: 0.9 }) : null), [data]);
  // slight paper curl at the fold lines (a gently bent plane)
  const geo = useMemo(() => {
    const g = new THREE.PlaneGeometry(SHEET.w, SHEET.d, 40, 56);
    const pos = g.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), y = pos.getY(i);
      const z = 0.0006 * (1 - Math.cos((x / SHEET.w) * Math.PI * 2)) + 0.0015 * Math.pow(Math.abs(y) / (SHEET.d / 2), 3);
      pos.setZ(i, z);
    }
    g.computeVertexNormals();
    g.rotateX(-Math.PI / 2);
    return g;
  }, []);
  if (!m) return null;
  return <mesh geometry={geo} material={m} position={p} rotation-y={rotY} receiveShadow />;
};
/** a single loose pencil (D shot hero prop) */
const Pencil: React.FC<{ p: V3; rotY: number }> = ({ p, rotY }) => {
  const body = useMemo(() => mat({ color: "#C8B27A", roughness: 0.42 }), []);
  const wood = useMemo(() => mat({ color: "#D9C3A0", roughness: 0.8 }), []);
  const lead = useMemo(() => mat({ color: "#2A2A2C", roughness: 0.4, metalness: 0.4 }), []);
  const ferr = useMemo(() => mat({ color: "#A9A39A", roughness: 0.35, metalness: 0.8 }), []);
  const rub = useMemo(() => mat({ color: "#B9AD98", roughness: 0.9 }), []);
  return (
    <group position={p} rotation-y={rotY}>
      <mesh rotation-z={Math.PI / 2} material={body} castShadow position={[0, 0.0038, 0]}>
        <cylinderGeometry args={[0.0038, 0.0038, 0.165, 6]} />
      </mesh>
      <mesh rotation-z={-Math.PI / 2} material={wood} castShadow position={[0.0915, 0.0038, 0]}>
        <cylinderGeometry args={[0.0007, 0.0038, 0.018, 6]} />
      </mesh>
      <mesh rotation-z={-Math.PI / 2} material={lead} position={[0.1015, 0.0038, 0]}>
        <cylinderGeometry args={[0.0001, 0.0009, 0.004, 6]} />
      </mesh>
      <mesh rotation-z={Math.PI / 2} material={ferr} castShadow position={[-0.089, 0.0038, 0]}>
        <cylinderGeometry args={[0.0041, 0.0041, 0.014, 12]} />
      </mesh>
      <mesh rotation-z={Math.PI / 2} material={rub} castShadow position={[-0.1, 0.0038, 0]}>
        <cylinderGeometry args={[0.0039, 0.0039, 0.009, 12]} />
      </mesh>
    </group>
  );
};

const Desk: React.FC<{ lamp: number; sheet: boolean; data?: GJ[] | null }> = ({ lamp, sheet, data }) => {
  const wood = useMemo(() => woodMat("#3A2416", 0.3, [2, 1]), []);
  const leather = useMemo(() => mat({ color: "#2E2C26", roughness: 0.6, map: weaveTex("deskleather", [3, 2], 3) }), []);
  const brass = useMemo(() => mat({ color: "#A88C55", roughness: 0.32, metalness: 0.85 }), []);
  const shade = useMemo(() => mat({ color: "#E4D9BE", roughness: 0.8, side: THREE.DoubleSide, emissive: new THREE.Color("#FFD9A0"), emissiveIntensity: 0 }), []);
  shade.emissiveIntensity = lamp * 0.9;
  const bulb = useMemo(() => new THREE.MeshBasicMaterial({ color: "#FFE6BE" }), []);
  bulb.color.set("#FFE6BE").multiplyScalar(0.4 + lamp * 3);
  const spot = useMemo(() => {
    const l = new THREE.SpotLight("#FFD9A8", 0, 7, 1.15, 0.85, 1.6);
    l.castShadow = true;
    l.shadow.mapSize.set(1024, 1024);
    l.shadow.bias = -0.0005;
    l.shadow.normalBias = 0.01;
    l.shadow.camera.near = 0.05;
    return l;
  }, []);
  spot.intensity = lamp * 12;
  const { x, z, w, d, h } = DESK;
  const lx = LAMP.x - x, lz = LAMP.z - z;
  return (
    <group position={[x, 0, z]}>
      <mesh position={[0, h - 0.025, 0]} material={wood} castShadow receiveShadow>
        <boxGeometry args={[w, 0.05, d]} />
      </mesh>
      {/* moulded top edge */}
      <mesh position={[0, h - 0.055, 0]} material={wood} castShadow>
        <boxGeometry args={[w - 0.03, 0.012, d - 0.03]} />
      </mesh>
      {/* pedestals with drawers */}
      {[-1, 1].map((sx) => (
        <group key={sx} position={[sx * (w / 2 - 0.23), 0, 0]}>
          <mesh position={[0, (h - 0.06) / 2, 0]} material={wood} castShadow receiveShadow>
            <boxGeometry args={[0.42, h - 0.06, d - 0.06]} />
          </mesh>
          {[0.17, 0.38, 0.58].map((y, i) => (
            <group key={i}>
              <mesh position={[0, y, -(d - 0.06) / 2 - 0.006]} material={wood} castShadow>
                <boxGeometry args={[0.36, 0.17, 0.012]} />
              </mesh>
              <mesh position={[0, y, -(d - 0.06) / 2 - 0.018]} material={brass} castShadow>
                <boxGeometry args={[0.08, 0.012, 0.012]} />
              </mesh>
            </group>
          ))}
        </group>
      ))}
      <mesh position={[0, h + 0.002, 0.02]} material={leather} receiveShadow>
        <boxGeometry args={[w - 0.3, 0.004, d - 0.22]} />
      </mesh>
      {sheet ? (
        <group>
          <Sheet p={[-0.12, h + 0.0045, 0.04]} rotY={0.07} data={data} />
          {/* the pencil lies on the leather BESIDE the sheet, parallel to its long edge: never across the map (a pencil across
              Vietnam would read as a drawn line; the script says no line was drawn yet) */}
          <Pencil p={[0.17, h + 0.004, 0.02]} rotY={Math.PI / 2 + 0.12} />
        </group>
      ) : (
        <group>
          {/* a closed folder and a squared stack */}
          <mesh position={[-0.25, h + 0.01, 0.05]} rotation-y={0.05} material={leather} castShadow receiveShadow>
            <boxGeometry args={[0.25, 0.012, 0.33]} />
          </mesh>
        </group>
      )}
      {/* desk lamp: weighted brass base, column, cream cloth shade */}
      <group position={[lx, h, lz]}>
        <mesh position={[0, 0.012, 0]} material={brass} castShadow receiveShadow>
          <cylinderGeometry args={[0.075, 0.085, 0.024, 28]} />
        </mesh>
        <mesh position={[0, 0.03, 0]} material={brass} castShadow>
          <cylinderGeometry args={[0.03, 0.045, 0.02, 20]} />
        </mesh>
        <mesh position={[0, 0.22, 0]} material={brass} castShadow>
          <cylinderGeometry args={[0.009, 0.011, 0.38, 12]} />
        </mesh>
        <mesh position={[0, 0.43, 0]} material={shade} castShadow={false}>
          <cylinderGeometry args={[0.08, 0.15, 0.16, 32, 1, true]} />
        </mesh>
        <mesh position={[0, 0.4, 0]} material={bulb}>
          <sphereGeometry args={[0.026, 16, 12]} />
        </mesh>
        <primitive object={spot} position={[0, 0.38, 0]} />
        <primitive object={spot.target} position={[-0.22, -0.4, 0.15]} />
        <pointLight position={[0, 0.5, 0]} color="#FFD6A0" intensity={lamp * 0.6} distance={6} decay={1.6} />
      </group>
    </group>
  );
};

/** plain dark-wood writing tables for the secretaries (top flush at TOPY), a stack of typed sheets and a pad on each */
const SideDesks: React.FC = () => {
  const wood = useMemo(() => woodMat("#3E2818", 0.35, [2, 1]), []);
  const page = useMemo(() => mat({ map: pageTex("side"), roughness: 0.85 }), []);
  const edge = useMemo(() => mat({ color: "#E2DCCC", roughness: 0.9 }), []);
  const pad = useMemo(() => mat({ map: padTex(), roughness: 0.88 }), []);
  return (
    <group>
      {SIDE_DESKS.map((d, i) => (
        <group key={i} position={[d.x, 0, d.z]}>
          <mesh position={[0, TOPY - 0.02, 0]} material={wood} castShadow receiveShadow>
            <boxGeometry args={[1.2, 0.04, 0.6]} />
          </mesh>
          <mesh position={[0, TOPY - 0.075, -0.27]} material={wood} castShadow>
            <boxGeometry args={[1.12, 0.07, 0.02]} />
          </mesh>
          {[[-0.56, -0.26], [0.56, -0.26], [-0.56, 0.26], [0.56, 0.26]].map(([x, z], k) => (
            <mesh key={k} position={[x, (TOPY - 0.04) / 2, z]} material={wood} castShadow>
              <boxGeometry args={[0.045, TOPY - 0.04, 0.045]} />
            </mesh>
          ))}
          <mesh position={[-0.3, TOPY + 0.004, 0.02]} rotation-y={0.08} material={edge} castShadow receiveShadow>
            <boxGeometry args={[0.21, 0.008, 0.297]} />
          </mesh>
          <mesh position={[-0.3, TOPY + 0.0086, 0.02]} rotation={[-Math.PI / 2, 0, 0.08]} material={page}>
            <planeGeometry args={[0.21, 0.297]} />
          </mesh>
          <mesh position={[0.05, TOPY + 0.0006, 0.12]} rotation={[-Math.PI / 2, 0, Math.PI - 0.05]} material={pad}>
            <planeGeometry args={[0.15, 0.21]} />
          </mesh>
        </group>
      ))}
    </group>
  );
};

// ---------------------------------------------------------------- sun shafts (soft volumes through each window)
const shaftVert = /* glsl */ `
attribute float along;
varying float vAlong; varying vec3 vW; varying vec3 vN;
void main(){
  vAlong = along;
  vec4 w = modelMatrix * vec4(position, 1.0);
  vW = w.xyz; vN = normalize(mat3(modelMatrix) * normal);
  gl_Position = projectionMatrix * viewMatrix * w;
}`;
const shaftFrag = /* glsl */ `
uniform vec3 col; uniform float k; uniform float time;
varying float vAlong; varying vec3 vW; varying vec3 vN;
float h3(vec3 p){ p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float n3(vec3 x){ vec3 i = floor(x); vec3 f = fract(x); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(h3(i), h3(i + vec3(1,0,0)), f.x), mix(h3(i + vec3(0,1,0)), h3(i + vec3(1,1,0)), f.x), f.y),
             mix(mix(h3(i + vec3(0,0,1)), h3(i + vec3(1,0,1)), f.x), mix(h3(i + vec3(0,1,1)), h3(i + vec3(1,1,1)), f.x), f.y), f.z); }
void main(){
  vec3 V = normalize(cameraPosition - vW);
  float facing = pow(abs(dot(normalize(vN), V)), 1.6);
  float fade = smoothstep(0.0, 0.06, vAlong) * pow(1.0 - vAlong, 1.3);
  float dust = 0.65 + 0.7 * n3(vW * 1.7 + vec3(0.0, time * 0.05, time * 0.03)) * n3(vW * 0.6 - vec3(time * 0.02, 0.0, 0.0));
  float nearCam = smoothstep(0.6, 2.2, length(cameraPosition - vW));
  float floorFade = smoothstep(0.0, 0.5, vW.y);
  float a = k * facing * fade * dust * nearCam * floorFade;
  gl_FragColor = vec4(col * a, 1.0);
}`;
const Shafts: React.FC<{ dir: THREE.Vector3; k: number; t: number; color: string }> = ({ dir, k, t, color }) => {
  const m = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: shaftVert,
        fragmentShader: shaftFrag,
        uniforms: { col: { value: new THREE.Color(color) }, k: { value: k }, time: { value: t } },
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
        fog: false,
      }),
    [], // eslint-disable-line react-hooks/exhaustive-deps
  );
  m.uniforms.k.value = k;
  m.uniforms.time.value = t;
  (m.uniforms.col.value as THREE.Color).set(color);
  const dkey = dir.toArray().map((v) => v.toFixed(4)).join(",");
  const geo = useMemo(() => {
    const P: number[] = [], A: number[] = [];
    const d = dir.clone().normalize();
    const zf = ROOM.z0 - WALL_T * 0.6;
    for (const x of WINDOWS) {
      const c = [
        new THREE.Vector3(x - WIN.w / 2, WIN.y0, zf),
        new THREE.Vector3(x + WIN.w / 2, WIN.y0, zf),
        new THREE.Vector3(x + WIN.w / 2, WIN.y1, zf),
        new THREE.Vector3(x - WIN.w / 2, WIN.y1, zf),
      ];
      const e = c.map((p) => p.clone().addScaledVector(d, Math.min(14, p.y / Math.max(0.05, -d.y))));
      const quad = (a: number, b: number) => {
        const v = [c[a], c[b], e[b], e[a]];
        const al = [0, 0, 1, 1];
        for (const idx of [0, 1, 2, 0, 2, 3]) {
          P.push(v[idx].x, v[idx].y, v[idx].z);
          A.push(al[idx]);
        }
      };
      quad(0, 1);
      quad(1, 2);
      quad(2, 3);
      quad(3, 0);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3));
    g.setAttribute("along", new THREE.Float32BufferAttribute(A, 1));
    g.computeVertexNormals();
    return g;
  }, [dkey]); // eslint-disable-line react-hooks/exhaustive-deps
  if (k <= 0) return null;
  return <mesh geometry={geo} material={m} layers={LAYER_FX} renderOrder={5} frustumCulled={false} />;
};

// ---------------------------------------------------------------- light presets
export type Preset = "afternoon" | "evening" | "morning" | "dawn" | "night";
/** sun direction (toward the sun) for a preset; `creep` 0..1 swings the azimuth a few degrees so shafts move slowly */
export const sunDir = (p: Preset, creep = 0): THREE.Vector3 => {
  // room axes: windows face -z. Afternoon: low raking sun from the window side, oblique from -x; morning: higher, from +x
  const az = p === "afternoon" ? -0.62 + creep * 0.1 : 0.55 + creep * 0.06;
  const el = p === "afternoon" ? 0.5 - creep * 0.03 : 0.62;
  return new THREE.Vector3(Math.sin(az) * Math.cos(el), Math.sin(el), -Math.cos(az) * Math.cos(el)).normalize();
};
/** Stage look for a preset (callers override camera-specific focus/aperture/exposure). `k` 0..1 = shot progress. */
export const roomLook = (p: Preset, k = 0, o: Partial<Look> = {}): Look => {
  const target: V3 = [-0.75, 0, 0];
  const base: Look = {
    bg: "#20242A",
    near: 0.03,
    far: 80,
    ink: 0,
    ao: 0.5,
    bloom: 0.22,
    bloomThreshold: 1.25,
    godRays: 0,
    vignette: 0.42,
    saturation: 0.88,
    focus: 6,
    aperture: 0.06,
    lampShadow: false,
  };
  const sd = sunDir(p, k);
  const sunPos = (s: number): V3 => [sd.x * 16, sd.y * 16, sd.z * 16].map((v) => v * s) as V3;
  switch (p) {
    case "afternoon":
      return { ...base, sun: { pos: sunPos(1), color: "#FFDDAE", intensity: 4.2, shadow: 13, target }, hemi: { sky: "#C9CBC6", ground: "#8C7A62", intensity: 1.35 }, ambient: 0.1, exposure: 1.25, warm: "#F2E2C2", ...o };
    case "morning":
      return { ...base, sun: { pos: sunPos(1), color: "#E8EEF4", intensity: 1.6, shadow: 13, target }, hemi: { sky: "#C7D0D8", ground: "#857A6A", intensity: 1.35 }, ambient: 0.14, exposure: 1.35, saturation: 0.82, warm: "#E9E6DC", ...o };
    case "evening":
      // flat light, no sun (the 19:40 sunset is unsourced): only window sky light, slowly fading
      return { ...base, sun: { pos: sunPos(1), color: "#C8CCD2", intensity: 0, shadow: 13, target }, hemi: { sky: "#AEB4BC", ground: "#6E6456", intensity: 1.9 - 0.35 * k }, ambient: 0.16, exposure: 1.6, saturation: 0.78, warm: "#E2DED4", ...o };
    case "dawn":
      return { ...base, sun: { pos: sunPos(1), color: "#D8DEE8", intensity: 0, shadow: 13, target }, hemi: { sky: "#B5C0CC", ground: "#7A7264", intensity: 1.55 + 0.3 * k }, ambient: 0.15, exposure: 1.55, saturation: 0.78, warm: "#E4E2DA", cool: "#3E5C76", ...o };
    case "night":
      return { ...base, sun: { pos: sunPos(1), color: "#8FA2C0", intensity: 0, shadow: 13, target }, hemi: { sky: "#3C4A60", ground: "#3A3024", intensity: 1.7 }, ambient: 0.06, exposure: 2.2, saturation: 0.85, bloom: 0.35, bloomThreshold: 1.1, ...o };
  }
};

// ---------------------------------------------------------------- the room
export const GenevaRoom: React.FC<{ preset: Preset; t: number; k?: number; shafts?: number; opts?: RoomOpts; children?: React.ReactNode }> = ({ preset, t, k = 0, shafts, opts = {}, children }) => {
  const R = ROOM;
  const W = R.x1 - R.x0, D = R.z1 - R.z0;
  const sky: Sky = preset === "afternoon" ? "afternoon" : preset;
  const paint = "#D3CDBE";
  const wallMats = useMemo(() => {
    const m = (len: number, off: number) => mat({ map: wallTex(paint, [len / 3.2, 1], [off, 0]), roughness: 0.82 });
    // window wall uses ShapeGeometry UVs in metres
    const win = mat({ map: wallTex(paint, [1 / 3.2, 1 / 6], [0.5 - (0.85 - R.x0) / 3.2, 0]), roughness: 0.82 });
    return { win, far: m(W, 0.12), short: m(D, 0.3) };
  }, [W, D, R.x0]);
  const floor = useMemo(() => mat({ map: parquetTex([W / 1.2, D / 1.2]), roughness: 0.34 }), [W, D]);
  const carpet = useMemo(() => {
    const cw = 13.4, cd = 9.6;
    const m = mat({ map: carpetTex(cw, cd), roughness: 0.97, bumpMap: weaveTex("carpet", [cw * 6, cd * 6], 2), bumpScale: 0.6, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
    return { m, cw, cd };
  }, []);
  const ceil = useMemo(() => mat({ color: "#E6E1D6", roughness: 0.95, map: cofferTex() }), []);
  const beam = useMemo(() => mat({ color: "#DDD7CA", roughness: 0.9 }), []);
  const frame = useMemo(() => mat({ color: "#E4DED0", roughness: 0.55 }), []);
  const reveal = useMemo(() => mat({ color: "#D9D3C4", roughness: 0.9 }), []);
  const sill = useMemo(() => mat({ color: "#C9C2B2", roughness: 0.6 }), []);
  const glass = useMemo(() => new THREE.MeshPhysicalMaterial({ color: "#DDE6EA", transparent: true, opacity: 0.1, roughness: 0.05, depthWrite: false }), []);
  const drape = useMemo(() => mat({ color: "#8E8466", roughness: 0.93, map: weaveTex("drape", [4, 8], 2), side: THREE.DoubleSide }), []);
  const cloth = useMemo(() => mat({ color: "#5B6D58", roughness: 0.96, map: weaveTex("baize", [3, 3], 2) }), []);
  const door = useMemo(() => woodMat("#4E321F", 0.4, [1, 2]), []);
  const brass = useMemo(() => mat({ color: "#A88C55", roughness: 0.32, metalness: 0.85 }), []);
  const outside = useMemo(() => new THREE.MeshBasicMaterial({ map: outsideTex(sky), toneMapped: false, fog: false }), [sky]);
  // outside brightness: the view must read as daylight but not bloom into flat white
  outside.color.setScalar(preset === "afternoon" ? 1.25 : preset === "morning" ? 1.1 : preset === "evening" ? 0.75 : preset === "dawn" ? 0.85 : 0.6);
  const winWall = useMemo(() => holeWallGeo(W, R.h, WINDOWS.map((x) => ({ x: x - R.x0, w: WIN.w, y0: WIN.y0, y1: WIN.y1 }))), [W, R.h, R.x0]);
  const pulled = opts.pulled ?? [];
  const shaftK = shafts ?? (preset === "afternoon" ? 0.14 : preset === "morning" ? 0.06 : 0);
  const lamp = opts.lamp ?? (preset === "night" ? 1 : 0);
  // beams across the room at the piers
  const beams = [-8.75, ...WINDOWS.map((x) => x + 1.6)].filter((x) => x > R.x0 + 0.2 && x < R.x1 - 0.2);
  return (
    <group>
      {/* floor + carpet */}
      <mesh rotation-x={-Math.PI / 2} material={floor} receiveShadow>
        <planeGeometry args={[W, D]} />
      </mesh>
      <mesh position={[-0.9, 0.006, 0]} material={carpet.m} receiveShadow>
        <boxGeometry args={[carpet.cw, 0.012, carpet.cd]} />
      </mesh>
      {/* ceiling with beams and coffers */}
      <mesh position={[(R.x0 + R.x1) / 2, R.h, 0]} rotation-x={Math.PI / 2} material={ceil} receiveShadow>
        <planeGeometry args={[W, D]} />
      </mesh>
      {beams.map((x, i) => (
        <mesh key={"bm" + i} position={[x, R.h - 0.2, 0]} material={beam} castShadow receiveShadow>
          <boxGeometry args={[0.36, 0.4, D]} />
        </mesh>
      ))}
      {[-2.0, 2.0].map((z, i) => (
        <mesh key={"bz" + i} position={[(R.x0 + R.x1) / 2, R.h - 0.13, z]} material={beam} castShadow receiveShadow>
          <boxGeometry args={[W, 0.26, 0.26]} />
        </mesh>
      ))}
      {/* cornice steps around the perimeter */}
      {[[0.06, 0.34], [0.14, 0.2], [0.22, 0.08]].map(([dd, hh], i) => (
        <group key={"cn" + i}>
          <mesh position={[(R.x0 + R.x1) / 2, R.h - hh / 2, R.z1 - dd / 2]} material={beam} receiveShadow castShadow><boxGeometry args={[W, hh, dd]} /></mesh>
          <mesh position={[(R.x0 + R.x1) / 2, R.h - hh / 2, R.z0 + dd / 2]} material={beam} receiveShadow castShadow><boxGeometry args={[W, hh, dd]} /></mesh>
          <mesh position={[R.x0 + dd / 2, R.h - hh / 2, 0]} material={beam} receiveShadow castShadow><boxGeometry args={[dd, hh, D]} /></mesh>
          <mesh position={[R.x1 - dd / 2, R.h - hh / 2, 0]} material={beam} receiveShadow castShadow><boxGeometry args={[dd, hh, D]} /></mesh>
        </group>
      ))}
      {/* window wall (inner face) + an outer shell so the sun only enters through the openings */}
      <mesh geometry={winWall} material={wallMats.win} position={[R.x0, 0, R.z0]} receiveShadow castShadow />
      <mesh geometry={winWall} material={reveal} position={[R.x0 + W, 0, R.z0 - WALL_T]} rotation-y={Math.PI} castShadow />
      {/* other walls */}
      <mesh position={[(R.x0 + R.x1) / 2, R.h / 2, R.z1]} rotation-y={Math.PI} material={wallMats.far} receiveShadow castShadow>
        <planeGeometry args={[W, R.h]} />
      </mesh>
      <mesh position={[R.x0, R.h / 2, 0]} rotation-y={Math.PI / 2} material={wallMats.short} receiveShadow castShadow>
        <planeGeometry args={[D, R.h]} />
      </mesh>
      <mesh position={[R.x1, R.h / 2, 0]} rotation-y={-Math.PI / 2} material={wallMats.short} receiveShadow castShadow>
        <planeGeometry args={[D, R.h]} />
      </mesh>
      {/* tall double doors in the open-end wall */}
      <group position={[R.x1 - 0.02, 0, 0]} rotation-y={-Math.PI / 2}>
        <mesh position={[0, 1.75, 0]} material={frame} castShadow receiveShadow>
          <boxGeometry args={[2.1, 3.5, 0.04]} />
        </mesh>
        {[-0.48, 0.48].map((x, i) => (
          <group key={i} position={[x, 0, 0.04]}>
            <mesh position={[0, 1.66, 0]} material={door} castShadow receiveShadow>
              <boxGeometry args={[0.92, 3.3, 0.05]} />
            </mesh>
            {[0.75, 2.3].map((y, j) => (
              <mesh key={j} position={[0, y, 0.03]} material={door} castShadow receiveShadow>
                <boxGeometry args={[0.66, j ? 1.6 : 1.0, 0.014]} />
              </mesh>
            ))}
            <mesh position={[i ? -0.38 : 0.38, 1.1, 0.06]} material={brass} castShadow>
              <boxGeometry args={[0.02, 0.16, 0.02]} />
            </mesh>
          </group>
        ))}
      </group>
      {WINDOWS.map((x, i) => (
        <group key={"w" + i}>
          <TallWindow x={x} frame={frame} reveal={reveal} glass={glass} sill={sill} />
          <Drape x={x - WIN.w / 2 - 0.36} z={R.z0 + 0.16} w={0.62} h={5.3} m={drape} t={t} seed={i * 3 + 1} />
          <Drape x={x + WIN.w / 2 + 0.36} z={R.z0 + 0.16} w={0.62} h={5.3} m={drape} t={t} seed={i * 3 + 2} />
          {/* pelmet board */}
          <mesh position={[x, 5.45, R.z0 + 0.2]} material={door} castShadow receiveShadow>
            <boxGeometry args={[WIN.w + 1.5, 0.28, 0.1]} />
          </mesh>
        </group>
      ))}
      {/* the view outside (unlit) */}
      <mesh position={[-0.75, 3.0, R.z0 - 9]} material={outside}>
        <planeGeometry args={[44, 22]} />
      </mesh>
      <UTable cloth={cloth} />
      <Chairs pulled={pulled} />
      <Settings opts={opts} />
      <Desk lamp={lamp} sheet={!!opts.sheet} data={opts.sheetData} />
      <SideDesks />
      {opts.delegates ? <Delegates t={t} seats={DELEGATE_SEATS} opts={opts.delegates} seatPoint={seatPointD} topY={TOPY} listenAt={LISTEN_AT} /> : null}
      <Shafts dir={sunDir(preset, k).negate()} k={shaftK} t={t} color={preset === "afternoon" ? "#FFE2B8" : "#E6EEF4"} />
      {children}
    </group>
  );
};
