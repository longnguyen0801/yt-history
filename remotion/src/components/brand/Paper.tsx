import React from "react";
import { AbsoluteFill } from "remotion";
import { palette } from "./theme";

// Cream paper background with a subtle fibre grain and darker edges.
export const Paper: React.FC<{ color?: string; grain?: number }> = ({
  color = palette.paper,
  grain = 0.18,
}) => {
  return (
    <AbsoluteFill style={{ backgroundColor: color }}>
      <svg width="100%" height="100%" style={{ position: "absolute", opacity: grain }}>
        <filter id="paper-grain">
          <feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="3" seed="7" />
          <feColorMatrix type="saturate" values="0" />
        </filter>
        <rect width="100%" height="100%" filter="url(#paper-grain)" />
      </svg>
      <AbsoluteFill
        style={{
          background:
            "radial-gradient(ellipse at center, rgba(0,0,0,0) 55%, rgba(60,40,10,0.28) 100%)",
        }}
      />
    </AbsoluteFill>
  );
};
