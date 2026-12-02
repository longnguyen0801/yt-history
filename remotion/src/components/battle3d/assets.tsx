// Loading downloaded assets (all open-licence, listed in episodes/b01-dien-bien-phu/assets.csv):
// GLB models with skeletal animation driven by the Remotion frame, PBR texture sets, DEM height grids.
// Files live in remotion/public/battle3d/ (gitignored).
import React, { use, useMemo } from "react";
import * as THREE from "three";
import { useFrame, useLoader } from "@react-three/fiber";
import { staticFile } from "remotion";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { clone as cloneSkinned } from "three/examples/jsm/utils/SkeletonUtils.js";
import { V3 } from "./Stage";

// ---------- small promise cache, read with React's use() so <ThreeCanvas> waits (Suspense) ----------
const cache = new Map<string, Promise<unknown>>();
const cached = <T,>(key: string, fn: () => Promise<T>): Promise<T> => {
  if (!cache.has(key)) cache.set(key, fn());
  return cache.get(key) as Promise<T>;
};
export const useJson = <T,>(file: string): T => use(cached("json:" + file, () => fetch(staticFile(file)).then((r) => r.json() as Promise<T>)));
export const useBin = (file: string): Float32Array =>
  use(cached("bin:" + file, () => fetch(staticFile(file)).then((r) => r.arrayBuffer()).then((b) => new Float32Array(b))));

// ---------- models ----------
export const useGltf = (file: string) => useLoader(GLTFLoader, staticFile(file));

const findClip = (clips: THREE.AnimationClip[], name?: string) => {
  if (!name) return clips[0];
  const n = name.toLowerCase();
  return clips.find((c) => c.name.toLowerCase() === n) ?? clips.find((c) => c.name.toLowerCase().includes(n)) ?? clips[0];
};

export type Recolor = (materialName: string, meshName: string) => string | undefined;

/** A model placed in the scene. clip + t (seconds) pose a skinned character deterministically per frame. */
export const Model: React.FC<{
  file: string;
  pos?: V3;
  rot?: V3;
  scale?: number | V3;
  clip?: string;
  t?: number;
  recolor?: Recolor;
  tint?: string;
  shadows?: boolean;
  /** called once on the cloned model, e.g. to hang a helmet on the head bone */
  attach?: (obj: THREE.Object3D) => void;
  /** drop the model's own textures (e.g. to repaint a red bicycle black) */
  plain?: boolean;
  /** called every frame after the animation clip is applied: override bones (aim arms, hold a rope...) */
  pose?: (obj: THREE.Object3D, t: number) => void;
  /** take the animation clips from another GLB with the same skeleton (bone names) */
  animFile?: string;
  /** crossfade (fix 5): a second clip played on the same clock `t`, mixed in with weight `blend` (0 = clip only, 1 = clipB
   *  only). Ramp `blend` over ~0.35 s in the scene for a soft change (stand -> crouch). Absent: single-clip path. */
  clipB?: string;
  blend?: number;
}> = ({ file, pos = [0, 0, 0], rot = [0, 0, 0], scale = 1, clip, t = 0, recolor, tint, shadows = true, attach, plain, pose, animFile, clipB, blend = 0 }) => {
  const gltf = useGltf(file);
  const animGltf = useGltf(animFile ?? file);
  const obj = useMemo(() => {
    const o = cloneSkinned(gltf.scene);
    o.traverse((m) => {
      const mesh = m as THREE.Mesh;
      if (!mesh.isMesh) return;
      mesh.castShadow = shadows;
      mesh.receiveShadow = shadows;
      mesh.frustumCulled = false; // skinned bounds are unreliable once animated
      const fix = (mat: THREE.Material) => {
        const c = mat.clone() as THREE.MeshStandardMaterial;
        if (plain && "map" in c) c.map = null;
        const col = recolor?.(mat.name, mesh.name);
        if (col && c.color) c.color.set(col);
        if (tint && c.color) c.color.multiply(new THREE.Color(tint));
        if ("roughness" in c) c.roughness = Math.max(c.roughness ?? 1, 0.75);
        if ("metalness" in c) c.metalness = Math.min(c.metalness ?? 0, 0.3);
        return c;
      };
      mesh.material = Array.isArray(mesh.material) ? mesh.material.map(fix) : fix(mesh.material);
    });
    if (attach) attach(o);
    return o;
  }, [gltf, recolor, tint, shadows, attach, plain]);
  const mixer = useMemo(() => {
    const clips = animGltf.animations;
    if (!clips.length) return null;
    const mx = new THREE.AnimationMixer(obj);
    const c = findClip(clips, clip);
    const a = c ? mx.clipAction(c).play() : null;
    const cb = clipB ? findClip(clips, clipB) : undefined;
    const b = cb && cb !== c ? mx.clipAction(cb).play() : null;
    // three's PropertyMixer only writes a bone when the clip value CHANGED since its last write. A pose function that
    // rotates bones on top of their current value (lean, look) therefore adds up frame after frame wherever the clip is
    // nearly still (2/12/2026: the seated writer in the VM hut rolled round his hips in the video; single stills looked
    // right because a still renders one fresh frame). So: keep what the mixer left, and put it back before the next frame.
    const rest: [THREE.Object3D, THREE.Vector3, THREE.Quaternion, THREE.Vector3][] = [];
    obj.traverse((n) => {
      if (n !== obj) rest.push([n, n.position.clone(), n.quaternion.clone(), n.scale.clone()]);
    });
    return { mx, a, b, rest };
  }, [animGltf, obj, clip, clipB]);
  useFrame(() => {
    if (mixer) {
      if (mixer.b) {
        const w = Math.min(1, Math.max(0, blend));
        mixer.a?.setEffectiveWeight(1 - w);
        mixer.b.setEffectiveWeight(w);
      }
      if (pose) for (const [n, p, q, s] of mixer.rest) {
        n.position.copy(p);
        n.quaternion.copy(q);
        n.scale.copy(s);
      }
      mixer.mx.setTime(t);
      if (pose) for (const [n, p, q, s] of mixer.rest) {
        p.copy(n.position);
        q.copy(n.quaternion);
        s.copy(n.scale);
      }
    }
    if (pose) pose(obj, t);
  }, -2);
  return <primitive object={obj} position={pos} rotation={rot} scale={scale} />;
};

/** Clip names of a model (for choosing poses). */
export const useClips = (file: string) => useGltf(file).animations.map((a) => a.name);

// ---------- textures ----------
export type TexSet = { map: string; normal?: string; rough?: string };
export const useTexSet = (set: TexSet, repeat = 1) => {
  const files = [set.map, set.normal ?? set.map, set.rough ?? set.map].map((f) => staticFile(f));
  const [map, normal, rough] = useLoader(THREE.TextureLoader, files);
  return useMemo(() => {
    const out = [map, normal, rough].map((t, i) => {
      const c = t.clone();
      c.wrapS = c.wrapT = THREE.RepeatWrapping;
      c.repeat.set(repeat, repeat);
      c.anisotropy = 8;
      c.colorSpace = i === 0 ? THREE.SRGBColorSpace : THREE.NoColorSpace;
      c.needsUpdate = true;
      return c;
    });
    return { map: out[0], normal: set.normal ? out[1] : undefined, rough: set.rough ? out[2] : undefined };
  }, [map, normal, rough, repeat, set.normal, set.rough]);
};

/** Standard PBR material from a texture set. */
export const PbrMat: React.FC<{ set: TexSet; repeat?: number; color?: string; normalScale?: number }> = ({ set, repeat = 1, color = "#ffffff", normalScale = 1 }) => {
  const t = useTexSet(set, repeat);
  return (
    <meshStandardMaterial
      map={t.map}
      normalMap={t.normal}
      normalScale={new THREE.Vector2(normalScale, normalScale)}
      roughnessMap={t.rough}
      roughness={1}
      metalness={0}
      color={color}
    />
  );
};

// ---------- terrain splat material: grass / dirt / rock by per-vertex weights, world-space UVs ----------
export const useSplatMaterial = (sets: { grass: TexSet; dirt: TexSet; rock: TexSet }, texScale: number) => {
  const g = useTexSet(sets.grass), d = useTexSet(sets.dirt), r = useTexSet(sets.rock);
  return useMemo(() => {
    const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 0 });
    m.onBeforeCompile = (sh) => {
      sh.uniforms.tG = { value: g.map };
      sh.uniforms.tD = { value: d.map };
      sh.uniforms.tR = { value: r.map };
      sh.uniforms.texScale = { value: texScale };
      sh.vertexShader = sh.vertexShader
        .replace("#include <common>", "#include <common>\nattribute vec3 splat;\nvarying vec3 vSplat;\nvarying vec3 vWPos;")
        .replace("#include <begin_vertex>", "#include <begin_vertex>\nvSplat = splat;\nvWPos = (modelMatrix * vec4(position, 1.0)).xyz;");
      sh.fragmentShader = sh.fragmentShader
        .replace("#include <common>", "#include <common>\nuniform sampler2D tG, tD, tR;\nuniform float texScale;\nvarying vec3 vSplat;\nvarying vec3 vWPos;")
        .replace(
          "#include <map_fragment>",
          `vec2 uvw = vWPos.xz * texScale;
           vec3 sw = vSplat / max(0.001, vSplat.x + vSplat.y + vSplat.z);
           vec3 tg = mix(texture2D(tG, uvw).rgb, texture2D(tG, uvw * 0.23 + 0.31).rgb, 0.5);
           vec3 td = mix(texture2D(tD, uvw).rgb, texture2D(tD, uvw * 0.21 + 0.17).rgb, 0.5);
           vec3 tr = mix(texture2D(tR, uvw * 0.6).rgb, texture2D(tR, uvw * 0.13 + 0.7).rgb, 0.5);
           vec3 tex = tg * sw.x + td * sw.y + tr * sw.z;
           diffuseColor.rgb *= tex * 1.7;`,
        );
    };
    return m;
  }, [g, d, r, texScale]);
};
