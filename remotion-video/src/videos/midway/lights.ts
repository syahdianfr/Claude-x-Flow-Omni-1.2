// Light presets per time of day / place (the cartoon-3d-short look values, extended for sea, dawn, high altitude and
// interiors). The sun is CAMERA-RELATIVE and frozen per shot (world.ts): az = degrees from the shot camera's forward
// axis toward screen right, el = elevation. Sky colour stops for dawn / golden were sampled from Poly Haven CC0 HDRIs
// (kiara_1_dawn, venice_sunset, blouberg_sunrise_2; public/midway/hdri) and pushed toward the storybook palette.
import type { Light } from "./story";
type C3 = [number, number, number];
export type LightPreset = {
  az: number; el: number;
  lit: C3; shade: C3; lift: C3; lambert: number; sideK: number; term: number;
  charTint: C3; charShade: number; charGrad: number; bodyGrad: number; sideTint: C3;
  actorShadow: boolean;
  fog: string; fogNear: number; fogFar: number; sunDisc: string;
  sunCol: string; sunI: number; sky: string; ground: string; hemiI: number;
  bias: number; normalBias: number;
  grade: "day" | "golden";
};
const DAY: LightPreset = {
  az: 75, el: 48,
  lit: [1.58, 1.5, 1.33], shade: [0.3, 0.29, 0.36], lift: [0.05, 0.06, 0.11], lambert: 0.35, sideK: 0.84, term: 0.2,
  charTint: [1.0, 0.94, 0.92], charShade: 0.86, charGrad: 0.07, bodyGrad: 0.2, sideTint: [0.92, 0.90, 0.96],
  actorShadow: false,
  fog: "#bcd3ee", fogNear: 120, fogFar: 1700, sunDisc: "#000000",
  sunCol: "#fff3e0", sunI: 2.8, sky: "#dcecff", ground: "#b49a78", hemiI: 0.55,
  bias: -0.00025, normalBias: 0.015, grade: "day",
};
export const LIGHTS: Record<Light, LightPreset> = {
  day: DAY,
  // above the clouds: same sun, deeper blue sky, long haze
  high: { ...DAY, el: 40, fog: "#c6d8f0", fogNear: 300, fogFar: 2600, lift: [0.06, 0.07, 0.13] },
  golden: {
    az: 6, el: 7,
    lit: [1.5, 0.68, 0.24], shade: [0.15, 0.15, 0.3], lift: [0.04, 0.06, 0.17], lambert: 0.35, sideK: 0.82, term: 0.07,
    charTint: [1.0, 0.78, 0.56], charShade: 0.88, charGrad: 0.1, bodyGrad: 0.25, sideTint: [0.85, 0.80, 0.95],
    actorShadow: true,
    fog: "#efb489", fogNear: 120, fogFar: 1500, sunDisc: "#ffcf9e",
    sunCol: "#ffab5e", sunI: 5.5, sky: "#d8b0b8", ground: "#8a6a60", hemiI: 0.5,
    bias: -0.0006, normalBias: 0.03, grade: "golden",
  },
  // dawn (kiara_1_dawn): low sun to one side, rose key, lavender shade
  dawn: {
    az: 55, el: 9,
    lit: [1.55, 0.95, 0.72], shade: [0.2, 0.19, 0.36], lift: [0.05, 0.06, 0.16], lambert: 0.35, sideK: 0.82, term: 0.1,
    charTint: [1.0, 0.86, 0.8], charShade: 0.87, charGrad: 0.09, bodyGrad: 0.22, sideTint: [0.86, 0.82, 0.96],
    actorShadow: false,
    fog: "#e7b9a6", fogNear: 120, fogFar: 1600, sunDisc: "#ffd2b0",
    sunCol: "#ffc29a", sunI: 4.2, sky: "#c9b2d6", ground: "#7a6670", hemiI: 0.5,
    bias: -0.0005, normalBias: 0.025, grade: "golden",
  },
  // interiors: one warm overhead lamp as the "sun", cool shade, short dark fog
  interior: {
    az: 35, el: 58,
    lit: [1.5, 1.32, 1.02], shade: [0.26, 0.25, 0.36], lift: [0.06, 0.06, 0.12], lambert: 0.4, sideK: 0.86, term: 0.22,
    charTint: [1.0, 0.92, 0.84], charShade: 0.86, charGrad: 0.08, bodyGrad: 0.22, sideTint: [0.9, 0.88, 0.96],
    actorShadow: true,
    fog: "#3a3442", fogNear: 30, fogFar: 160, sunDisc: "#000000",
    sunCol: "#ffe2bd", sunI: 2.8, sky: "#e8dccb", ground: "#6b5a50", hemiI: 0.5,
    bias: -0.0004, normalBias: 0.02, grade: "day",
  },
};

export type WorldLook = {
  sky: { c: string[]; e: number[] };
  water: { near: string; mid: string; far: string; crest: string; trough: string; glint: string; shade: C3 };
  bounce: C3; sat: number;
  cloud: { lit: string; mid: string; shade: string };
};
const DAY_LOOK: WorldLook = {
  sky: { c: ["#c4daf2", "#a5c6ee", "#6fa3e2", "#4f8cdb", "#3373cc"], e: [0, 3, 8, 16, 40] },
  // open Pacific: deeper, bluer than the river, turquoise only close to the lens
  water: { near: "#1f8fc4", mid: "#166fb3", far: "#2d5f9e", crest: "#9fe2f0", trough: "#0d3f78", glint: "#ffffff", shade: [0.5, 0.56, 0.72] },
  cloud: { lit: "#fbf8f1", mid: "#e1e5f3", shade: "#c3cbe9" },
  bounce: [0, 0, 0], sat: 1.08,
};
export const LOOK: Record<Light, WorldLook> = {
  day: DAY_LOOK,
  high: { ...DAY_LOOK, sky: { c: ["#d4e3f5", "#a9c8ee", "#6c9fe0", "#477fd2", "#2b62bb"], e: [0, 3, 8, 16, 40] } },
  golden: {
    // venice_sunset: peach horizon, blue-violet above (pushed warm through 10 deg)
    sky: { c: ["#ffc98a", "#f7b07c", "#e2968a", "#a9879e", "#6d77a6"], e: [0, 4, 10, 20, 40] },
    water: { near: "#1e3a6e", mid: "#355f96", far: "#d4a48e", crest: "#e3aa8e", trough: "#16294f", glint: "#ffe2b0", shade: [0.42, 0.46, 0.72] },
    cloud: { lit: "#ffd2a8", mid: "#f2a08f", shade: "#a98fc4" },
    bounce: [0.04, 0.02, 0.0], sat: 1.1,
  },
  dawn: {
    // kiara_1_dawn + blouberg_sunrise_2: warm horizon, lavender band at ~10-16 deg, violet-blue zenith
    sky: { c: ["#ffbf94", "#f6aa9c", "#c39ccb", "#8f8ac6", "#5f669f"], e: [0, 4, 10, 20, 45] },
    water: { near: "#2b5f96", mid: "#3f6aa4", far: "#c99aa8", crest: "#f0b8a8", trough: "#1b3566", glint: "#ffe0c8", shade: [0.45, 0.46, 0.72] },
    cloud: { lit: "#ffd9c4", mid: "#e6aab8", shade: "#9c8fc6" },
    bounce: [0.03, 0.01, 0.0], sat: 1.08,
  },
  interior: { ...DAY_LOOK, bounce: [0.03, 0.02, 0.0], sat: 1.05 },
};
