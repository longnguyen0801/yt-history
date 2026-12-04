// b03 Part 2 · 2D shots: archive photos, cards over plates, the nine-seat diagram, the three offers, the three accounts.
// Rules (CLAUDE.md, shots-p2.md): cards always sit semi-transparent over a photo or 3D plate (never a paper slide); text enters after
// ~12 frames and leaves ≥ 8 frames before the cut; only sourced words, names, dates; ONE red per frame (most cards: none);
// Special Elite = ASCII only (names with diacritics in Inter/Playfair).
import React from "react";
import { AbsoluteFill, Easing, Img, interpolate, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { fonts, palette } from "../../../components/brand/theme";
import { Flag1954 } from "./flags1954";

const CL = { extrapolateLeft: "clamp" as const, extrapolateRight: "clamp" as const };
export const PH = (f: string) => staticFile(`battle3d/photos/b03p2/${f}`);
const useS = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  return { frame, s: frame / fps, fps };
};
/** fade a text layer in at a (s) and out at b (s) */
const vis = (s: number, a: number, b = 1e9) => interpolate(s, [a, a + 0.4], [0, 1], CL) * interpolate(s, [b - 0.3, b], [1, 0], CL);

// ---------------------------------------------------------------- photos
export type Move = { x0?: number; y0?: number; z0?: number; x1?: number; y1?: number; z1?: number };
export const Photo: React.FC<{
  dur: number;
  src: string;
  move?: Move;
  caption?: string;
  capAt?: [number, number];
  invert?: boolean;
  bright?: number;
  fit?: "cover" | "blurfill";
  children?: React.ReactNode;
}> = ({ dur, src, move = {}, caption, capAt, invert, bright = 1, fit = "cover", children }) => {
  const { frame, s } = useS();
  const u = interpolate(frame, [0, Math.max(1, dur - 1)], [0, 1], { ...CL, easing: Easing.inOut(Easing.sin) });
  const { x0 = 0, y0 = 0, z0 = 1.02, x1 = 0, y1 = 0, z1 = 1.08 } = move;
  const z = z0 + (z1 - z0) * u, x = x0 + (x1 - x0) * u, y = y0 + (y1 - y0) * u;
  const filt = `grayscale(1) ${invert ? "invert(1) " : ""}contrast(1.05) brightness(${bright})`;
  const capOn = caption ? vis(s, capAt?.[0] ?? 0.5, capAt?.[1] ?? dur / 30 - 0.35) : 0;
  return (
    <AbsoluteFill style={{ background: "#111", overflow: "hidden" }}>
      {fit === "blurfill" ? (
        <Img src={src} style={{ position: "absolute", width: "100%", height: "100%", objectFit: "cover", filter: `${filt} blur(28px) brightness(0.7)`, transform: "scale(1.1)" }} />
      ) : null}
      <Img
        src={src}
        style={{
          position: "absolute", width: "100%", height: "100%", objectFit: fit === "blurfill" ? "contain" : "cover", filter: filt,
          transform: `translate(${x}%, ${y}%) scale(${z})`,
        }}
      />
      {children}
      {caption ? (
        <div style={{ position: "absolute", left: 60, bottom: 54, opacity: capOn, padding: "8px 16px", background: "rgba(14,12,10,0.62)", borderRadius: 4,
          fontFamily: fonts.body, fontSize: 26, color: palette.paper, letterSpacing: 0.3 }}>
          {caption}
        </div>
      ) : null}
    </AbsoluteFill>
  );
};

/** a blurred, dimmed background (photo element or 3D render) for cards */
export const Plate: React.FC<{ children: React.ReactNode; blur?: number; dim?: number }> = ({ children, blur = 14, dim = 0.82 }) => (
  <AbsoluteFill style={{ filter: `blur(${blur}px) brightness(${dim})`, transform: "scale(1.06)" }}>{children}</AbsoluteFill>
);
export const PhotoPlate: React.FC<{ src: string; invert?: boolean }> = ({ src, invert }) => (
  <Img src={src} style={{ position: "absolute", width: "100%", height: "100%", objectFit: "cover", filter: `grayscale(1) ${invert ? "invert(1)" : ""}` }} />
);

// ---------------------------------------------------------------- lower-third name card
export const NameTag: React.FC<{ name: string; role?: string; at: number; until: number; y?: number }> = ({ name, role, at, until, y = 150 }) => {
  const { s } = useS();
  const o = vis(s, at, until);
  if (o <= 0) return null;
  return (
    <div style={{ position: "absolute", left: 90, bottom: y, opacity: o, transform: `translateY(${(1 - o) * 10}px)` }}>
      <div style={{ background: "rgba(14,12,10,0.72)", padding: "14px 24px", borderLeft: `5px solid ${palette.gold}` }}>
        <div style={{ fontFamily: fonts.title, fontWeight: 700, fontSize: 44, color: palette.paper }}>{name}</div>
        {role ? <div style={{ fontFamily: fonts.body, fontSize: 26, color: "#D8CFBD", marginTop: 4 }}>{role}</div> : null}
      </div>
    </div>
  );
};
/** typewriter strip (dates/times only, ASCII) */
export const TypeStrip: React.FC<{ text: string; at: number; until: number; big?: boolean; y?: number }> = ({ text, at, until, big, y }) => {
  const { s } = useS();
  const o = vis(s, at, until);
  const n = Math.round(interpolate(s, [at, at + Math.min(0.9, text.length * 0.05)], [0, text.length], CL));
  if (o <= 0) return null;
  return (
    <div style={{ position: "absolute", left: 0, right: 0, top: y ?? (big ? 440 : 860), textAlign: "center", opacity: o }}>
      <span style={{ fontFamily: fonts.typewriter, fontSize: big ? 120 : 50, letterSpacing: big ? 10 : 5, color: palette.paper,
        background: big ? "transparent" : "rgba(14,12,10,0.7)", padding: big ? 0 : "8px 22px", textShadow: big ? "0 4px 24px rgba(0,0,0,0.7)" : "none" }}>
        {text.slice(0, n)}
      </span>
    </div>
  );
};
export const SmallTag: React.FC<{ text: string; at: number; until: number }> = ({ text, at, until }) => {
  const { s } = useS();
  const o = vis(s, at, until);
  if (o <= 0) return null;
  return (
    <div style={{ position: "absolute", right: 48, bottom: 40, opacity: o * 0.95, fontFamily: fonts.body, fontSize: 22, color: palette.paper,
      background: "rgba(14,12,10,0.55)", padding: "6px 12px", borderRadius: 3 }}>{text}</div>
  );
};

// ---------------------------------------------------------------- nine-seat diagram (N4 order), neutral, no flags, no side colours
export const NINE = [
  { id: "kh", label: "CAMBODIA" },
  { id: "drv", label: "DEMOCRATIC REPUBLIC OF VIETNAM" },
  { id: "fr", label: "FRANCE" },
  { id: "la", label: "LAOS" },
  { id: "prc", label: "PEOPLE'S REPUBLIC OF CHINA" },
  { id: "sov", label: "STATE OF VIETNAM" },
  { id: "su", label: "SOVIET UNION" },
  { id: "uk", label: "UNITED KINGDOM" },
  { id: "us", label: "UNITED STATES" },
] as const;
export const NineSeat: React.FC<{
  dur: number;
  plate: React.ReactNode;
  view: "top" | "tilt";
  sheet: "dark" | "cream";
  lit: Partial<Record<(typeof NINE)[number]["id"], number>>; // seconds
  names?: { id: string; text: string; at: number; until: number }[];
  ring?: { ids: string[]; label: string; at: number; until: number };
  /** 1954 flags at the seats (owner request); always captioned "drawn for illustration" */
  flags?: boolean;
}> = ({ dur, plate, view, sheet, lit, names = [], ring, flags }) => {
  const { frame, s } = useS();
  const dark = sheet === "dark";
  const ink = dark ? palette.paper : palette.ink;
  const appear = interpolate(frame, [0, 12], [0, 1], CL) * interpolate(frame, [dur - 8, dur], [1, 0], CL);
  const push = 1 + 0.05 * interpolate(frame, [0, dur], [0, 1], CL);
  const cx = 960, cy = 545, rx = 610, ry = 300;
  const pos = (i: number) => {
    const a = -Math.PI / 2 + (i / 9) * Math.PI * 2;
    return [cx + Math.cos(a) * (rx + 70), cy + Math.sin(a) * (ry + 60)] as [number, number];
  };
  return (
    <AbsoluteFill style={{ background: "#111" }}>
      <Plate>{plate}</Plate>
      <AbsoluteFill style={{ opacity: appear, transform: `scale(${push}) ${view === "tilt" ? "perspective(1600px) rotateX(28deg) translateY(-30px)" : ""}`, transformOrigin: "50% 55%" }}>
        <div style={{ position: "absolute", left: 120, right: 120, top: 90, bottom: 110, background: dark ? "rgba(14,16,20,0.5)" : "rgba(242,232,213,0.86)", borderRadius: 8 }} />
        <svg width={1920} height={1080} style={{ position: "absolute" }}>
          <ellipse cx={cx} cy={cy} rx={rx - 60} ry={ry - 50} fill={dark ? "rgba(242,232,213,0.06)" : "rgba(30,27,24,0.05)"} stroke={ink} strokeOpacity={0.55} strokeWidth={3} />
          {ring && s >= ring.at ? (() => {
            const pts = ring.ids.map((id) => pos(NINE.findIndex((n) => n.id === id)));
            const o = vis(s, ring.at, ring.until);
            return (
              <g opacity={o}>
                <path d={`M ${pts[0][0]} ${pts[0][1]} Q ${cx} ${cy + 40} ${pts[1][0]} ${pts[1][1]}`} fill="none" stroke={palette.gold} strokeWidth={4} strokeDasharray="12 9" />
                {pts.map((p, k) => <circle key={k} cx={p[0]} cy={p[1]} r={48} fill="none" stroke={palette.gold} strokeWidth={4} />)}
                <text x={cx} y={cy + 8} textAnchor="middle" fontFamily={fonts.typewriter} fontSize={36} letterSpacing={5} fill={palette.gold}>{ring.label}</text>
              </g>
            );
          })() : null}
          {NINE.map((n, i) => {
            const [x, y] = pos(i);
            const t = lit[n.id];
            const k = t === undefined ? 0 : interpolate(s, [t, t + 0.4], [0, 1], CL);
            const below = y > cy;
            return (
              <g key={n.id}>
                {flags ? (
                  <>
                    <rect x={x - 44} y={y - 29} width={88} height={58} rx={3} fill="none" stroke={ink} strokeOpacity={0.45 * (1 - k)} strokeWidth={2} strokeDasharray="5 4" />
                    <Flag1954 id={n.id} x={x} y={y} h={58} opacity={k} />
                  </>
                ) : (
                  <circle cx={x} cy={y} r={40} fill={palette.slate} fillOpacity={0.15 + 0.85 * k} stroke={ink} strokeOpacity={0.5 + 0.5 * k} strokeWidth={2.5} />
                )}
                <text x={x} y={below ? y + 70 : y - 50} textAnchor="middle" fontFamily={fonts.body} fontWeight={600} fontSize={n.label.length > 20 ? 25 : 29}
                  letterSpacing={1.5} fill={ink} opacity={0.45 + 0.55 * k}>{n.label}</text>
              </g>
            );
          })}
          {names.map((nm, k) => {
            const i = NINE.findIndex((n) => n.id === nm.id);
            const [x, y] = pos(i);
            const below = y > cy;
            const o = vis(s, nm.at, nm.until);
            return (
              <text key={k} x={x} y={below ? y + 112 : y - 92} textAnchor="middle" fontFamily={fonts.body} fontWeight={600} fontSize={34} fill={dark ? palette.gold : palette.slate} opacity={o}>{nm.text}</text>
            );
          })}
        </svg>
        <div style={{ position: "absolute", right: 140, bottom: 122, width: 300, textAlign: "right", lineHeight: 1.3, fontFamily: fonts.body, fontSize: 19, color: ink, opacity: 0.75 }}>
          {flags ? "Diagram, not the real seating plan. Flags of the nine delegations, 1954, drawn for illustration" : "Diagram · not the real seating plan"}
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

// ---------------------------------------------------------------- three offers (equal cards)
export type Offer = { head: string; big?: string; bigAt?: number; phrase?: string; phraseAt?: number; source: string; litAt: number };
export const OfferCards: React.FC<{
  dur: number;
  plate: React.ReactNode;
  cards: Offer[];
  /** camera keys (seconds): focus on card i (0..2) or wide */
  cam: { t: number; focus: number | "wide" }[];
  typeAt?: number;
}> = ({ dur, plate, cards, cam, typeAt = 0.3 }) => {
  const { frame, s } = useS();
  const appear = interpolate(frame, [0, 12], [0, 1], CL) * interpolate(frame, [dur - 8, dur], [1, 0], CL);
  const CW = 520, CH = 640, GAP = 60;
  const xs = [960 - CW - GAP, 960, 960 + CW + GAP];
  const camAt = (t: number) => {
    let a = cam[0], b = cam[0];
    for (const c of cam) { if (c.t <= t) a = c; if (c.t > t) { b = c; break; } else b = c; }
    const toXZ = (c: { focus: number | "wide" }) => (c.focus === "wide" ? [960, 1] : [xs[c.focus], 1.55]);
    const A = toXZ(a), B = toXZ(b);
    const k = b === a ? 1 : interpolate(t, [b.t - 1.2, b.t], [0, 1], { ...CL, easing: Easing.inOut(Easing.cubic) });
    return [A[0] + (B[0] - A[0]) * k, A[1] + (B[1] - A[1]) * k];
  };
  const [fx, fz] = camAt(s);
  return (
    <AbsoluteFill style={{ background: "#111" }}>
      <Plate>{plate}</Plate>
      <AbsoluteFill style={{ opacity: appear, transform: `scale(${fz}) translateX(${960 - fx}px)` }}>
        {cards.map((c, i) => {
          const lit = interpolate(s, [c.litAt, c.litAt + 0.5], [0.7, 1], CL);
          const nh = Math.round(interpolate(s, [typeAt + i * 0.5, typeAt + i * 0.5 + 0.9], [0, c.head.length], CL));
          return (
            <div key={i} style={{ position: "absolute", left: xs[i] - CW / 2, top: 540 - CH / 2, width: CW, height: CH, opacity: lit,
              background: "rgba(242,232,213,0.92)", borderRadius: 6, boxShadow: "0 18px 50px rgba(0,0,0,0.45)", padding: "40px 38px", boxSizing: "border-box",
              display: "flex", flexDirection: "column" }}>
              <div style={{ fontFamily: fonts.typewriter, fontSize: c.head.length > 18 ? 27 : 34, letterSpacing: c.head.length > 18 ? 1.5 : 3, color: palette.ink, minHeight: 90, whiteSpace: "nowrap" }}>{c.head.slice(0, nh)}</div>
              <div style={{ height: 2, background: palette.ink, opacity: 0.3, margin: "10px 0 30px" }} />
              {c.big ? <div style={{ fontFamily: fonts.typewriter, fontSize: 72, letterSpacing: 5, color: palette.ink, opacity: vis(s, c.bigAt ?? 0) }}>{c.big}</div> : null}
              {c.phrase ? (
                <div style={{ fontFamily: fonts.title, fontWeight: 700, fontSize: 44, lineHeight: 1.2, color: palette.ink, marginTop: 26, opacity: vis(s, c.phraseAt ?? 0) }}>
                  {c.phrase}
                </div>
              ) : null}
              <div style={{ flex: 1 }} />
              <div style={{ fontFamily: fonts.body, fontSize: 19, color: "#4A443C", lineHeight: 1.3, opacity: vis(s, c.phraseAt ?? c.litAt) }}>{c.source}</div>
            </div>
          );
        })}
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

// ---------------------------------------------------------------- the three accounts (China section): equal cards, exact labels, no quotes
export const ACCOUNT_LABELS = [
  "Hanoi, 1979, months after a border war",
  "China's foreign ministry, today",
  "Vietnamese party and foreign ministry records, as read by historian Pierre Asselin (2011)",
] as const;
export const ThreeAccounts: React.FC<{
  dur: number;
  plate: React.ReactNode;
  /** which cards are lit (seconds) */
  litAt: [number, number, number];
  /** "wide" or the close-up card index, with a viewing angle for wides */
  view: { mode: "wide"; angle: "straight" | "left" | "right" | "high" } | { mode: "close"; i: 0 | 1 | 2 };
}> = ({ dur, plate, litAt, view }) => {
  const { frame, s } = useS();
  const appear = interpolate(frame, [0, 12], [0, 1], CL) * interpolate(frame, [dur - 8, dur], [1, 0], CL);
  const u = interpolate(frame, [0, dur], [0, 1], { ...CL, easing: Easing.inOut(Easing.sin) });
  const CW = 500, CH = 300, GAP = 70;
  const xs = [960 - CW - GAP, 960, 960 + CW + GAP];
  let tr = "";
  if (view.mode === "close") tr = `scale(${1.8 + 0.06 * u}) translateX(${960 - xs[view.i]}px)`;
  else if (view.angle === "straight") tr = `scale(${1 + 0.04 * u})`;
  else if (view.angle === "left") tr = `perspective(1800px) rotateY(${14 - 4 * u}deg) scale(1.02)`;
  else if (view.angle === "right") tr = `perspective(1800px) rotateY(${-14 + 4 * u}deg) scale(1.02)`;
  else tr = `perspective(1800px) rotateX(${22 - 6 * u}deg) scale(${0.96 - 0.04 * u})`;
  const dark = view.mode === "wide";
  return (
    <AbsoluteFill style={{ background: "#111" }}>
      <Plate dim={1.0}>{plate}</Plate>
      <AbsoluteFill style={{ opacity: appear, transform: tr }}>
        {ACCOUNT_LABELS.map((l, i) => {
          const k = interpolate(s, [litAt[i], litAt[i] + 0.5], [0, 1], CL);
          return (
            <div key={i} style={{ position: "absolute", left: xs[i] - CW / 2, top: 540 - CH / 2, width: CW, height: CH, boxSizing: "border-box",
              padding: "34px 36px", borderRadius: 6, display: "flex", alignItems: "center", justifyContent: "center", textAlign: "center",
              background: dark ? `rgba(20,17,15,${0.55 + 0.25 * k})` : "rgba(242,232,213,0.93)",
              border: `2px solid rgba(201,164,92,${0.25 + 0.65 * k})`, boxShadow: "0 18px 50px rgba(0,0,0,0.45)" }}>
              <div style={{ fontFamily: fonts.body, fontWeight: 600, fontSize: 34, lineHeight: 1.3, color: dark ? palette.paper : palette.ink, opacity: 0.35 + 0.65 * k }}>{l}</div>
            </div>
          );
        })}
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

// ---------------------------------------------------------------- for / against (first session, N3)
export const ForAgainst: React.FC<{ dur: number; plate: React.ReactNode; aAt: number; bAt: number }> = ({ dur, plate, aAt, bAt }) => {
  const { frame, s } = useS();
  const appear = interpolate(frame, [0, 12], [0, 1], CL) * interpolate(frame, [dur - 8, dur], [1, 0], CL);
  const col = (head: string, names: string[], at: number) => (
    <div style={{ width: 640, opacity: vis(s, at) }}>
      <div style={{ fontFamily: fonts.typewriter, fontSize: 40, letterSpacing: 4, color: palette.ink, borderBottom: `2px solid rgba(30,27,24,0.35)`, paddingBottom: 14, marginBottom: 22 }}>{head}</div>
      {names.map((n, i) => (
        <div key={n} style={{ fontFamily: fonts.body, fontWeight: 600, fontSize: 42, color: palette.ink, margin: "10px 0", opacity: vis(s, at + 0.25 + i * 0.18) }}>{n}</div>
      ))}
    </div>
  );
  return (
    <AbsoluteFill style={{ background: "#111" }}>
      <Plate>{plate}</Plate>
      <AbsoluteFill style={{ opacity: appear, transform: `scale(${1 + 0.03 * (frame / dur)})` }}>
        <div style={{ position: "absolute", left: 220, right: 220, top: 150, bottom: 150, background: "rgba(242,232,213,0.9)", borderRadius: 6, padding: "60px 90px", boxSizing: "border-box" }}>
          <div style={{ display: "flex", justifyContent: "space-between" }}>
            {col("SPOKE FOR THE DRV MOTION", ["China", "Soviet Union"], aAt)}
            {col("SPOKE AGAINST IT", ["United States", "France", "United Kingdom", "Cambodia", "Laos"], bAt)}
          </div>
          <div style={{ position: "absolute", left: 90, bottom: 40, fontFamily: fonts.body, fontSize: 20, color: "#4A443C", opacity: vis(s, aAt) }}>
            First session on Indochina, 8 May 1954 · no vote; adjourned · U.S. delegation report, FRUS 1952–54, vol. XVI, doc. 464
          </div>
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

// ---------------------------------------------------------------- stacked names over a plate (State of Vietnam team, Liuzhou)
export const NameStack: React.FC<{
  dur: number;
  plate: React.ReactNode;
  head: string; // typewriter, ASCII
  headAt?: number;
  rows: { name: string; role?: string; at: number }[];
}> = ({ dur, plate, head, headAt = 0.3, rows }) => {
  const { frame, s } = useS();
  const appear = interpolate(frame, [0, 12], [0, 1], CL) * interpolate(frame, [dur - 8, dur], [1, 0], CL);
  return (
    <AbsoluteFill style={{ background: "#111" }}>
      <Plate dim={1.3}>{plate}</Plate>
      <AbsoluteFill style={{ opacity: appear, justifyContent: "center", alignItems: "center" }}>
        <div style={{ background: "rgba(20,17,15,0.72)", border: `2px solid rgba(201,164,92,0.6)`, padding: "50px 80px", minWidth: 980, borderRadius: 6 }}>
          <div style={{ fontFamily: fonts.typewriter, fontSize: 44, letterSpacing: 6, color: palette.gold, opacity: vis(s, headAt), marginBottom: 26 }}>{head}</div>
          {rows.map((r, i) => (
            <div key={i} style={{ opacity: vis(s, r.at), margin: "22px 0", transform: `translateY(${(1 - vis(s, r.at)) * 10}px)` }}>
              <div style={{ fontFamily: fonts.title, fontWeight: 700, fontSize: 54, color: palette.paper }}>{r.name}</div>
              {r.role ? <div style={{ fontFamily: fonts.body, fontSize: 28, color: "#D8CFBD", marginTop: 6 }}>{r.role}</div> : null}
            </div>
          ))}
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

// ---------------------------------------------------------------- date card (lacquer) over a plate
export const DateCard: React.FC<{ dur: number; plate: React.ReactNode; big: string; bigAt: number; sub?: string; subAt?: number }> = ({ dur, plate, big, bigAt, sub, subAt = 2 }) => {
  const { frame } = useS();
  const appear = interpolate(frame, [0, 12], [0, 1], CL) * interpolate(frame, [dur - 8, dur], [1, 0], CL);
  return (
    <AbsoluteFill style={{ background: "#111" }}>
      <Plate dim={1.0}>{plate}</Plate>
      <AbsoluteFill style={{ opacity: appear, background: "rgba(20,17,15,0.32)" }}>
        <TypeStrip text={big} at={bigAt} until={dur / 30} big y={380} />
        {sub ? <TypeStrip text={sub} at={subAt} until={dur / 30} y={600} /> : null}
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

// ---------------------------------------------------------------- retyped document page (FRUS), only verified words
export const DocPage: React.FC<{ dur: number; head: string[]; lines: { text: string; mark?: boolean }[]; label: string; markAt: number }> = ({ dur, head, lines, label, markAt }) => {
  const { frame, s } = useS();
  const appear = interpolate(frame, [0, 2], [0.85, 1], CL) * interpolate(frame, [dur - 8, dur], [1, 0.85], CL);
  const z = 1.0 + 0.08 * interpolate(frame, [0, dur], [0, 1], { ...CL, easing: Easing.inOut(Easing.sin) });
  const mk = interpolate(s, [markAt, markAt + 0.7], [0, 1], CL);
  return (
    <AbsoluteFill style={{ background: "#2A2622" }}>
      <AbsoluteFill style={{ opacity: appear, transform: `scale(${z}) rotate(-0.6deg)` }}>
        <div style={{ position: "absolute", left: 360, right: 360, top: 70, bottom: -40, background: "#EFE6D2", boxShadow: "0 20px 70px rgba(0,0,0,0.6)", padding: "70px 90px", boxSizing: "border-box" }}>
          {head.map((h, i) => <div key={i} style={{ fontFamily: fonts.typewriter, fontSize: 28, color: "#2B2722", marginBottom: 8 }}>{h}</div>)}
          <div style={{ height: 40 }} />
          {lines.map((l, i) => (
            <div key={i} style={{ position: "relative", fontFamily: fonts.typewriter, fontSize: 36, lineHeight: 1.6, color: "#1E1B18", margin: "6px 0" }}>
              {l.mark ? <span style={{ position: "absolute", left: -8, top: 6, height: 46, width: `${mk * 100}%`, background: "rgba(201,164,92,0.55)" }} /> : null}
              <span style={{ position: "relative" }}>{l.text}</span>
            </div>
          ))}
        </div>
      </AbsoluteFill>
      <SmallTag text={label} at={0.4} until={dur / 30 - 0.3} />
    </AbsoluteFill>
  );
};

// ---------------------------------------------------------------- quote card (speaker's own published text)
export const QuoteCard: React.FC<{ dur: number; plate: React.ReactNode; head: string; phrase: string; source: string; headAt: number; phraseAt: number }> = ({ dur, plate, head, phrase, source, headAt, phraseAt }) => {
  const { frame, s } = useS();
  const appear = interpolate(frame, [0, 12], [0, 1], CL) * interpolate(frame, [dur - 8, dur], [1, 0], CL);
  return (
    <AbsoluteFill style={{ background: "#111" }}>
      <Plate>{plate}</Plate>
      <AbsoluteFill style={{ opacity: appear, transform: `scale(${1 + 0.03 * (frame / dur)})` }}>
        <div style={{ position: "absolute", left: 260, right: 260, top: 230, bottom: 230, background: "rgba(242,232,213,0.9)", borderRadius: 6, padding: "60px 90px", boxSizing: "border-box" }}>
          <div style={{ fontFamily: fonts.typewriter, fontSize: 40, letterSpacing: 5, color: palette.ink, opacity: vis(s, headAt) }}>{head}</div>
          <div style={{ fontFamily: fonts.title, fontWeight: 700, fontSize: 76, color: palette.ink, marginTop: 50, opacity: vis(s, phraseAt) }}>{phrase}</div>
          <div style={{ position: "absolute", left: 90, right: 90, bottom: 50, fontFamily: fonts.body, fontSize: 22, color: "#4A443C", opacity: vis(s, phraseAt) }}>{source}</div>
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
