import React from "react";
import { fonts } from "./theme";

// Marks a frame as a style test, so it is never mistaken for a finished shot.
export const MockupBadge: React.FC<{ label: string; dark?: boolean }> = ({ label, dark }) => (
  <div
    style={{
      position: "absolute",
      top: 28,
      right: 32,
      padding: "8px 16px",
      border: `2px solid ${dark ? "rgba(255,255,255,0.5)" : "rgba(30,27,24,0.5)"}`,
      color: dark ? "rgba(255,255,255,0.75)" : "rgba(30,27,24,0.7)",
      fontFamily: fonts.body,
      fontWeight: 600,
      fontSize: 20,
      letterSpacing: 2,
    }}
  >
    {label}
  </div>
);
