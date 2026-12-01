import { useSceneFrames } from "../scene/SpokenTiming";
import React from "react";
import { AbsoluteFill, Img, interpolate, staticFile, useCurrentFrame } from "remotion";
import { fonts, palette } from "../brand/theme";
import { Paper } from "../brand/Paper";

// A page from a REAL record, shown as evidence. Two modes:
//  - record: the document's own words, retyped verbatim from a public-domain source (e.g. FRUS), laid out like the page:
//    archival header (volume, document, place/date), the passage, and highlights. Labelled "Retyped from ..." so it is
//    never mistaken for a facsimile. Use for text the narration quotes.
//  - image : one or two real scans/photos (each must have an assets.csv row), same size side by side, slow push-in.
// Highlights: earlier phrases stay gold; at most ONE phrase may be red (the frame's single red element).
export type Mark = { text: string; red?: boolean; at?: number }; // at = frame the marker sweeps in

export const ScanHighlight: React.FC<{
  mode?: "record" | "image";
  // record mode
  archive?: string; // e.g. "FRUS 1969–1976, Volume VII, Document 226"
  dateline?: string; // e.g. "Washington, July 1, 1971"
  title?: string;
  text?: string;
  marks?: Mark[];
  // image mode
  images?: { src: string; caption?: string }[];
  imageHeight?: number; // optional; default 760 (unchanged). Lower it to fit two wide scans side by side.
  // both
  source: string; // exact source line (required)
  label?: string; // e.g. "U.S. record of the meeting"
  licence?: string; // e.g. "U.S. government document, public domain"
}> = ({ mode = "record", archive, dateline, title, text = "", marks = [], images = [], imageHeight = 760, source, label, licence }) => {
  const frame = useCurrentFrame();
  const durationInFrames = useSceneFrames();

  const footer = (
    <div style={{ marginTop: 34, paddingTop: 16, borderTop: `1px solid ${palette.paperDark}`, fontFamily: fonts.body, fontSize: 22, color: "rgba(30,27,24,0.72)" }}>
      {source}
      {licence ? <span style={{ opacity: 0.75 }}> · {licence}</span> : null}
    </div>
  );

  if (mode === "image") {
    const z = interpolate(frame, [0, durationInFrames], [1, 1.05], { extrapolateRight: "clamp" });
    return (
      <AbsoluteFill>
        <Paper color={palette.paperDark} />
        <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", flexDirection: "column" }}>
          <div style={{ display: "flex", gap: 48, transform: `scale(${z})` }}>
            {images.map((im) => (
              <div key={im.src} style={{ background: "#FBF7EE", padding: 16, boxShadow: "0 22px 50px rgba(30,20,5,0.3)" }}>
                <Img src={staticFile(im.src)} style={{ height: imageHeight, width: "auto", display: "block", filter: "grayscale(1) contrast(1.05)" }} />
                {im.caption ? <div style={{ fontFamily: fonts.body, fontSize: 22, marginTop: 10, color: palette.ink }}>{im.caption}</div> : null}
              </div>
            ))}
          </div>
          <div style={{ width: 1600 }}>{footer}</div>
        </AbsoluteFill>
      </AbsoluteFill>
    );
  }

  // record mode: split text into plain and marked runs, in order of appearance
  const found = marks
    .map((m) => ({ ...m, i: text.indexOf(m.text) }))
    .filter((m) => m.i >= 0)
    .sort((a, b) => a.i - b.i);
  const reds = marks.filter((m) => m.red).length;
  if (reds > 1) throw new Error("ScanHighlight: at most one red mark per frame");
  const runs: React.ReactNode[] = [];
  let pos = 0;
  found.forEach((m, k) => {
    if (m.i < pos) return; // overlapping marks are ignored
    runs.push(text.slice(pos, m.i));
    const start = m.at ?? 15 + k * 20;
    const sweep = interpolate(frame, [start, start + 22], [0, 100], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
    const colour = m.red ? "rgba(179,38,30,0.22)" : "rgba(201,164,92,0.45)";
    runs.push(
      <span key={k} style={{ backgroundImage: `linear-gradient(90deg, ${colour} ${sweep}%, transparent ${sweep}%)`, color: m.red ? palette.red : palette.ink, fontWeight: 700 }}>
        {m.text}
      </span>,
    );
    pos = m.i + m.text.length;
  });
  runs.push(text.slice(pos));

  return (
    <AbsoluteFill>
      <Paper color={palette.paperDark} />
      <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
        <div style={{ width: 1400, background: "#FBF7EE", boxShadow: "0 24px 60px rgba(30,20,5,0.3)", padding: "56px 90px 50px", transform: "rotate(-0.5deg)" }}>
          <div style={{ display: "flex", justifyContent: "space-between", fontFamily: fonts.body, fontSize: 20, letterSpacing: 3, color: palette.slate, textTransform: "uppercase" }}>
            <span>{archive}</span>
            <span>{label ?? "Retyped from the original record"}</span>
          </div>
          {dateline ? <div style={{ fontFamily: "Georgia, serif", fontStyle: "italic", fontSize: 28, marginTop: 22, color: palette.ink }}>{dateline}</div> : null}
          {title ? <div style={{ fontFamily: fonts.title, fontWeight: 700, fontSize: 36, marginTop: 10, color: palette.ink }}>{title}</div> : null}
          <div style={{ fontFamily: "Georgia, serif", fontSize: 40, lineHeight: 1.5, color: palette.ink, marginTop: 26 }}>{runs}</div>
          {footer}
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
