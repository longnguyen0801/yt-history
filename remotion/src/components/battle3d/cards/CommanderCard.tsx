import { useClipDur } from "../quality";
// Commander card: archive-dossier title card for one commander (style A/D, cream paper).
// Same layout and size for every side (balance rule). The photo must be a REAL archive photo with a row in assets.csv
// and an open licence; without one, the card shows a neutral silhouette slot labelled "photo not yet licensed".
// Never put a 3D or AI likeness of a real person here.
// Red is used for ONE thing only: the short rule under the name.
import React from "react";
import { AbsoluteFill, Easing, Img, interpolate, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { fonts, palette } from "../../brand/theme";
import { Paper } from "../../brand/Paper";

export type CommanderPhoto = {
  /** path under public/ */
  src: string;
  /** focus point for the crop and the slow push-in, 0..1 */
  focus?: { x: number; y: number };
  /** zoom at start and end of the card */
  zoom?: [number, number];
  /** shown under the photo only when needed (year differs from the story, etc.) */
  caption?: string;
  /** CC BY / BY-SA credit, shown small on screen (licence requires attribution) */
  credit?: string;
};

export type CommanderQuote = {
  text: string;
  /** source line, on screen: speaker's own published text, edition, page */
  source: string;
};

export type CommanderCardProps = {
  /** clip length in frames (fade-out, slow push); default ClipDur context / composition length */
  dur?: number;
  /** e.g. "Việt Minh · Democratic Republic of Vietnam" (neutral words) */
  side: string;
  name: string;
  /** approximate pronunciation for Vietnamese names, first appearance only */
  say?: string;
  rank: string;
  role: string;
  /** ASCII only (typewriter font has no Vietnamese diacritics) */
  dates?: string;
  photo?: CommanderPhoto;
  quote?: CommanderQuote;
  /** "01 / 03" */
  fileNo?: string;
};

const clampOpt = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const ease = Easing.out(Easing.cubic);

const PHOTO_W = 640;
const PHOTO_H = 800;
const PHOTO_X = 170;
const PHOTO_Y = 130;
const TEXT_X = 900;
const TEXT_W = 860;

const isAscii = (s: string) => /^[\x20-\x7E]*$/.test(s);

/** Neutral head-and-shoulders silhouette: placeholder until a licensed photo is found. */
const SilhouetteSlot: React.FC = () => (
  <div
    style={{
      width: "100%",
      height: "100%",
      position: "relative",
      background: `linear-gradient(180deg, #6F7378 0%, #55595E 100%)`,
      overflow: "hidden",
    }}
  >
    <svg viewBox="0 0 640 800" width="100%" height="100%" style={{ position: "absolute", inset: 0 }}>
      <g fill="#3F4246" opacity={0.85}>
        <ellipse cx="320" cy="330" rx="118" ry="140" />
        <path d="M 90 800 C 100 610, 210 530, 320 530 C 430 530, 540 610, 550 800 Z" />
        <rect x="282" y="440" width="76" height="110" rx="20" />
      </g>
    </svg>
    <div
      style={{
        position: "absolute",
        left: 0,
        right: 0,
        top: 64,
        textAlign: "center",
        fontFamily: fonts.body,
        fontWeight: 600,
        fontSize: 26,
        letterSpacing: 5,
        color: "#EDE7DA",
      }}
    >
      PHOTO NOT YET LICENSED
    </div>
  </div>
);

export const CommanderCard: React.FC<CommanderCardProps> = ({ side, name, say, rank, role, dates, photo, quote, fileNo, dur }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const clipDur = useClipDur();
  const durationInFrames = dur ?? clipDur; // clip length, not the whole video inside a <Sequence>

  // in / out
  const fadeIn = interpolate(frame, [0, 10], [0, 1], clampOpt);
  const fadeOut = interpolate(frame, [durationInFrames - 10, durationInFrames], [1, 0], clampOpt);
  const k = Math.min(fadeIn, fadeOut);

  const photoK = interpolate(frame, [0, 0.6 * fps], [0, 1], { ...clampOpt, easing: ease });
  const nameK = interpolate(frame, [0.2 * fps, 0.8 * fps], [0, 1], { ...clampOpt, easing: ease });
  const roleK = interpolate(frame, [0.45 * fps, 1.05 * fps], [0, 1], { ...clampOpt, easing: ease });
  const ruleK = interpolate(frame, [0.35 * fps, 0.95 * fps], [0, 1], { ...clampOpt, easing: ease });
  const quoteK = interpolate(frame, [1.0 * fps, 1.6 * fps], [0, 1], { ...clampOpt, easing: ease });

  const t = interpolate(frame, [0, durationInFrames], [0, 1], clampOpt);
  const [z0, z1] = photo?.zoom ?? [1.0, 1.06];
  const z = z0 + (z1 - z0) * t;
  const fx = (photo?.focus?.x ?? 0.5) * 100;
  const fy = (photo?.focus?.y ?? 0.4) * 100;

  const rise = (v: number) => `translateY(${(1 - v) * 18}px)`;

  return (
    <AbsoluteFill style={{ opacity: k }}>
      <Paper />

      {/* file header */}
      <div
        style={{
          position: "absolute",
          left: PHOTO_X,
          top: 62,
          right: 160,
          display: "flex",
          justifyContent: "space-between",
          fontFamily: fonts.typewriter,
          fontSize: 26,
          color: palette.ink,
          opacity: 0.75,
          letterSpacing: 2,
        }}
      >
        <span>COMMANDERS, 1953-1954</span>
        {fileNo ? <span>{fileNo}</span> : null}
      </div>

      {/* photo (or neutral slot) */}
      <div
        style={{
          position: "absolute",
          left: PHOTO_X,
          top: PHOTO_Y,
          width: PHOTO_W,
          padding: 16,
          background: "#FBF7EE",
          boxShadow: "0 22px 50px rgba(30,20,5,0.32)",
          opacity: photoK,
          transform: `${rise(photoK)} rotate(-0.8deg)`,
        }}
      >
        <div style={{ width: "100%", height: PHOTO_H, overflow: "hidden", background: "#222", outline: `2px solid ${palette.gold}`, outlineOffset: -2 }}>
          {photo ? (
            <Img
              src={staticFile(photo.src)}
              style={{
                width: "100%",
                height: "100%",
                objectFit: "cover",
                objectPosition: `${fx}% ${fy}%`,
                transform: `scale(${z})`,
                transformOrigin: `${fx}% ${fy}%`,
                // black & white display of the original; never colourised
                filter: "grayscale(1) contrast(1.06) brightness(0.98) sepia(0.08)",
              }}
            />
          ) : (
            <SilhouetteSlot />
          )}
        </div>
        <div style={{ minHeight: 56, paddingTop: 10 }}>
          {photo?.caption ? (
            <div style={{ fontFamily: isAscii(photo.caption) ? fonts.typewriter : fonts.body, fontSize: 22, color: palette.ink }}>
              {photo.caption}
            </div>
          ) : null}
          {photo?.credit ? (
            <div style={{ fontFamily: fonts.body, fontSize: 16, color: palette.ink, opacity: 0.62, marginTop: 4 }}>{photo.credit}</div>
          ) : null}
          {!photo ? (
            <div style={{ fontFamily: fonts.body, fontSize: 17, color: palette.ink, opacity: 0.62 }}>
              No archival photo with an open licence found yet.
            </div>
          ) : null}
        </div>
      </div>

      {/* text column */}
      <div style={{ position: "absolute", left: TEXT_X, top: 190, width: TEXT_W }}>
        <div
          style={{
            fontFamily: fonts.body,
            fontWeight: 600,
            fontSize: 24,
            letterSpacing: 4,
            textTransform: "uppercase",
            color: palette.slate,
            opacity: nameK,
          }}
        >
          {side}
        </div>
        <div
          style={{
            marginTop: 18,
            fontFamily: fonts.body,
            fontWeight: 600,
            fontSize: 86,
            lineHeight: 1.05,
            color: palette.ink,
            opacity: nameK,
            transform: rise(nameK),
          }}
        >
          {name}
        </div>
        {say ? (
          <div style={{ marginTop: 10, fontFamily: fonts.body, fontSize: 28, fontStyle: "italic", color: palette.ink, opacity: 0.7 * nameK }}>
            say: {say}
          </div>
        ) : null}
        <div style={{ marginTop: 26, width: 140 * ruleK, height: 6, background: palette.red }} />
        <div style={{ marginTop: 28, opacity: roleK, transform: rise(roleK) }}>
          <div style={{ fontFamily: fonts.body, fontWeight: 600, fontSize: 36, color: palette.ink }}>{rank}</div>
          <div style={{ marginTop: 6, fontFamily: fonts.body, fontWeight: 400, fontSize: 34, lineHeight: 1.3, color: palette.ink }}>{role}</div>
          {dates ? (
            <div style={{ marginTop: 14, fontFamily: isAscii(dates) ? fonts.typewriter : fonts.body, fontSize: 28, color: palette.ink, opacity: 0.8 }}>
              {dates}
            </div>
          ) : null}
        </div>

        {quote ? (
          <div style={{ marginTop: 46, paddingLeft: 26, borderLeft: `5px solid ${palette.gold}`, opacity: quoteK, transform: rise(quoteK) }}>
            <div style={{ fontFamily: fonts.title, fontStyle: "italic", fontWeight: 700, fontSize: 40, lineHeight: 1.3, color: palette.ink }}>
              “{quote.text}”
            </div>
            <div style={{ marginTop: 14, fontFamily: fonts.body, fontSize: 20, lineHeight: 1.4, color: palette.ink, opacity: 0.72 }}>
              {quote.source}
            </div>
          </div>
        ) : null}
      </div>

      <div
        style={{
          position: "absolute",
          right: 60,
          bottom: 34,
          fontFamily: fonts.body,
          fontSize: 15,
          color: palette.ink,
          opacity: 0.5,
        }}
      >
        Channel title card, not an archival document
      </div>
    </AbsoluteFill>
  );
};
