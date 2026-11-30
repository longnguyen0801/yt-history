import React, { createContext, useContext } from "react";
import { useVideoConfig } from "remotion";

// Per-segment character timings (from timeline.json). Lets a scene reveal something exactly when a word is spoken.
export type SegTiming = { start: number; chars: string[]; charStart: number[] };
const Ctx = createContext<SegTiming | null>(null);
export const SegmentTiming = Ctx.Provider;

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
