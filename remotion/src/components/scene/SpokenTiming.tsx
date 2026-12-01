import React, { createContext, useContext } from "react";
import { useVideoConfig } from "remotion";

// Per-segment character timings (from timeline.json). Lets a scene reveal something exactly when a word is spoken.
export type SegTiming = { start: number; chars: string[]; charStart: number[]; frames?: number };
const Ctx = createContext<SegTiming | null>(null);
export const SegmentTiming = Ctx.Provider;

// Length of the current scene in frames. useVideoConfig() inside a scene returns the WHOLE video's length,
// so episodes that pass `frames` in SegmentTiming get per-scene pans/zooms; others keep the old behaviour.
export const useSceneFrames = (): number => {
  const seg = useContext(Ctx);
  const { durationInFrames } = useVideoConfig();
  return seg?.frames ?? durationInFrames;
};

// Frame (relative to the scene's start) at which `phrase` begins in the narration. Falls back to `fallback`.
export const useSpokenAt = () => {
  const seg = useContext(Ctx);
  const { fps } = useVideoConfig();
  const text = seg ? seg.chars.join("") : "";
  return (phrase: string, fallback = 0, nth = 0): number => {
    if (!seg) return fallback;
    let i = -1;
    for (let k = 0; k <= nth; k++) {
      i = text.indexOf(phrase, i + 1);
      if (i < 0) return fallback;
    }
    return Math.max(0, Math.round((seg.charStart[i] - seg.start) * fps));
  };
};

// Render-prop helper so scene definitions can stay plain objects.
export const Spoken: React.FC<{ children: (at: ReturnType<typeof useSpokenAt>) => React.ReactNode }> = ({ children }) => {
  const at = useSpokenAt();
  return <>{children(at)}</>;
};
