// b03 Part 3 · generic 1954 figures for the people scenes (BoardSouth, BoardNorth, BankLife). Never a real person: generic
// faces (faces.tsx), no names, no insignia beyond the sourced plain cap badge of the 1954 PAVN helmet.
// Dress by kind, each from a source row (episodes/b03-geneva-1954/sources.md; b01 sources for the 1954 kits):
//  - "south"  : evacuees boarding at Hải Phòng (U-P3-1): light long-sleeved tops, dark trousers, conical hats (nearly all),
//               mostly barefoot; loads U-P3-1/2: white cloth bags carried by hand, big bundles on the shoulder, carrying poles
//               with round woven baskets, wooden boxes. Colours: the photos are black and white -> light/neutral tones only.
//  - "sailor" : U.S. Navy sailors at the LST ramp (U-P3-1): white "dixie cup" caps, light khaki shirt and trousers. No badges.
//  - "pavn"   : northbound regroupment (coordinator ruling 4/12 on b01 U2): 1954 People's Army kit, tunic, leaf-covered
//               helmet with the plain cap badge or bare-headed, rubber sandals, pack + bedroll, NO rifle.
//  - "crowdN" : people seeing them off on the beach (U-P3-10: a crowd, no flags, no banners); dress unsourced -> plain dark
//               clothes, some conical hats (U-P3-9: "nón" worn in Bình Định), no props.
//  - "villager": Bến Hải bank (coordinator ruling 4/12 on b01 U3): the 1954 rural/dân công look, brown shirt, rolled
//               trousers, conical hat (Trooper side "porter", civilian kit = no porter back bundle, no belt).
import React, { useCallback, useMemo } from "react";
import * as THREE from "three";
import { V3 } from "../../../../components/battle3d/Stage";
import { Trooper, DressOpts, Surf, attachWorld, hang, cm, wpos, ikArm, orientHand, curlFingers, boneLocal, gaitTime, turnHead } from "../../../../components/battle3d/troops";
import { garmentOf, placket, foldCollar, Cut, CUTS } from "../../../../components/battle3d/civilians";
import { upgradeFace } from "../../../../components/battle3d/faces";
import { fistCentre } from "../../../../components/battle3d/kit2";
import { rng, shade } from "../../../../components/battle3d/tex";

export type FolkKind = "south" | "sailor" | "pavn" | "crowdN" | "villager";
export type Load = "none" | "pole" | "shoulder" | "sack" | "box" | "hoe";

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const loc = (o: THREE.Object3D, w: THREE.Vector3) => o.worldToLocal(w.clone());
/** figure scale exactly as Trooper computes it */
export const folkScale = (seed: number, scale = 1) => scale * (0.95 + ((seed * 37) % 10) * 0.01);

// ---------------------------------------------------------------- headgear
let hatTex: THREE.Texture | null = null;
/** palm-leaf hat surface: concentric bamboo rings + leaf veins running to the apex (drawn in code, tileable in u) */
const nonLaTex = () => {
  if (hatTex) return hatTex;
  const W = 256, H = 256, c = document.createElement("canvas");
  c.width = W;
  c.height = H;
  const g = c.getContext("2d")!;
  g.fillStyle = "#CDBE93";
  g.fillRect(0, 0, W, H);
  const r = rng(91);
  for (let i = 0; i < 90; i++) {
    // leaf strips along the slant (v = slant height)
    const x = (i / 90) * W;
    g.fillStyle = `rgba(${150 + r() * 40},${135 + r() * 30},${90 + r() * 25},0.35)`;
    g.fillRect(x, 0, 1 + r() * 2, H);
  }
  for (let k = 1; k < 16; k++) {
    // the rings (hoop ribs) show as faint darker lines
    const y = (k / 16) * H;
    g.fillStyle = "rgba(110,95,60,0.45)";
    g.fillRect(0, y, W, 1.5);
  }
  hatTex = new THREE.CanvasTexture(c);
  hatTex.colorSpace = THREE.SRGBColorSpace;
  hatTex.wrapS = hatTex.wrapT = THREE.RepeatWrapping;
  return hatTex;
};
/** nón lá: a shallow cone with a slightly convex slant, a rolled rim, an inner head ring */
export const nonLa = (tone = 1) => {
  const g = new THREE.Group();
  const pts: THREE.Vector2[] = [];
  for (let i = 0; i <= 12; i++) {
    const u = i / 12;
    // apex (0, 0.2) -> rim (0.25, 0): slight convex bulge
    const rr = 0.002 + 0.248 * u;
    const y = 0.2 * (1 - u) + 0.012 * Math.sin(Math.PI * u);
    pts.push(new THREE.Vector2(rr, y));
  }
  const geo = new THREE.LatheGeometry(pts, 40);
  const m = new THREE.MeshStandardMaterial({ map: nonLaTex(), color: shade("#FFFFFF", tone).getStyle(), roughness: 0.9, side: THREE.DoubleSide });
  const cone = new THREE.Mesh(geo, m);
  cone.castShadow = true;
  g.add(cone);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.25, 0.006, 6, 48), cm("#B5A577", 0.9));
  rim.rotation.x = Math.PI / 2;
  g.add(rim);
  return g;
};
/** U.S. Navy white "dixie cup" hat: round crown, brim turned up all round */
const dixieCup = () => {
  const pts = [V(0, 0.105, 0), V(0.06, 0.103, 0), V(0.088, 0.09, 0), V(0.096, 0.06, 0), V(0.097, 0.012, 0), V(0.103, -0.004, 0), V(0.118, 0.012, 0), V(0.128, 0.045, 0), V(0.124, 0.05, 0)].map((p) => new THREE.Vector2(p.x, p.y));
  const m = new THREE.Mesh(new THREE.LatheGeometry(pts, 32), new THREE.MeshStandardMaterial({ color: "#E4E2DA", roughness: 0.85, side: THREE.DoubleSide }));
  m.castShadow = true;
  return m;
};

// ---------------------------------------------------------------- dress
const SHIRT: Cut = { hem: 0.94, cuff: 0.68, padded: 0.16, wide: 1.15 };
const KHAKI: Cut = { hem: 0.985, cuff: 0.69, padded: 0.3, wide: 1.1 };
const SOUTH_TOPS = ["#B8AF9A", "#ADA592", "#A39B88", "#BDB5A2", "#9A937F", "#B2AB9C", "#A9A595"];
const SOUTH_TROUSERS = ["#2A2826", "#33302C", "#24221F", "#3A3732", "#6E6A60"];
const N_TOPS = ["#3A3A34", "#2F3430", "#45443C", "#4E4A42", "#5C574C"];
const N_TROUSERS = ["#2A2826", "#33302C", "#24221F"];

/** objects carried, built in the bind pose (figure frame: facing +z, right = -x) */
const shoulderTopY = (surf: Surf, x: number) => {
  let top = 1.46;
  for (const q of surf) if (/^(spine_03|clavicle|neck)/.test(q.bone) && Math.abs(q.p.x - x) < 0.025 && Math.abs(q.p.z) < 0.06) top = Math.max(top, q.p.y);
  return top;
};
let basketTex: THREE.Texture | null = null;
const weave = () => {
  if (basketTex) return basketTex;
  const N = 128, c = document.createElement("canvas");
  c.width = c.height = N;
  const g = c.getContext("2d")!;
  g.fillStyle = "#8E7650";
  g.fillRect(0, 0, N, N);
  for (let y = 0; y < N; y += 8)
    for (let x = 0; x < N; x += 8) {
      const odd = ((x + y) / 8) % 2;
      g.fillStyle = odd ? "#A58B5E" : "#7A6444";
      g.fillRect(x, y, 8, 8);
      g.fillStyle = "rgba(40,30,20,0.35)";
      g.fillRect(x, y + 7, 8, 1);
    }
  basketTex = new THREE.CanvasTexture(c);
  basketTex.colorSpace = THREE.SRGBColorSpace;
  basketTex.wrapS = basketTex.wrapT = THREE.RepeatWrapping;
  basketTex.repeat.set(6, 2);
  return basketTex;
};
/** thúng: round woven basket with a rolled rim, a cloth bundle on top of the load */
const basket = (seed: number) => {
  const g = new THREE.Group();
  const pts = [new THREE.Vector2(0.001, 0), new THREE.Vector2(0.15, 0.0), new THREE.Vector2(0.19, 0.06), new THREE.Vector2(0.215, 0.15), new THREE.Vector2(0.222, 0.2)];
  const b = new THREE.Mesh(new THREE.LatheGeometry(pts, 28), new THREE.MeshStandardMaterial({ map: weave(), roughness: 0.95, side: THREE.DoubleSide }));
  b.castShadow = true;
  g.add(b);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.222, 0.012, 6, 28), cm("#6E5838", 0.9));
  rim.rotation.x = Math.PI / 2;
  rim.position.y = 0.2;
  g.add(rim);
  const load = new THREE.Mesh(new THREE.SphereGeometry(0.2, 16, 10), cm(["#D6D0C2", "#BDB5A2", "#8E8270"][seed % 3]));
  load.scale.set(1, 0.55, 1);
  load.position.y = 0.2;
  load.castShadow = true;
  g.add(load);
  return g;
};
const sackMesh = (c: string, s = 1) => {
  // cloth bag gathered at the neck (top at y = 0, hangs downwards)
  const pts = [new THREE.Vector2(0.001, -0.42), new THREE.Vector2(0.1, -0.41), new THREE.Vector2(0.15, -0.34), new THREE.Vector2(0.16, -0.2), new THREE.Vector2(0.12, -0.1), new THREE.Vector2(0.04, -0.05), new THREE.Vector2(0.025, 0.0), new THREE.Vector2(0.03, 0.03)];
  const m = new THREE.Mesh(new THREE.LatheGeometry(pts, 18), cm(c));
  m.scale.set(s, s, s * 0.8);
  m.castShadow = true;
  return m;
};
let boxTex: THREE.Texture | null = null;
const planks = () => {
  if (boxTex) return boxTex;
  const N = 128, c = document.createElement("canvas");
  c.width = c.height = N;
  const g = c.getContext("2d")!;
  const r = rng(5);
  for (let y = 0; y < N; y += 32) {
    g.fillStyle = shade("#7A5E3E", 0.85 + r() * 0.3).getStyle();
    g.fillRect(0, y, N, 32);
    g.fillStyle = "rgba(30,20,10,0.6)";
    g.fillRect(0, y + 31, N, 1);
    for (let k = 0; k < 6; k++) {
      g.fillStyle = "rgba(50,35,20,0.25)";
      g.fillRect(0, y + 4 + r() * 24, N, 1);
    }
  }
  boxTex = new THREE.CanvasTexture(c);
  boxTex.colorSpace = THREE.SRGBColorSpace;
  return boxTex;
};
const BOX = { w: 0.44, h: 0.3, d: 0.28 };
const woodBox = () => {
  const m = new THREE.Mesh(new THREE.BoxGeometry(BOX.w, BOX.h, BOX.d), new THREE.MeshStandardMaterial({ map: planks(), roughness: 0.85 }));
  m.castShadow = true;
  return m;
};

const addLoad = (o: THREE.Object3D, surf: Surf, load: Load, seed: number, cloth: string) => {
  if (load === "pole") {
    // đòn gánh on the RIGHT shoulder, along the walking direction; a basket hangs from each end on four cords
    const x = -0.13, y = shoulderTopY(surf, x) + 0.02;
    const g = new THREE.Group();
    g.name = "folkPole";
    g.position.set(x, y, 0.04);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.022, 1.7, 10), cm("#A48A58", 0.7));
    pole.rotation.x = Math.PI / 2;
    pole.castShadow = true;
    g.add(pole);
    for (const k of [-0.6, -0.2, 0.25, 0.62]) {
      const n = new THREE.Mesh(new THREE.TorusGeometry(0.022, 0.004, 4, 12), cm("#7E6A42", 0.7));
      n.position.z = k;
      g.add(n);
    }
    const grip = new THREE.Object3D();
    grip.name = "poleGrip";
    grip.position.set(0, 0, 0.34);
    g.add(grip);
    const gripB = new THREE.Object3D();
    gripB.name = "poleGripB";
    gripB.position.set(0, 0, 0.5);
    g.add(gripB);
    for (const [i, end] of [0.8, -0.8].entries()) {
      const hang2 = new THREE.Group();
      hang2.name = "folkBasket" + i;
      hang2.position.set(0, 0, end);
      const drop = y - 0.62;
      const bk = basket(seed + i);
      bk.position.y = -drop - 0.2;
      hang2.add(bk);
      for (let k = 0; k < 4; k++) {
        const a = (k / 4) * Math.PI * 2 + 0.4;
        const p0 = V(0, 0, 0), p1 = V(Math.cos(a) * 0.2, -drop + 0.0, Math.sin(a) * 0.2);
        const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, p0.distanceTo(p1), 4), cm("#5A4A32", 0.9));
        cord.position.copy(p0.clone().add(p1).multiplyScalar(0.5));
        cord.quaternion.setFromUnitVectors(V(0, 1, 0), p1.clone().sub(p0).normalize());
        hang2.add(cord);
      }
      g.add(hang2);
    }
    attachWorld(o, "spine_03", g);
  } else if (load === "shoulder") {
    // a big cloth bundle carried on the LEFT shoulder (U-P3-1 "bọc to … vác trên vai")
    const x = 0.15, y = shoulderTopY(surf, x) + 0.1;
    const g = new THREE.Group();
    g.name = "folkShoulder";
    g.position.set(x + 0.03, y, -0.02);
    const geo = new THREE.SphereGeometry(0.2, 18, 12);
    const b = new THREE.Mesh(geo, cm(["#D8D2C4", "#C9C2B0", "#B8B0A0"][seed % 3]));
    b.scale.set(0.85, 0.6, 1.25);
    b.castShadow = true;
    g.add(b);
    const knot = new THREE.Mesh(new THREE.SphereGeometry(0.045, 10, 8), cm("#A8A090"));
    knot.position.set(0, 0.11, 0.12);
    g.add(knot);
    const grip = new THREE.Object3D();
    grip.name = "shoulderGrip";
    grip.position.set(0.02, 0.02, 0.2);
    g.add(grip);
    attachWorld(o, "spine_03", g);
  } else if (load === "sack") {
    // a cloth bag carried in the LEFT hand (placed on the real fist every frame)
    const g = new THREE.Group();
    g.name = "folkSack";
    g.add(sackMesh(cloth, 0.85 + (seed % 3) * 0.08));
    o.add(g);
  } else if (load === "box") {
    // wooden box hugged in front of the chest, both palms on its sides
    const zf = 0.16 + BOX.d / 2;
    const g = new THREE.Group();
    g.name = "folkBox";
    g.position.set(0, 1.18, zf);
    g.add(woodBox());
    attachWorld(o, "spine_02", g);
  } else if (load === "hoe") {
    // cuốc: wooden handle (+y from the grip end), iron blade at the far end bent back ~70° towards the user
    const g = new THREE.Group();
    g.name = "folkHoe";
    const h = new THREE.Mesh(new THREE.CylinderGeometry(0.017, 0.02, 1.25, 8), cm("#7A5C3A", 0.8));
    h.position.y = 0.625;
    h.castShadow = true;
    g.add(h);
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.24, 0.012), cm("#4A4744", 0.55));
    // blade hangs from the head towards -z (towards the user when the handle points forward)
    blade.position.set(0, 1.2, -0.1);
    blade.rotation.x = -1.25;
    blade.castShadow = true;
    g.add(blade);
    o.add(g);
  }
};

/** (r3 clothing) repaint the dressed body with HARD region stops by bind-pose position (the dress paint mixes region colours by
 *  skin weight, so the pelvis/spine share left a skin-tone band between shirt and trousers): skin only where the vertex is
 *  mostly Head/neck or hand (below the cuff), or a bare foot; everything else is the shirt above `hem` and the trousers below.
 *  `waist`: a thin darker seam at the tuck line (shirt tucked in: sailors). Same approach as Part 2 delegates.tsx (ac8c8ae). */
const hardPaint = (o: THREE.Object3D, J: string, T: string, hem: number, cuff: number, bareFeet: boolean, waist = false) => {
  const cJ = new THREE.Color(J), cT = new THREE.Color(T), cW = new THREE.Color(T).multiplyScalar(0.6);
  o.traverse((m) => {
    const sm = m as THREE.SkinnedMesh;
    if (!sm.isSkinnedMesh || !sm.geometry.attributes.inflate) return;
    const g = sm.geometry, ps = g.attributes.position, col = g.attributes.color as THREE.BufferAttribute | undefined;
    if (!col) return;
    const si = g.attributes.skinIndex, sw = g.attributes.skinWeight;
    const bones = sm.skeleton.bones.map((b) => b.name);
    const v = new THREE.Vector3();
    for (let i = 0; i < ps.count; i++) {
      v.fromBufferAttribute(ps, i).applyMatrix4(sm.matrixWorld);
      let head = 0, hand = 0, foot = 0;
      for (let q = 0; q < 4; q++) {
        const bn = bones[si.getComponent(i, q)] ?? "", w = sw.getComponent(i, q);
        if (bn === "Head" || bn === "neck_01") head += w;
        else if (/^(hand|index|middle|pinky|ring|thumb)_/.test(bn)) hand += w;
        else if (/^(foot|ball)_/.test(bn)) foot += w;
      }
      if (head > 0.5 && v.y > 1.44) continue; // face, neck above the collar line
      if (hand > 0.5 && Math.abs(v.x) > cuff) continue; // bare hands below the cuff
      if (foot > 0.5 && v.y < 0.1) {
        if (bareFeet) continue;
      }
      const c = v.y >= hem ? cJ : waist && v.y > hem - 0.025 ? cW : cT;
      if (foot > 0.5 && v.y < 0.1) continue; // sandals/boots keep their own paint
      col.setXYZ(i, c.r, c.g, c.b);
    }
    col.needsUpdate = true;
  });
};
/** (r3 "belly/back bulge") below the waist the shirt lies as flat as the trousers (the padded-jacket inflation over the hips read
 *  as a nappy from behind and a belly from the side); above the waist the civilian garment as before */
const flatHip = (cut: Cut, extras: Parameters<typeof garmentOf>[1]) => {
  const base = garmentOf(cut, extras);
  return {
    ...base,
    // the base body's sculpted seat and belly under the shirt: pull the hip band in front-to-back (cloth hangs straight)
    shape: (pts: THREE.Vector3[]) => {
      for (const p of pts) {
        const w = smo(0.66, 0.8, p.y) * (1 - smo(1.06, 1.2, p.y));
        if (w <= 0) continue;
        const z0 = -0.01;
        p.z = z0 + (p.z - z0) * (1 - 0.24 * w);
        p.x *= 1 - 0.05 * w;
      }
    },
    inflate: (kJ: number, kT: number, torso: number, p: THREE.Vector3, surf?: Surf) => {
      const full = base.inflate!(kJ, kT, torso, p, surf);
      if (p.y >= 1.02) return full;
      const flat = (kJ + kT) * 0.02;
      const k = Math.min(1, Math.max(0, (1.02 - p.y) / 0.08));
      return full + (Math.min(full, flat) - full) * k;
    },
  };
};
/** (r3) a tunic, not paint on a muscle body: the civilian garment machinery (slimmed, smoothed, inflated cloth) on the 1954 kit */
const TUNIC: Cut = { ...CUTS.daican, hem: 0.86, padded: 0.5, wide: 1.15 };

const dressFor = (kind: FolkKind, seed: number, load: Load): { side: "pavn" | "porter"; opts?: DressOpts; hat: boolean; kit: boolean } => {
  const r = rng(seed * 29 + 11);
  const extrasLoad = (o: THREE.Object3D, surf: Surf, cloth: string) => addLoad(o, surf, load, seed, cloth);
  if (kind === "pavn") {
    // the sourced 1954 kit unchanged (belt, pack, bedroll, helmet); no rifle; loads (sack) via garment extras
    const bare = seed % 3 === 0;
    // b01 U2: long-sleeved cloth tunic (collar edge drawn; pockets/insignia not sourced -> only the kit's own), rubber sandals
    return {
      side: "pavn",
      hat: !bare,
      kit: true,
      opts: {
        garment: garmentOf(TUNIC, (o, c) => {
          upgradeFace(o, { seed, stubble: [0, 0.2, 0.4][seed % 3], iris: seed % 2 ? "dark" : "brown" });
          foldCollar(o, c.J);
          placket(o, c.surf, TUNIC, c.J, 5, "#3E3E2C");
          hardPaint(o, c.J, c.T, TUNIC.hem, TUNIC.cuff, false);
          if (load !== "none") extrasLoad(o, c.surf, "#6F6A50");
        }),
      },
    };
  }
  if (kind === "villager") {
    return { side: "porter", hat: true, kit: false, opts: { kit: "civilian", jacket: ["#3A2C22", "#43332A", "#352A22"][seed % 3], garment: { extras: (o, c) => extrasLoad(o, c.surf, "#8C7F66") } } };
  }
  const south = kind === "south";
  const sailor = kind === "sailor";
  const J = sailor ? shade("#C9BC98", 0.95 + r() * 0.08).getStyle() : shade((south ? SOUTH_TOPS : N_TOPS)[Math.floor(r() * 7) % (south ? 7 : 5)], 0.9 + r() * 0.14).getStyle();
  const T = sailor ? shade("#857452", 0.95 + r() * 0.08).getStyle() : (south ? SOUTH_TROUSERS : N_TROUSERS)[Math.floor(r() * 5) % (south ? 5 : 3)];
  const female = !sailor && r() < 0.45;
  const hat = sailor ? "dixie" : south ? (r() < 0.88 ? "nonla" : "bare") : r() < 0.35 ? "nonla" : "bare";
  const cut = sailor ? KHAKI : SHIRT;
  const stub = female ? 0 : [0, 0.2, 0.45][Math.floor(r() * 3)];
  const old = r() < 0.2;
  const hatTone = 0.9 + r() * 0.15;
  const extras = (o: THREE.Object3D, c: { surf: Surf; J: string; T: string }) => {
    upgradeFace(o, { seed, stubble: stub, iris: seed % 2 ? "dark" : "brown", hairColor: old ? "#6E6A64" : undefined });
    if (sailor) foldCollar(o, c.J);
    placket(o, c.surf, cut, c.J, 5, sailor ? "#8A7E60" : "#8A877E");
    if (female) {
      const hair = new THREE.Mesh(new THREE.CapsuleGeometry(0.035, 0.12, 6, 10), cm("#15110E", 0.7));
      hair.scale.set(1.2, 1, 0.6);
      hang(o, "Head", hair, [0, -0.08, -0.105]);
    }
    hardPaint(o, c.J, c.T, cut.hem, cut.cuff, south && seed % 4 !== 0, sailor);
    if (hat === "nonla") hang(o, "Head", nonLa(hatTone), [0, 0.112, -0.006]);
    else if (hat === "dixie") hang(o, "Head", dixieCup(), [0, 0.1, -0.012]);
    addLoad(o, c.surf, load, seed, south ? ["#E2DDD0", "#D8D2C2", "#CFC8B6"][seed % 3] : ["#5A5446", "#4E4A3E", "#6A6252"][seed % 3]);
  };
  return {
    side: "pavn",
    hat: false,
    kit: false,
    opts: { kit: "civilian", jacket: J, trousers: T, barefoot: south ? seed % 4 !== 0 : false, boots: sailor ? "#2A2622" : undefined, garment: flatHip(cut, extras) },
  };
};

/** (fix r1: "mannequin" shirts) the civilian garment + the seat hung as one curtain (no body-hugging rear) + creases:
 *  concertina at elbows/back of knees, a sag under the seat, drag folds across the back and front of the shirt */
const smo = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
export const looseGarment = (cut: Cut, extras: Parameters<typeof garmentOf>[1]) => ({
  ...garmentOf(cut, extras),
  folds: (p: THREE.Vector3, n: THREE.Vector3): [number, number, number, number] => {
    const back = smo(-0.1, -0.45, n.z);
    const knee = smo(0.42, 0.47, p.y) * (1 - smo(0.55, 0.6, p.y)) * Math.max(back, 0.3);
    const ankle = smo(0.06, 0.1, p.y) * (1 - smo(0.18, 0.23, p.y)) * 0.6;
    const elbow = Math.abs(p.x) > 0.36 && Math.abs(p.x) < 0.52 ? 0.7 : 0;
    const shirt = p.y > cut.hem && p.y < 1.3 && Math.abs(p.x) < 0.2 ? 0.55 : 0;
    const seat = smo(0.64, 0.7, p.y) * (1 - smo(0.8, 0.86, p.y)) * back * (1 - smo(0.14, 0.19, Math.abs(p.x)));
    return [Math.max(knee, ankle, elbow), Math.max(seat, shirt * back), shirt * (1 - back) * 0.6, 0];
  },
});

// ---------------------------------------------------------------- poses (hands ON the object, R1)
/** close a fist round a bar along D (character space), palm facing `toward`; H = grip point */
const grip = (o: THREE.Object3D, s: "l" | "r", H: THREE.Vector3, D: THREE.Vector3, toward: THREE.Vector3, pole: THREE.Vector3, curl = 0.95) => {
  const P = toward.clone().addScaledVector(D, -toward.dot(D)).normalize();
  let F = new THREE.Vector3().crossVectors(P, D).normalize();
  if ((s === "r" && F.x < 0) || (s === "l" && F.x > 0)) F = F.negate();
  const wrist = H.clone().addScaledVector(F, -0.075).addScaledVector(P, -0.03);
  ikArm(o, s, wrist.toArray() as V3, pole.toArray() as V3, 0);
  orientHand(o, s, F, P);
  curlFingers(o, s, curl);
};
const objLocal = (o: THREE.Object3D, name: string) => {
  const a = o.getObjectByName(name);
  if (!a) return null;
  a.updateWorldMatrix(true, false);
  return loc(o, a.getWorldPosition(V(0, 0, 0)));
};
export const HOE_PERIOD = 1.7;
type HoeKey = { u: number; R: V3; D: V3; lean: number };
// R = right fist (character space, absolute m), D = handle direction from the right fist to the blade end
const HOE_KEYS: HoeKey[] = [
  { u: 0.0, R: [-0.06, 1.26, 0.24], D: [0, 0.3, 0.95], lean: 0.2 },
  { u: 0.3, R: [-0.06, 1.02, 0.34], D: [0, -0.62, 0.78], lean: 0.42 },
  { u: 0.42, R: [-0.06, 0.92, 0.36], D: [0, -0.72, 0.69], lean: 0.5 },
  { u: 0.7, R: [-0.06, 0.95, 0.26], D: [0, -0.7, 0.71], lean: 0.46 },
  { u: 1.0, R: [-0.06, 1.26, 0.24], D: [0, 0.3, 0.95], lean: 0.2 },
];
const sm = (x: number) => {
  const t = Math.min(1, Math.max(0, x));
  return t * t * (3 - 2 * t);
};
const hoeKey = (tt: number) => {
  const u = (((tt / HOE_PERIOD) % 1) + 1) % 1;
  let i = 0;
  while (i < HOE_KEYS.length - 2 && u > HOE_KEYS[i + 1].u) i++;
  const a = HOE_KEYS[i], b = HOE_KEYS[i + 1];
  const k = sm((u - a.u) / (b.u - a.u));
  const mix = (p: V3, q: V3) => V(p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k, p[2] + (q[2] - p[2]) * k);
  return { R: mix(a.R, b.R), D: mix(a.D, b.D).normalize(), lean: a.lean + (b.lean - a.lean) * k };
};
export const hoeLean = (tt: number) => hoeKey(tt).lean;

const posePole = (o: THREE.Object3D, tt: number, seed: number) => {
  o.updateWorldMatrix(true, true);
  // baskets swing a little with the stride (pendulum about the pole end)
  for (const n of ["folkBasket0", "folkBasket1"]) {
    const b = o.getObjectByName(n);
    if (b) b.rotation.x = Math.sin(tt * 2 * Math.PI * 0.9 + seed + (n.endsWith("1") ? 1.2 : 0)) * 0.05;
  }
  const H = objLocal(o, "poleGrip"), H2 = objLocal(o, "poleGripB");
  if (!H || !H2) return;
  const D = H2.clone().sub(H).normalize();
  const sh = boneLocal(o, "upperarm_r");
  // right hand over the pole in front of the shoulder, palm down on it
  grip(o, "r", H, D, V(0, -1, 0.15), sh.clone().add(V(-0.35, -0.45, -0.1)));
};
const poseShoulder = (o: THREE.Object3D) => {
  o.updateWorldMatrix(true, true);
  const H = objLocal(o, "shoulderGrip");
  if (!H) return;
  const sh = boneLocal(o, "upperarm_l");
  // left palm on the front of the bundle, fingers up-back over it
  const P = V(0, 0, -1);
  const F = V(0, 1, -0.3).normalize();
  const wrist = H.clone().addScaledVector(F, -0.075).addScaledVector(P, -0.02);
  ikArm(o, "l", wrist.toArray() as V3, sh.clone().add(V(0.35, -0.45, 0.1)).toArray() as V3, 0);
  orientHand(o, "l", F, P);
  curlFingers(o, "l", 0.45);
};
const poseSack = (o: THREE.Object3D) => {
  o.updateWorldMatrix(true, true);
  curlFingers(o, "l", 1);
  o.updateWorldMatrix(true, true);
  const g = o.getObjectByName("folkSack");
  const f = fistCentre(o, "l");
  if (!g || !f) return;
  // the bag hangs straight down from the fist (upright in the figure's frame)
  g.position.copy(loc(o, f));
  g.quaternion.identity();
};
const poseBox = (o: THREE.Object3D) => {
  const b = o.getObjectByName("folkBox");
  if (!b) return;
  o.updateWorldMatrix(true, true);
  const c = loc(o, b.getWorldPosition(V(0, 0, 0)));
  const q = o.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(b.getWorldQuaternion(new THREE.Quaternion()));
  const X = V(1, 0, 0).applyQuaternion(q), Y = V(0, 1, 0).applyQuaternion(q), Z = V(0, 0, 1).applyQuaternion(q);
  for (const s of ["l", "r"] as const) {
    const sx = s === "l" ? 1 : -1;
    const palmC = c.clone().addScaledVector(X, sx * (BOX.w / 2 + 0.012)).addScaledVector(Y, -0.03).addScaledVector(Z, 0.02);
    const P = X.clone().multiplyScalar(-sx);
    const F = Z.clone().addScaledVector(Y, -0.3).normalize();
    const wrist = palmC.clone().addScaledVector(F, -0.07).addScaledVector(P, -0.025);
    const sh = boneLocal(o, `upperarm_${s}`);
    ikArm(o, s, wrist.toArray() as V3, sh.clone().add(V(sx * 0.25, -0.45, -0.2)).toArray() as V3, 0);
    orientHand(o, s, F, P);
    curlFingers(o, s, 0.3);
  }
};
const poseHoe = (o: THREE.Object3D, tt: number) => {
  const hoe = o.getObjectByName("folkHoe");
  if (!hoe) return;
  o.updateWorldMatrix(true, true);
  const k = hoeKey(tt);
  const shR = boneLocal(o, "upperarm_r"), shL = boneLocal(o, "upperarm_l");
  const chest = shR.clone().add(shL).multiplyScalar(0.5).add(V(0, -0.15, 0));
  grip(o, "r", k.R, k.D, chest.clone().sub(k.R), shR.clone().add(V(-0.4, -0.35, -0.2)));
  o.updateWorldMatrix(true, true);
  // the hoe follows the real right fist
  const fr = fistCentre(o, "r");
  const R = fr ? loc(o, fr) : k.R;
  const top = R.clone().addScaledVector(k.D, -0.06);
  hoe.position.copy(top);
  hoe.quaternion.setFromUnitVectors(V(0, 1, 0), k.D);
  // blade towards the user: rotate about the handle so the blade's -z points back towards the chest
  {
    const bz = V(0, 0, -1).applyQuaternion(hoe.quaternion);
    const want = chest.clone().sub(top);
    want.addScaledVector(k.D, -want.dot(k.D)).normalize();
    bz.addScaledVector(k.D, -bz.dot(k.D)).normalize();
    const ang = Math.atan2(new THREE.Vector3().crossVectors(bz, want).dot(k.D), bz.dot(want));
    hoe.quaternion.premultiply(new THREE.Quaternion().setFromAxisAngle(k.D, ang));
  }
  hoe.updateWorldMatrix(false, true);
  // left hand lower on the handle (0.45 m from the right fist)
  const Hl = R.clone().addScaledVector(k.D, 0.45);
  grip(o, "l", Hl, k.D, chest.clone().sub(Hl), shL.clone().add(V(0.45, -0.35, -0.1)));
};

/** (r5 F3) standing figures: arms hang relaxed at the sides (IK), stance narrowed to hip width, a small weight shift and a
 *  head turn that differ per figure (the Idle clip alone is wide-legged with the arms held out) */
const relaxStand = (o: THREE.Object3D, tt: number, seed: number, freeL: boolean, freeR: boolean) => {
  o.updateWorldMatrix(true, true);
  const r = rng(seed * 3 + 1);
  const a = 0.07 + r() * 0.04;
  const fwd = new THREE.Vector3(0, 0, 1).applyQuaternion(o.getWorldQuaternion(new THREE.Quaternion()));
  for (const [bn, sg] of [["thigh_l", -1], ["thigh_r", 1]] as const) {
    const b = o.getObjectByName(bn);
    if (!b || !b.parent) continue;
    const qw = new THREE.Quaternion().setFromAxisAngle(fwd, sg * a).multiply(b.getWorldQuaternion(new THREE.Quaternion()));
    b.quaternion.copy(b.parent.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(qw));
    b.updateWorldMatrix(false, true);
  }
  const sway = Math.sin(tt * 0.9 + seed) * 0.015;
  for (const s of ["l", "r"] as const) {
    if ((s === "l" && !freeL) || (s === "r" && !freeR)) continue;
    const sx = s === "l" ? 1 : -1;
    const sh = boneLocal(o, `upperarm_${s}`);
    const hand = sh.clone().add(new THREE.Vector3(sx * (0.06 + r() * 0.04), -0.58, 0.04 + sway + r() * 0.06));
    ikArm(o, s, hand.toArray() as V3, sh.clone().add(new THREE.Vector3(sx * 0.15, -0.3, -0.35)).toArray() as V3, 0);
    curlFingers(o, s, 0.45);
  }
  const hd = boneLocal(o, "Head");
  const look = o.localToWorld(hd.clone().add(new THREE.Vector3((r() - 0.5) * 3 + Math.sin(tt * 0.4 + seed) * 0.4, -0.2, 4)));
  turnHead(o, look.toArray() as V3, 0.6);
};

export const Folk: React.FC<{
  kind: FolkKind;
  seed: number;
  pos: V3;
  rotY?: number;
  load?: Load;
  /** metres walked (walking figures): clip rate = walking speed (no sliding) */
  dist?: number;
  /** seconds (standing / working figures) */
  t: number;
  scale?: number;
  lean?: number;
  clip?: string;
}> = ({ kind, seed, pos, rotY = 0, load = "none", dist, t, scale = 1, lean = 0, clip }) => {
  const D = useMemo(() => dressFor(kind, seed, load), [kind, seed, load]);
  const walking = dist !== undefined;
  const s = folkScale(seed, scale);
  const c = clip ?? (walking ? "Walk_Loop" : "Idle_Loop");
  const ct = walking ? gaitTime("Walk_Loop", dist! / s) : t + (seed % 7) * 0.37;
  const needPose = load !== "none" || kind !== "pavn";
  const customPose = useCallback(
    (o: THREE.Object3D, tt: number) => {
      if (kind !== "pavn" && load !== "sack" && load !== "shoulder") {
        curlFingers(o, "l", 0.5);
      }
      if (kind !== "pavn" && load !== "pole" && load !== "hoe" && load !== "box") curlFingers(o, "r", 0.5);
      if (dist === undefined && load !== "hoe" && load !== "pole") relaxStand(o, tt, seed, load !== "sack" && load !== "shoulder" && load !== "box", load !== "box");
      if (load === "pole") posePole(o, tt, seed);
      else if (load === "shoulder") poseShoulder(o);
      else if (load === "sack") poseSack(o);
      else if (load === "box") poseBox(o);
      else if (load === "hoe") poseHoe(o, t);
    },
    [kind, load, seed, t, dist === undefined],
  );
  const leanNow = lean + (load === "hoe" ? hoeLean(t) : load === "pole" ? 0.05 : load === "box" ? 0.05 : 0);
  return (
    <Trooper
      side={D.side}
      pos={pos}
      rotY={rotY}
      clip={c}
      t={ct}
      seed={seed}
      hat={D.hat}
      kit={D.kit}
      rifle={false}
      scale={scale}
      dressOpts={D.opts}
      lean={leanNow}
      customPose={needPose ? customPose : undefined}
    />
  );
};

/** unused helper kept for checks: world position of a bone */
export const bonePos = wpos;
