import { loadFont } from "@remotion/fonts";
import { staticFile } from "remotion";

// Fonts are bundled in public/fonts (SIL Open Font License), so renders
// work offline and never wait on the network.
export const displayFont = "Space Grotesk";
export const bodyFont = "Inter";

loadFont({
  family: displayFont,
  url: staticFile("fonts/SpaceGrotesk-Variable-latin.woff2"),
  weight: "300 700",
  format: "woff2",
});
loadFont({
  family: bodyFont,
  url: staticFile("fonts/Inter-Variable-latin.woff2"),
  weight: "100 900",
  format: "woff2",
});

export const VIDEO = {
  width: 1080,
  height: 1920,
  fps: 30,
} as const;

// Color script per act (see STORYBOARD.md)
export const C = {
  gold: "#ffc861",
  amber: "#ff8a2a",
  ink: "#05060a",
  cyan: "#5fe7ff",
  violet: "#a46bff",
  magenta: "#ff4fd8",
  copper: "#e0884a",
  green: "#4dffa0",
  red: "#ff3b3b",
  yellow: "#ffd84a",
  white: "#f4f7ff",
};
