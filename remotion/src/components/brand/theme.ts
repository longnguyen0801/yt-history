import { loadFont as loadPlayfair } from "@remotion/google-fonts/PlayfairDisplay";
import { loadFont as loadInter } from "@remotion/google-fonts/Inter";
import { loadFont as loadSpecialElite } from "@remotion/google-fonts/SpecialElite";

// Brand fonts (Google Fonts, free for commercial use).
// Special Elite has NO Vietnamese diacritics: write names like "Bạch Đằng" in title/body, never typewriter.
export const fonts = {
  title: loadPlayfair("normal", { weights: ["700", "900"], subsets: ["latin", "vietnamese"] }).fontFamily,
  body: loadInter("normal", { weights: ["400", "600"], subsets: ["latin", "vietnamese"] }).fontFamily,
  typewriter: loadSpecialElite("normal", { weights: ["400"], subsets: ["latin"] }).fontFamily,
};

// Brand palette. Red is reserved for ONE thing per frame.
export const palette = {
  paper: "#F2E8D5",
  paperDark: "#E4D6BA",
  ink: "#1E1B18",
  red: "#B3261E",
  slate: "#3E5C76",
  // Lacquer (sơn mài) accents, for chapter cards only
  lacquer: "#14110F",
  gold: "#C9A45C",
  // Đông Hồ woodcut palette (pre-modern characters)
  ochre: "#D9A441",
  pine: "#2F4A3A",
  skin: "#F3E1BE",
  // War room (style B)
  night: "#0E1A28",
  glow: "#7FC4E8",
};
