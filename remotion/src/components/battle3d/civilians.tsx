// Generic civilians and 1972 self-defence militia (tự vệ) for b02 Hà Nội, December 1972 (3/12/2026, R2).
// Wraps `Trooper` (troops.tsx) with a non-soldier `dressOpts.kit`, so NO 1954 field kit (belt, canteen, chest pockets,
// webbing, pack) is ever added. Garments are painted on the same continuous body by bind-pose position (hems below the
// waist, long coats), inflated as cloth, and the padded jacket is quilted.
// Never a real person: generic faces (faces.tsx), no names, no insignia, no badges, no armbands.
// Colours, cuts, headgear follow episodes/b02-hanoi-1972/visual-spec.md §8 (3/12/2026): worn, faded, layered; men in an
// indigo/olive padded jacket (áo bông) or a cast-off olive "đại cán" jacket (no insignia), hand-knit sweater worn UNDER a
// grey-dyed shirt, dark neck scarf; women in a square headscarf tied under the chin and black trousers; plain mũ cối
// (olive or light khaki), beret, soft peaked cap; strap sandals. NO red anywhere. Militia (tự vệ) = the same civilian
// clothes + plain mũ cối, no badge, no leaf camouflage, no armband (§8.4). The rifle type is unsourced (§8.4: generic
// wooden stock) -> `rifle` stays off. "medic" (white coat over the padded jacket) and "worker" (electrician/line repair,
// dark blue/olive + mũ cối) are UNVERIFIED (§8.5): options only, never used by default.
import React, { useCallback, useMemo, useRef } from "react";
import * as THREE from "three";
import { V3 } from "./Stage";
import { rng, shade } from "./tex";
import { buildWeapon } from "./weapons";
import { upgradeFace } from "./faces";
import { HaulBike, fistCentre } from "./kit2";
import {
  Trooper,
  DressOpts,
  Garment,
  Region,
  Surf,
  hang,
  attachWorld,
  piece,
  cm,
  wpos,
  holdHue,
  torsoZ,
  tubeMesh,
  dullBright,
  boneLocal,
  ikArm,
  orientHand,
  curlFingers,
  turnHead,
  gaitTime,
} from "./troops";

export type CivPreset = "man" | "daican" | "woman" | "sweater" | "medic" | "worker" | "militia" | "aircrew" | "groundcrew";
export type CivAction = "walk" | "stand" | "carry" | "dig" | "lookUp";
export type Headgear = "bare" | "cap" | "beret" | "scarf" | "bun" | "pith";

/** §8.6 palette (chosen for building, not measured): olive #5B5E3C, indigo #2F3A4A, earth brown #5A4632, faded black
 *  #2A2826, khaki #9A8F6E, grey #6E6E68; no red. Varied ±10% per figure ("worn, faded"). */
export const CIV_COLORS = {
  padded: ["#2F3A4A", "#2F3A4A", "#344052", "#5B5E3C", "#5A4632", "#2A2826"], // áo bông: mostly faded indigo ("xanh sĩ lâm")
  daican: ["#5B5E3C", "#666848", "#9A8F6E"], // cast-off officer's jacket, olive / khaki, faded
  // (light khaki trousers read as bare legs at dusk: khaki only on jackets/helmets)
  manTrousers: ["#5B5E3C", "#2F3A4A", "#2A2826", "#55554F", "#4A4632"],
  womanJacket: ["#2F3A4A", "#5A4632", "#2A2826", "#5B5E3C", "#4A4744"],
  womanTrousers: ["#1E1D1B", "#24221F"], // black
  // square headscarf: brown, dark blue, faded black — kept lighter than hair, or it reads as a bob haircut
  scarf: ["#5A4632", "#3A4658", "#4A4540", "#5E5246"],
  neckScarf: ["#6E665C", "#5A6272", "#7A6A58", "#5E5A52", "#4E5A50"], // lighter than the jackets so the scarf reads
  shirtGrey: ["#6E6E68", "#76746C", "#64655F"], // grey-dyed shirt over a hand-knit sweater
  knit: ["#4A4038", "#56504A", "#3E4450", "#5E5648"],
  medicCoat: "#CFC9BA", // dusty white (unverified, §8.5)
  worker: ["#2F3A4A", "#5B5E3C"], // unverified (§8.5)
  cap: ["#55524C", "#3E3A36", "#2F3A4A"],
  beret: ["#2A2826", "#2F3A4A", "#3A3733"],
};
/** pith helmet (mũ cối) colour: olive drab, no badge (militia; unit insignia not drawn) */
export const PITH = ["#5B5E3C", "#626446", "#9A8F6E"];

// ---- bind-pose heights of the base body (char_base_male.glb, metres, T-pose): pelvis 0.95, knee 0.54, spine_01 1.07,
// spine_02 1.18, spine_03 1.31, neck 1.52, Head bone 1.60, shoulder joint 1.455, wrist x ±0.706 ----
const smooth = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
export type Cut = { hem: number; cuff: number; padded: number; quilt?: number; flare?: number; wide?: number };
export const CUTS: Record<"padded" | "paddedW" | "daican" | "sweater" | "coat" | "work" | "suit" | "utility", Cut> = {
  // men's padded cotton jacket (áo bông): to the upper thigh, thick, stitched channels
  padded: { hem: 0.76, cuff: 0.67, padded: 1.25, quilt: 18, flare: 0.04, wide: 1.1 },
  // women's padded jacket: shorter (to the hip), fitted waist, wide black trousers below
  paddedW: { hem: 0.88, cuff: 0.67, padded: 1.0, quilt: 20, flare: 0.022, wide: 1.45 },
  // cast-off officer's jacket (áo đại cán): hip length, four pockets, turned-down collar, faded olive/khaki
  daican: { hem: 0.86, cuff: 0.69, padded: 0.45 },
  // grey-dyed shirt worn over a hand-knit sweater (§8.3), tucked out to the hip
  sweater: { hem: 0.9, cuff: 0.69, padded: 0.45 },
  // white medical coat to just above the knee
  coat: { hem: 0.6, cuff: 0.69, padded: 0.35, flare: 0.016 },
  // work jacket to the hip
  work: { hem: 0.88, cuff: 0.69, padded: 0.4 },
  // (3/12, crew kits) one-piece flying suit: the "jacket" runs from the collar to the ankles (no hem), loose everywhere
  suit: { hem: -1, cuff: 0.68, padded: 0.42, wide: 1.25 },
  // (3/12, crew kits) OG-107 utility shirt tucked into the trousers at the belt
  utility: { hem: 0.985, cuff: 0.69, padded: 0.38, wide: 1.15 },
};
/** USAF crew colours (Part 3 sources-pending-p3-dress D3/D4, chosen for building): sage-green one-piece flying suit,
 *  OG-107 olive-green utilities; black boots; dark flying gloves. No patches, name tags, badges or unit insignia.
 *  (3/12 aircrew QA) gloves near-black leather (a warm dark grey lifted by strong light read as skin); `neck` = the dark
 *  undershirt layer painted on the aircrew neck under the collar (no bare nape between helmet and collar). */
export const CREW_COLORS = { suit: "#6F7559", utilShirt: "#4C5137", utilTrousers: "#4A4D36", boots: "#1C1A18", gloves: "#141312", neck: "#24261F", zip: "#3A3C3A", belt: "#2A2A26", buckle: "#6E6A5E" };
// cloth thickness (m): loose wide trousers; jacket thicker by `padded`, flaring a little towards the hem
// (owner review 3/12: no "wetsuit") everything stands off the slimmed body: straight loose trousers, boxy jacket, wide sleeves
const TROUSER_INF = (torso: number, wide = 1) => (0.026 + 0.008 * torso) * wide;
const jacketInf = (cut: Cut, torso: number, y: number) => {
  const flare = cut.flare && y < 1.0 ? cut.flare * smooth(1.0, cut.hem, y) : 0;
  return 0.016 + 0.016 * torso + cut.padded * (0.018 + 0.016 * torso) + flare;
};
/** a jacket below the waist hangs straight from the seat instead of clinging under it (back view showed the buttocks):
 *  extra push growing downwards on the back and a little at the front */
const drape = (cut: Cut, p: THREE.Vector3) => {
  if (p.y > 0.95 || p.y < cut.hem - 0.01) return 0;
  const d = 0.95 - p.y;
  // back of the seat only, fading out towards the hip sides (pushing the sides made frills at the hem)
  const side = 1 - smooth(0.09, 0.15, Math.abs(p.x));
  return p.z < -0.03 ? Math.min(0.03, d * 0.2) * side : 0;
};
export const garmentOf = (cut: Cut, extras: Garment["extras"]): Garment => ({
  region: (bone: string, p: THREE.Vector3, def: Region): Region => {
    // jacket hangs over the trousers down to the hem; sleeves cover the wrist (cuff)
    if (def === "trousers" && /^(pelvis|thigh|root)/.test(bone) && p.y > cut.hem) return "jacket";
    if (def === "trousers" && /^calf/.test(bone) && p.y > cut.hem) return "jacket";
    if (def === "skin" && /^hand_/.test(bone) && Math.abs(p.x) < cut.cuff) return "jacket";
    return def;
  },
  inflate: (kJ: number, kT: number, torso: number, p: THREE.Vector3) => kT * TROUSER_INF(torso, cut.wide) + kJ * (jacketInf(cut, torso, p.y) + drape(cut, p)),
  quilt: cut.quilt,
  smooth: 24,
  slim: 0.86,
  extras,
});

/** front of the dressed torso at height y (bind pose), cloth included */
const frontAt = (surf: Surf, y: number, cut: Cut) => {
  const z = torsoZ(surf, 0, y, true) ?? 0.12;
  return z + jacketInf(cut, y > 1.0 ? 1 : 0.5, y) + 0.004;
};
const boneAtY = (y: number) => (y < 1.0 ? "pelvis" : y < 1.12 ? "spine_01" : y < 1.25 ? "spine_02" : "spine_03");

/** buttoned front opening from the collar to the hem: a seam line (one tube per spine bone so it bends) and buttons */
export const placket = (o: THREE.Object3D, surf: Surf, cut: Cut, J: string, buttons: number, button = "#2A2723") => {
  const top = 1.45, bot = cut.hem + 0.03;
  const pts: THREE.Vector3[] = [];
  for (let y = top; y >= bot - 1e-6; y -= 0.025) pts.push(new THREE.Vector3(0.006, y, frontAt(surf, y, cut)));
  const seam = shade(J, 0.7).getStyle();
  let cur: THREE.Vector3[] = [];
  let bn = boneAtY(pts[0].y);
  for (const p of pts) {
    const b = boneAtY(p.y);
    if (b !== bn && cur.length > 1) {
      attachWorld(o, bn, tubeMesh([...cur, p], 0.0035, seam));
      cur = [];
    }
    bn = b;
    cur.push(p);
  }
  if (cur.length > 1) attachWorld(o, bn, tubeMesh(cur, 0.0035, seam));
  for (let i = 0; i < buttons; i++) {
    const y = top - 0.06 - ((top - 0.06 - (bot + 0.05)) * i) / Math.max(1, buttons - 1);
    piece(o, boneAtY(y), new THREE.SphereGeometry(0.009, 8, 6), button, new THREE.Vector3(-0.012, y, frontAt(surf, y, cut) + 0.002), [0, 0, 0], 0.6);
  }
};
/** stand collar of a padded jacket (an open short tube round the base of the neck) */
const standCollar = (o: THREE.Object3D, J: string, r0 = 0.096, h = 0.07) => {
  const g = new THREE.CylinderGeometry(r0, r0 + 0.008, h, 22, 1, true);
  const m = new THREE.Mesh(g, cm(shade(J, 0.92).getStyle()));
  (m.material as THREE.MeshStandardMaterial).side = THREE.DoubleSide;
  m.castShadow = true;
  m.scale.set(1.08, 1, 1.12);
  m.position.set(0, 1.5, -0.02);
  m.rotation.x = 0.2; // the neck leans forward a little
  attachWorld(o, "spine_03", m);
};
/** ribbed round neck of a pullover, with a shirt collar showing above it */
const crewNeck = (o: THREE.Object3D, J: string, shirt: string) => {
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.078, 0.014, 6, 22), cm(shade(J, 0.85).getStyle()));
  ring.rotation.x = Math.PI / 2 - 0.2;
  ring.scale.set(1.1, 1.22, 1);
  ring.position.set(0, 1.475, -0.01);
  attachWorld(o, "spine_03", ring);
  for (const sx of [-1, 1]) piece(o, "spine_03", new THREE.BoxGeometry(0.05, 0.04, 0.008), shirt, new THREE.Vector3(sx * 0.03, 1.47, 0.07), [0.5, 0, sx * 0.55]);
};
/** turned-down lapels of an open coat */
const lapels = (o: THREE.Object3D, surf: Surf, cut: Cut, J: string) => {
  for (const sx of [-1, 1]) {
    const y = 1.39;
    piece(o, "spine_03", new THREE.BoxGeometry(0.07, 0.14, 0.008), shade(J, 0.94).getStyle(), new THREE.Vector3(sx * 0.05, y, frontAt(surf, y, cut) + 0.004), [0.12, 0, -sx * 0.32]);
  }
};

// ---------- headgear (hung on the Head bone in the bind pose; Head bone at y 1.60, eyes ~1.70, crown ~1.81) ----------
const lathe = (pts: [number, number][], c: string, seg = 28) => {
  const m = new THREE.Mesh(new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), seg), cm(c, 0.85));
  (m.material as THREE.MeshStandardMaterial).side = THREE.DoubleSide;
  m.castShadow = true;
  return m;
};
/** mũ cối: oval dome with a sloping brim all round, small vent knob on top; no badge */
const pithHelmet = (c: string) => {
  const g = new THREE.Group();
  const shell = lathe([[0.0, 0.128], [0.04, 0.125], [0.075, 0.11], [0.1, 0.086], [0.116, 0.055], [0.122, 0.02], [0.124, 0.0], [0.15, -0.018], [0.172, -0.031], [0.18, -0.036]], c);
  g.add(shell);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.004, 4, 36), cm(shade(c, 0.8).getStyle(), 0.8));
  rim.rotation.x = Math.PI / 2;
  rim.position.y = -0.036;
  g.add(rim);
  const knob = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.018, 0.012, 10), cm(shade(c, 0.85).getStyle(), 0.8));
  knob.position.y = 0.132;
  g.add(knob);
  g.scale.set(1, 1, 1.12);
  return g;
};
/** soft cloth cap with a short peak */
const clothCap = (c: string) => {
  const g = new THREE.Group();
  g.add(lathe([[0.0, 0.07], [0.06, 0.07], [0.098, 0.06], [0.108, 0.035], [0.104, 0.0]], c, 24));
  const peak = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.006, 20, 1, false, -0.9, 1.8), cm(shade(c, 0.85).getStyle()));
  peak.position.set(0, 0.002, 0.07);
  peak.rotation.x = 0.22;
  peak.scale.set(1.05, 1, 0.75);
  g.add(peak);
  g.scale.set(1, 1, 1.1);
  return g;
};
/** headscarf over the hair and round the face, tied under the chin (opening at the front) */
const scarf = (c: string) => {
  const g = new THREE.Group();
  // thetaLength 0.72π: NOT in the 0.45–0.6π range that upgradeFace hides as the old hair dome
  const s = new THREE.Mesh(new THREE.SphereGeometry(0.126, 22, 16, Math.PI / 2 + 0.8, Math.PI * 2 - 1.6, 0, Math.PI * 0.8), cm(c));
  (s.material as THREE.MeshStandardMaterial).side = THREE.DoubleSide;
  s.scale.set(0.97, 1.12, 1.13);
  s.castShadow = true;
  g.add(s);
  // band across the forehead (the square scarf covers the hairline); theta 0.3π: not the hidden hair-dome range
  const top = new THREE.Mesh(new THREE.SphereGeometry(0.129, 22, 8, 0, Math.PI * 2, 0, Math.PI * 0.3), cm(c));
  top.scale.set(1.0, 1.1, 1.13);
  top.rotation.x = 0.45;
  top.castShadow = true;
  g.add(top);
  // the cloth framing the face and passing under the chin (a lower half-ring round the face)
  const chin = new THREE.Mesh(new THREE.TorusGeometry(0.098, 0.024, 8, 20, Math.PI * 1.15), cm(shade(c, 0.96).getStyle()));
  chin.rotation.set(-0.25, 0, Math.PI - (Math.PI * 0.15) / 2);
  chin.scale.set(0.95, 1.2, 1);
  chin.position.set(0, -0.02, 0.045);
  chin.castShadow = true;
  g.add(chin);
  const knot = new THREE.Mesh(new THREE.SphereGeometry(0.022, 10, 8), cm(shade(c, 0.9).getStyle()));
  knot.position.set(0, -0.112, 0.07);
  g.add(knot);
  // the two loose corners under the knot, and the back corner of the folded square over the nape
  for (const sx of [-1, 1]) {
    const end = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.06, 0.008), cm(shade(c, 0.9).getStyle()));
    end.position.set(sx * 0.014, -0.15, 0.072);
    end.rotation.z = sx * 0.3;
    g.add(end);
  }
  const tail = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.12, 3), cm(shade(c, 0.95).getStyle()));
  tail.scale.set(1, 1, 0.25);
  tail.rotation.set(Math.PI + 0.25, Math.PI / 6, 0);
  tail.position.set(0, -0.08, -0.12);
  g.add(tail);
  return g;
};
/** back of the skull (occiput) in the bind pose, world metres, from the body's own Head-weighted vertices: the bun must
 *  sit ON the skull it belongs to (Part 3 QA r2 #4: a bun hung 12.5 cm behind the Head bone stood off the skull and,
 *  when the head leaned or turned, swung round the bone's pivot to the nape/side as a separate floating ball). */
const skullBack = (o: THREE.Object3D) => {
  o.updateMatrixWorld(true);
  const hb = o.getObjectByName("Head");
  const hy = hb ? new THREE.Vector3().setFromMatrixPosition(hb.matrixWorld).y : 1.6;
  let best: THREE.Vector3 | null = null;
  const v = new THREE.Vector3();
  o.traverse((m) => {
    const sm = m as THREE.SkinnedMesh;
    if (!sm.isSkinnedMesh) return;
    const mname = (Array.isArray(sm.material) ? sm.material[0] : sm.material).name;
    if (/eye|hair|brow/i.test(mname)) return;
    const ps = sm.geometry.attributes.position, si = sm.geometry.attributes.skinIndex, sw = sm.geometry.attributes.skinWeight;
    if (!si || !sw) return;
    for (let i = 0; i < ps.count; i++) {
      // dominant bone must be the Head (a vertex dragged by the neck would not move with the bun)
      let wb = 0, bn = "";
      for (let q = 0; q < 4; q++) {
        const w = sw.getComponent(i, q);
        if (w > wb) {
          wb = w;
          bn = sm.skeleton.bones[si.getComponent(i, q)]?.name ?? "";
        }
      }
      if (bn !== "Head" || wb < 0.9) continue;
      v.fromBufferAttribute(ps, i).applyMatrix4(sm.matrixWorld);
      if (Math.abs(v.x) > 0.03 || v.y < hy + 0.06 || v.y > hy + 0.13) continue;
      if (!best || v.z < best.z) best = v.clone();
    }
  });
  return best ?? new THREE.Vector3(0, hy + 0.09, -0.1);
};
/** low bun at the back of the head (búi tóc), sunk ~45% into the skull so it can never separate; plus a thin wrap band */
const hairBun = (o: THREE.Object3D, hair = "#15110E") => {
  const back = skullBack(o);
  const hb = o.getObjectByName("Head");
  if (!hb) return;
  const hp = new THREE.Vector3().setFromMatrixPosition(hb.matrixWorld);
  const g = new THREE.Group();
  const m = new THREE.Mesh(new THREE.SphereGeometry(0.04, 18, 12), cm(hair, 0.7));
  m.scale.set(1.15, 0.85, 0.75); // flattened against the head: depth 0.03
  m.castShadow = true;
  g.add(m);
  const band = new THREE.Mesh(new THREE.TorusGeometry(0.03, 0.006, 6, 18), cm(shade(hair, 1.25).getStyle(), 0.7));
  band.position.z = -0.012;
  band.scale.set(1.1, 0.8, 1);
  g.add(band);
  // centre 0.012 m behind the occiput: the 0.03 m-deep bun overlaps the skull by more than its own half-depth
  hang(o, "Head", g, [0, back.y - hp.y - 0.01, back.z - 0.012 - hp.z]);
};

/** what a figure wears: preset + seed-based variation of colours and headgear */
export type CivLook = {
  preset: CivPreset;
  female: boolean;
  jacket: string;
  trousers: string;
  headgear: Headgear;
  hat: string;
  cut: Cut;
  /** dark wool neck scarf (§8.3), or null */
  neck: string | null;
  /** knit colour showing at the neck under a shirt (sweater preset) */
  knit?: string;
  /** older person: grey hair, slight stoop, slower (callers pick the speed) */
  old: boolean;
  /** per-seed head proportions (Head bone scale x, y, z): faces are not all one face */
  head: V3;
  /** (crew kits) gloves of this colour on the hands, e.g. `{ ...civLook("aircrew", s), gloves: CREW_COLORS.gloves }` */
  gloves?: string;
};
export const civLook = (preset: CivPreset, seed: number, headgear?: Headgear): CivLook => {
  const r = rng(seed * 17 + 3);
  const pick = <T,>(a: T[]) => a[Math.floor(r() * a.length) % a.length];
  const tone = (c: string) => shade(c, 0.88 + r() * 0.22).getStyle();
  const manHat = (): Headgear => {
    const x = r();
    return x < 0.35 ? "bare" : x < 0.6 ? "pith" : x < 0.8 ? "beret" : "cap";
  };
  const hatCol = (h: Headgear) => (h === "pith" ? tone(pick(PITH)) : h === "beret" ? pick(CIV_COLORS.beret) : h === "scarf" ? tone(pick(CIV_COLORS.scarf)) : h === "bun" ? "#15110E" : pick(CIV_COLORS.cap));
  const neck = () => (r() < 0.6 ? tone(pick(CIV_COLORS.neckScarf)) : null);
  let L: Omit<CivLook, "hat" | "old" | "head">;
  switch (preset) {
    case "woman":
      L = { preset, female: true, jacket: tone(pick(CIV_COLORS.womanJacket)), trousers: pick(CIV_COLORS.womanTrousers), headgear: headgear ?? "scarf", cut: CUTS.paddedW, neck: null };
      break;
    case "daican":
      L = { preset, female: false, jacket: tone(pick(CIV_COLORS.daican)), trousers: tone(pick(CIV_COLORS.manTrousers.slice(1))), headgear: headgear ?? manHat(), cut: CUTS.daican, neck: neck() };
      break;
    case "sweater":
      L = { preset, female: false, jacket: tone(pick(CIV_COLORS.shirtGrey)), trousers: tone(pick(CIV_COLORS.manTrousers)), headgear: headgear ?? manHat(), cut: CUTS.sweater, neck: neck(), knit: tone(pick(CIV_COLORS.knit)) };
      break;
    case "medic":
      L = { preset, female: seed % 2 === 0, jacket: CIV_COLORS.medicCoat, trousers: tone(pick(CIV_COLORS.manTrousers)), headgear: headgear ?? (seed % 2 === 0 ? "bun" : "bare"), cut: CUTS.coat, neck: null };
      break;
    case "worker": {
      const c = pick(CIV_COLORS.worker);
      L = { preset, female: false, jacket: tone(c), trousers: tone(c), headgear: headgear ?? "pith", cut: CUTS.work, neck: null };
      break;
    }
    case "aircrew":
      // (3/12 aircrew QA) flying gloves by default (callers may still override `gloves`)
      L = { preset, female: false, jacket: shade(CREW_COLORS.suit, 0.92 + r() * 0.14).getStyle(), trousers: CREW_COLORS.suit, headgear: headgear ?? "bare", cut: CUTS.suit, neck: null, gloves: CREW_COLORS.gloves };
      L.trousers = L.jacket;
      break;
    case "groundcrew":
      L = { preset, female: false, jacket: shade(CREW_COLORS.utilShirt, 0.92 + r() * 0.14).getStyle(), trousers: shade(CREW_COLORS.utilTrousers, 0.92 + r() * 0.14).getStyle(), headgear: headgear ?? "bare", cut: CUTS.utility, neck: null };
      break;
    case "militia": {
      const f = seed % 3 === 0;
      L = { preset, female: f, jacket: tone(pick(f ? CIV_COLORS.womanJacket : CIV_COLORS.padded)), trousers: f ? pick(CIV_COLORS.womanTrousers) : tone(pick(CIV_COLORS.manTrousers)), headgear: headgear ?? "pith", cut: f ? CUTS.paddedW : CUTS.padded, neck: f ? null : neck() };
      break;
    }
    default:
      L = { preset, female: false, jacket: tone(pick(CIV_COLORS.padded)), trousers: tone(pick(CIV_COLORS.manTrousers)), headgear: headgear ?? manHat(), cut: CUTS.padded, neck: neck() };
  }
  const h = rng(seed * 101 + 7);
  const old = L.preset !== "militia" && L.preset !== "worker" && L.preset !== "aircrew" && L.preset !== "groundcrew" && h() < 0.28;
  const head: V3 = [0.93 + h() * 0.12, 0.96 + h() * 0.08, 0.96 + h() * 0.07];
  return { ...L, old, head, hat: hatCol(L.headgear) } as CivLook;
};

/** four patch pockets with flaps of a cast-off officer's jacket (no insignia, no shoulder straps drawn) */
const fourPockets = (o: THREE.Object3D, surf: Surf, cut: Cut, J: string) => {
  const c = shade(J, 0.9).getStyle(), f = shade(J, 0.8).getStyle();
  for (const sx of [-1, 1]) {
    for (const [y, w, h] of [[1.36, 0.1, 0.11], [cut.hem + 0.12, 0.14, 0.15]] as const) {
      const x = sx * (y > 1.2 ? 0.085 : 0.1);
      const z = (torsoZ(surf, x, y, true) ?? 0.12) + jacketInf(cut, y > 1.0 ? 1 : 0.5, y) + 0.005;
      piece(o, boneAtY(y), new THREE.BoxGeometry(w, h, 0.01), c, new THREE.Vector3(x, y, z));
      piece(o, boneAtY(y), new THREE.BoxGeometry(w + 0.01, 0.035, 0.012), f, new THREE.Vector3(x, y + h / 2 - 0.012, z + 0.004));
    }
  }
};
/** turned-down collar of a jacket */
export const foldCollar = (o: THREE.Object3D, J: string) => {
  const col = new THREE.Mesh(new THREE.TorusGeometry(0.082, 0.015, 6, 20), cm(shade(J, 0.9).getStyle()));
  col.rotation.x = Math.PI / 2 - 0.25;
  col.scale.set(1.1, 1.25, 1);
  col.position.set(0, 1.47, -0.005);
  attachWorld(o, "spine_03", col);
  for (const sx of [-1, 1]) piece(o, "spine_03", new THREE.BoxGeometry(0.065, 0.055, 0.012), shade(J, 0.9).getStyle(), new THREE.Vector3(sx * 0.04, 1.44, 0.085), [0.35, 0, sx * 0.5]);
};
/** flying-suit collar worn up: a band that is low at the throat and high at the nape (open tube, cloth both sides), a
 *  rolled top edge, and the two collar tips turned down over the chest. Measured from the figure's own neck bones. */
const suitCollar = (o: THREE.Object3D, J: string) => {
  const n0 = wpos(o, "neck_01"), hd = wpos(o, "Head");
  const base = n0 ? n0.y - 0.035 : 1.46;
  const top = hd ? Math.min(hd.y - 0.005, base + 0.11) : base + 0.09;
  const cz = n0 ? n0.z - 0.012 : -0.02;
  const C = shade(J, 0.9).getStyle();
  // band: per angle a (0 = front), bottom ring r0 at `base`, top ring r1 at a height that rises from the throat to the nape
  const NA = 40, rows = 5, pos: number[] = [], idx: number[] = [], rim: THREE.Vector3[] = [];
  for (let i = 0; i <= NA; i++) {
    const a = (i / NA) * Math.PI * 2, back = (1 - Math.cos(a)) / 2; // 0 front, 1 back
    const hTop = base + 0.03 + (top - base - 0.03) * Math.pow(back, 0.8);
    for (let j = 0; j <= rows; j++) {
      const v = j / rows, y = base + (hTop - base) * v;
      const r = 0.114 - 0.03 * v; // stands off the suit's neck opening, narrows towards the neck
      pos.push(Math.sin(a) * r * 1.05, y, cz + Math.cos(a) * r);
      if (j === rows) rim.push(new THREE.Vector3(Math.sin(a) * r * 1.05, y, cz + Math.cos(a) * r));
    }
  }
  for (let i = 0; i < NA; i++) for (let j = 0; j < rows; j++) {
    const a = i * (rows + 1) + j, b = a + rows + 1;
    idx.push(a, b, a + 1, b, b + 1, a + 1);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  const mat = cm(C).clone();
  mat.side = THREE.DoubleSide;
  const band = new THREE.Mesh(g, mat);
  band.castShadow = true;
  attachWorld(o, "spine_03", band);
  // rolled top edge (reads as folded cloth at any light) and the turned-down tips at the throat
  rim.pop();
  attachWorld(o, "spine_03", new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(rim, true), 60, 0.006, 6, true), cm(shade(J, 0.82).getStyle())));
  for (const sx of [-1, 1]) piece(o, "spine_03", new THREE.BoxGeometry(0.06, 0.05, 0.01), C, new THREE.Vector3(sx * 0.042, base - 0.012, cz + 0.098), [0.45, 0, sx * 0.5]);
};
/** wool scarf wound round the neck, one end hanging down the front */
const neckScarf = (o: THREE.Object3D, c: string) => {
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.085, 0.03, 8, 22), cm(c));
  ring.rotation.x = Math.PI / 2 - 0.2;
  ring.scale.set(1.08, 1.2, 1);
  ring.position.set(0, 1.5, -0.02);
  ring.castShadow = true;
  attachWorld(o, "spine_03", ring);
  // the end tucked into the jacket front (a short visible fold, not a flap standing off the chest)
  piece(o, "spine_03", new THREE.BoxGeometry(0.055, 0.1, 0.018), shade(c, 0.95).getStyle(), new THREE.Vector3(0.04, 1.43, 0.115), [0.35, 0, 0.08]);
};
/** soft beret (mũ nồi) */
const beret = (c: string) => {
  const m = new THREE.Mesh(new THREE.SphereGeometry(0.12, 18, 10), cm(c));
  m.scale.set(1.0, 0.38, 1.05);
  m.position.set(0.012, 0.02, -0.01);
  m.rotation.z = -0.12;
  m.castShadow = true;
  const g = new THREE.Group();
  g.add(m);
  return g;
};

// ---------- USAF crew kits (3/12/2026, Part 3 QA r2: crew dressed by repainting the bare body read as nude "wetsuits") ----------
// Every non-soldier figure goes through a garment (cloth inflated off a slimmed, smoothed body + seams, pockets, collar);
// never a bone repaint of the base body. Aircrew = one-piece flying suit; ground crew = OG-107 shirt + trousers + belt.
const SUIT_LEG = 0.034; // loose suit legs (m off the slimmed body)
/** cloth that HANGS: back of the seat and front of the crotch fall straight from the body's furthest point (a curtain),
 *  so the base body's buttocks and crotch never show through a one-piece suit (QA r2: "bulging buttocks"). Per figure,
 *  from its own surface (bind pose): furthest back / front z per 2 cm column of x. */
const hangProfile = (surf: Surf) => {
  const back = new Map<number, number>(), front = new Map<number, number>();
  for (const q of surf) {
    if (!/^(pelvis|spine_01)/.test(q.bone) || q.p.y < 0.78 || q.p.y > 1.02) continue;
    const k = Math.round(q.p.x / 0.02);
    back.set(k, Math.min(back.get(k) ?? 1, q.p.z));
    front.set(k, Math.max(front.get(k) ?? -1, q.p.z));
  }
  const at = (m: Map<number, number>, x: number, d: number) => {
    const k = Math.round(x / 0.02);
    return m.get(k) ?? m.get(k - 1) ?? m.get(k + 1) ?? d;
  };
  // (suit QA r4) the seat cloth bridges the cleft between the buttocks: furthest back point within ±4 cm
  const bridge = (x: number) => Math.min(...[-0.04, -0.02, 0, 0.02, 0.04].map((dx) => at(back, x + dx, -0.14)));
  return { back: bridge, front: (x: number) => at(front, x, 0.12) };
};
/** (3/12 suit QA r4) thigh pockets of the flying suit, painted into the cloth (Garment.pockets): front-outer thigh,
 *  slanted zip across the top; centre x = ±0.115 m, y = 0.72 m (bind pose) */
const SUIT_THIGH_POCKETS: NonNullable<Garment["pockets"]> = [1, -1].map((sx) => ({ x: sx * 0.115, y: 0.72, w: 0.11, h: 0.16, zip: [sx * 0.075, 0.785, sx * 0.15, 0.755] as [number, number, number, number] }));
/** (3/12 suit QA r4: seat "skin-tight like a leotard" from behind) the seat of a one-piece suit hangs as ONE curtain from
 *  the furthest-back point of the seat (bridging the cleft, ±4 cm) and slopes gently forward down to the thighs: back
 *  cloth recessed behind that curtain (cleft, the crease under the buttocks, upper thigh backs) is pulled back onto it;
 *  points deeper than ~6 cm (hip sides, inner thighs) are left alone. Smoothing afterwards rounds it into cloth. */
export const seatCurtain = (pts: THREE.Vector3[]) => {
  const col = new Map<number, { z: number; y: number }>();
  for (const p of pts) {
    if (p.y < 0.8 || p.y > 1.0 || Math.abs(p.x) > 0.2 || p.z > 0) continue;
    const k = Math.round(p.x / 0.02), c = col.get(k);
    if (!c || p.z < c.z) col.set(k, { z: p.z, y: p.y });
  }
  if (!col.size) return;
  const apex = (x: number) => {
    let best: { z: number; y: number } | null = null;
    for (const dx of [-2, -1, 0, 1, 2]) {
      const c = col.get(Math.round(x / 0.02) + dx);
      if (c && (!best || c.z < best.z)) best = c;
    }
    return best;
  };
  for (const p of pts) {
    const ax = Math.abs(p.x);
    if (p.z > 0 || ax > 0.2 || p.y < 0.5 || p.y > 0.98) continue;
    const a = apex(p.x);
    if (!a || p.y > a.y) continue;
    const curtain = a.z + 0.2 * (a.y - p.y);
    const d = p.z - curtain; // > 0: recessed in front of the curtain
    if (d <= 0) continue;
    const w = (1 - smooth(0.035, 0.065, d)) * smooth(0.5, 0.62, p.y) * (1 - smooth(0.15, 0.2, ax));
    p.z -= d * w;
  }
  // the cleft above the apex: fill horizontal hollows up to the chord between the points 4 cm either side
  const M = new Map<string, number>();
  const key = (y: number, x: number) => `${Math.round(y / 0.02)},${Math.round(x / 0.02)}`;
  for (const p of pts) {
    if (p.y < 0.76 || p.y > 1.04 || Math.abs(p.x) > 0.2 || p.z > 0) continue;
    const k = key(p.y, p.x);
    M.set(k, Math.min(M.get(k) ?? 1, p.z));
  }
  for (const p of pts) {
    if (p.y < 0.78 || p.y > 1.02 || Math.abs(p.x) > 0.06 || p.z > 0) continue;
    const l = M.get(key(p.y, p.x - 0.04)), r = M.get(key(p.y, p.x + 0.04));
    if (l === undefined || r === undefined) continue;
    const d = p.z - (l + r) / 2;
    if (d <= 0) continue;
    p.z -= d * (1 - smooth(0.07, 0.1, d)) * (1 - smooth(0.98, 1.02, p.y));
  }
};
const suitGarment = (cut: Cut, extras: Garment["extras"]): Garment => {
  let prof: ReturnType<typeof hangProfile> | null = null;
  return {
    region: (bone: string, p: THREE.Vector3, def: Region): Region => {
      if (def === "trousers") return "jacket"; // one piece, collar to ankle
      if (def === "skin" && /^hand_/.test(bone) && Math.abs(p.x) < cut.cuff) return "jacket";
      return def;
    },
    inflate: (kJ: number, kT: number, torso: number, p: THREE.Vector3, surf?: Surf) => {
      if (!prof && surf) prof = hangProfile(surf);
      // (3/12 suit QA r4: "skin-tight leotard" from behind) baggy legs: thighs loosest, narrowing to the ankle
      const legs = p.y < 0.98 ? SUIT_LEG * (1 - 0.35 * smooth(0.12, 0.3, 0.3 - p.y)) + 0.012 * smooth(0.45, 0.62, p.y) : 0;
      const body = p.y >= 0.98 ? jacketInf(cut, torso, p.y) : jacketInf(cut, torso, p.y) * smooth(0.86, 0.98, p.y);
      let hang = 0;
      const ax = Math.abs(p.x);
      if (prof && p.y < 0.98 && p.y > 0.56 && ax < 0.19) {
        const w = smooth(0.98, 0.9, p.y) * (1 - smooth(0.7, 0.56, p.y)) * (1 - smooth(0.13, 0.19, ax));
        // only the true back / front surfaces (not the inner thighs, which made a web between the legs), capped;
        // the seat hangs as a loose sag well below the buttocks (no crease under the seat from behind)
        if (p.z < -0.05) hang = Math.min(0.055, Math.max(0, p.z - prof.back(p.x)) + 0.012) * w; // seat: straight down from the furthest back point
        else if (p.z > 0.05 && ax < 0.09 && p.y > 0.76) hang = Math.min(0.03, Math.max(0, prof.front(p.x) - p.z)) * 0.7 * w * (1 - smooth(0.05, 0.09, ax)); // crotch front
      }
      // dropped crotch: the inner thighs swell toward each other from the crotch down ~20 cm, so the cloth between the
      // legs closes up low (a one-piece suit's crotch sits well below the body's) instead of following the body
      const inner = (1 - smooth(0.035, 0.075, ax)) * smooth(0.6, 0.72, p.y) * (1 - smooth(0.86, 0.92, p.y)) * Math.max(smooth(-0.07, -0.03, p.z), 1 - smooth(0.76, 0.82, p.y)); // not the cleft (folded over in a stride)
      return kJ * (Math.max(legs, body) + hang + 0.042 * inner) + kT * TROUSER_INF(torso, cut.wide);
    },
    // creases that keep it from ever reading tight: concertina at the back of the knee and above the boots, U sag under
    // the seat, V folds from the crotch down the inner thighs; front-facing weight for the painted thigh pockets
    folds: (p: THREE.Vector3, n: THREE.Vector3) => {
      const ax = Math.abs(p.x);
      const back = smooth(-0.1, -0.45, n.z);
      const knee = smooth(0.42, 0.47, p.y) * (1 - smooth(0.55, 0.6, p.y)) * Math.max(back, 0.25);
      const ankle = smooth(0.08, 0.11, p.y) * (1 - smooth(0.18, 0.23, p.y)) * 0.7;
      const seat = smooth(0.64, 0.7, p.y) * (1 - smooth(0.8, 0.86, p.y)) * back * (1 - smooth(0.14, 0.19, ax));
      const crotch = smooth(0.62, 0.7, p.y) * (1 - smooth(0.84, 0.9, p.y)) * (1 - smooth(0.05, 0.1, ax)) * (1 - back * 0.6);
      const facing = smooth(0.0, 0.35, n.z + 0.6 * Math.sign(p.x) * n.x);
      return [Math.max(knee, ankle), seat, crotch, p.y < 0.95 && p.y > 0.5 ? facing : 0];
    },
    pockets: SUIT_THIGH_POCKETS,
    shape: seatCurtain,
    smooth: 24,
    slim: 0.86,
    extras,
  };
};
/** the OUTER cloth surface in the bind pose (world): every body vertex pushed along its normal by its own `inflate`
 *  (the same displacement the cloth shader applies), with its dominant bone. Cached on the figure. */
type ClothPt = { p: THREE.Vector3; n: THREE.Vector3; bone: string };
const clothSurf = (o: THREE.Object3D): ClothPt[] => {
  if (o.userData.clothSurf) return o.userData.clothSurf as ClothPt[];
  const out: ClothPt[] = [];
  const v = new THREE.Vector3(), n = new THREE.Vector3();
  o.traverse((m) => {
    const sm = m as THREE.SkinnedMesh;
    if (!sm.isSkinnedMesh || /eye|hair|brow/i.test((Array.isArray(sm.material) ? sm.material[0] : sm.material).name)) return;
    const g = sm.geometry, ps = g.attributes.position, nr = g.attributes.normal, inf = g.attributes.inflate, si = g.attributes.skinIndex, sw = g.attributes.skinWeight;
    if (!nr || !si || !sw) return;
    const nm = new THREE.Matrix3().getNormalMatrix(sm.matrixWorld);
    for (let i = 0; i < ps.count; i++) {
      let wb = 0, bn = "";
      for (let q = 0; q < 4; q++) {
        const w = sw.getComponent(i, q);
        if (w > wb) (wb = w), (bn = sm.skeleton.bones[si.getComponent(i, q)]?.name ?? "");
      }
      // what the cloth shader does in the bind pose: push along the normal by the vertex's own inflate (world metres)
      v.fromBufferAttribute(ps, i).applyMatrix4(sm.matrixWorld);
      n.fromBufferAttribute(nr, i).applyMatrix3(nm).normalize();
      if (inf) v.addScaledVector(n, inf.getX(i));
      out.push({ p: v.clone(), n: n.clone(), bone: bn });
    }
  });
  o.userData.clothSurf = out;
  return out;
};
/** cloth normal at the front point (x, y) */
const clothNormal = (surf: ClothPt[], re: RegExp, x: number, y: number) => {
  let best = -1e9, bn: THREE.Vector3 | null = null;
  for (const q of surf) if (re.test(q.bone) && Math.abs(q.p.x - x) < 0.022 && Math.abs(q.p.y - y) < 0.022 && q.p.z > best) (best = q.p.z), (bn = q.n);
  return bn;
};
/** front (max z) of the cloth at (x, y) for bones matching `re`; null if none */
const surfFront = (surf: { p: THREE.Vector3; bone: string }[], re: RegExp, x: number, y: number) => {
  let best = -1e9;
  for (const q of surf) if (re.test(q.bone) && Math.abs(q.p.x - x) < 0.022 && Math.abs(q.p.y - y) < 0.022) best = Math.max(best, q.p.z);
  return best > -1e8 ? best : null;
};
/** a pocket laid ON the front of the cloth: a 7x5 grid whose every vertex follows the dressed figure's own outer cloth
 *  surface (`clothSurf`), so it never sinks into the cloth or stands off a curved chest/thigh like a board; optional flap */
const conformPatch = (o: THREE.Object3D, bone: string, re: RegExp, cx: number, cy: number, w: number, h: number, c: string, flap?: string) => {
  const cs = clothSurf(o);
  const mk = (y0: number, hh: number, col: string, lift: number) => {
    const g = new THREE.PlaneGeometry(w, hh, 6, 4);
    const ps = g.attributes.position;
    let zc = surfFront(cs, re, cx, y0) ?? 0.1;
    for (let i = 0; i < ps.count; i++) {
      const x = cx + ps.getX(i), y = y0 + ps.getY(i);
      // the highest cloth point in a small neighbourhood (the pocket bridges dips, like real cloth over a hollow)
      let z: number | null = null;
      for (const dx of [-0.012, 0, 0.012]) for (const dy of [-0.012, 0, 0.012]) {
        const zz = surfFront(cs, re, x + dx, y + dy);
        if (zz !== null && (z === null || zz > z)) z = zz;
      }
      if (z !== null) zc = z;
      ps.setXYZ(i, x, y, (z ?? zc) + lift);
    }
    g.computeVertexNormals();
    // shade like the cloth under it: take the cloth's own normals (a flat panel lit at another angle read as a dark board)
    const nr = g.attributes.normal;
    for (let i = 0; i < ps.count; i++) {
      const cn = clothNormal(cs, re, ps.getX(i), ps.getY(i));
      if (cn) nr.setXYZ(i, cn.x, cn.y, cn.z);
    }
    nr.needsUpdate = true;
    const m = new THREE.Mesh(g, cm(col));
    m.castShadow = false; // a 7 mm panel must not throw its own hard edge shadow on the cloth
    m.receiveShadow = true;
    attachWorld(o, bone, m);
    // stitched edge round the panel (reads as a pocket at any light)
    const e: THREE.Vector3[] = [];
    const W = w / 2, H = hh / 2;
    for (const [ex, ey] of [[-W, -H], [W, -H], [W, H], [-W, H], [-W, -H]] as const) {
      let best = -1e9;
      for (let i = 0; i < ps.count; i++) if (Math.abs(ps.getX(i) - (cx + ex)) < 1e-4 && Math.abs(ps.getY(i) - (y0 + ey)) < 1e-4) best = ps.getZ(i);
      e.push(new THREE.Vector3(cx + ex, y0 + ey, best + 0.001));
    }
    const seamPts: THREE.Vector3[] = [];
    for (let k = 0; k + 1 < e.length; k++) for (let u = 0; u < 4; u++) seamPts.push(e[k].clone().lerp(e[k + 1], u / 4));
    seamPts.push(e[e.length - 1]);
    attachWorld(o, bone, new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(seamPts, false, "catmullrom", 0.0), seamPts.length * 2, 0.0022, 4, false), cm(shade(col, 0.6).getStyle())));
  };
  // lift: the shaded cloth sits a few mm outside the computed surface (smoothing between vertices); 9 mm keeps the
  // pocket on top everywhere without reading as a separate board
  mk(cy, h, c, 0.008);
  if (flap) mk(cy + h / 2 - 0.018, 0.036, flap, 0.012);
};
/** cloth front z at (x, y) + `lift` (for zips laid on a pocket) */
const clothZ = (o: THREE.Object3D, re: RegExp, x: number, y: number, lift: number) => (surfFront(clothSurf(o), re, x, y) ?? 0.1) + lift;
/** zip line (a thin dark tube) between two points on a patch, on `bone` */
const zipLine = (o: THREE.Object3D, bone: string, a: THREE.Vector3, b: THREE.Vector3) => attachWorld(o, bone, tubeMesh([a, a.clone().lerp(b, 0.5), b], 0.0028, CREW_COLORS.zip));
/** one-piece flying suit: centre zip collar-to-crotch with a pull, turned-down collar, two slanted zip chest pockets,
 *  zip thigh pockets on both legs (painted, see SUIT_THIGH_POCKETS), pen pocket on the left upper arm. Loose cloth (suitGarment). No insignia. */
const flyingSuit = (o: THREE.Object3D, surf: Surf, cut: Cut, J: string) => {
  // (3/12 aircrew QA: bare nape between helmet and suit) the collar worn turned UP: a stand band round the neck rising
  // from the suit's neck opening, its tips turned down at the front, with the dark neck layer (DressOpts.neck) inside
  suitCollar(o, J);
  // centre zip: the placket seam as a zip from the collar to the crotch, plus a pull tab at the top
  const pts: THREE.Vector3[] = [];
  for (let y = 1.45; y >= 0.92; y -= 0.025) pts.push(new THREE.Vector3(0.0, y, frontAt(surf, y, cut) + 0.002));
  let cur: THREE.Vector3[] = [], bn = boneAtY(pts[0].y);
  for (const q of pts) {
    const b = boneAtY(q.y);
    if (b !== bn && cur.length > 1) {
      attachWorld(o, bn, tubeMesh([...cur, q], 0.0042, CREW_COLORS.zip));
      cur = [];
    }
    bn = b;
    cur.push(q);
  }
  if (cur.length > 1) attachWorld(o, bn, tubeMesh(cur, 0.0042, CREW_COLORS.zip));
  piece(o, "spine_03", new THREE.BoxGeometry(0.012, 0.03, 0.006), "#5A5C58", new THREE.Vector3(0.0, 1.405, frontAt(surf, 1.42, cut) + 0.008), [0, 0, 0], 0.5);
  // chest pockets with slanted zips (laid on the cloth)
  const pc = shade(J, 0.97).getStyle();
  const CH = /^(spine|clavicle|upperarm)/;
  for (const sx of [-1, 1]) {
    const x = sx * 0.095, y = 1.33;
    conformPatch(o, "spine_03", CH, x, y, 0.11, 0.12, pc);
    zipLine(o, "spine_03", new THREE.Vector3(x - sx * 0.045, y + 0.05, clothZ(o, CH, x - sx * 0.045, y + 0.05, 0.014)), new THREE.Vector3(x + sx * 0.04, y - 0.02, clothZ(o, CH, x + sx * 0.04, y - 0.02, 0.014)));
  }
  // thigh pockets: painted into the cloth by the suit garment (SUIT_THIGH_POCKETS, Garment.pockets): a rigid patch on
  // the thigh bone floated off the leg / let the cloth poke through as black blotches once the leg moved (suit QA r4)
};
/** OG-107 utility shirt: shirt collar, buttoned placket, two flapped chest patch pockets; trousers with a web belt */
const utilityShirt = (o: THREE.Object3D, surf: Surf, cut: Cut, J: string, T: string) => {
  foldCollar(o, J);
  placket(o, surf, cut, J, 5, "#2E302A");
  const pc = shade(J, 0.94).getStyle(), fl = shade(J, 0.84).getStyle();
  for (const sx of [-1, 1]) conformPatch(o, "spine_03", /^(spine|clavicle|upperarm)/, sx * 0.09, 1.32, 0.105, 0.12, pc, fl);
  // web belt round the waist at the shirt's tuck line: a closed band following the body's own outline at that height
  // (32 angle bins, outermost point of each), pushed out by the cloth; buckle at the front
  const y = cut.hem + 0.008;
  const N = 32, rad = new Array(N).fill(0);
  const cs = clothSurf(o), BR = /^(pelvis|spine_01|thigh)/;
  let cz = 0, cn = 0;
  for (const q of cs) if (Math.abs(q.p.y - y) < 0.02 && BR.test(q.bone)) (cz += q.p.z), cn++;
  cz = cn ? cz / cn : 0;
  for (const q of cs) {
    if (Math.abs(q.p.y - y) > 0.02 || !BR.test(q.bone)) continue;
    const a = Math.atan2(q.p.z - cz, q.p.x), k = ((Math.round((a / (Math.PI * 2)) * N) % N) + N) % N;
    rad[k] = Math.max(rad[k], Math.hypot(q.p.x, q.p.z - cz));
  }
  for (let k = 0; k < N; k++) if (!rad[k]) rad[k] = Math.max(rad[(k + N - 1) % N], rad[(k + 1) % N], 0.15);
  const push = 0.008;
  const ring: THREE.Vector3[] = [];
  for (let k = 0; k < N; k++) {
    const a = (k / N) * Math.PI * 2, r = (rad[(k + N - 1) % N] + 2 * rad[k] + rad[(k + 1) % N]) / 4 + push;
    ring.push(new THREE.Vector3(Math.cos(a) * r, y, cz + Math.sin(a) * r));
  }
  const curve = new THREE.CatmullRomCurve3(ring, true);
  const beltM = new THREE.Mesh(new THREE.TubeGeometry(curve, 96, 0.011, 6, true), cm(CREW_COLORS.belt, 0.8));
  beltM.scale.set(1, 1.6, 1);
  beltM.position.y = -y * 0.6; // keep the band centred at y after the vertical stretch
  beltM.castShadow = true;
  attachWorld(o, "pelvis", beltM);
  const zf = Math.max(...ring.filter((p) => Math.abs(p.x) < 0.04).map((p) => p.z), cz + 0.12);
  piece(o, "pelvis", new THREE.BoxGeometry(0.05, 0.04, 0.008), CREW_COLORS.buckle, new THREE.Vector3(0, y, zf + 0.008), [0, 0, 0], 0.45);
  void T;
};

/** the dress options for a look: kit (no soldier gear), colours, garment painting + extras (collar, buttons, headgear) */
export const civDress = (L: CivLook, seed: number, more?: (o: THREE.Object3D, surf: Surf) => void, rifle = false): DressOpts => {
  const kit = L.preset === "militia" ? "militia1972" : L.preset === "medic" ? "medic" : L.preset === "worker" ? "worker" : L.preset === "aircrew" ? "aircrew" : L.preset === "groundcrew" ? "groundcrew" : "civilian";
  const crew = L.preset === "aircrew" || L.preset === "groundcrew";
  const extras: Garment["extras"] = (o, { surf, J }) => {
    // a woman's face: no stubble (upgradeFace runs once: Trooper's own later call is a no-op)
    // faces vary per seed: stubble, iris, hair colour (grey for older people); upgradeFace runs once (Trooper's call is a no-op)
    const fr = rng(seed * 53 + 1);
    upgradeFace(o, {
      seed,
      stubble: L.female ? 0 : L.old ? 0.55 : [0, 0.2, 0.45][Math.floor(fr() * 3)],
      iris: fr() < 0.5 ? "dark" : "brown",
      hairColor: L.old ? ["#7E7A74", "#9A958C", "#5E5A55"][seed % 3] : undefined,
    });
    if (L.female && L.headgear === "scarf") {
      // long hair gathered at the nape, showing below the scarf down the upper back
      // (kept dark even for older women: a pale grey tail under the scarf read as a white tag at night)
      const hair = new THREE.Mesh(new THREE.CapsuleGeometry(0.035, 0.14, 6, 10), cm(L.old ? "#3E3B38" : "#15110E", 0.7));
      hair.scale.set(1.2, 1, 0.6);
      hang(o, "Head", hair, [0, -0.1, -0.105]);
    }
    if (L.cut === CUTS.padded || L.cut === CUTS.paddedW) {
      standCollar(o, J, L.female ? 0.09 : 0.096);
      placket(o, surf, L.cut, J, L.female ? 5 : 6);
    } else if (L.cut === CUTS.daican) {
      foldCollar(o, J);
      placket(o, surf, L.cut, J, 5);
      fourPockets(o, surf, L.cut, J);
    } else if (L.cut === CUTS.sweater) {
      // grey-dyed shirt with the hand-knit sweater showing at the neck
      crewNeck(o, L.knit ?? "#4A4038", shade(J, 0.95).getStyle());
      placket(o, surf, L.cut, J, 5, "#8A877E");
    } else if (L.cut === CUTS.coat) {
      lapels(o, surf, L.cut, J);
      placket(o, surf, L.cut, J, 4, "#B5AF9F");
    } else if (L.cut === CUTS.suit) {
      flyingSuit(o, surf, L.cut, J);
    } else if (L.cut === CUTS.utility) {
      utilityShirt(o, surf, L.cut, J, L.trousers);
    }
    if (L.neck) neckScarf(o, L.neck);
    const hg = L.headgear;
    if (hg === "pith") hang(o, "Head", pithHelmet(L.hat), [0, 0.158, -0.008]);
    else if (hg === "cap") hang(o, "Head", clothCap(L.hat), [0, 0.158, -0.01]);
    else if (hg === "beret") hang(o, "Head", beret(L.hat), [0, 0.175, -0.012]);
    else if (hg === "scarf") hang(o, "Head", scarf(L.hat), [0, 0.105, -0.004]);
    else if (hg === "bun") hairBun(o, L.old ? "#3E3B38" : "#15110E");
    if (rifle) {
      // slung across the back, muzzle up (no hands on it). §8.4: militia carried an infantry rifle, TYPE UNSOURCED
      // (generic wooden stock, no bayonet detail, no AK). Stand-in model: weapons.tsx "m44" -> keep `rifle` off in the edit.
      const g = new THREE.Group();
      const w = buildWeapon("m44");
      dullBright(w);
      w.scale.x = -1;
      w.rotation.x = -Math.PI / 2;
      w.position.y = 0.05;
      g.add(w);
      g.rotation.z = -0.32;
      hang(o, "spine_03", g, [0, -0.08, -0.2]);
    }
    more?.(o, surf);
    // (3/12 aircrew QA) crew pieces (collar, pockets, zips, helmet, harness) keep their hue under strong light like the
    // cloth itself: own copies of the materials (cm() materials are shared with every other figure)
    if (crew)
      o.traverse((m) => {
        const me = m as THREE.Mesh;
        if (!me.isMesh || (me as THREE.SkinnedMesh).isSkinnedMesh || me.userData.held) return;
        const mt = me.material as THREE.Material;
        if (Array.isArray(mt) || !(mt as THREE.MeshStandardMaterial).isMeshStandardMaterial) return;
        me.material = holdHue(mt.clone());
        me.userData.held = true;
      });
  };
  // the work jacket gets the plain shirt collar + placket of DressOpts.collar
  // (3/12 aircrew QA) crew cloth holds its hue under strong light; aircrew necks get the dark undershirt layer
  if (crew) return { kit, jacket: L.jacket, trousers: L.trousers, boots: CREW_COLORS.boots, gloves: L.gloves, neck: L.preset === "aircrew" ? CREW_COLORS.neck : undefined, hold: true, garment: L.cut === CUTS.suit ? suitGarment(L.cut, extras) : garmentOf(L.cut, extras) };
  return { kit, jacket: L.jacket, trousers: L.trousers, collar: L.preset === "worker", gloves: L.gloves, garment: garmentOf(L.cut, extras) };
};

/** figure scale exactly as Trooper computes it (for gait: stride grows with the figure) */
export const civScale = (seed: number, scale = 1) => scale * (0.95 + ((seed * 37) % 10) * 0.01);

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const loc = (o: THREE.Object3D, w: THREE.Vector3) => o.worldToLocal(w.clone());

// ---------- carry: a cloth bundle hugged in front of the chest, both palms on its sides ----------
const BUNDLE = { w: 0.4, h: 0.26, d: 0.24 };
const addBundle = (o: THREE.Object3D, surf: Surf, color: string) => {
  const y = 1.24;
  const z = frontAt(surf, y, CUTS.padded) + BUNDLE.d / 2 - 0.005;
  const geo = new THREE.CapsuleGeometry(BUNDLE.h / 2, BUNDLE.w - BUNDLE.h, 6, 16);
  geo.rotateZ(Math.PI / 2);
  geo.scale(1, 1, BUNDLE.d / BUNDLE.h);
  const m = new THREE.Mesh(geo, cm(color));
  m.castShadow = true;
  m.position.set(0, y, z);
  const g = new THREE.Group();
  g.name = "civBundle";
  g.position.set(0, y, z);
  m.position.set(0, 0, 0);
  g.add(m);
  // tied corners on top
  const knot = new THREE.Mesh(new THREE.SphereGeometry(0.035, 10, 8), cm(shade(color, 0.85).getStyle()));
  knot.position.set(0, BUNDLE.h / 2 - 0.005, 0);
  knot.scale.set(1.3, 0.8, 1);
  g.add(knot);
  attachWorld(o, "spine_03", g);
};
const carryPose = (o: THREE.Object3D) => {
  const b = o.getObjectByName("civBundle");
  if (!b) return;
  b.updateWorldMatrix(true, false);
  const c = loc(o, b.getWorldPosition(V(0, 0, 0)));
  const q = o.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(b.getWorldQuaternion(new THREE.Quaternion()));
  const X = V(1, 0, 0).applyQuaternion(q), Y = V(0, 1, 0).applyQuaternion(q), Z = V(0, 0, 1).applyQuaternion(q);
  for (const s of ["l", "r"] as const) {
    const sx = s === "l" ? 1 : -1;
    // palm on the side of the bundle, a little below its middle; fingers forward and down round it
    const palmC = c.clone().addScaledVector(X, sx * (BUNDLE.w / 2 - 0.02)).addScaledVector(Y, -0.04).addScaledVector(Z, 0.0);
    const P = X.clone().multiplyScalar(-sx);
    const F = Z.clone().addScaledVector(Y, -0.35).normalize();
    const wrist = palmC.clone().addScaledVector(F, -0.075).addScaledVector(P, -0.028);
    const sh = boneLocal(o, `upperarm_${s}`);
    ikArm(o, s, wrist.toArray() as V3, sh.clone().add(V(sx * 0.2, -0.45, -0.2)).toArray() as V3, 0);
    orientHand(o, s, F, P);
    curlFingers(o, s, 0.35);
  }
};

// ---------- dig: two hands on a shovel; the shovel follows the real fist (never a hand holding air) ----------
const SHOVEL_L = 1.1;
export const DIG_PERIOD = 2.6;
const addShovel = (o: THREE.Object3D) => {
  // built along +y from the blade tip (y = 0) to the end of the handle (y = L)
  const g = new THREE.Group();
  g.name = "civShovel";
  const wood = cm("#6E5236", 0.8), steel = cm("#4A4B4C", 0.55);
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.018, SHOVEL_L - 0.22, 8), wood);
  shaft.position.y = 0.22 + (SHOVEL_L - 0.22) / 2;
  shaft.castShadow = true;
  const bladeShape = new THREE.Shape();
  bladeShape.moveTo(-0.11, 0.26);
  bladeShape.lineTo(0.11, 0.26);
  bladeShape.lineTo(0.105, 0.06);
  bladeShape.quadraticCurveTo(0.06, -0.01, 0, -0.0);
  bladeShape.quadraticCurveTo(-0.06, -0.01, -0.105, 0.06);
  bladeShape.closePath();
  const blade = new THREE.Mesh(new THREE.ExtrudeGeometry(bladeShape, { depth: 0.004, bevelEnabled: false }), steel);
  blade.position.z = -0.012;
  blade.castShadow = true;
  const socket = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.03, 0.09, 8), steel);
  socket.position.y = 0.27;
  g.add(shaft, blade, socket);
  o.add(g);
};
type DigKey = { u: number; hand: V3; tip: V3; lean: number };
// hand = right fist relative to the right shoulder (character space, facing +z, right = -x); tip = blade tip, absolute
const DIG_KEYS: DigKey[] = [
  { u: 0.0, hand: [0.1, -0.36, 0.22], tip: [-0.04, 0.14, 0.78], lean: 0.42 },
  { u: 0.24, hand: [0.1, -0.42, 0.28], tip: [-0.04, -0.1, 0.76], lean: 0.58 },
  { u: 0.42, hand: [0.06, -0.3, 0.1], tip: [-0.04, -0.06, 0.8], lean: 0.5 },
  { u: 0.62, hand: [0.06, -0.3, 0.16], tip: [-0.1, 0.32, 0.8], lean: 0.44 },
  { u: 0.8, hand: [0.0, -0.3, 0.16], tip: [-0.55, 0.42, 0.58], lean: 0.4 },
  { u: 1.0, hand: [0.1, -0.36, 0.22], tip: [-0.04, 0.14, 0.78], lean: 0.42 },
];
const digKey = (tt: number) => {
  const u = (((tt / DIG_PERIOD) % 1) + 1) % 1;
  let i = 0;
  while (i < DIG_KEYS.length - 2 && u > DIG_KEYS[i + 1].u) i++;
  const a = DIG_KEYS[i], b = DIG_KEYS[i + 1];
  const k = smooth(0, 1, (u - a.u) / (b.u - a.u));
  const mix = (p: V3, q: V3): V3 => [p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k, p[2] + (q[2] - p[2]) * k];
  return { hand: mix(a.hand, b.hand), tip: mix(a.tip, b.tip), lean: a.lean + (b.lean - a.lean) * k };
};
export const digLean = (tt: number) => digKey(tt).lean;
/** fist round a shaft along D: fingers across the shaft, palm towards `toward`; returns the wrist target for a hole at H */
const gripOn = (o: THREE.Object3D, s: "l" | "r", H: THREE.Vector3, D: THREE.Vector3, toward: THREE.Vector3, pole: THREE.Vector3) => {
  const P = toward.clone().addScaledVector(D, -toward.dot(D)).normalize();
  let F = new THREE.Vector3().crossVectors(P, D).normalize();
  // right hand's fingers point to the body's left (+x), left hand's to the right
  if ((s === "r" && F.x < 0) || (s === "l" && F.x > 0)) F = F.negate();
  const wrist = H.clone().addScaledVector(F, -0.075).addScaledVector(P, -0.03);
  ikArm(o, s, wrist.toArray() as V3, pole.toArray() as V3, 0);
  orientHand(o, s, F, P);
  curlFingers(o, s, 0.95);
};
const digPose = (o: THREE.Object3D, tt: number) => {
  const sh = o.getObjectByName("civShovel");
  if (!sh) return;
  o.updateWorldMatrix(true, true);
  const k = digKey(tt);
  const shR = boneLocal(o, "upperarm_r"), shL = boneLocal(o, "upperarm_l");
  const chest = shR.clone().add(shL).multiplyScalar(0.5).add(V(0, -0.15, 0));
  // 1) right fist toward its key target
  const tip = V(...k.tip);
  const H0 = shR.clone().add(V(...k.hand));
  const D0 = tip.clone().sub(H0).normalize();
  gripOn(o, "r", H0, D0, chest.clone().sub(H0), shR.clone().add(V(-0.4, -0.3, -0.25)));
  o.updateWorldMatrix(true, true);
  // 2) the shovel hangs from where the fist really is
  const fr = fistCentre(o, "r");
  const Hr = fr ? loc(o, fr) : H0;
  const D = tip.clone().sub(Hr).normalize();
  const top = Hr.clone().addScaledVector(D, -0.05);
  const tipNow = top.clone().addScaledVector(D, SHOVEL_L);
  sh.position.copy(tipNow);
  sh.quaternion.setFromUnitVectors(V(0, 1, 0), D.clone().negate());
  // blade face towards the digger (rotate about the shaft so the blade's +z faces the body side)
  {
    const bz = V(0, 0, 1).applyQuaternion(sh.quaternion);
    const want = chest.clone().sub(tipNow);
    want.addScaledVector(D, -want.dot(D)).normalize();
    bz.addScaledVector(D, -bz.dot(D)).normalize();
    const ang = Math.atan2(new THREE.Vector3().crossVectors(bz, want).dot(D.clone().negate()), bz.dot(want));
    sh.quaternion.premultiply(new THREE.Quaternion().setFromAxisAngle(D.clone().negate(), ang));
  }
  sh.updateWorldMatrix(false, true);
  // 3) left hand on the shaft, at the point nearest its shoulder (within the lower half of the handle)
  const rel = shL.clone().sub(top);
  const s = Math.min(0.62, Math.max(0.3, rel.dot(D)));
  const Hl = top.clone().addScaledVector(D, s);
  gripOn(o, "l", Hl, D, chest.clone().sub(Hl), shL.clone().add(V(0.45, -0.35, -0.1)));
};

export const Civilian: React.FC<{
  preset: CivPreset;
  seed?: number;
  pos: V3;
  rotY?: number;
  action?: CivAction;
  /** seconds (stand, dig, lookUp; also the clip clock if `dist` is not given) */
  t: number;
  /** metres walked so far (walk, carry): the clip runs at exactly the walking speed, no foot sliding */
  dist?: number;
  headgear?: Headgear;
  /** militia only: carbine slung on the back (unsourced model: keep off until sourced) */
  rifle?: boolean;
  /** lookUp: world point the head turns to (default: high in front) */
  look?: V3;
  scale?: number;
  /** extra forward lean (rad) */
  lean?: number;
}> = ({ preset, seed = 1, pos, rotY = 0, action = "walk", t, dist, headgear, rifle = false, look, scale = 1, lean = 0 }) => {
  const L = useMemo(() => civLook(preset, seed, headgear), [preset, seed, headgear]);
  const dressOpts = useMemo(
    () =>
      civDress(
        L,
        seed,
        (o, surf) => {
          if (action === "carry") addBundle(o, surf, ["#6B5E4A", "#4F5560", "#5E5348"][seed % 3]);
          if (action === "dig") addShovel(o);
        },
        rifle && preset === "militia",
      ),
    [L, seed, action, rifle, preset],
  );
  const s = civScale(seed, scale);
  const walking = action === "walk" || action === "carry";
  const clip = walking ? "Walk_Loop" : "Idle_Loop";
  const ct = walking ? (dist !== undefined ? gaitTime("Walk_Loop", dist / s) : t) : action === "dig" ? t * 0.5 : t;
  const lookRef = useRef(look);
  lookRef.current = look;
  const customPose = useCallback(
    (o: THREE.Object3D) => {
      const hb = o.getObjectByName("Head");
      if (hb) hb.scale.set(...L.head);
      if (action === "walk" || action === "stand" || action === "lookUp") {
        // free hands hang relaxed, half-open (the Idle/Walk clips close them into fists)
        curlFingers(o, "l", 0.52);
        curlFingers(o, "r", 0.5);
      }
      if (action === "carry") carryPose(o);
      else if (action === "dig") digPose(o, t);
      else if (action === "lookUp") {
        const w = lookRef.current ? V(...lookRef.current) : o.localToWorld(V(0, 9, 7));
        turnHead(o, w.toArray() as V3, 0.85);
      }
    },
    [action, t, L],
  );
  const leanNow = lean + (L.old ? 0.1 : 0) + (action === "dig" ? digLean(t) : action === "carry" ? 0.06 : action === "lookUp" ? -0.06 : 0);
  return (
    <Trooper
      side="pavn"
      pos={pos}
      rotY={rotY}
      clip={clip}
      t={ct}
      seed={seed}
      hat={false}
      kit={false}
      scale={scale * (L.female ? 0.95 : 1)}
      dressOpts={dressOpts}
      lean={leanNow}
      customPose={customPose}
    />
  );
};

/** a civilian pushing a loaded bicycle, walking on its left (same rig as the 1954 porters: hands IK'd on `gripRef`/`sackRef`) */
export const CivBike: React.FC<{ preset?: CivPreset; seed?: number; pos: V3; rotY?: number; dist: number; headgear?: Headgear; sackColor?: string }> = ({
  preset = "man",
  seed = 2,
  pos,
  rotY = 0,
  dist,
  headgear,
  sackColor = "#8C7F66",
}) => {
  const gripRef = useRef<THREE.Object3D>(null);
  const sackRef = useRef<THREE.Object3D>(null);
  const reach = useMemo(() => ({ l: gripRef, r: sackRef }), []);
  const L = useMemo(() => civLook(preset, seed, headgear), [preset, seed, headgear]);
  const dressOpts = useMemo(() => civDress(L, seed), [L, seed]);
  const sc = L.female ? 0.95 : 1;
  const s = civScale(seed, sc);
  return (
    <group position={pos} rotation={[0, rotY, 0]}>
      <group position={[0, 0, dist]}>
        <HaulBike
          dist={dist}
          gripRef={gripRef}
          sackRef={sackRef}
          sack={
            <mesh position={[0.25, 0.8, -0.1]} rotation={[Math.PI / 2, 0, 0.07]} scale={[0.8, 1, 1.1]} castShadow>
              <capsuleGeometry args={[0.16, 0.48, 6, 12]} />
              <meshStandardMaterial color={sackColor} roughness={0.95} />
            </mesh>
          }
        />
        <Trooper reach={reach} side="pavn" pos={[0.5, 0, 0.1]} clip="Walk_Loop" t={gaitTime("Walk_Loop", dist / s)} seed={seed} pose="bike" lean={0.22} hat={false} kit={false} scale={sc} dressOpts={dressOpts} />
      </group>
    </group>
  );
};

/** (3/12/2026) front of a dressed figure's outer cloth at (x, y), bind pose (call inside a garment `extras`/`more` hook,
 *  after the garment): for straps/harnesses laid ON the cloth (b52.tsx flight-deck crew). null if no cloth there. */
export const clothFront = (o: THREE.Object3D, x: number, y: number) => surfFront(clothSurf(o), /^(spine|clavicle|upperarm)/, x, y);
