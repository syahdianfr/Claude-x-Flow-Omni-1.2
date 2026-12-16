// Light presets (cartoon-3d-short look values) for a tropical coast: day, golden, dawn, night (lamp-lit wayang) and
// the relief map. The sun is CAMERA-RELATIVE and frozen per shot (world.ts): az = degrees from the shot camera's
// forward axis toward screen right, el = elevation. Sky stops were sampled from Poly Haven CC0 HDRIs (quarry_01,
// venice_sunset, kiara_1_dawn, spruit_sunrise, moonless_golf; assets/hdri) and pushed toward the storybook palette.
import type { Light } from "./story";
type C3 = [number, number, number];
export type LightPreset = {
  az: number; el: number;
  lit: C3; shade: C3; lift: C3; lambert: number; sideK: number; term: number;
  charTint: C3; charShade: number; charGrad: number; bodyGrad: number; sideTint: C3;
  actorShadow: boolean;
  fog: string; fogNear: number; fogFar: number;
  sunCol: string; sunI: number; sky: string; ground: string; hemiI: number;
  bias: number; normalBias: number;
  grade: "day" | "golden";
};
const DAY: LightPreset = {
  az: 75, el: 50,
  lit: [1.58, 1.5, 1.33], shade: [0.35, 0.335, 0.35], lift: [0.05, 0.05, 0.06], lambert: 0.35, sideK: 0.84, term: 0.2,
  charTint: [1.0, 0.95, 0.92], charShade: 0.86, charGrad: 0.07, bodyGrad: 0.2, sideTint: [0.92, 0.9, 0.96],
  actorShadow: true,
  fog: "#bcd6ee", fogNear: 60, fogFar: 900,
  sunCol: "#fff3e0", sunI: 2.8, sky: "#dcecff", ground: "#b49a78", hemiI: 0.55,
  bias: -0.0004, normalBias: 0.03, grade: "day",
};
export const LIGHTS = {
  day: DAY,
  // interiors: one warm window / lantern key, cool shade, short dark fog
  interior: {
    az: 35, el: 50,
    lit: [1.5, 1.3, 1.0], shade: [0.3, 0.27, 0.36], lift: [0.06, 0.06, 0.12], lambert: 0.4, sideK: 0.86, term: 0.22,
    charTint: [1.0, 0.92, 0.84], charShade: 0.86, charGrad: 0.08, bodyGrad: 0.22, sideTint: [0.9, 0.88, 0.96],
    actorShadow: false,
    fog: "#3a3442", fogNear: 40, fogFar: 200,
    sunCol: "#ffe2bd", sunI: 2.6, sky: "#e8dccb", ground: "#6b5a50", hemiI: 0.5,
    bias: -0.0004, normalBias: 0.02, grade: "day",
  },
  map: { ...DAY, el: 62, fog: "#cfe2f2", fogNear: 400, fogFar: 3000, lift: [0.07, 0.08, 0.12], actorShadow: false },
  golden: {
    az: 20, el: 9,
    lit: [1.5, 0.84, 0.5], shade: [0.31, 0.26, 0.26], lift: [0.05, 0.04, 0.05], lambert: 0.35, sideK: 0.82, term: 0.08,
    charTint: [1.0, 0.8, 0.6], charShade: 0.88, charGrad: 0.1, bodyGrad: 0.25, sideTint: [0.85, 0.8, 0.95],
    actorShadow: true,
    fog: "#f0b98e", fogNear: 50, fogFar: 800,
    sunCol: "#ffb066", sunI: 5.2, sky: "#d8c8b8", ground: "#7a6a5a", hemiI: 0.5,
    bias: -0.0006, normalBias: 0.03, grade: "golden",
  },
  // dawn over the rice terraces (kiara_1_dawn + spruit_sunrise): low sun to one side, rose key, lavender shade
  dawn: {
    az: 55, el: 10,
    lit: [1.55, 1.04, 0.84], shade: [0.31, 0.28, 0.29], lift: [0.05, 0.045, 0.055], lambert: 0.35, sideK: 0.82, term: 0.1,
    charTint: [1.0, 0.87, 0.8], charShade: 0.87, charGrad: 0.09, bodyGrad: 0.22, sideTint: [0.86, 0.82, 0.96],
    actorShadow: true,
    fog: "#e9bfae", fogNear: 150, fogFar: 4200,
    sunCol: "#ffc29a", sunI: 4.2, sky: "#c9b2d6", ground: "#7a6670", hemiI: 0.5,
    bias: -0.0005, normalBias: 0.025, grade: "golden",
  },
  // night (moonless_golf): deep blue moonlight shade, the warm blencong / torch light as the key from one side
  night: {
    az: -35, el: 22,
    lit: [1.5, 1.0, 0.62], shade: [0.2, 0.19, 0.34], lift: [0.05, 0.05, 0.14], lambert: 0.4, sideK: 0.8, term: 0.12,
    charTint: [1.0, 0.86, 0.7], charShade: 0.86, charGrad: 0.12, bodyGrad: 0.28, sideTint: [0.78, 0.8, 0.98],
    actorShadow: false,
    fog: "#1d2a52", fogNear: 25, fogFar: 260,
    sunCol: "#ffb36b", sunI: 3.0, sky: "#2c3a6e", ground: "#2a2230", hemiI: 0.4,
    bias: -0.0005, normalBias: 0.02, grade: "golden",
  },
} as Record<Light, LightPreset>;

// overcast London (soft high sun, cool lift, short grey fog) and a bright snowy Ottawa day (blue shade on white snow)
LIGHTS.grey = {
  ...DAY, az: 40, el: 58, lit: [1.32, 1.3, 1.3], shade: [0.38, 0.38, 0.41], lift: [0.06, 0.06, 0.07], sunI: 1.9, hemiI: 0.75,
  fog: "#c6ccd6", fogNear: 40, fogFar: 520, sky: "#e4e8f0", ground: "#8e8a86", charTint: [0.98, 0.97, 0.98],
};
LIGHTS.snow = {
  ...DAY, az: 60, el: 30, lit: [1.5, 1.47, 1.42], shade: [0.36, 0.39, 0.5], lift: [0.06, 0.07, 0.12], sunI: 2.5, hemiI: 0.7,
  fog: "#dfe8f4", fogNear: 60, fogFar: 700, sky: "#eef4ff", ground: "#cdd6e6",
};

// the Moon: one hard white sun, black sky, near-neutral deep shade (lifted just enough that the cartoon reads)
LIGHTS.moon = {
  ...DAY, az: 130, el: 14, lit: [1.62, 1.6, 1.56], shade: [0.17, 0.17, 0.2], lift: [0.025, 0.025, 0.035], lambert: 0.4, sideK: 0.8, term: 0.12,
  charTint: [1.0, 0.99, 0.98], charShade: 0.8, charGrad: 0.1, bodyGrad: 0.24, sideTint: [0.9, 0.9, 0.95],
  fog: "#06070c", fogNear: 400, fogFar: 2600, sunCol: "#ffffff", sunI: 3.4, sky: "#a4a8b4", ground: "#5c5c62", hemiI: 0.35,
};

// orbit: one hard white sun, black sky, a little blue earthshine lifting the shade (the Earth fills the lower frame)
LIGHTS.space = {
  ...LIGHTS.moon, az: 70, el: 25, lit: [1.62, 1.6, 1.56], shade: [0.2, 0.22, 0.3], lift: [0.03, 0.04, 0.08],
  charTint: [1.0, 0.99, 0.98], fog: "#06070c", fogNear: 6000, fogFar: 9000, sky: "#a8c4f0", ground: "#3a5a8a", hemiI: 0.55, actorShadow: false,
};

// a thunderstorm over a field (1752): no direct sun, a flat cool key, dark slate sky, short grey fog
LIGHTS.storm = {
  ...DAY, az: 40, el: 55, lit: [1.12, 1.14, 1.2], shade: [0.36, 0.38, 0.44], lift: [0.05, 0.06, 0.08], sunI: 1.5, hemiI: 0.9,
  fog: "#6a7282", fogNear: 40, fogFar: 600, sky: "#8a92a2", ground: "#4a4e46", charTint: [0.9, 0.92, 0.98], actorShadow: false,
};

export type WorldLook = {
  sky: { c: string[]; e: number[] };
  water: { near: string; mid: string; far: string; crest: string; trough: string; glint: string; shade: C3 };
  bounce: C3; sat: number;
  cloud: { lit: string; mid: string; shade: string };
};
const DAY_LOOK: WorldLook = {
  sky: { c: ["#c8def2", "#a8c9ee", "#72a6e3", "#5590dc", "#3a78cf"], e: [0, 3, 8, 16, 40] },
  // the Aegean below the headland: deep clear blue, paler toward the horizon
  water: { near: "#2a8cc0", mid: "#2370aa", far: "#6aa2cc", crest: "#d8eef6", trough: "#164a7a", glint: "#ffffff", shade: [0.5, 0.6, 0.76] },
  cloud: { lit: "#fbf8f1", mid: "#e1e5f3", shade: "#c3cbe9" },
  bounce: [0, 0, 0], sat: 1.08,
};
export const LOOK: Record<Light, WorldLook> = {
  day: DAY_LOOK,
  interior: { ...DAY_LOOK, bounce: [0.03, 0.02, 0.0], sat: 1.05 },
  map: { ...DAY_LOOK, sky: { c: ["#d8e8f6", "#b9d4f0", "#8ab6e6", "#6a9fde", "#4f88d4"], e: [0, 3, 8, 16, 40] }, sat: 1.05 },
  golden: {
    sky: { c: ["#ffc98a", "#f7b07c", "#e2968a", "#a9879e", "#6d77a6"], e: [0, 4, 10, 20, 40] },
    water: { near: "#22436f", mid: "#3a6396", far: "#d8a68c", crest: "#e8b08e", trough: "#16294f", glint: "#ffe2b0", shade: [0.42, 0.46, 0.72] },
    cloud: { lit: "#ffd2a8", mid: "#f2a08f", shade: "#a98fc4" },
    bounce: [0.04, 0.02, 0.0], sat: 1.1,
  },
  dawn: {
    sky: { c: ["#ffc19a", "#f6ad9e", "#c69fcb", "#918cc6", "#60679f"], e: [0, 4, 10, 20, 45] },
    water: { near: "#2b5f96", mid: "#3f6aa4", far: "#c99aa8", crest: "#f0b8a8", trough: "#1b3566", glint: "#ffe0c8", shade: [0.45, 0.46, 0.72] },
    cloud: { lit: "#ffd9c4", mid: "#e6aab8", shade: "#9c8fc6" },
    bounce: [0.03, 0.01, 0.0], sat: 1.08,
  },
  grey: { ...DAY_LOOK, sky: { c: ["#d9dde4", "#cdd3dd", "#bcc4d2", "#aab4c6", "#96a2b8"], e: [0, 4, 10, 20, 40] },
    cloud: { lit: "#eef0f4", mid: "#d6dae2", shade: "#b8bfcc" }, sat: 0.98 },
  snow: { ...DAY_LOOK, sky: { c: ["#e6eef8", "#cfe0f4", "#a9c8ee", "#86b0e6", "#6496da"], e: [0, 3, 8, 16, 40] },
    cloud: { lit: "#ffffff", mid: "#e8ecf6", shade: "#cbd3ea" }, sat: 1.04 },
  moon: { ...DAY_LOOK, sky: { c: ["#0d0e14", "#0a0b11", "#07080d", "#05060a", "#040509"], e: [0, 2, 8, 20, 50] }, bounce: [0, 0, 0], sat: 1.02 },
  space: { ...DAY_LOOK, sky: { c: ["#05060b", "#05060b", "#04050a", "#040509", "#030408"], e: [0, 2, 8, 20, 50] }, bounce: [0, 0.01, 0.03], sat: 1.04 },
  storm: { ...DAY_LOOK, sky: { c: ["#8a929e", "#767f8e", "#626c7c", "#505a6a", "#3e4656"], e: [0, 4, 10, 20, 40] },
    cloud: { lit: "#a2a9b6", mid: "#767e8e", shade: "#4e5666" }, sat: 0.92 },
  night: {
    sky: { c: ["#34437a", "#2a3870", "#1f2b5e", "#18234f", "#111a3e"], e: [0, 4, 10, 22, 50] },
    water: { near: "#13254e", mid: "#162c58", far: "#24356a", crest: "#4e6aa8", trough: "#0b1636", glint: "#d8c89a", shade: [0.5, 0.55, 0.8] },
    cloud: { lit: "#56648f", mid: "#3e4a78", shade: "#2a3460" },
    bounce: [0.03, 0.015, 0.0], sat: 1.06,
  },
};
