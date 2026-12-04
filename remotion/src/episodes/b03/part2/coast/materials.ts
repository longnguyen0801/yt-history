// b03 Part 2 · CoastLine materials: land detail (world-space, fwidth-faded), sea (depth colour from the shoreline distance
// texture, sky fresnel, soft sun sheen, foam line on the open coast only), sky dome (horizon colour == fog colour, so the
// fogged far ground and the dome meet without a seam: SKILL "sky/ground seam"), and the screen-space line ribbon.
// Colours are given as sRGB hex; THREE.Color stores linear values, and every shader here writes linear light (Stage grades).
import * as THREE from "three";

// ---------------------------------------------------------------------------------------------------------------------
// shared GLSL: value noise with cell indices taken mod 512 (A25 / Part 4 lesson: no float-precision bands at km coordinates)
const NOISE = /* glsl */ `
float cdh(vec2 i){ i = mod(i, 512.0); return fract(sin(dot(i, vec2(12.9898, 78.233))) * 43758.5453); }
float cdn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(cdh(i), cdh(i + vec2(1.0, 0.0)), f.x), mix(cdh(i + vec2(0.0, 1.0)), cdh(i + vec2(1.0, 1.0)), f.x), f.y); }
float cfbm(vec2 p){ float a = 0.5, s = 0.0; for (int k = 0; k < 4; k++){ s += a * cdn(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p + 7.3; a *= 0.5; } return s; }
`;

export type LandOpts = { tSD: THREE.Texture; size: [number, number] };

/** Land: vertex colour (class colour) × world-space detail: field blocks and plots with dikes, village tree clumps,
 *  canopy speckle on hills, sand texture and a wet beach band from the shoreline distance texture. */
export const landMaterial = (o: LandOpts) => {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 0 });
  m.onBeforeCompile = (sh) => {
    sh.uniforms.tSD = { value: o.tSD };
    sh.uniforms.cropSize = { value: new THREE.Vector2(o.size[0], o.size[1]) };
    sh.vertexShader = sh.vertexShader
      .replace("#include <common>", "#include <common>\nattribute vec4 aK;\nvarying vec4 vK;\nvarying vec3 vWP;\nvarying vec3 vWN;")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nvK = aK;\nvWP = (modelMatrix * vec4(position, 1.0)).xyz;\nvWN = normalize(mat3(modelMatrix) * normal);");
    sh.fragmentShader = sh.fragmentShader
      .replace(
        "#include <common>",
        `#include <common>
varying vec4 vK;
varying vec3 vWP;
varying vec3 vWN;
uniform sampler2D tSD;
uniform vec2 cropSize;
${NOISE}
float canopy(vec2 q){ float f1 = fwidth(q.x / 7.0) + fwidth(q.y / 7.0);
  float k = 1.0 - smoothstep(0.3, 0.8, f1);
  return mix(0.5, cdn(q / 7.0), k) * 0.6 + cdn(q / 31.0) * 0.4; }
`,
      )
      .replace(
        "#include <color_fragment>",
        `#include <color_fragment>
{
  vec2 p = vWP.xz;
  float field = vK.x, sand = vK.y, rock = vK.z, bed = vK.w;
  // --- fields: irregular blocks of plots at the block's own angle; pale dikes; a few flooded plots; fade by fwidth
  vec2 wq = p + 28.0 * vec2(cdn(p / 230.0) - 0.5, cdn(p / 230.0 + 9.0) - 0.5);
  vec2 bi = floor(wq / vec2(140.0, 95.0));
  float a = cdh(bi) * 3.1416;
  float wdt = 14.0 + 16.0 * cdh(bi + 7.0);
  float s = dot(p, vec2(cos(a), sin(a))) / wdt;
  float fs = fwidth(s);
  float plotTone = 0.94 + 0.12 * cdh(vec2(floor(s), bi.x * 7.0 + bi.y));
  float dike = 1.0 - smoothstep(0.0, max(0.08, fs * 1.5), fract(s));
  float fk = 1.0 - smoothstep(0.15, 0.5, fs);
  float blockTone = 0.9 + 0.2 * cdh(bi + 3.0);
  vec3 fieldC = vec3(blockTone * mix(1.0, plotTone, fk));
  // crop state per block (late June): mostly young rice, some ripening, some dry / fallow upland plots
  float st = cdh(bi + 13.0);
  fieldC *= st < 0.16 ? vec3(1.13, 1.07, 0.82) : st < 0.27 ? vec3(1.1, 0.96, 0.8) : st < 0.34 ? vec3(0.86, 0.95, 0.84) : vec3(1.0);
  fieldC = mix(fieldC, vec3(1.25, 1.2, 1.05), dike * fk * 0.35);
  // a few flooded / just-transplanted plots (sky-grey water), whole blocks
  float flooded = step(0.93, cdh(bi + 21.0)) * fk;
  fieldC = mix(fieldC, vec3(1.02, 1.1, 1.15), flooded * 0.3);
  // --- villages: tree clumps (bamboo hedges, gardens) scattered in the plain, kept faint
  // elongated hamlets (tree-lined strips along slightly higher ground), small and sparse
  float va = cdh(floor(p / 900.0) + 41.0) * 3.1416;
  vec2 vq = mat2(cos(va), sin(va), -sin(va), cos(va)) * p;
  float vil = smoothstep(0.72, 0.8, cdn(vq / vec2(240.0, 60.0) + 31.0) * 0.7 + cdn(p / 35.0) * 0.3);
  vec3 vilC = vec3(0.52, 0.66, 0.45) * (0.7 + 0.6 * canopy(p));
  fieldC = mix(fieldC, vilC, vil * 0.85);
  // --- vegetation on hills: canopy speckle (triplanar weights, results blended)
  vec3 wn = normalize(vWN);
  vec3 tw = pow(abs(wn), vec3(4.0)); tw /= (tw.x + tw.y + tw.z + 1e-5);
  float cn = tw.y * canopy(p) + tw.x * canopy(vWP.zy) + tw.z * canopy(vWP.xy);
  vec3 vegC = vec3(0.62 + 0.76 * cn);
  // --- sand: fine ripples and low dunes, casuarina / scrub patches on the dunes
  float sn = cfbm(p / 60.0);
  float scrubOnSand = smoothstep(0.52, 0.66, cdn(p / 70.0 + 5.0) * 0.6 + cdn(p / 18.0) * 0.4);
  vec3 sandC = vec3(0.94 + 0.12 * sn);
  // sand vertex colour is pale; scrub on it is a separate tint
  vec3 casC = vec3(0.30, 0.42, 0.28) / max(diffuseColor.rgb, vec3(0.05)) * (0.7 + 0.6 * canopy(p));
  // --- river bed: pale sand bars with grey water channels (braided), by noise along the bed
  float ch = smoothstep(0.52, 0.6, cdn(p / vec2(90.0, 35.0)) * 0.7 + cdn(p / 25.0) * 0.3);
  vec3 bedC = mix(vec3(1.05, 1.03, 0.98), vec3(0.62, 0.72, 0.76), ch);
  vec3 m = mix(vegC, fieldC, field);
  m = mix(m, mix(sandC, casC, scrubOnSand * 0.55), sand);
  m = mix(m, bedC, bed);
  diffuseColor.rgb *= m;
  // --- rock on steep faces (granite: grey-brown), broken by vegetation ledges
  float steep = 1.0 - wn.y;
  float rm = rock * smoothstep(0.45, 0.62, steep + (cdn(p / 22.0) - 0.5) * 0.25);
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.30, 0.28, 0.25) * (0.75 + 0.5 * cdn(vWP.xy / 9.0 + vWP.zy / 13.0)), rm);
  // --- beach from the shoreline distance texture (only on the open coast): dry pale sand, a darker wet band at the water
  vec2 uv = p / cropSize + 0.5;
  vec4 sdv = texture2D(tSD, uv);
  float openC = smoothstep(0.28, 0.42, sdv.g);
  float beach = smoothstep(-120.0, -60.0, sdv.r) * openC;
  vec3 dry = vec3(0.80, 0.74, 0.60) * (0.95 + 0.1 * sn);
  vec3 wet = vec3(0.62, 0.58, 0.49);
  vec3 bc = mix(dry, wet, smoothstep(-16.0, -3.0, sdv.r));
  diffuseColor.rgb = mix(diffuseColor.rgb, bc, beach);
}`,
      );
  };
  return m;
};

// ---------------------------------------------------------------------------------------------------------------------
export type SeaOpts = {
  tSD: THREE.Texture;
  size: [number, number];
  sunDir: THREE.Vector3;
  sunCol: string;
  hor: string;
  zen: string;
  /** a point on the coast line used outside the crop, and the unit normal pointing to the sea (x,z) */
  coastP: [number, number];
  coastN: [number, number];
  deep?: string;
  shallow?: string;
  lagoon?: string;
  landOut?: string;
  /** overall brightness of the water body */
  lum?: number;
  /** sun sheen strength (kept gentle: never blown white) */
  sheen?: number;
  /** swell direction (unit x,z, the way the waves travel) */
  swell?: [number, number];
};

export const seaMaterial = (o: SeaOpts) =>
  new THREE.ShaderMaterial({
    fog: true,
    uniforms: THREE.UniformsUtils.merge([
      THREE.UniformsLib.fog,
      {
        tSD: { value: null },
        cropSize: { value: new THREE.Vector2() },
        sunDir: { value: new THREE.Vector3() },
        sunCol: { value: new THREE.Color() },
        hor: { value: new THREE.Color() },
        zen: { value: new THREE.Color() },
        deep: { value: new THREE.Color() },
        shallow: { value: new THREE.Color() },
        lagoon: { value: new THREE.Color() },
        landOut: { value: new THREE.Color() },
        coastP: { value: new THREE.Vector2() },
        coastN: { value: new THREE.Vector2() },
        swell: { value: new THREE.Vector2() },
        lum: { value: 1 },
        sheen: { value: 1 },
        time: { value: 0 },
      },
    ]),
    vertexShader: /* glsl */ `
#include <fog_pars_vertex>
varying vec3 vWP;
void main(){
  vec4 wp = modelMatrix * vec4(position, 1.0);
  vWP = wp.xyz;
  vec4 mvPosition = viewMatrix * wp;
  gl_Position = projectionMatrix * mvPosition;
  #include <fog_vertex>
}`,
    fragmentShader: /* glsl */ `
#include <fog_pars_fragment>
uniform sampler2D tSD;
uniform vec2 cropSize, coastP, coastN, swell;
uniform vec3 sunDir, sunCol, hor, zen, deep, shallow, lagoon, landOut;
uniform float lum, sheen, time;
varying vec3 vWP;
${NOISE}
vec3 skyAt(vec3 d){ float y = d.y; return y > 0.0 ? mix(hor, zen, pow(clamp(y * 1.6, 0.0, 1.0), 0.38)) : hor; }
// wave slope from moving value noise (finite differences), stretched across the swell; each scale fades out where its
// cell shrinks under ~3 px (fwidth), so far water is smooth and nothing twinkles (R8)
vec2 nslope(vec2 q, float sc, float A){
  float e = 0.35;
  float h0 = cdn(q / sc), hx = cdn((q + vec2(e * sc, 0.0)) / sc), hz = cdn((q + vec2(0.0, e * sc)) / sc);
  float fw = fwidth(q.x / sc) + fwidth(q.y / sc);
  return vec2(hx - h0, hz - h0) / e * A * (1.0 - smoothstep(0.12, 0.35, fw));
}
void main(){
  vec2 p = vWP.xz;
  vec2 uv = p / cropSize + 0.5;
  vec2 ed = min(uv, 1.0 - uv) * cropSize;
  float inside = smoothstep(0.0, 1500.0, min(ed.x, ed.y));
  vec4 t = texture2D(tSD, clamp(uv, 0.0, 1.0));
  float sdOut = dot(p - coastP, coastN);
  float sd = mix(sdOut, t.r, inside);
  float open = mix(0.5, t.g, inside);
  float inland = t.b * inside;
  if (sd < 0.0) {
    // land outside the DEM crop (behind the far edge): plain tone, lit like flat ground; the fog takes it to the horizon
    float n = 0.85 + 0.3 * cfbm(p / 900.0);
    vec3 c = landOut * n * (0.35 + 0.9 * max(sunDir.y, 0.0));
    gl_FragColor = vec4(c, 1.0);
    #include <fog_fragment>
    return;
  }
  vec3 V = normalize(vWP - cameraPosition);
  // waves: swell from offshore + chop; flattened in lagoons and estuaries
  float calm = mix(0.25, 1.0, smoothstep(0.25, 0.42, open)) * (1.0 - 0.7 * inland);
  vec2 sw = normalize(swell);
  mat2 rot = mat2(sw.x, sw.y, -sw.y, sw.x);
  vec2 q = rot * p; q.y *= 2.2;   // crests run across the swell direction
  vec2 sl = nslope(q + vec2(time * 6.0, 0.0), 160.0, 0.06) + nslope(q * 1.3 + vec2(time * 4.0, 17.0), 55.0, 0.05)
          + nslope(p + vec2(-time * 2.0, time * 1.5), 21.0, 0.035) + nslope(p * 1.7 + vec2(time * 1.3, -time), 8.0, 0.025);
  // wind-wave crests: elongated across the swell, crisp where the pixel is small enough
  vec2 cq = q * vec2(1.0, 0.45) / 2.2;
  sl += nslope(vec2(cq.x / 0.3, cq.y) + vec2(time * 5.0, 0.0), 30.0, 0.05);
  sl *= calm;
  vec3 N = normalize(vec3(-sl.x, 1.0, -sl.y));
  // body colour by depth (shoreline distance), lagoon tint inside estuaries
  float deepK = smoothstep(30.0, 900.0, sd);
  vec3 body = mix(shallow, deep, deepK);
  body = mix(body, lagoon, max(inland, 1.0 - smoothstep(0.18, 0.4, open)));
  body *= 0.9 + 0.2 * cfbm(p / 700.0 + time * 0.002);
  body *= lum * (0.55 + 0.6 * max(sunDir.y, 0.0));
  // sky reflection (Schlick) and a soft, broad sun sheen (no sparkle: it twinkles frame to frame, R8)
  float cosT = clamp(dot(-V, N), 0.0, 1.0);
  float F = 0.02 + 0.98 * pow(1.0 - cosT, 5.0);
  vec3 R = reflect(V, N);
  vec3 c = mix(body, skyAt(R) * 0.92, F);
  vec3 Hh = normalize(sunDir - V);
  float sp = pow(max(dot(N, Hh), 0.0), 90.0) * 0.5 + pow(max(dot(N, Hh), 0.0), 18.0) * 0.12;
  c += sunCol * sp * sheen * F * 3.0;
  // foam: the shore line and broken lines of breakers moving in (open coast only)
  float openK = smoothstep(0.3, 0.45, open) * (1.0 - inland);
  float along = cdn(vec2(p.x + p.y, p.x - p.y) / 40.0);
  float shore = exp(-max(sd, 0.0) / 9.0) * (0.65 + 0.35 * along);
  float ph = (sd + time * 3.2) / 34.0;
  float bands = smoothstep(0.78, 0.97, fract(ph));
  float fwb = fwidth(ph);
  bands *= (1.0 - smoothstep(0.25, 0.6, fwb)) * (1.0 - smoothstep(15.0, 115.0, sd)) * smoothstep(0.35, 0.65, cdn(vec2(p.x - p.y, p.x + p.y) / 55.0 + floor(ph) * 3.1));
  float foam = clamp(shore * 0.95 + bands * 0.55, 0.0, 1.0) * openK;
  vec3 foamC = vec3(0.80, 0.80, 0.77) * (0.55 + 0.6 * max(sunDir.y, 0.0)) * lum;
  c = mix(c, foamC, foam);
  gl_FragColor = vec4(c, 1.0);
  #include <fog_fragment>
}`,
  });

/** Assign the sea uniforms (kept separate so the material can be memoised once). */
export const setSea = (m: THREE.ShaderMaterial, o: SeaOpts) => {
  const u = m.uniforms;
  u.tSD.value = o.tSD;
  (u.cropSize.value as THREE.Vector2).set(o.size[0], o.size[1]);
  (u.sunDir.value as THREE.Vector3).copy(o.sunDir).normalize();
  (u.sunCol.value as THREE.Color).set(o.sunCol);
  (u.hor.value as THREE.Color).set(o.hor);
  (u.zen.value as THREE.Color).set(o.zen);
  (u.deep.value as THREE.Color).set(o.deep ?? "#24505E");
  (u.shallow.value as THREE.Color).set(o.shallow ?? "#4E8B86");
  (u.lagoon.value as THREE.Color).set(o.lagoon ?? "#5C7466");
  (u.landOut.value as THREE.Color).set(o.landOut ?? "#76805A");
  (u.coastP.value as THREE.Vector2).set(o.coastP[0], o.coastP[1]);
  (u.coastN.value as THREE.Vector2).set(o.coastN[0], o.coastN[1]).normalize();
  (u.swell.value as THREE.Vector2).set(...(o.swell ?? [-1, 0]));
  u.lum.value = o.lum ?? 1;
  u.sheen.value = o.sheen ?? 1;
};

// ---------------------------------------------------------------------------------------------------------------------
/** Sky dome by view direction: horizon colour (== fog colour) up to a zenith blue, a warm glow toward the sun that stays
 *  ABOVE ~2° (at the horizon the dome is exactly the fog colour: no seam with the fogged ground). */
export const skyMaterial = (hor: string, zen: string, sunDir: THREE.Vector3, glow: string, glowK: number) =>
  new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    uniforms: {
      hor: { value: new THREE.Color(hor) },
      zen: { value: new THREE.Color(zen) },
      glow: { value: new THREE.Color(glow) },
      glowK: { value: glowK },
      sunDir: { value: sunDir.clone().normalize() },
    },
    vertexShader: "varying vec3 vD; void main(){ vD = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
    fragmentShader: /* glsl */ `
uniform vec3 hor, zen, glow, sunDir; uniform float glowK; varying vec3 vD;
${NOISE}
void main(){
  vec3 d = normalize(vD);
  float y = d.y;
  vec3 c = y > 0.0 ? mix(hor, zen, pow(clamp(y * 1.6, 0.0, 1.0), 0.38)) : hor;
  // a few soft fair-weather clouds (generic; weather not sourced), never at the horizon band
  if (y > 0.015) {
    vec2 cq = d.xz / (y + 0.06) * 2.2 + 13.0;
    float cl = smoothstep(0.56, 0.78, cfbm(cq) * 0.8 + cdn(cq * 3.0) * 0.2);
    c = mix(c, mix(hor, vec3(1.0, 0.99, 0.96) * 0.95, 0.75), cl * smoothstep(0.015, 0.09, y) * 0.75);
  }
  float g = pow(max(dot(d, sunDir), 0.0), 6.0) * glowK * smoothstep(0.0, 0.06, y);
  c += glow * g;
  gl_FragColor = vec4(c, 1.0);
}`,
  });

// ---------------------------------------------------------------------------------------------------------------------
/** Line ribbon of constant SCREEN width (px at 1080p) along a 3D polyline: a soft red core and a faint dark halo for
 *  contrast on any ground. Pulled ~0.5 % toward the camera so it never sinks into the terrain it is draped on. */
export const ribbonMaterial = (color: string, widthPx: number, halo: number) =>
  new THREE.ShaderMaterial({
    fog: true,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    uniforms: THREE.UniformsUtils.merge([
      THREE.UniformsLib.fog,
      {
        col: { value: new THREE.Color(color) },
        widthPx: { value: widthPx },
        halo: { value: halo },
        aspect: { value: 16 / 9 },
        pull: { value: 0.005 },
      },
    ]),
    vertexShader: /* glsl */ `
#include <fog_pars_vertex>
attribute vec3 aNext;
attribute float aSide;
attribute float aU;
uniform float widthPx, halo, aspect, pull;
varying float vAcross;
varying float vU;
void main(){
  vec4 m0 = modelViewMatrix * vec4(position, 1.0);
  vec4 m1 = modelViewMatrix * vec4(aNext, 1.0);
  m0.xyz *= 1.0 - pull;
  m1.xyz *= 1.0 - pull;
  vec4 c0 = projectionMatrix * m0;
  vec4 c1 = projectionMatrix * m1;
  vec2 s0 = c0.xy / c0.w, s1 = c1.xy / c1.w;
  vec2 d = s1 - s0; d.x *= aspect;
  d = length(d) > 1e-6 ? normalize(d) : vec2(1.0, 0.0);
  vec2 n = vec2(-d.y, d.x); n.x /= aspect;
  float half_ = widthPx * 0.5 + halo;
  c0.xy += n * aSide * half_ * (2.0 / 1080.0) * c0.w;
  gl_Position = c0;
  vAcross = aSide * half_;
  vU = aU;
  vec4 mvPosition = m0;
  #include <fog_vertex>
}`,
    fragmentShader: /* glsl */ `
#include <fog_pars_fragment>
uniform vec3 col; uniform float widthPx, halo;
varying float vAcross;
varying float vU;
void main(){
  float a = abs(vAcross);
  float core = 1.0 - smoothstep(widthPx * 0.5 - 0.9, widthPx * 0.5 + 0.6, a);
  float hal = (1.0 - smoothstep(widthPx * 0.5, widthPx * 0.5 + halo, a)) * 0.32;
  float ends = smoothstep(0.0, 0.07, vU) * (1.0 - smoothstep(0.9985, 1.0, vU));
  vec3 c = mix(vec3(0.012, 0.011, 0.010), col, core / max(core + hal * (1.0 - core), 1e-4));
  float alpha = max(core, hal) * ends;
  gl_FragColor = vec4(c, alpha);
  #include <fog_fragment>
}`,
  });

/** Geometry for ribbonMaterial from a polyline (world points). */
export const ribbonGeometry = (pts: THREE.Vector3[]) => {
  const n = pts.length;
  const pos = new Float32Array(n * 2 * 3), nxt = new Float32Array(n * 2 * 3), side = new Float32Array(n * 2), u = new Float32Array(n * 2);
  let total = 0;
  const acc = [0];
  for (let i = 1; i < n; i++) acc.push((total += pts[i].distanceTo(pts[i - 1])));
  for (let i = 0; i < n; i++) {
    const p = pts[i];
    // for the last point, "next" is extrapolated forward (same direction as the previous segment)
    const q = i < n - 1 ? pts[i + 1] : p.clone().multiplyScalar(2).sub(pts[i - 1]);
    for (let s = 0; s < 2; s++) {
      const k = i * 2 + s;
      pos.set([p.x, p.y, p.z], k * 3);
      nxt.set([q.x, q.y, q.z], k * 3);
      side[k] = s === 0 ? -1 : 1;
      u[k] = acc[i] / total;
    }
  }
  const idx: number[] = [];
  for (let i = 0; i < n - 1; i++) {
    const a = i * 2, b = a + 1, c = a + 2, d = a + 3;
    idx.push(a, b, c, b, d, c);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  g.setAttribute("aNext", new THREE.BufferAttribute(nxt, 3));
  g.setAttribute("aSide", new THREE.BufferAttribute(side, 1));
  g.setAttribute("aU", new THREE.BufferAttribute(u, 1));
  g.setIndex(idx);
  g.computeBoundingSphere();
  return g;
};
