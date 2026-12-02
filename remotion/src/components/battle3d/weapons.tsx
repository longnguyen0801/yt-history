// Period small arms for the 1954 battle sets, modelled in code (no downloaded meshes).
// Sources and status: episodes/b01-dien-bien-phu/sources-pending-weapons.md (U5–U10).
//   "mas36"  French MAS-36 rifle (main French Union rifle, U5).
//   "mat49"  French MAT-49 submachine gun (NCOs; also captured by the Viet Minh, U6/U9).
//   "m44"    Mosin-Nagant M1944 carbine ("K44"). NOT YET SOURCED for Dien Bien Phu (U8): do not put on screen until it is.
// No AK-47 / Type 56: anachronistic for 1954.
//
// GRIP FRAME (all kinds, metres, real scale):
//   origin = the trigger; barrel/bore along +Z (muzzle at +Z), top of the gun +Y, the gun's right side (bolt handle) +X.
//   The bore line is y = 0. Named Object3D anchors (children of the returned group, find with getObjectByName):
//     "gripR"  wrist of the stock / pistol grip: the trigger hand's palm centre
//     "gripL"  forend (rifles) / magazine housing (MAT-49): the support hand's palm centre
//     "butt"   centre of the butt plate: sits in the shoulder pocket
//     "muzzle" muzzle face: spawn the muzzle flash / tracer here, pointing +Z
//     "sight"  rear sight aperture / notch: put the aiming eye ~6–8 cm behind it on the same line (−Z)
//   Use weaponAnchor(gun, "gripL", out) to get an anchor's world position for ikArm / reach.
import React, { forwardRef, useMemo } from "react";
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";

export type WeaponKind = "mas36" | "m44" | "mat49";
export type WeaponOpts = {
  /** m44: folding spike bayonet folded back along the stock (default) or fixed forward. mas36: always stowed in its tube. */
  bayonet?: "folded" | "fixed";
  /** mat49: magazine fitted and housing down (firing, default) or housing folded forward under the barrel, no magazine */
  magazine?: "fitted" | "folded";
  /** mat49: wire stock pulled out (default) or pushed in */
  stock?: "extended" | "collapsed";
  /** wood tint multiplier (variety between guns), default 1 */
  woodTone?: number;
  /** render layer for every mesh (e.g. LAYER_CHAR when carried by a figure), default 0 */
  layer?: number;
  /** cast shadows, default true */
  shadows?: boolean;
};

/** Reference dimensions used for the models (sources-pending-weapons.md, level N). */
export const WEAPON_SPECS: Record<WeaponKind, { length: number; barrel: number; kg: number }> = {
  mas36: { length: 1.02, barrel: 0.575, kg: 3.7 },
  m44: { length: 1.02, barrel: 0.514, kg: 4.1 },
  mat49: { length: 0.72, barrel: 0.228, kg: 3.5 },
};

// ---------------- materials ----------------
let woodTexCache: THREE.Texture | null = null;
/** Straight-grain wood (1 texture unit = 1 m; grain runs along u = the gun's length). */
const woodTex = () => {
  if (woodTexCache) return woodTexCache;
  const W = 1024, H = 1024;
  const c = document.createElement("canvas");
  c.width = W;
  c.height = H;
  const g = c.getContext("2d")!;
  let s = 1234567;
  const r = () => {
    s = (Math.imul(s ^ (s >>> 15), 0x2c1b3c6d) + 0x6d2b79f5) >>> 0;
    return s / 4294967296;
  };
  g.fillStyle = "#b58a5e";
  g.fillRect(0, 0, W, H);
  // broad figure: slow darker/lighter bands
  for (let i = 0; i < 40; i++) {
    g.fillStyle = r() < 0.5 ? `rgba(70,40,20,${0.05 + r() * 0.08})` : `rgba(230,190,140,${0.04 + r() * 0.06})`;
    g.fillRect(0, r() * H, W, 8 + r() * 40);
  }
  // fine grain lines, gently wavy along the length
  for (let i = 0; i < 420; i++) {
    const y0 = r() * H, amp = 1 + r() * 4, wl = 120 + r() * 400, ph = r() * 6.28;
    g.strokeStyle = `rgba(${50 + r() * 30},${28 + r() * 15},${12 + r() * 10},${0.12 + r() * 0.3})`;
    g.lineWidth = 0.6 + r() * 1.6;
    g.beginPath();
    for (let x = 0; x <= W; x += 16) {
      const y = y0 + Math.sin(x / wl + ph) * amp;
      if (x === 0) g.moveTo(x, y);
      else g.lineTo(x, y);
    }
    g.stroke();
  }
  // pores
  for (let i = 0; i < 5000; i++) {
    g.fillStyle = `rgba(40,22,10,${0.15 + r() * 0.25})`;
    g.fillRect(r() * W, r() * H, 1 + r() * 3, 1);
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  woodTexCache = t;
  return t;
};

const matCache = new Map<string, THREE.Material>();
const cached = (k: string, make: () => THREE.Material) => {
  let m = matCache.get(k);
  if (!m) {
    m = make();
    matCache.set(k, m);
  }
  return m;
};
const wood = (hex: string, tone: number) =>
  cached(`wood${hex}${tone.toFixed(2)}`, () => {
    const col = new THREE.Color(hex).multiplyScalar(tone);
    return new THREE.MeshStandardMaterial({ color: col, map: woodTex(), roughness: 0.55, metalness: 0 });
  });
/** blued steel (rifles) */
const BLUED = () => cached("blued", () => new THREE.MeshStandardMaterial({ color: "#272a2f", roughness: 0.33, metalness: 0.85 }));
const BLUED2 = () => cached("blued2", () => new THREE.MeshStandardMaterial({ color: "#272a2f", roughness: 0.33, metalness: 0.85, side: THREE.DoubleSide }));
/** phosphated / painted steel (MAT-49), duller */
const PHOS = () => cached("phos", () => new THREE.MeshStandardMaterial({ color: "#30322f", roughness: 0.58, metalness: 0.6 }));
/** worn edges, bolt body: bright steel */
const BRIGHT = () => cached("bright", () => new THREE.MeshStandardMaterial({ color: "#8a8c8f", roughness: 0.3, metalness: 0.95 }));
const DARK = () => cached("dark", () => new THREE.MeshStandardMaterial({ color: "#0d0d0d", roughness: 0.9, metalness: 0 }));
const GRIP = () => cached("grip", () => new THREE.MeshStandardMaterial({ color: "#2b211b", roughness: 0.7, metalness: 0 }));

// ---------------- geometry helpers ----------------
type Cmd = [number, number] | ["Q", number, number, number, number];
/** A side profile drawn in (z, y) and extruded across x with rounded (bevelled) edges, centred on x = cx. */
const profile = (cmds: Cmd[], thick: number, mat: THREE.Material, round = 0.006, cx = 0) => {
  const s = new THREE.Shape();
  cmds.forEach((c, i) => {
    if (c[0] === "Q") {
      const q = c as ["Q", number, number, number, number];
      s.quadraticCurveTo(q[1], q[2], q[3], q[4]);
    } else if (i === 0) s.moveTo(c[0] as number, c[1] as number);
    else s.lineTo(c[0] as number, c[1] as number);
  });
  const depth = Math.max(0.001, thick - 2 * round);
  const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: true, bevelThickness: round, bevelSize: round * 0.8, bevelOffset: -round * 0.8, bevelSegments: 4, curveSegments: 10, steps: 1 });
  g.rotateY(-Math.PI / 2); // shape x -> +z, extrusion -> -x
  g.translate(depth / 2 + cx, 0, 0);
  g.computeVertexNormals();
  return new THREE.Mesh(g, mat);
};
/** round bar along Z from z0 (radius r0) to z1 (radius r1), axis at (x, y) */
const tube = (r0: number, r1: number, z0: number, z1: number, y: number, mat: THREE.Material, x = 0, seg = 20) => {
  const g = new THREE.CylinderGeometry(r1, r0, z1 - z0, seg, 1);
  g.rotateX(Math.PI / 2);
  const m = new THREE.Mesh(g, mat);
  m.position.set(x, y, (z0 + z1) / 2);
  return m;
};
/** rounded box from min/max corners */
const rbox = (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, mat: THREE.Material, rad = 0.002) => {
  const w = x1 - x0, h = y1 - y0, d = z1 - z0;
  const g = new RoundedBoxGeometry(w, h, d, 2, Math.min(rad, w / 2.01, h / 2.01, d / 2.01));
  const m = new THREE.Mesh(g, mat);
  m.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
  return m;
};
/** bent bar through points (bolt handles, trigger guards, wire stocks) */
const bar = (pts: [number, number, number][], r: number, mat: THREE.Material, closed = false) => {
  const curve = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)), closed, "centripetal");
  return new THREE.Mesh(new THREE.TubeGeometry(curve, Math.max(12, pts.length * 8), r, 10, closed), mat);
};
const ball = (r: number, p: [number, number, number], mat: THREE.Material, sy = 1) => {
  const m = new THREE.Mesh(new THREE.SphereGeometry(r, 16, 12), mat);
  m.position.set(...p);
  m.scale.y = sy;
  return m;
};
/** ring (swivel, band) around the Z axis or around X (sling swivel hanging under the stock) */
const ring = (R: number, r: number, p: [number, number, number], mat: THREE.Material, axis: "z" | "x" = "z") => {
  const m = new THREE.Mesh(new THREE.TorusGeometry(R, r, 8, 20), mat);
  m.position.set(...p);
  if (axis === "x") m.rotation.y = Math.PI / 2;
  return m;
};
/** a metal band wrapped round the stock: hollow rounded box */
const band = (w: number, h: number, yc: number, z: number, len: number, mat: THREE.Material) => rbox(-w / 2, w / 2, yc - h / 2, yc + h / 2, z - len / 2, z + len / 2, mat, 0.004);
const anchor = (name: string, p: [number, number, number], g: THREE.Group) => {
  const o = new THREE.Object3D();
  o.name = name;
  o.position.set(...p);
  g.add(o);
};

// ---------------- MAS-36 ----------------
const buildMas36 = (o: WeaponOpts) => {
  const g = new THREE.Group();
  const W = wood("#7d624a", o.woodTone ?? 1), S = BLUED();
  // butt: separate piece behind the receiver (the MAS-36 stock is two-piece), straight wrist, no pistol grip
  g.add(
    profile(
      [[-0.005, -0.012], [-0.15, -0.026], ["Q", -0.27, -0.038, -0.358, -0.05], [-0.368, -0.192], ["Q", -0.28, -0.165, -0.2, -0.13], ["Q", -0.12, -0.096, -0.075, -0.088], [-0.005, -0.068]],
      0.042, W, 0.013,
    ),
  );
  // steel butt plate
  const bp = rbox(-0.022, 0.022, -0.072, 0.072, -0.004, 0.004, S, 0.003);
  bp.position.set(0, -0.121, -0.365);
  bp.rotation.x = 0.06;
  g.add(bp);
  // receiver: round body with a flat-sided magazine well under it, steel tang running back over the wrist
  g.add(tube(0.0165, 0.0165, -0.05, 0.135, -0.003, S));
  g.add(rbox(-0.013, 0.013, -0.058, -0.012, -0.005, 0.115, S, 0.003)); // magazine box, floorplate flush
  g.add(rbox(-0.0135, 0.0135, -0.062, -0.056, -0.008, 0.118, BRIGHT(), 0.002)); // floorplate edge (worn)
  g.add(rbox(-0.006, 0.006, -0.02, -0.012, -0.11, -0.04, S, 0.002)); // top tang
  // trigger guard + trigger (behind the magazine)
  g.add(bar([[0, -0.06, 0.012], [0, -0.092, 0.005], [0, -0.094, -0.025], [0, -0.075, -0.05]], 0.0028, S));
  const trig = rbox(-0.003, 0.003, -0.08, -0.058, -0.006, 0.0, S, 0.0015);
  trig.rotation.x = -0.25;
  g.add(trig);
  // rear peep sight: raised block on the receiver bridge, aperture ring
  g.add(rbox(-0.008, 0.008, 0.008, 0.026, -0.045, -0.012, S, 0.003));
  g.add(ring(0.0055, 0.0018, [0, 0.03, -0.03], S));
  // bolt: body runs out behind the receiver, cocking piece at the back
  g.add(tube(0.0095, 0.0095, -0.105, -0.04, -0.003, BRIGHT()));
  g.add(tube(0.011, 0.0105, -0.125, -0.1, -0.003, S));
  // bolt handle: out to the right, then bent FORWARD and down (MAS-36 signature), pear knob
  g.add(bar([[0.012, -0.003, -0.07], [0.035, -0.006, -0.068], [0.052, -0.016, -0.055], [0.06, -0.032, -0.035]], 0.0042, S));
  g.add(ball(0.0085, [0.062, -0.037, -0.03], S, 1.25));
  // forend: short and stubby, ends well short of the muzzle; handguard over the barrel
  g.add(
    profile(
      [[0.118, -0.014], [0.118, -0.064], ["Q", 0.2, -0.056, 0.31, -0.042], [0.378, -0.036], [0.382, -0.018], ["Q", 0.378, 0.016, 0.36, 0.018], [0.15, 0.018], ["Q", 0.128, 0.016, 0.12, 0.004]],
      0.038, W, 0.011,
    ),
  );
  // bands: rear band with sling swivel, nose cap that carries the bayonet tube
  g.add(band(0.042, 0.066, -0.012, 0.33, 0.014, S));
  g.add(band(0.04, 0.062, -0.012, 0.378, 0.018, S));
  // barrel: tapers, long exposed length ahead of the forend
  g.add(tube(0.0125, 0.0105, 0.13, 0.38, 0, S));
  g.add(tube(0.0105, 0.0088, 0.38, 0.65, 0, S));
  g.add(tube(0.0098, 0.0098, 0.643, 0.656, 0, S));
  const bore = tube(0.0042, 0.0042, 0.655, 0.657, 0, DARK(), 0, 10);
  g.add(bore);
  // front sight: base ring + blade
  g.add(tube(0.0115, 0.0115, 0.622, 0.64, 0, S));
  g.add(rbox(-0.0015, 0.0015, 0.008, 0.022, 0.626, 0.636, S, 0.001));
  // spike bayonet stowed reversed in its tube under the barrel; the bayonet's knob shows at the muzzle end
  g.add(tube(0.0066, 0.0066, 0.38, 0.625, -0.023, S));
  g.add(tube(0.0085, 0.0075, 0.625, 0.646, -0.023, BRIGHT()));
  g.add(rbox(-0.006, 0.006, -0.024, -0.006, 0.628, 0.64, S, 0.002)); // bracket tube->barrel
  // sling swivels (under the butt and under the rear band)
  g.add(ring(0.011, 0.0018, [0, -0.152, -0.25], S, "x"));
  g.add(ring(0.011, 0.0018, [0, -0.058, 0.33], S, "x"));
  anchor("gripR", [0, -0.055, -0.075], g);
  anchor("gripL", [0, -0.03, 0.21], g); // rear of the forend: within reach of the support arm (review 4, item 22)
  anchor("butt", [0, -0.121, -0.37], g);
  anchor("muzzle", [0, 0, 0.657], g);
  anchor("sight", [0, 0.03, -0.03], g);
  return g;
};

// ---------------- Mosin-Nagant M1944 carbine ----------------
const buildM44 = (o: WeaponOpts) => {
  const g = new THREE.Group();
  const W = wood("#7f5538", o.woodTone ?? 1), S = BLUED();
  // one-piece stock: butt, straight wrist, long forend almost to the muzzle
  g.add(
    profile(
      [
        [0.172, -0.008], [0.6, -0.008], [0.612, -0.014], [0.612, -0.03], ["Q", 0.5, -0.04, 0.3, -0.046], [0.14, -0.052], [0.14, -0.06], [0.03, -0.06], [-0.02, -0.066],
        ["Q", -0.09, -0.078, -0.15, -0.106], ["Q", -0.24, -0.15, -0.335, -0.172], [-0.33, -0.05], ["Q", -0.22, -0.034, -0.1, -0.02], [-0.04, -0.014], [0.172, -0.014],
      ],
      0.043, W, 0.012,
    ),
  );
  // upper handguard
  g.add(profile([[0.2, -0.004], [0.2, 0.004], ["Q", 0.21, 0.017, 0.23, 0.017], [0.48, 0.017], ["Q", 0.5, 0.016, 0.505, 0.004], [0.505, -0.004]], 0.03, W, 0.008));
  // sling slots through butt and forend (Soviet pattern instead of swivels)
  g.add(rbox(-0.0222, 0.0222, -0.108, -0.092, -0.21, -0.19, DARK(), 0.002));
  g.add(rbox(-0.0222, 0.0222, -0.034, -0.022, 0.4, 0.42, DARK(), 0.002));
  // steel butt plate
  const bp = rbox(-0.022, 0.022, -0.062, 0.062, -0.004, 0.004, S, 0.003);
  bp.position.set(0, -0.111, -0.334);
  bp.rotation.x = 0.04;
  g.add(bp);
  // receiver (round), tang, magazine box protruding below the stock with hinged floorplate, trigger guard behind it
  g.add(tube(0.0165, 0.0165, -0.04, 0.175, -0.002, S));
  g.add(tube(0.0185, 0.0185, 0.14, 0.178, -0.002, S)); // receiver ring
  g.add(rbox(-0.006, 0.006, -0.02, -0.012, -0.09, -0.03, S, 0.002));
  g.add(rbox(-0.014, 0.014, -0.094, -0.03, 0.03, 0.135, S, 0.004)); // magazine box
  g.add(rbox(-0.0145, 0.0145, -0.098, -0.09, 0.028, 0.137, BRIGHT(), 0.003)); // floorplate
  g.add(ball(0.0045, [0, -0.1, 0.03], S)); // floorplate latch
  g.add(bar([[0, -0.062, 0.028], [0, -0.088, 0.018], [0, -0.09, -0.016], [0, -0.07, -0.04]], 0.0028, S));
  const trig = rbox(-0.003, 0.003, -0.084, -0.058, -0.006, 0.0, S, 0.0015);
  trig.rotation.x = -0.2;
  g.add(trig);
  // bolt body + knurled cocking knob, straight bolt handle out to the right with a ball knob
  g.add(tube(0.0095, 0.0095, -0.09, -0.035, -0.002, BRIGHT()));
  g.add(tube(0.012, 0.012, -0.112, -0.088, -0.002, S, 0, 16));
  g.add(bar([[0.01, -0.002, -0.048], [0.04, -0.006, -0.046], [0.07, -0.012, -0.044]], 0.0042, S));
  g.add(ball(0.0095, [0.076, -0.013, -0.044], S));
  // barrel: stepped, exposed ahead of the forend
  g.add(tube(0.013, 0.012, 0.175, 0.33, 0, S));
  g.add(tube(0.011, 0.0092, 0.33, 0.684, 0, S));
  g.add(tube(0.0042, 0.0042, 0.684, 0.686, 0, DARK(), 0, 10));
  // tangent rear sight on the barrel
  g.add(rbox(-0.011, 0.011, 0.008, 0.02, 0.215, 0.29, S, 0.003));
  const leaf = rbox(-0.008, 0.008, 0.018, 0.024, 0.22, 0.3, S, 0.0015);
  leaf.rotation.x = -0.04;
  g.add(leaf);
  // bands (two), hooded front sight at the muzzle
  g.add(band(0.042, 0.054, -0.014, 0.33, 0.014, S));
  g.add(band(0.038, 0.044, -0.012, 0.598, 0.016, S));
  g.add(rbox(-0.004, 0.004, 0.006, 0.024, 0.655, 0.675, S, 0.0015)); // sight base + post
  const hood = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.026, 18, 1, true), BLUED2());
  hood.rotation.x = Math.PI / 2;
  hood.position.set(0, 0.016, 0.664);
  g.add(hood);
  // folding cruciform spike bayonet, hinged on the right of the muzzle
  g.add(tube(0.013, 0.013, 0.618, 0.645, 0, S)); // socket round the barrel
  g.add(rbox(0.008, 0.022, -0.012, 0.004, 0.62, 0.645, S, 0.002)); // hinge block
  const spike = new THREE.Group();
  const blade = new THREE.Mesh(new THREE.CylinderGeometry(0.0008, 0.0068, 0.38, 4, 1), BRIGHT());
  blade.rotation.y = Math.PI / 4; // cruciform reads as a 4-sided spike
  blade.position.y = 0.19;
  spike.add(blade);
  spike.add(rbox(-0.005, 0.005, -0.005, 0.02, -0.005, 0.005, S, 0.002)); // spike root
  if (o.bayonet === "fixed") {
    spike.position.set(0.012, -0.004, 0.64);
    spike.rotation.x = Math.PI / 2; // +Y of the spike -> +Z
  } else {
    spike.position.set(0.026, -0.006, 0.632);
    spike.rotation.x = -Math.PI / 2; // folded back along the right side of the forend
  }
  g.add(spike);
  anchor("gripR", [0, -0.055, -0.07], g);
  anchor("gripL", [0, -0.032, 0.3], g);
  anchor("butt", [0, -0.111, -0.338], g);
  anchor("muzzle", [0, 0, 0.686], g);
  anchor("sight", [0, 0.026, 0.27], g);
  return g;
};

// ---------------- MAT-49 ----------------
const buildMat49 = (o: WeaponOpts) => {
  const g = new THREE.Group();
  const S = PHOS();
  // stamped rectangular receiver
  g.add(rbox(-0.02, 0.02, -0.04, 0.016, -0.13, 0.205, S, 0.007));
  // ejection port (right), cocking-handle slot + knob (left, top)
  g.add(rbox(0.019, 0.0205, -0.012, 0.008, 0.0, 0.06, DARK(), 0.001));
  g.add(rbox(-0.0205, -0.019, 0.002, 0.008, 0.06, 0.16, DARK(), 0.001));
  g.add(rbox(-0.034, -0.018, 0.0, 0.01, 0.13, 0.142, S, 0.003));
  // barrel nut and barrel
  g.add(tube(0.016, 0.016, 0.2, 0.226, -0.006, S, 0, 24));
  g.add(tube(0.0105, 0.0105, 0.226, 0.335, -0.002, S));
  g.add(tube(0.0042, 0.0042, 0.335, 0.337, -0.002, DARK(), 0, 10));
  // front sight (post on the receiver front) and flip rear sight
  g.add(rbox(-0.002, 0.002, 0.016, 0.03, 0.188, 0.198, S, 0.001));
  g.add(rbox(-0.008, 0.008, 0.016, 0.022, 0.17, 0.2, S, 0.002));
  g.add(rbox(-0.008, 0.008, 0.016, 0.03, -0.11, -0.095, S, 0.002));
  // pistol grip raked back, grip safety on its back strap
  const grip = rbox(-0.015, 0.015, -0.055, 0.045, -0.02, 0.02, GRIP(), 0.008);
  grip.position.set(0, -0.085, -0.055);
  grip.rotation.x = 0.32;
  g.add(grip);
  const gs = rbox(-0.008, 0.008, -0.05, 0.03, -0.003, 0.003, S, 0.002);
  gs.position.set(0, -0.08, -0.08);
  gs.rotation.x = 0.32;
  g.add(gs);
  // trigger guard + trigger
  g.add(bar([[0, -0.04, 0.03], [0, -0.075, 0.025], [0, -0.078, -0.012], [0, -0.06, -0.03]], 0.003, S));
  const trig = rbox(-0.003, 0.003, -0.064, -0.04, -0.005, 0.001, S, 0.0015);
  trig.rotation.x = -0.2;
  g.add(trig);
  // magazine housing: hinged at its front top; down + 32-round magazine, or folded forward under the barrel
  const hinge = new THREE.Group();
  hinge.position.set(0, -0.04, 0.115);
  hinge.add(rbox(-0.017, 0.017, -0.085, 0, -0.045, 0, S, 0.004)); // housing
  hinge.add(rbox(-0.012, 0.012, -0.07, -0.01, -0.047, -0.044, DARK(), 0.001)); // finger recess
  if (o.magazine !== "folded") {
    // 32-round magazine: ~0.23 m long, its top ~6 cm inside the housing, ~0.12 m showing below it
    hinge.add(rbox(-0.011, 0.011, -0.205, -0.03, -0.036, -0.01, S, 0.003));
    hinge.add(rbox(-0.013, 0.013, -0.215, -0.203, -0.039, -0.007, S, 0.002)); // floorplate
  } else {
    hinge.rotation.x = -Math.PI / 2; // swings forward: housing lies under the barrel
  }
  g.add(hinge);
  // retractable wire stock: two rods out of the receiver, U-shaped butt plate
  const ext = o.stock === "collapsed" ? -0.16 : -0.385;
  for (const x of [-0.016, 0.016]) g.add(tube(0.0038, 0.0038, ext, -0.12, -0.02, S, x, 10));
  g.add(rbox(-0.02, 0.02, -0.085, 0.022, ext - 0.008, ext + 0.004, S, 0.003));
  g.add(bar([[-0.016, -0.02, ext], [-0.016, -0.07, ext - 0.004], [0, -0.084, ext - 0.004], [0.016, -0.07, ext - 0.004], [0.016, -0.02, ext]], 0.0035, S));
  anchor("gripR", [0, -0.085, -0.055], g);
  anchor("gripL", o.magazine === "folded" ? [0, -0.05, 0.15] : [0, -0.08, 0.095], g);
  anchor("butt", [0, -0.03, ext - 0.008], g);
  anchor("muzzle", [0, -0.002, 0.337], g);
  anchor("sight", [0, 0.028, -0.1], g);
  return g;
};

/** Build a weapon as a plain THREE.Group (for code that builds figures outside React, e.g. troops.tsx dress()). */
export const buildWeapon = (kind: WeaponKind, o: WeaponOpts = {}) => {
  const g = kind === "mas36" ? buildMas36(o) : kind === "m44" ? buildM44(o) : buildMat49(o);
  g.name = `weapon_${kind}`;
  const shadows = o.shadows ?? true;
  g.traverse((c) => {
    if ((c as THREE.Mesh).isMesh) {
      c.castShadow = shadows;
      c.receiveShadow = true;
    }
    if (o.layer !== undefined) c.layers.set(o.layer);
  });
  return g;
};

/** World position of a named anchor ("gripR" | "gripL" | "butt" | "muzzle" | "sight"). */
export const weaponAnchor = (gun: THREE.Object3D, name: "gripR" | "gripL" | "butt" | "muzzle" | "sight", out = new THREE.Vector3()) => {
  const a = gun.getObjectByName(name);
  if (!a) return out.set(0, 0, 0);
  a.updateWorldMatrix(true, false);
  return a.getWorldPosition(out);
};

export type RifleProps = WeaponOpts & { kind: WeaponKind } & Omit<React.JSX.IntrinsicElements["group"], "ref">;
/** <Rifle kind="mas36" | "m44" | "mat49" />: grip frame documented at the top of this file. */
export const Rifle = forwardRef<THREE.Group, RifleProps>(({ kind, bayonet, magazine, stock, woodTone, layer, shadows, ...rest }, ref) => {
  const obj = useMemo(() => buildWeapon(kind, { bayonet, magazine, stock, woodTone, layer, shadows }), [kind, bayonet, magazine, stock, woodTone, layer, shadows]);
  return (
    <group ref={ref} {...rest}>
      <primitive object={obj} />
    </group>
  );
});
Rifle.displayName = "Rifle";
