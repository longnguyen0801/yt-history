// Animated history-map kit (SVG + canvas, no three.js) for the battle series.
// Projection: equirectangular, with the x axis corrected to metres at the Điện Biên Phủ latitude so the
// valley-scale shots and the 3D terrain shots share one framing (1° lat = 110 574 m, 1° lon = 111 320·cos φ m).
import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { Easing, interpolate, staticFile, useDelayRender } from "remotion";
import { fonts, palette } from "../../brand/theme";

export const W = 1920;
export const H = 1080;
export const REF_LAT = 21.385;
/** px per degree of longitude = KX · px per degree of latitude. */
export const KX = (Math.cos((REF_LAT * Math.PI) / 180) * 111320) / 110574;

export const cream = palette.paper;
export const gold = palette.gold;
export const glow = palette.glow;
export const slate = palette.slate;

export const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

// ---------------------------------------------------------------- camera

/** Camera: centre lon/lat and s = screen px per degree of latitude. */
export type Cam = { lon: number; lat: number; s: number };
export type CamKey = Cam & { f: number };

export const project = (cam: Cam, lon: number, lat: number) => ({
  x: W / 2 + (lon - cam.lon) * cam.s * KX,
  y: H / 2 - (lat - cam.lat) * cam.s,
});

/**
 * Interpolates camera keys. Zoom moves in log space; the centre follows 1/s so a zoom towards a
 * point keeps that point steady on screen (no swing at the end of a deep zoom).
 */
export const camAt = (keys: CamKey[], frame: number): Cam => {
  if (frame <= keys[0].f) return keys[0];
  for (let i = 0; i < keys.length - 1; i++) {
    const a = keys[i];
    const b = keys[i + 1];
    if (frame <= b.f) {
      const t = Easing.inOut(Easing.cubic)((frame - a.f) / Math.max(1e-6, b.f - a.f));
      const s = Math.exp(Math.log(a.s) + (Math.log(b.s) - Math.log(a.s)) * t);
      const w = Math.abs(b.s - a.s) < 1e-6 ? t : (1 / a.s - 1 / s) / (1 / a.s - 1 / b.s);
      return { s, lon: a.lon + (b.lon - a.lon) * w, lat: a.lat + (b.lat - a.lat) * w };
    }
  }
  return keys[keys.length - 1];
};

/**
 * Keeps the whole 1920×1080 frame inside a lon/lat box (e.g. the bbox of a raster that has no data outside it):
 * raises the zoom to the smallest scale that fits, then slides the centre inwards. Continuous, so it can be
 * applied to every frame of an animated camera without jumps.
 */
export const clampCamToBox = (cam: Cam, bbox: [number, number, number, number], margin = 0.002): Cam => {
  const [w, s0, e, n] = bbox;
  const sMin = Math.max(W / (KX * (e - w)), H / (n - s0)) * (1 + margin);
  const s = Math.max(cam.s, sMin);
  const hx = W / 2 / (s * KX);
  const hy = H / 2 / s;
  return {
    s,
    lon: Math.min(e - hx, Math.max(w + hx, cam.lon)),
    lat: Math.min(n - hy, Math.max(s0 + hy, cam.lat)),
  };
};

// ---------------------------------------------------------------- data loading

type Geom =
  | { type: "Polygon"; coordinates: number[][][] }
  | { type: "MultiPolygon"; coordinates: number[][][][] }
  | { type: "LineString"; coordinates: number[][] }
  | { type: "MultiLineString"; coordinates: number[][][] };
export type Feature = { type: "Feature"; geometry: Geom | null; properties: Record<string, unknown> };
export type FC = { type: "FeatureCollection"; features: Feature[] };

/** fetch() JSON files from public/, holding the render until all are loaded. */
export function useStaticJson<T>(paths: string[]): T[] | null {
  const { delayRender, continueRender, cancelRender } = useDelayRender();
  const [handle] = useState(() => delayRender(`map data: ${paths.join(", ")}`));
  const [data, setData] = useState<T[] | null>(null);
  const key = paths.join("|");
  useEffect(() => {
    let alive = true;
    Promise.all(
      key.split("|").map((p) =>
        fetch(staticFile(p)).then((r) => {
          if (!r.ok) throw new Error(`${p}: HTTP ${r.status}`);
          return r.json() as Promise<T>;
        }),
      ),
    )
      .then((d) => {
        if (!alive) return;
        setData(d);
        continueRender(handle);
      })
      .catch((e) => cancelRender(e));
    return () => {
      alive = false;
    };
  }, [key, handle, continueRender, cancelRender]);
  return data;
}

/** Loads images from public/ into HTMLImageElements (decoded) before the frame renders. */
export function useImages(paths: string[]): HTMLImageElement[] | null {
  const { delayRender, continueRender, cancelRender } = useDelayRender();
  const [handle] = useState(() => delayRender(`map images: ${paths.join(", ")}`));
  const [imgs, setImgs] = useState<HTMLImageElement[] | null>(null);
  const key = paths.join("|");
  useEffect(() => {
    let alive = true;
    Promise.all(
      key.split("|").map(async (p) => {
        const im = new Image();
        im.src = staticFile(p);
        await im.decode();
        return im;
      }),
    )
      .then((d) => {
        if (!alive) return;
        setImgs(d);
        continueRender(handle);
      })
      .catch((e) => cancelRender(e));
    return () => {
      alive = false;
    };
  }, [key, handle, continueRender, cancelRender]);
  return imgs;
}

// ---------------------------------------------------------------- vector paths (in map units)

/** Map units: x = lon·KX, y = −lat. The SVG group transform turns them into screen pixels. */
const ring = (pts: number[][], close: boolean) =>
  pts.map((p, i) => `${i ? "L" : "M"}${(p[0] * KX).toFixed(4)} ${(-p[1]).toFixed(4)}`).join("") + (close ? "Z" : "");

export const geomPath = (g: Geom | null): string => {
  if (!g) return "";
  switch (g.type) {
    case "Polygon":
      return g.coordinates.map((r) => ring(r, true)).join("");
    case "MultiPolygon":
      return g.coordinates.map((p) => p.map((r) => ring(r, true)).join("")).join("");
    case "LineString":
      return ring(g.coordinates, false);
    case "MultiLineString":
      return g.coordinates.map((r) => ring(r, false)).join("");
  }
};

export const fcPath = (fc: FC, filter?: (f: Feature) => boolean) =>
  fc.features.filter((f) => (filter ? filter(f) : true)).map((f) => geomPath(f.geometry)).join("");

/** SVG transform that maps map units to screen pixels for a camera. */
export const camTransform = (cam: Cam) =>
  `translate(${W / 2} ${H / 2}) scale(${cam.s}) translate(${-cam.lon * KX} ${cam.lat})`;

// ---------------------------------------------------------------- raster layer (canvas)

export type RasterLayer = {
  img: HTMLImageElement;
  bbox: [number, number, number, number]; // lonW, latS, lonE, latN (outer pixel edges)
  alpha: number;
  filter?: string;
  /** feather the edges by this many degrees (draws a soft-edged copy through a gradient mask) */
  feather?: number;
};

/**
 * Draws equirectangular rasters for the current camera onto one 1920×1080 canvas.
 * Only the visible part of each source image is drawn, so deep zooms stay cheap.
 */
export const RasterCanvas: React.FC<{ cam: Cam; layers: RasterLayer[]; wash: number; washColor?: string }> = ({
  cam,
  layers,
  wash,
  washColor = palette.night,
}) => {
  const ref = useRef<HTMLCanvasElement>(null);
  const scratch = useMemo(() => (typeof document === "undefined" ? null : document.createElement("canvas")), []);
  useLayoutEffect(() => {
    const cv = ref.current;
    if (!cv) return;
    const ctx = cv.getContext("2d");
    if (!ctx) return;
    ctx.clearRect(0, 0, W, H);
    for (const L of layers) {
      if (L.alpha <= 0.001) continue;
      const [w0, s0, e0, n0] = L.bbox;
      const a = project(cam, w0, n0);
      const b = project(cam, e0, s0);
      // visible crop in source pixels
      const iw = L.img.naturalWidth;
      const ih = L.img.naturalHeight;
      const sx0 = Math.max(0, ((0 - a.x) / (b.x - a.x)) * iw);
      const sx1 = Math.min(iw, ((W - a.x) / (b.x - a.x)) * iw);
      const sy0 = Math.max(0, ((0 - a.y) / (b.y - a.y)) * ih);
      const sy1 = Math.min(ih, ((H - a.y) / (b.y - a.y)) * ih);
      if (sx1 <= sx0 || sy1 <= sy0) continue;
      // pad by one source pixel to avoid seams from rounding
      const px0 = Math.max(0, Math.floor(sx0) - 1);
      const py0 = Math.max(0, Math.floor(sy0) - 1);
      const px1 = Math.min(iw, Math.ceil(sx1) + 1);
      const py1 = Math.min(ih, Math.ceil(sy1) + 1);
      const dx = a.x + (px0 / iw) * (b.x - a.x);
      const dy = a.y + (py0 / ih) * (b.y - a.y);
      const dw = ((px1 - px0) / iw) * (b.x - a.x);
      const dh = ((py1 - py0) / ih) * (b.y - a.y);

      const draw = (c: CanvasRenderingContext2D) => {
        c.imageSmoothingEnabled = true;
        c.imageSmoothingQuality = "high";
        c.filter = L.filter ?? "none";
        c.drawImage(L.img, px0, py0, px1 - px0, py1 - py0, dx, dy, dw, dh);
        c.filter = "none";
      };

      if (L.feather && L.feather > 0 && scratch) {
        scratch.width = W;
        scratch.height = H;
        const sc = scratch.getContext("2d");
        if (!sc) continue;
        sc.clearRect(0, 0, W, H);
        draw(sc);
        // gradient mask on each edge (feather measured in degrees of latitude → px)
        const f = L.feather * cam.s;
        sc.globalCompositeOperation = "destination-in";
        const gx = sc.createLinearGradient(a.x, 0, b.x, 0);
        const fx = Math.min(0.49, f / Math.max(1, b.x - a.x));
        gx.addColorStop(0, "rgba(0,0,0,0)");
        gx.addColorStop(fx, "rgba(0,0,0,1)");
        gx.addColorStop(1 - fx, "rgba(0,0,0,1)");
        gx.addColorStop(1, "rgba(0,0,0,0)");
        sc.fillStyle = gx;
        sc.fillRect(0, 0, W, H);
        const gy = sc.createLinearGradient(0, a.y, 0, b.y);
        const fy = Math.min(0.49, f / Math.max(1, b.y - a.y));
        gy.addColorStop(0, "rgba(0,0,0,0)");
        gy.addColorStop(fy, "rgba(0,0,0,1)");
        gy.addColorStop(1 - fy, "rgba(0,0,0,1)");
        gy.addColorStop(1, "rgba(0,0,0,0)");
        sc.fillStyle = gy;
        sc.fillRect(0, 0, W, H);
        sc.globalCompositeOperation = "source-over";
        ctx.globalAlpha = L.alpha;
        ctx.drawImage(scratch, 0, 0);
        ctx.globalAlpha = 1;
      } else {
        ctx.globalAlpha = L.alpha;
        draw(ctx);
        ctx.globalAlpha = 1;
      }
    }
    if (wash > 0) {
      ctx.globalCompositeOperation = "multiply";
      ctx.globalAlpha = wash;
      ctx.fillStyle = washColor;
      ctx.fillRect(0, 0, W, H);
      ctx.globalCompositeOperation = "source-over";
      ctx.globalAlpha = 1;
    }
  }, [cam, layers, wash, washColor, scratch]);
  return <canvas ref={ref} width={W} height={H} style={{ position: "absolute", left: 0, top: 0, width: W, height: H }} />;
};

// ---------------------------------------------------------------- curves and arrows

export type LL = [number, number]; // lon, lat

/** Catmull-Rom through lon/lat points, sampled (in map units, aspect-corrected). */
export const smoothRoute = (pts: LL[], samplesPerSeg = 24): LL[] => {
  if (pts.length < 3) return pts;
  const out: LL[] = [];
  const P = (i: number) => pts[Math.max(0, Math.min(pts.length - 1, i))];
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = P(i - 1);
    const p1 = P(i);
    const p2 = P(i + 1);
    const p3 = P(i + 2);
    for (let k = 0; k < samplesPerSeg; k++) {
      const t = k / samplesPerSeg;
      const t2 = t * t;
      const t3 = t2 * t;
      const c = (a: number, b: number, cc: number, d: number) =>
        0.5 * (2 * b + (-a + cc) * t + (2 * a - 5 * b + 4 * cc - d) * t2 + (-a + 3 * b - 3 * cc + d) * t3);
      out.push([c(p0[0], p1[0], p2[0], p3[0]), c(p0[1], p1[1], p2[1], p3[1])]);
    }
  }
  out.push(pts[pts.length - 1]);
  return out;
};

/** Quadratic arc between two points, bulging left of the direction of travel by `lift` × length. */
export const arcRoute = (a: LL, b: LL, lift = 0.22, n = 60): LL[] => {
  const ax = a[0] * KX;
  const bx = b[0] * KX;
  const mx = (ax + bx) / 2;
  const my = (a[1] + b[1]) / 2;
  const dx = bx - ax;
  const dy = b[1] - a[1];
  const cx = mx - dy * lift;
  const cy = my + dx * lift;
  const out: LL[] = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const x = (1 - t) * (1 - t) * ax + 2 * (1 - t) * t * cx + t * t * bx;
    const y = (1 - t) * (1 - t) * a[1] + 2 * (1 - t) * t * cy + t * t * b[1];
    out.push([x / KX, y]);
  }
  return out;
};

/** Screen-space arrow whose head travels along the route as `t` goes 0 → 1. */
export const MovingArrow: React.FC<{
  cam: Cam;
  route: LL[];
  t: number;
  color: string;
  width?: number;
  dashed?: boolean;
  opacity?: number;
  head?: number;
}> = ({ cam, route, t, color, width = 6, dashed = false, opacity = 1, head = 22 }) => {
  if (t <= 0 || opacity <= 0) return null;
  const pts = route.map(([lo, la]) => project(cam, lo, la));
  // cumulative length
  const cum = [0];
  for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y));
  const total = cum[cum.length - 1];
  const target = total * Math.min(1, t);
  const out: { x: number; y: number }[] = [pts[0]];
  let tip = pts[0];
  let dir = { x: 1, y: 0 };
  for (let i = 1; i < pts.length; i++) {
    if (cum[i] <= target) {
      out.push(pts[i]);
      tip = pts[i];
      dir = { x: pts[i].x - pts[i - 1].x, y: pts[i].y - pts[i - 1].y };
    } else {
      const k = (target - cum[i - 1]) / Math.max(1e-6, cum[i] - cum[i - 1]);
      tip = { x: pts[i - 1].x + (pts[i].x - pts[i - 1].x) * k, y: pts[i - 1].y + (pts[i].y - pts[i - 1].y) * k };
      dir = { x: pts[i].x - pts[i - 1].x, y: pts[i].y - pts[i - 1].y };
      out.push(tip);
      break;
    }
  }
  const dl = Math.hypot(dir.x, dir.y) || 1;
  const ux = dir.x / dl;
  const uy = dir.y / dl;
  // stop the shaft short of the head
  const shaft = out.slice();
  if (shaft.length > 1) {
    shaft[shaft.length - 1] = { x: tip.x - ux * head * 0.7, y: tip.y - uy * head * 0.7 };
  }
  const d = shaft.map((p, i) => `${i ? "L" : "M"}${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join("");
  const hx = tip.x;
  const hy = tip.y;
  const hw = head * 0.62;
  const headPts = `${hx},${hy} ${hx - ux * head - uy * hw},${hy - uy * head + ux * hw} ${hx - ux * head + uy * hw},${hy - uy * head - ux * hw}`;
  return (
    <g opacity={opacity}>
      <path d={d} fill="none" stroke={palette.night} strokeOpacity={0.55} strokeWidth={width + 5} strokeLinecap="round" strokeLinejoin="round" strokeDasharray={dashed ? `${width * 3} ${width * 2.4}` : undefined} />
      <path d={d} fill="none" stroke={color} strokeWidth={width} strokeLinecap="round" strokeLinejoin="round" strokeDasharray={dashed ? `${width * 3} ${width * 2.4}` : undefined} />
      <polygon points={headPts} fill={color} stroke={palette.night} strokeOpacity={0.55} strokeWidth={2} strokeLinejoin="round" />
    </g>
  );
};

// ---------------------------------------------------------------- labels, markers, overlays

const textHalo = {
  paintOrder: "stroke" as const,
  stroke: palette.night,
  strokeOpacity: 0.85,
  strokeLinejoin: "round" as const,
};

export const MapLabel: React.FC<{
  x: number;
  y: number;
  text: string;
  size?: number;
  color?: string;
  anchor?: "start" | "middle" | "end";
  opacity?: number;
  weight?: number;
  spacing?: number;
}> = ({ x, y, text, size = 22, color = cream, anchor = "start", opacity = 1, weight = 600, spacing }) =>
  opacity <= 0 ? null : (
    <text
      x={x}
      y={y}
      fill={color}
      fontFamily={fonts.body}
      fontWeight={weight}
      fontSize={size}
      letterSpacing={spacing ?? size * 0.12}
      textAnchor={anchor}
      opacity={opacity}
      style={{ ...textHalo, strokeWidth: Math.max(3, size * 0.22) }}
    >
      {text}
    </text>
  );

/** Small round pin with an optional pulse ring. */
export const Pin: React.FC<{
  x: number;
  y: number;
  r?: number;
  fill?: string;
  stroke?: string;
  opacity?: number;
  pulse?: number; // 0..1 phase, undefined = no pulse
  pulseColor?: string;
}> = ({ x, y, r = 7, fill = cream, stroke = palette.night, opacity = 1, pulse, pulseColor }) =>
  opacity <= 0 ? null : (
    <g opacity={opacity}>
      {pulse !== undefined ? (
        <circle cx={x} cy={y} r={r + pulse * r * 4} fill="none" stroke={pulseColor ?? fill} strokeWidth={3} opacity={1 - pulse} />
      ) : null}
      <circle cx={x} cy={y} r={r} fill={fill} stroke={stroke} strokeWidth={2.5} />
    </g>
  );

/** Date box centred at the bottom. ASCII dates use the typewriter face; anything with diacritics uses Inter. */
export const DateBox: React.FC<{ text: string; opacity?: number; flip?: number }> = ({ text, opacity = 1, flip = 1 }) => {
  // Special Elite (latin subset) covers ASCII and the en dash, but no Vietnamese diacritics
  const ascii = /^[\x20-\x7E\u2013]*$/.test(text);
  return (
    <div
      style={{
        position: "absolute",
        left: "50%",
        bottom: 46,
        transform: `translateX(-50%)`,
        opacity,
        padding: "10px 30px 8px",
        background: "rgba(14,26,40,0.82)",
        border: `1.5px solid rgba(242,232,213,0.55)`,
        boxShadow: "0 6px 20px rgba(0,0,0,0.35)",
        minWidth: 300,
        textAlign: "center",
        overflow: "hidden",
      }}
    >
      <div
        style={{
          fontFamily: ascii ? fonts.typewriter : fonts.body,
          fontSize: 34,
          letterSpacing: 5,
          color: cream,
          whiteSpace: "nowrap",
          transform: `translateY(${(1 - flip) * 18}px)`,
          opacity: flip,
        }}
      >
        {text}
      </div>
    </div>
  );
};

/** Picks the current date label from a list of [frame, text] steps and returns a small tick animation. */
export const dateAt = (steps: [number, string][], frame: number) => {
  let i = 0;
  for (let k = 0; k < steps.length; k++) if (frame >= steps[k][0]) i = k;
  const since = frame - steps[i][0];
  // quick day-by-day flip-throughs (steps a few frames apart) flip faster, so the box never reads as empty
  const gap = i + 1 < steps.length ? steps[i + 1][0] - steps[i][0] : 8;
  const flipLen = Math.max(1, Math.min(8, gap * 0.6));
  const flip = i === 0 ? 1 : interpolate(since, [-1, flipLen], [0, 1], { ...clamp, easing: Easing.out(Easing.cubic) });
  return { text: steps[i][1], flip };
};

export const Footer: React.FC<{ opacity?: number; extra?: string }> = ({ opacity = 1, extra }) => (
  <div
    style={{
      position: "absolute",
      right: 36,
      bottom: 22,
      fontFamily: fonts.body,
      fontSize: 20,
      color: "rgba(242,232,213,0.8)",
      opacity,
      textAlign: "right",
      lineHeight: 1.45,
      textShadow: "0 1px 3px rgba(0,0,0,0.8)",
    }}
  >
    {extra ? <div>{extra}</div> : null}
    <div>Schematic map · positions approximate</div>
  </div>
);

// ============================================================== side legend with small flags

/** Small flag drawn in code (no image file). Colours are muted so the flag never competes with the one red
 *  accent per frame; the legend row next to it always says whose flag it is (CLAUDE.md: flags carry context). */
export const MiniFlag: React.FC<{ kind: "drv" | "france"; w?: number }> = ({ kind, w = 44 }) => {
  const h = Math.round((w * 2) / 3);
  const red = "#8E4A3F"; // desaturated, not palette.red
  if (kind === "france") {
    return (
      <svg width={w} height={h} viewBox="0 0 3 2" style={{ display: "block", boxShadow: "0 1px 3px rgba(0,0,0,0.6)" }}>
        <rect x={0} y={0} width={1} height={2} fill="#3E4F72" />
        <rect x={1} y={0} width={1} height={2} fill="#E6DECB" />
        <rect x={2} y={0} width={1} height={2} fill={red} />
      </svg>
    );
  }
  // Democratic Republic of Vietnam, 1945–55: red field, yellow five-pointed star in the centre
  const star = Array.from({ length: 10 }, (_, i) => {
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    // 1945–55 flag: broader, shorter points than the post-1955 star (inner/outer ≈ 0.5)
    const r = i % 2 ? 0.3 : 0.6;
    return `${(1.5 + r * Math.cos(a)).toFixed(3)},${(1 + r * Math.sin(a)).toFixed(3)}`;
  }).join(" ");
  return (
    <svg width={w} height={h} viewBox="0 0 3 2" style={{ display: "block", boxShadow: "0 1px 3px rgba(0,0,0,0.6)" }}>
      <rect x={0} y={0} width={3} height={2} fill={red} />
      <polygon points={star} fill="#CDB45E" />
    </svg>
  );
};

export type LegendSide = { flag: "drv" | "france"; color: string; name: string; sub: string };

/** Corner legend: which colour is which side. Stays on screen for the whole map scene so viewers who join late
 *  can always check it. Top-left, away from the date box (bottom centre) and footer (bottom right). */
export const SideLegend: React.FC<{ sides: LegendSide[]; opacity?: number; corner?: "tl" | "tr"; flagK?: number; flagNote?: string }> = ({
  sides,
  opacity = 1,
  corner = "tl",
  flagK = 0,
  flagNote,
}) =>
  opacity <= 0 ? null : (
    <div
      style={{
        position: "absolute",
        top: 40,
        [corner === "tl" ? "left" : "right"]: 40,
        opacity,
        padding: "12px 16px 10px",
        background: "rgba(14,26,40,0.8)",
        border: "1px solid rgba(242,232,213,0.25)",
        boxShadow: "0 6px 18px rgba(0,0,0,0.35)",
        display: "flex",
        flexDirection: "column",
        gap: 10,
      }}
    >
      {sides.map((s) => (
        <div key={s.name} style={{ display: "flex", alignItems: "center", gap: 12 }}>
          {flagK > 0 ? (
            <div style={{ width: 44 * flagK, opacity: flagK, overflow: "hidden" }}>
              <MiniFlag kind={s.flag} />
            </div>
          ) : null}
          <div style={{ width: 22, height: 6, background: s.color, borderRadius: 1 }} />
          <div>
            <div style={{ fontFamily: fonts.body, fontWeight: 600, fontSize: 26, letterSpacing: 2, color: s.color, lineHeight: 1.1 }}>
              {s.name}
            </div>
            <div style={{ fontFamily: fonts.body, fontSize: 20, letterSpacing: 0.5, color: "rgba(242,232,213,0.85)", marginTop: 2 }}>
              {s.sub}
            </div>
          </div>
        </div>
      ))}
      {flagNote && flagK > 0 ? (
        <div style={{ fontFamily: fonts.body, fontSize: 20, letterSpacing: 0.5, color: "rgba(242,232,213,0.82)", opacity: flagK, marginTop: -2 }}>
          {flagNote}
        </div>
      ) : null}
    </div>
  );

/** Shown under the flags the first time they appear (context for the flags, CLAUDE.md). */
export const DBP_FLAG_NOTE = "Flags: Democratic Republic of Vietnam · French Republic, 1954";

/** The two sides at Điện Biên Phủ, in map colours (gold = Việt Minh, glow blue = French Union).
 *  Sub lines are parallel in kind: each names the force (review 3, item 4). Flags are shown ONCE in the whole demo,
 *  in MapIndochina (first time both sides are on a map), never in a frame with another red element. */
export const DBP_SIDES: LegendSide[] = [
  { flag: "drv", color: gold, name: "VIỆT MINH", sub: "People's Army of Vietnam" },
  { flag: "france", color: glow, name: "FRENCH UNION FORCES", sub: "French Far East Expeditionary Corps & allied units" },
];
