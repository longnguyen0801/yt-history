// b03 Part 3 · procedural ships for the boarding scenes. No hull numbers, names, flags, banners or guns (R9: unsourced or
// excluded). Hulls are lofted from sections (not boxes): rounded bilge, sheer, flare, weathered plating texture.
//  - LST (U-P3-1, photo of LST-516 at Hải Phòng 10/1954): light grey hull, two bow doors swung fully open to the sides, the
//    ramp lowered onto a riveted steel pontoon at the water, the tank deck opening behind. Superstructure aft (class shape,
//    general knowledge of the LST-542 class: length ~100 m, beam ~15 m).
//  - ShipSide: generic steel hull seen low and close (side plating, rubbing strake, rails, scuppers), no markings
//    (coordinator ruling 4/12: do not model the French landing craft in detail).
//  - VictoryShip: Victory-type cargo ship silhouette offshore (Kiliński = ex-Mexico Victory, U-P3-7): raked stem, cruiser
//    stern, midship house, one funnel, kingposts and booms; neutral dark hull, no name, no flag, no company colours.
import React, { useMemo } from "react";
import * as THREE from "three";
import { rng, shade } from "../../../../components/battle3d/tex";

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

// ---------------------------------------------------------------- weathered plating
const plateTexCache: Record<string, THREE.Texture> = {};
/** 8 m × 8 m tile: plate seams, weld lines, faint rust streaks running down from seams; grey base `c` */
export const plating = (c: string, rust = 0.5) => {
  const key = c + rust;
  if (plateTexCache[key]) return plateTexCache[key];
  const N = 512, cv = document.createElement("canvas");
  cv.width = cv.height = N;
  const g = cv.getContext("2d")!;
  const r = rng(c.length * 13 + Math.round(rust * 10));
  g.fillStyle = c;
  g.fillRect(0, 0, N, N);
  // plates: 2 m high rows, 6–8 m long, each with its own slight tone
  for (let row = 0; row < 4; row++) {
    let x = -r() * 100;
    while (x < N) {
      const w = 160 + r() * 80;
      g.fillStyle = shade(c, 0.97 + r() * 0.05).getStyle();
      g.fillRect(x, row * 128, w, 128);
      x += w;
    }
  }
  // fine paint grain and faint grime patches (low contrast: big blobs read as camouflage)
  for (let i = 0; i < 9000; i++) {
    g.fillStyle = r() < 0.5 ? "rgba(0,0,0,0.05)" : "rgba(255,255,255,0.04)";
    g.fillRect(r() * N, r() * N, 1 + r() * 2, 1);
  }
  for (let i = 0; i < 30; i++) {
    g.globalAlpha = 0.025 + r() * 0.03;
    g.fillStyle = "#1A1A1A";
    g.beginPath();
    g.ellipse(r() * N, r() * N, 20 + r() * 60, 6 + r() * 14, 0, 0, Math.PI * 2);
    g.fill();
  }
  g.globalAlpha = 1;
  // seams
  g.fillStyle = "rgba(20,22,24,0.3)";
  for (let row = 0; row <= 4; row++) g.fillRect(0, row * 128, N, 1);
  for (let i = 0; i < 9; i++) g.fillRect(r() * N, Math.floor(r() * 4) * 128, 1, 128);
  // rust / grime streaks running down
  for (let i = 0; i < 70 * rust; i++) {
    const x = r() * N, y = Math.floor(r() * 4) * 128 + 2, h = 30 + r() * 110;
    const grd = g.createLinearGradient(0, y, 0, y + h);
    grd.addColorStop(0, `rgba(${96 + r() * 30},${58 + r() * 20},${36},${0.45 * rust + 0.1})`);
    grd.addColorStop(1, "rgba(90,60,40,0)");
    g.fillStyle = grd;
    g.fillRect(x, y, 2 + r() * 4, h);
  }
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 8;
  plateTexCache[key] = t;
  return t;
};

/** hull side material: plating texture (world-metre UVs / 8) + a dark boot-top band and dark fouling below the waterline */
const hullMat = (c: string, rust: number, wl: number) => {
  const m = new THREE.MeshStandardMaterial({ map: plating(c, rust), roughness: 0.78, metalness: 0.15 });
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uWL = { value: wl };
    sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nvarying float vY;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvY = position.y;");
    sh.fragmentShader = sh.fragmentShader
      .replace("#include <common>", "#include <common>\nvarying float vY;\nuniform float uWL;")
      .replace(
        "#include <map_fragment>",
        `#include <map_fragment>
        float boot = smoothstep(uWL + 0.55, uWL + 0.5, vY);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.055, 0.058, 0.06), boot);
        float foul = smoothstep(uWL + 0.08, uWL - 0.15, vY);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.09, 0.1, 0.07), foul * 0.8);`,
      );
  };
  m.customProgramCacheKey = () => "hull-" + wl;
  return m;
};

// ---------------------------------------------------------------- lofted hull
export type HullSpec = {
  /** stern x and bow x (m) */
  x0: number;
  x1: number;
  /** half breadth at x (deck edge), 0 at the stem */
  hb: (x: number, y: number) => number;
  /** deck height at x (sheer) */
  deck: (x: number) => number;
  /** keel height at x */
  keel: (x: number) => number;
  /** bilge sharpness (superellipse exponent, 2 = round, 6 = boxy) */
  n: number;
  stations: number;
  ring: number;
};
/** shell from deck edge (port) round the bottom to deck edge (starboard), per station; plus the deck. UVs in metres. */
export const loftHull = (S: HullSpec) => {
  const pos: number[] = [], uv: number[] = [], idx: number[] = [];
  const R = S.ring;
  for (let i = 0; i <= S.stations; i++) {
    const x = S.x0 + ((S.x1 - S.x0) * i) / S.stations;
    const yd = S.deck(x), yk = S.keel(x);
    const yb = yk + (yd - yk) * 0.35; // bilge turns below this
    for (let j = 0; j <= R; j++) {
      // j: 0 = port deck edge … R/2 = keel … R = starboard deck edge
      const half = j <= R / 2 ? j / (R / 2) : (R - j) / (R / 2); // 0 at deck edge -> 1 at keel
      const side = j <= R / 2 ? 1 : -1;
      let y: number, w: number;
      const sideFrac = 0.45;
      if (half < sideFrac) {
        y = yd - (yd - yb) * (half / sideFrac);
        w = 1;
      } else {
        const ph = ((half - sideFrac) / (1 - sideFrac)) * (Math.PI / 2);
        w = Math.pow(Math.cos(ph), 2 / S.n);
        y = yb - (yb - yk) * Math.pow(Math.sin(ph), 2 / S.n);
      }
      const z = side * S.hb(x, y) * w;
      pos.push(x, y, z);
      uv.push(x / 8, (y + side * 0.0) / 8 + (side < 0 ? 0.37 : 0));
    }
  }
  const W = R + 1;
  for (let i = 0; i < S.stations; i++)
    for (let j = 0; j < R; j++) {
      const a = i * W + j, b = a + W;
      idx.push(a, a + 1, b, a + 1, b + 1, b);
    }
  const shell = new THREE.BufferGeometry();
  shell.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  shell.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  shell.setIndex(idx);
  shell.computeVertexNormals();
  // deck: strips between the two deck edges
  const dp: number[] = [], du: number[] = [], di: number[] = [];
  for (let i = 0; i <= S.stations; i++) {
    const x = S.x0 + ((S.x1 - S.x0) * i) / S.stations;
    const yd = S.deck(x), h = S.hb(x, yd);
    dp.push(x, yd, h, x, yd, -h);
    du.push(x / 4, h / 4, x / 4, -h / 4);
    if (i) {
      const k = i * 2;
      di.push(k - 2, k - 1, k, k - 1, k + 1, k);
    }
  }
  const deck = new THREE.BufferGeometry();
  deck.setAttribute("position", new THREE.Float32BufferAttribute(dp, 3));
  deck.setAttribute("uv", new THREE.Float32BufferAttribute(du, 2));
  deck.setIndex(di);
  deck.computeVertexNormals();
  return { shell, deck };
};

let deckTex: THREE.Texture | null = null;
const deckPlates = () => {
  if (deckTex) return deckTex;
  const N = 256, c = document.createElement("canvas");
  c.width = c.height = N;
  const g = c.getContext("2d")!;
  const r = rng(3);
  g.fillStyle = "#5E6264";
  g.fillRect(0, 0, N, N);
  for (let i = 0; i < 120; i++) {
    g.globalAlpha = 0.08;
    g.fillStyle = r() < 0.5 ? "#000" : "#fff";
    g.fillRect(r() * N, r() * N, 10 + r() * 40, 4 + r() * 20);
  }
  g.globalAlpha = 1;
  g.fillStyle = "rgba(20,20,20,0.5)";
  for (let k = 0; k <= 4; k++) g.fillRect(0, k * 64, N, 1);
  for (let k = 0; k <= 2; k++) g.fillRect(k * 128, 0, 1, N);
  deckTex = new THREE.CanvasTexture(c);
  deckTex.colorSpace = THREE.SRGBColorSpace;
  deckTex.wrapS = deckTex.wrapT = THREE.RepeatWrapping;
  return deckTex;
};

/** guard rail along a polyline: stanchions every 1.5 m, two wire rails (dark thin tubes) */
const railGeo = (pts: THREE.Vector3[], h = 1.0) => {
  const geos: THREE.BufferGeometry[] = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i], b = pts[i + 1], L = a.distanceTo(b);
    const n = Math.max(1, Math.round(L / 1.5));
    for (let k = 0; k < n; k++) {
      const p = a.clone().lerp(b, k / n);
      const s = new THREE.CylinderGeometry(0.025, 0.025, h, 5);
      s.translate(p.x, p.y + h / 2, p.z);
      geos.push(s);
    }
    for (const hh of [h * 0.5, h]) {
      const t = new THREE.CylinderGeometry(0.014, 0.014, L, 4);
      t.rotateZ(Math.PI / 2);
      const q = new THREE.Quaternion().setFromUnitVectors(V(1, 0, 0), b.clone().sub(a).normalize());
      t.applyQuaternion(q);
      const m = a.clone().add(b).multiplyScalar(0.5);
      t.translate(m.x, m.y + hh, m.z);
      geos.push(t);
    }
  }
  return mergeGeos(geos);
};
/** minimal merge (positions + normals + index) to keep draw calls low */
export const mergeGeos = (geos: THREE.BufferGeometry[]) => {
  const pos: number[] = [], nor: number[] = [], uv: number[] = [], idx: number[] = [];
  let off = 0;
  for (const g0 of geos) {
    const g = g0.index ? g0 : g0;
    const p = g.attributes.position, n = g.attributes.normal, u = g.attributes.uv;
    for (let i = 0; i < p.count; i++) {
      pos.push(p.getX(i), p.getY(i), p.getZ(i));
      nor.push(n.getX(i), n.getY(i), n.getZ(i));
      uv.push(u ? u.getX(i) : 0, u ? u.getY(i) : 0);
    }
    if (g.index) for (let i = 0; i < g.index.count; i++) idx.push(g.index.getX(i) + off);
    else for (let i = 0; i < p.count; i++) idx.push(i + off);
    off += p.count;
    g.dispose();
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  out.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  out.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  out.setIndex(idx);
  return out;
};
const boxAt = (w: number, h: number, d: number, x: number, y: number, z: number, ry = 0) => {
  const b = new THREE.BoxGeometry(w, h, d);
  if (ry) b.rotateY(ry);
  b.translate(x, y, z);
  return b;
};
const cylAt = (r0: number, r1: number, h: number, x: number, y: number, z: number, seg = 10) => {
  const c = new THREE.CylinderGeometry(r0, r1, h, seg);
  c.translate(x, y, z);
  return c;
};

// ---------------------------------------------------------------- LST
/** LST, bow at x = 0 (hinge plane of the bow doors), hull towards -x; water at y = 0. Ramp lands at x = rampX (y = rampY). */
export const LST_DECK_Y = 1.55; // tank deck floor at the bow opening
const LST_L = 100, LST_B = 15.2;
export const LST: React.FC<{ rampX: number; rampY: number }> = ({ rampX, rampY }) => {
  const built = useMemo(() => {
    const deck = (x: number) => 6.2 + Math.max(0, (x + 12) / 12) * 0.5; // slight sheer forward
    const S: HullSpec = {
      x0: -LST_L,
      x1: 0,
      hb: (x) => {
        const half = LST_B / 2;
        if (x < -LST_L + 8) return half * (0.82 + 0.18 * Math.sqrt(Math.max(0, (x + LST_L) / 8)));
        return half;
      },
      deck,
      keel: (x) => -2.0 + Math.max(0, (x + 25) / 25) * 0.9,
      n: 6,
      stations: 120,
      ring: 40,
    };
    const { shell, deck: dk } = loftHull(S);
    // bow doors: each leaf = half of an elliptical bow (x 0 → 6.5), hinged vertically at (0, ±B/2), swung open ~105°
    const leaf = (side: 1 | -1) => {
      const pos: number[] = [], uv: number[] = [], idx: number[] = [];
      const NA = 18, NY = 10, y0 = 0.25, y1 = deck(0);
      for (let i = 0; i <= NA; i++) {
        const a = (i / NA) * (Math.PI / 2); // 0 at the hinge (side) → π/2 at the centreline
        for (let j = 0; j <= NY; j++) {
          const y = y0 + ((y1 - y0) * j) / NY;
          const flare = 1 + (y - y0) * 0.012;
          const px = Math.sin(a) * 6.2 * flare, pz = side * Math.cos(a) * (LST_B / 2) * flare;
          // local to the hinge
          pos.push(px, y, pz - side * (LST_B / 2));
          uv.push((a * LST_B) / 16, y / 8);
        }
      }
      for (let i = 0; i < NA; i++)
        for (let j = 0; j < NY; j++) {
          const a = i * (NY + 1) + j, b = a + NY + 1;
          if (side > 0) idx.push(a, a + 1, b, a + 1, b + 1, b);
          else idx.push(a, b, a + 1, a + 1, b, b + 1);
        }
      const g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
      g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
      g.setIndex(idx);
      g.computeVertexNormals();
      return g;
    };
    // bow bulkhead at x = 0 with the door opening (4.6 m wide, ~4.4 m high above the tank deck)
    const bh = new THREE.Shape();
    const yd0 = deck(0);
    bh.moveTo(-LST_B / 2, -2);
    bh.lineTo(LST_B / 2, -2);
    bh.lineTo(LST_B / 2, yd0);
    bh.lineTo(-LST_B / 2, yd0);
    bh.closePath();
    const hole = new THREE.Path();
    hole.moveTo(-2.4, LST_DECK_Y);
    hole.lineTo(2.4, LST_DECK_Y);
    hole.lineTo(2.4, LST_DECK_Y + 4.3);
    hole.lineTo(-2.4, LST_DECK_Y + 4.3);
    hole.closePath();
    bh.holes.push(hole);
    const bulk = new THREE.ExtrudeGeometry(bh, { depth: 0.3, bevelEnabled: false });
    bulk.rotateY(Math.PI / 2);
    bulk.translate(-0.3, 0, 0);
    // world-metre UVs for the bulkhead
    const bp = bulk.attributes.position;
    const buv: number[] = [];
    for (let i = 0; i < bp.count; i++) buv.push(bp.getZ(i) / 8, bp.getY(i) / 8);
    bulk.setAttribute("uv", new THREE.Float32BufferAttribute(buv, 2));
    // lower forefoot below the doors (fixed): a rounded skirt from y -2 to 0.25
    const ff: THREE.BufferGeometry[] = [];
    {
      const pts: THREE.Vector2[] = [];
      const fs = new THREE.Shape();
      fs.moveTo(0, -LST_B / 2);
      for (let i = 0; i <= 16; i++) {
        const a = (i / 16) * Math.PI;
        fs.lineTo(Math.sin(a) * 6.0, -Math.cos(a) * (LST_B / 2));
      }
      fs.closePath();
      void pts;
      const e = new THREE.ExtrudeGeometry(fs, { depth: 2.2, bevelEnabled: false });
      e.rotateX(-Math.PI / 2);
      e.translate(0, -2.0, 0);
      ff.push(e);
    }
    // superstructure aft (deckhouse, bridge, mast), vents and bollards on deck (generic class shape)
    const sup: THREE.BufferGeometry[] = [];
    const ya = deck(-80);
    sup.push(boxAt(16, 3.0, 12.5, -84, ya + 1.5, 0));
    sup.push(boxAt(11, 2.8, 10, -86, ya + 4.4, 0));
    sup.push(boxAt(6, 2.4, 8.5, -87, ya + 7.0, 0));
    sup.push(cylAt(0.22, 0.3, 11, -86, ya + 13.5, 0, 8));
    sup.push(boxAt(3.2, 0.12, 0.12, -86, ya + 16.5, 0));
    for (const z of [-4.6, 4.6]) sup.push(cylAt(0.55, 0.55, 2.2, -77, ya + 1.1, z, 10));
    // mushroom vents, deck fittings forward
    const fit: THREE.BufferGeometry[] = [];
    for (const [x, z] of [[-8, 5.5], [-8, -5.5], [-30, 5.8], [-30, -5.8], [-55, 5.8], [-55, -5.8]]) {
      fit.push(cylAt(0.18, 0.18, 0.7, x, deck(x) + 0.35, z, 8));
      fit.push(cylAt(0.4, 0.4, 0.18, x, deck(x) + 0.75, z, 10));
    }
    for (const [x, z] of [[-3, 6.6], [-3, -6.6], [-20, 6.6], [-20, -6.6]]) {
      fit.push(cylAt(0.2, 0.22, 0.55, x - 0.35, deck(x) + 0.27, z, 10));
      fit.push(cylAt(0.2, 0.22, 0.55, x + 0.35, deck(x) + 0.27, z, 10));
    }
    // rails along both deck edges and across the bow
    const railPts = (side: number) => {
      const out: THREE.Vector3[] = [];
      for (let x = -LST_L + 4; x <= -0.4; x += 6) out.push(V(x, deck(x), side * (S.hb(x, deck(x)) - 0.15)));
      return out;
    };
    const rails = mergeGeos([railGeo(railPts(1)), railGeo(railPts(-1)), railGeo([V(-0.4, deck(0), -LST_B / 2 + 0.2), V(-0.4, deck(0), LST_B / 2 - 0.2)])]);
    // rubbing strake (a half-round bar along the hull at the deck edge) and scupper streaks are in the texture
    const strake = (side: number) => {
      const pts: THREE.Vector3[] = [];
      for (let x = -LST_L + 2; x <= 0; x += 4) pts.push(V(x, deck(x) - 0.25, side * (S.hb(x, deck(x)) + 0.04)));
      return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 60, 0.09, 6, false);
    };
    // ramp: 4.6 m wide steel ramp with side curbs and cross cleats, hinged at the tank-deck lip
    const rampLen = Math.hypot(rampX, LST_DECK_Y - rampY);
    const ramp: THREE.BufferGeometry[] = [boxAt(rampLen, 0.22, 4.5, rampLen / 2, -0.11, 0)];
    for (const z of [-2.3, 2.3]) ramp.push(boxAt(rampLen, 0.32, 0.12, rampLen / 2, 0.05, z));
    for (let k = 0.5; k < rampLen - 0.3; k += 0.38) ramp.push(boxAt(0.05, 0.05, 4.3, k, 0.02, 0));
    // dark tank deck behind the opening
    const tank: THREE.BufferGeometry[] = [boxAt(40, 0.2, 9, -20.3, LST_DECK_Y - 0.1, 0), boxAt(40, 0.2, 9, -20.3, LST_DECK_Y + 4.6, 0)];
    for (const z of [-4.6, 4.6]) tank.push(boxAt(40, 4.8, 0.2, -20.3, LST_DECK_Y + 2.3, z));
    tank.push(boxAt(0.2, 4.8, 9, -40, LST_DECK_Y + 2.3, 0));
    // bulkhead detail: heavy frame round the door opening, vertical stiffeners, a horizontal web, hinge posts
    const det: THREE.BufferGeometry[] = [
      boxAt(0.35, 0.35, 5.6, 0.12, LST_DECK_Y + 4.45, 0),
      boxAt(0.35, 4.6, 0.35, 0.12, LST_DECK_Y + 2.2, 2.6),
      boxAt(0.35, 4.6, 0.35, 0.12, LST_DECK_Y + 2.2, -2.6),
      boxAt(0.22, 0.25, LST_B - 0.6, 0.08, yd0 - 0.6, 0),
    ];
    for (const z of [3.6, 5.0, 6.4]) for (const sg of [-1, 1]) det.push(boxAt(0.18, yd0 + 0.6, 0.16, 0.06, (yd0 - 0.6) / 2, sg * z));
    for (const sg of [-1, 1]) {
      det.push(cylAt(0.28, 0.28, yd0 - 0.2, 0.05, (yd0 + 0.2) / 2, sg * (LST_B / 2 - 0.1), 12));
      for (const y of [1.2, 3.4, 5.6]) det.push(boxAt(0.6, 0.3, 0.5, 0.3, y, sg * (LST_B / 2 - 0.2)));
    }
    // inner ribs of each door leaf (local to the hinge, on the concave inner face)
    const ribs = (side: 1 | -1) => {
      const out: THREE.BufferGeometry[] = [];
      for (const y of [1.3, 2.9, 4.5, 5.9]) {
        const pts: THREE.Vector3[] = [];
        for (let i = 0; i <= 12; i++) {
          const a = (i / 12) * (Math.PI / 2) * 0.96;
          const fl = 1 + (y - 0.25) * 0.012;
          pts.push(V(Math.sin(a) * 6.2 * fl * 0.975, y, side * Math.cos(a) * (LST_B / 2) * fl * 0.975 - side * (LST_B / 2)));
        }
        out.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, 0.09, 5, false));
      }
      return mergeGeos(out);
    };
    return { det: mergeGeos(det), ribsP: ribs(1), ribsS: ribs(-1), shell, dk, leafP: leaf(1), leafS: leaf(-1), bulk, ff: mergeGeos(ff), sup: mergeGeos(sup), fit: mergeGeos(fit), rails, strakeP: strake(1), strakeS: strake(-1), ramp: mergeGeos(ramp), rampLen, tank: mergeGeos(tank) };
  }, [rampX, rampY]);
  const mats = useMemo(() => {
    const grey = "#6A747C";
    return {
      hull: hullMat(grey, 1.0, 0),
      plate: new THREE.MeshStandardMaterial({ map: plating(grey, 0.4), roughness: 0.8, metalness: 0.15, side: THREE.DoubleSide }),
      deck: new THREE.MeshStandardMaterial({ map: deckPlates(), roughness: 0.9 }),
      sup: new THREE.MeshStandardMaterial({ map: plating("#9AA0A4", 0.25), roughness: 0.8 }),
      dark: new THREE.MeshStandardMaterial({ color: "#2A2C2D", roughness: 0.9, metalness: 0.2 }),
      ramp: new THREE.MeshStandardMaterial({ map: deckPlates(), color: "#A6A8A6", roughness: 0.75, metalness: 0.3 }),
      tank: new THREE.MeshStandardMaterial({ color: "#2B2D2E", roughness: 0.95, side: THREE.DoubleSide }),
    };
  }, []);
  const ang = Math.atan2(LST_DECK_Y - rampY, built.rampLen > 0 ? rampX : 1);
  return (
    <group>
      <mesh geometry={built.shell} material={mats.hull} castShadow receiveShadow />
      <mesh geometry={built.dk} material={mats.deck} receiveShadow />
      <mesh geometry={built.bulk} material={mats.plate} castShadow receiveShadow />
      <mesh geometry={built.ff} material={mats.hull} receiveShadow />
      <mesh geometry={built.sup} material={mats.sup} castShadow receiveShadow />
      <mesh geometry={built.fit} material={mats.sup} castShadow />
      <mesh geometry={built.rails} material={mats.dark} castShadow />
      <mesh geometry={built.strakeP} material={mats.dark} />
      <mesh geometry={built.strakeS} material={mats.dark} />
      <mesh geometry={built.tank} material={mats.tank} receiveShadow />
      {/* bow doors swung fully open, hinged at the bow corners */}
      <group position={[0, 0, LST_B / 2]} rotation={[0, -1.25, 0]}>
        <mesh geometry={built.leafP} material={mats.plate} castShadow receiveShadow />
        <mesh geometry={built.ribsP} material={mats.plate} castShadow />
      </group>
      <group position={[0, 0, -LST_B / 2]} rotation={[0, 1.25, 0]}>
        <mesh geometry={built.leafS} material={mats.plate} castShadow receiveShadow />
        <mesh geometry={built.ribsS} material={mats.plate} castShadow />
      </group>
      <mesh geometry={built.det} material={mats.plate} castShadow receiveShadow />
      {/* ramp from the tank-deck lip down to the pontoon */}
      <group position={[-0.25, LST_DECK_Y, 0]} rotation={[0, 0, -ang]}>
        <mesh geometry={built.ramp} material={mats.ramp} castShadow receiveShadow />
      </group>
    </group>
  );
};

// ---------------------------------------------------------------- generic ship side seen low and close
/** a ~60 m generic steel hull lying along x (bow at +x), deck at `deckY`, side facing +z; no markings */
export const SHIP_DECK = 3.6;
export const ShipSide: React.FC = () => {
  const built = useMemo(() => {
    const deck = (x: number) => SHIP_DECK + Math.max(0, (x - 18) / 12) ** 2 * 0.9 + Math.max(0, (-x - 22) / 10) ** 2 * 0.4;
    const S: HullSpec = {
      x0: -30,
      x1: 30,
      hb: (x, y) => {
        const half = 4.6;
        // raked stem: the bow line runs forward with height (no flat box end)
        const xs = x + (SHIP_DECK - y) * 0.55;
        const bowK = xs > 14 ? Math.sqrt(Math.max(0, 1 - ((xs - 14) / 16) ** 2)) : 1;
        const sternK = x < -22 ? Math.sqrt(Math.max(0.0, 1 - ((-22 - x) / 8.6) ** 2)) * 0.85 + 0.15 * Math.max(0, 1 + (x + 22) / 8) : 1;
        return half * Math.max(0.02, bowK * (0.9 + 0.1 * Math.min(1, (y + 1) / 4))) * Math.max(0.12, sternK);
      },
      deck,
      keel: () => -1.6,
      n: 4,
      stations: 90,
      ring: 36,
    };
    const { shell, deck: dk } = loftHull(S);
    const railPts = (side: number) => {
      const out: THREE.Vector3[] = [];
      for (let x = -29; x <= 27; x += 2) out.push(V(x, deck(x), side * (S.hb(x, deck(x)) - 0.1)));
      return out;
    };
    const rails = mergeGeos([railGeo(railPts(1), 1.05), railGeo(railPts(-1), 1.05)]);
    const strake = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Array.from({ length: 30 }, (_, i) => -29 + i * 2).filter((x) => x < 28).map((x) => V(x, deck(x) - 0.35, S.hb(x, deck(x)) + 0.05))), 80, 0.1, 6, false);
    // deckhouse aft, a short mast, hatch coaming, bollards
    const sup = mergeGeos([boxAt(9, 2.6, 6.4, -21, SHIP_DECK + 1.3, 0), boxAt(5.5, 2.2, 5.2, -22, SHIP_DECK + 3.7, 0), cylAt(0.18, 0.22, 8, -18, SHIP_DECK + 4, 0, 8), boxAt(14, 0.9, 5.6, 2, SHIP_DECK + 0.45, 0)]);
    const fit = mergeGeos([[-12, 3.9], [8, 3.9], [20, 3.4]].flatMap(([x, z]) => [cylAt(0.17, 0.2, 0.5, x - 0.3, deck(x) + 0.25, z, 10), cylAt(0.17, 0.2, 0.5, x + 0.3, deck(x) + 0.25, z, 10)]));
    // portholes along the deckhouse side
    const ports = mergeGeos(Array.from({ length: 5 }, (_, i) => {
      const c = new THREE.CylinderGeometry(0.17, 0.17, 0.06, 14);
      c.rotateX(Math.PI / 2);
      c.translate(-24.5 + i * 1.6, SHIP_DECK + 1.6, 3.22);
      return c;
    }));
    return { shell, dk, rails, strake, sup, fit, ports };
  }, []);
  const mats = useMemo(
    () => ({
      hull: hullMat("#6E7472", 0.7, 0),
      deck: new THREE.MeshStandardMaterial({ map: deckPlates(), roughness: 0.9 }),
      sup: new THREE.MeshStandardMaterial({ map: plating("#A4A6A0", 0.35), roughness: 0.8 }),
      dark: new THREE.MeshStandardMaterial({ color: "#2A2C2D", roughness: 0.9, metalness: 0.2 }),
      glass: new THREE.MeshStandardMaterial({ color: "#1E2224", roughness: 0.2, metalness: 0.6 }),
    }),
    [],
  );
  return (
    <group>
      <mesh geometry={built.shell} material={mats.hull} castShadow receiveShadow />
      <mesh geometry={built.dk} material={mats.deck} receiveShadow />
      <mesh geometry={built.rails} material={mats.dark} castShadow />
      <mesh geometry={built.strake} material={mats.dark} />
      <mesh geometry={built.sup} material={mats.sup} castShadow receiveShadow />
      <mesh geometry={built.fit} material={mats.dark} castShadow />
      <mesh geometry={built.ports} material={mats.glass} />
    </group>
  );
};

// ---------------------------------------------------------------- Victory-type cargo ship (distant)
export const VictoryShip: React.FC = () => {
  const built = useMemo(() => {
    const L = 139, B = 18.9;
    const deck = (x: number) => 9 + Math.max(0, (x - 40) / 30) ** 2 * 2.2 + Math.max(0, (-x - 45) / 25) ** 2 * 1.0;
    const S: HullSpec = {
      x0: -L / 2,
      x1: L / 2,
      hb: (x, y) => {
        // raked stem: the bow line moves forward with height
        const xs = x - (y - 4) * 0.25;
        const bowK = xs > 30 ? Math.sqrt(Math.max(0, 1 - ((xs - 30) / (L / 2 - 30)) ** 1.6)) : 1;
        const sternK = x < -50 ? Math.sqrt(Math.max(0.02, 1 - ((-x - 50) / (L / 2 - 50 + 3)) ** 2)) : 1;
        return (B / 2) * Math.max(0.02, bowK) * sternK;
      },
      deck,
      keel: (x) => (x < -60 ? -8.5 + (x + 60) * -0.0 : -8.5),
      n: 4,
      stations: 140,
      ring: 36,
    };
    const { shell, deck: dk } = loftHull(S);
    const yd = 9;
    const house = mergeGeos([
      boxAt(26, 3, 16, -8, yd + 1.5, 0),
      boxAt(20, 2.8, 14, -8, yd + 4.4, 0),
      boxAt(12, 2.6, 13, -5, yd + 7.1, 0),
      boxAt(5, 2, 16.5, -3, yd + 7.9, 0),
    ]);
    const funnel = cylAt(2.1, 2.4, 7.5, -12, yd + 9.5, 0, 16);
    const masts: THREE.BufferGeometry[] = [];
    for (const x of [-52, -34, 18, 34, 50]) {
      masts.push(cylAt(0.35, 0.45, 12, x, yd + 6, -2.6, 8), cylAt(0.35, 0.45, 12, x, yd + 6, 2.6, 8), boxAt(0.3, 0.3, 5.6, x, yd + 11.6, 0));
      // derrick booms resting forward/aft at 30°
      const b = new THREE.CylinderGeometry(0.18, 0.22, 13, 6);
      b.rotateZ(x > 0 ? -1.1 : 1.1);
      b.translate(x + (x > 0 ? 5.5 : -5.5), yd + 4.5, 0);
      masts.push(b);
    }
    masts.push(cylAt(0.4, 0.5, 18, 8, yd + 13, 0, 8));
    const hatches = mergeGeos([-58, -43, -25, 10, 26, 42].map((x) => boxAt(9, 1.2, 9.5, x, yd + 0.6, 0)));
    return { shell, dk, house, funnel, masts: mergeGeos(masts), hatches };
  }, []);
  const mats = useMemo(
    () => ({
      hull: hullMat("#4A4F52", 0.6, 0),
      deck: new THREE.MeshStandardMaterial({ map: deckPlates(), roughness: 0.9 }),
      house: new THREE.MeshStandardMaterial({ map: plating("#B6B4AC", 0.35), roughness: 0.85 }),
      dark: new THREE.MeshStandardMaterial({ color: "#3A3C3C", roughness: 0.8 }),
    }),
    [],
  );
  return (
    <group>
      <mesh geometry={built.shell} material={mats.hull} castShadow receiveShadow />
      <mesh geometry={built.dk} material={mats.deck} />
      <mesh geometry={built.hatches} material={mats.dark} castShadow />
      <mesh geometry={built.house} material={mats.house} castShadow receiveShadow />
      <mesh geometry={built.funnel} material={mats.dark} castShadow />
      <mesh geometry={built.masts} material={mats.dark} castShadow />
    </group>
  );
};
