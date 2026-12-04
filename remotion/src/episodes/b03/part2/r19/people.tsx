// Route 19 ambush figures. Generic only, no real person.
// Việt Minh infantry (U-R19-12/-13): dark long-sleeved clothes (French accounts: "black-clad", Fall p. 198), woven bamboo / palm-leaf
// hat with a cloth edge (Bảo tàng Lịch sử Quốc gia 2014), rubber sandals. NOT drawn (unsourced for Liên khu 5): cap star, leaf
// camouflage, webbing, the weapon type (hands rest in the grass; U-R19-10). No soldier1954 kit (that is the b01 ĐBP look, R2).
import React, { useCallback } from "react";
import * as THREE from "three";
import { Trooper, DressOpts, hang, ikArm, turnHead, curlFingers, orientHand } from "../../../../components/battle3d/troops";
import { V3 } from "../../../../components/battle3d/Stage";

const hatTex = (() => {
  let t: THREE.Texture | null = null;
  return () => {
    if (t) return t;
    // split-bamboo / palm weave: diagonal over-under strips, neutral (the material colour carries the hue: A26)
    const c = document.createElement("canvas");
    c.width = c.height = 256;
    const g = c.getContext("2d")!;
    g.fillStyle = "#d8d8d8";
    g.fillRect(0, 0, 256, 256);
    const S = 16;
    for (let y = 0; y < 256; y += S)
      for (let x = 0; x < 256; x += S) {
        const odd = ((x + y) / S) % 2 === 0;
        g.fillStyle = odd ? "#ffffff" : "#b4b4b4";
        g.fillRect(x + 1, y + 1, S - 2, S - 2);
        g.strokeStyle = "rgba(60,60,60,0.55)";
        g.lineWidth = 1.2;
        g.beginPath();
        if (odd) for (let k = 4; k < S; k += 4) (g.moveTo(x + k, y + 1), g.lineTo(x + k, y + S - 1));
        else for (let k = 4; k < S; k += 4) (g.moveTo(x + 1, y + k), g.lineTo(x + S - 1, y + k));
        g.stroke();
      }
    t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(3, 2);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 4;
    return t;
  };
})();
/** woven hat: low dome (Lathe, not a hemisphere: upgradeFace hides 0.45π–0.6π spheres as old hair) + cloth-bound brim edge */
export const wovenHat = (seed: number) => {
  const g = new THREE.Group();
  const prof: THREE.Vector2[] = [];
  const N = 14;
  for (let i = 0; i <= N; i++) {
    const u = i / N;
    // brim edge → crown: radius 0.205 → 0, height 0 → 0.115, a gentle dome
    const rr = 0.172 * Math.cos(u * Math.PI * 0.5);
    const y = 0.135 * Math.sin(u * Math.PI * 0.5) * (1 - 0.1 * u);
    prof.push(new THREE.Vector2(Math.max(0.0005, rr), y));
  }
  const tone = ["#7B7452", "#736C4C", "#82795A"][seed % 3];
  const dome = new THREE.Mesh(new THREE.LatheGeometry(prof, 32), new THREE.MeshStandardMaterial({ color: tone, map: hatTex(), roughness: 0.9, side: THREE.DoubleSide }));
  dome.scale.set(1, 1, 1.08);
  dome.castShadow = true;
  const edge = new THREE.Mesh(new THREE.TorusGeometry(0.172, 0.011, 6, 40), new THREE.MeshStandardMaterial({ color: "#2E2C27", roughness: 0.95 }));
  edge.rotation.x = Math.PI / 2;
  edge.scale.set(1, 1.08, 1);
  edge.position.y = 0.004;
  g.add(dome, edge);
  return g;
};

const vmDress = (seed: number): DressOpts => ({
  kit: "civilian",
  jacket: ["#2C2B27", "#302E29", "#272824"][seed % 3],
  trousers: ["#292824", "#2D2B26", "#262522"][(seed + 1) % 3],
  collar: false,
  hold: true,
  // smoothed, slightly loose cloth over a slimmer body (Civilian dress lesson: no "wetsuit", no superhero build)
  garment: { slim: 0.9, extras: (o) => hang(o, "Head", wovenHat(seed), [0, 0.118, -0.012]) },
});
const DRESS_CACHE = new Map<number, DressOpts>();
const dressFor = (seed: number) => {
  let d = DRESS_CACHE.get(seed);
  if (!d) {
    d = vmDress(seed);
    DRESS_CACHE.set(seed, d);
  }
  return d;
};

/** bend the upper back BACKWARDS (chest up off the ground) by `ang` rad about the figure's own lateral axis; absolute each frame
 *  (Model restores the clip pose before `pose`, error #73) */
const archBack = (o: THREE.Object3D, ang: number) => {
  o.updateWorldMatrix(true, true);
  const axis = new THREE.Vector3(1, 0, 0).applyQuaternion(o.getWorldQuaternion(new THREE.Quaternion()));
  for (const [bn, f] of [["spine_01", 0.2], ["spine_02", 0.35], ["spine_03", 0.3], ["neck_01", 0.15]] as const) {
    const b = o.getObjectByName(bn);
    if (!b || !b.parent) continue;
    const qw = new THREE.Quaternion().setFromAxisAngle(axis, -ang * f).multiply(b.getWorldQuaternion(new THREE.Quaternion()));
    b.quaternion.copy(b.parent.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(qw));
    b.updateWorldMatrix(false, true);
  }
};

/**
 * A soldier lying prone in the grass on his elbows, looking down at the road. The standing figure is laid face down by a group
 * rotation (head towards local +z of `rotY`), chest lifted by arching the back, forearms flat on the ground ahead of the shoulders
 * (IK to ground points), head turned towards `look` (world) with weight `lookK`. Breathing comes from the Idle clip (slowed).
 */
export const ProneSoldier: React.FC<{ pos: V3; rotY: number; t: number; seed: number; look: V3; lookK?: number; ground: (x: number, z: number) => number }> = ({
  pos,
  rotY,
  t,
  seed,
  look,
  lookK = 0.8,
  ground,
}) => {
  const customPose = useCallback(
    (o: THREE.Object3D, tt: number) => {
      // T-pose base (legs straight and flat; the Idle clip's bent knees read as running), slow breathing in the arch
      archBack(o, 0.36 + 0.012 * Math.sin(tt * 1.6));
      o.updateWorldMatrix(true, true);
      const q = o.getWorldQuaternion(new THREE.Quaternion());
      // world directions of the body: head-ward (character +y), lateral (character +x = his left)
      const fwd = new THREE.Vector3(0, 1, 0).applyQuaternion(q).setY(0).normalize();
      const lat = new THREE.Vector3(1, 0, 0).applyQuaternion(q).setY(0).normalize();
      for (const side of ["l", "r"] as const) {
        const sh = o.getObjectByName(`upperarm_${side}`)!.getWorldPosition(new THREE.Vector3());
        const sg = side === "l" ? 1 : -1;
        // hand: on the ground ahead of the shoulder, a little inward (forearms forming a V in front of the face)
        const hand = sh.clone().addScaledVector(fwd, 0.36).addScaledVector(lat, -sg * 0.1);
        hand.y = ground(hand.x, hand.z) + 0.06;
        const elbowHint = sh.clone().addScaledVector(lat, sg * 0.35).addScaledVector(fwd, 0.05);
        elbowHint.y = ground(elbowHint.x, elbowHint.z) - 0.3;
        ikArm(o, side, o.worldToLocal(hand.clone()).toArray() as V3, o.worldToLocal(elbowHint).toArray() as V3, 0);
        orientHand(o, side, o.worldToLocal(hand.clone().addScaledVector(fwd, 1)).sub(o.worldToLocal(hand.clone())).normalize(), o.worldToLocal(hand.clone().add(new THREE.Vector3(0, -1, 0))).sub(o.worldToLocal(hand.clone())).normalize());
        curlFingers(o, side, 0.35);
      }
      turnHead(o, look, lookK);
      o.updateWorldMatrix(true, true);
    },
    [look, lookK, ground],
  );
  // body lies face down: rotate the standing figure +90° about its lateral axis (feet at pos, head towards +z of rotY)
  return (
    <group position={[pos[0], pos[1] + 0.16, pos[2]]} rotation={[0, rotY, 0]}>
      <group rotation={[Math.PI / 2, 0, 0]}>
        <Trooper side="pavn" pos={[0, 0, 0]} rotY={0} clip="A_TPose" t={t + seed * 1.3} seed={seed} hat={false} kit={false} dressOpts={dressFor(seed)} customPose={customPose} />
      </group>
    </group>
  );
};
