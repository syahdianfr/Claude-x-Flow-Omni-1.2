// The plan in one place: script lines, shots (camera moves, how the case is
// opened, how far the cams have turned), the moments things happen, labels and
// title cards.
//
// Everything is laid out on a 60 s draft ("design time", line starts in
// DESIGN_LINES). Once a voiceover exists, warp() maps design time onto it:
// each line start and a few named words are pinned to the moment they are
// spoken (vo-timing.js) and the time between pins is stretched evenly. With no
// voiceover yet, design time is the film's time.
import { SCRIPT } from "./script.js";
import { VO } from "./vo-timing.js";

const DESIGN_END = 60;
export const DURATION = VO ? Math.round((VO.speechEnd + 2.4) * 10) / 10 : DESIGN_END;
const DESIGN_LINES = [0, 3.6, 9.4, 14.0, 19.2, 23.6, 28.2, 33.2, 36.6, 39.8, 44.0, 48.0, 51.8, 55.8];
export const BEATS = SCRIPT.map((text, i) => [VO ? VO.lines[i] : DESIGN_LINES[i], text]);

const norm = (w) => w.toLowerCase().replace(/[\u2018\u2019]/g, "'").replace(/[^a-z0-9']/g, "");
function word(line, texts) {
  const list = Array.isArray(texts) ? texts : [texts];
  const w = VO.words.find((x) => x.line === line && list.includes(norm(x.text)));
  if (!w) console.warn(`pin skipped: "${list[0]}" not heard in line ${line + 1}`);
  return w ? w.start : null;
}

// [design time, voice time], strictly increasing in both
function buildPins() {
  if (!VO) return [[0, 0], [DESIGN_END, DESIGN_END]];
  const named = [
    [7.0, 1, ["two", "200", "250"]],
    [10.9, 2, ["winding"]],
    [16.2, 3, ["turns"]],
    [21.0, 4, ["slows"]],
    [26.2, 5, ["bumpy"]],
    [31.0, 6, ["bump"]],
    [34.6, 7, ["left"]],
    [37.8, 8, ["up"]],
    [41.4, 9, ["lifts"]],
    [45.6, 10, ["bumps"]],
    [50.4, 11, ["word"]],
    [53.0, 12, ["draws"]],
    [57.0, 13, ["just"]],
  ];
  const pins = DESIGN_LINES.map((d, i) => [d, i === 0 ? 0 : VO.lines[i]]);
  for (const [d, line, texts] of named) {
    const v = word(line, texts);
    if (v != null) pins.push([d, v]);
  }
  pins.push([DESIGN_END, DURATION]);
  pins.sort((p, q) => p[0] - q[0]);
  return pins.filter((p, i, all) => i === 0 || (p[1] > all[i - 1][1] && p[0] > all[i - 1][0]));
}
const PINS = buildPins();

export function warp(d) {
  for (let i = 1; i < PINS.length; i++) {
    const [d0, v0] = PINS[i - 1];
    const [d1, v1] = PINS[i];
    if (d <= d1) return Math.round((v0 + ((d - d0) / (d1 - d0)) * (v1 - v0)) * 1000) / 1000;
  }
  return DURATION;
}
export function unwarp(t) {
  for (let i = 1; i < PINS.length; i++) {
    const [d0, v0] = PINS[i - 1];
    const [d1, v1] = PINS[i];
    if (t <= v1) return d0 + ((t - v0) / (v1 - v0)) * (d1 - d0);
  }
  return DESIGN_END;
}

export const ramp = (t, [a, b]) => Math.min(1, Math.max(0, (t - a) / (b - a)));
export const ease = (x) => x * x * (3 - 2 * x);
export const easeInOut = (x) => (x < 0.5 ? 4 * x * x * x : 1 - (-2 * x + 2) ** 3 / 2);

// ---------- how far the cams have turned, shot by shot: [design time, degrees] ----------
// The word is written from 0 to 314 degrees; the pen then travels back to its start.
// The first pin of each list is the shot's start, so a hard cut may jump.
const START = -5; // the pen is just coming down: the film's first and last moment
const TURN = {
  hook: [[0, START], [3.6, 150]],
  open: [[3.6, 150], [7.6, 300], [9.4, 330]],
  key: [[9.4, 340], [14.0, 340]],
  gears: [[14.0, 0], [14.6, 0], [15.2, 4], [19.2, 74]],
  fan: [[19.2, 74], [21.0, 116], [23.6, 142]],
  discs: [[23.6, 142], [28.2, 205]],
  wheel: [[28.2, 128], [31.0, 202], [31.9, 224], [33.2, 262]],
  side: [[33.2, 8], [36.6, 318]],
  page: [[36.6, 8], [39.8, 250]],
  third: [[39.8, 0], [41.3, 60]],
  lift: [[41.3, 34], [44.0, 128]],
  all: [[44.0, 128], [48.0, 262]],
  turn: [[48.0, 0], [48.3, 4], [51.0, 318], [51.8, 330]],
  swap: [[51.8, 330], [53.2, 330]],
  ship: [[53.2, 0], [57.0, 318]],
  close: [[57.0, 325], [59.8, 360 + START], [60, 360 + START]],
};
export function turnAt(shot, d) {
  const list = TURN[shot.id];
  if (d <= list[0][0]) return list[0][1];
  for (let i = 1; i < list.length; i++) {
    const [d0, p0] = list[i - 1];
    const [d1, p1] = list[i];
    if (d <= d1) return p0 + ((d - d0) / (d1 - d0)) * (p1 - p0);
  }
  return list[list.length - 1][1];
}

// ---------- moments, design seconds (start, end) ----------
const DESIGN_EV = {
  slice: [7.0, 9.0], // the X-ray plane sweeps the front of the case away
  wind: [10.9, 13.7], // the key turns
  letgo: [14.6, 15.2], // the spring starts to drive
  fan: [21.0, 22.0], // the fan bites the air
  edges: [26.2, 27.6], // light runs round the cams' edges
  bump: [31.0, 32.0],
  first: [33.2, 33.6],
  second: [36.6, 37.0],
  third: [39.8, 40.2],
  off: [41.6, 42.4], // the pen leaves the paper
  every: [44.0, 45.0],
  done: [51.0, 51.3], // the word is finished
  out: [51.9, 52.5], // cams off the shaft, new ones on
  into: [52.5, 53.1],
  drawn: [56.6, 57.0],
  closed: [57.0, 57.4],
  sheet: [58.5, 59.5], // the drawing slides off a clean sheet
};
export const EV = Object.fromEntries(Object.entries(DESIGN_EV).map(([k, [a, b]]) => [k, [warp(a), warp(b)]]));

// ---------- camera ----------
// Each shot moves the camera from `a` to `b` over its length (hard cuts between shots).
// mode: how the case is seen. none (closed) | slice | cut
const HOOK_A = { cam: [-0.3, 0.17, 0.2], target: [-0.066, 0.034, -0.02], fov: 36 };
const HOOK_B = { cam: [-0.235, 0.15, 0.225], target: [-0.054, 0.036, -0.02], fov: 36 };
const DESIGN_SHOTS = [
  { t: 0.0, id: "hook", mode: "none", a: HOOK_A, b: HOOK_B },
  { t: 3.6, id: "open", mode: "slice", a: { cam: [-0.88, 0.46, 1.56], target: [0.015, -0.13, 0], fov: 35 }, b: { cam: [-0.24, 0.2, 1.56], target: [0.018, -0.145, 0.02], fov: 36 } },
  { t: 9.4, id: "key", mode: "cut", a: { cam: [-0.25, -0.05, 0.5], target: [-0.128, -0.158, 0.07], fov: 31 }, b: { cam: [-0.165, -0.115, 0.38], target: [-0.132, -0.168, 0.05], fov: 31 } },
  { t: 14.0, id: "gears", mode: "cut", a: { cam: [-0.24, -0.06, 0.44], target: [-0.1, -0.13, 0.02], fov: 32 }, b: { cam: [0.03, -0.05, 0.46], target: [-0.05, -0.125, 0.02], fov: 32 } },
  { t: 19.2, id: "fan", mode: "cut", a: { cam: [-0.03, -0.02, 0.27], target: [-0.122, -0.062, 0.045], fov: 30 }, b: { cam: [-0.085, -0.034, 0.225], target: [-0.13, -0.058, 0.05], fov: 30 } },
  { t: 23.6, id: "discs", mode: "cut", a: { cam: [0.27, -0.03, 0.32], target: [0.014, -0.146, 0.055], fov: 33 }, b: { cam: [0.15, -0.055, 0.32], target: [0.008, -0.148, 0.055], fov: 33 } },
  { t: 28.2, id: "wheel", mode: "cut", a: { cam: [-0.04, -0.185, 0.31], target: [0.014, -0.198, 0.08], fov: 32 }, b: { cam: [0.075, -0.187, 0.29], target: [0.024, -0.206, 0.08], fov: 32 } },
  { t: 33.2, id: "side", mode: "cut", a: { cam: [-0.05, 0.36, 1.0], target: [0.022, 0.012, 0.03], fov: 34 }, b: { cam: [0.07, 0.34, 0.98], target: [0.024, 0.012, 0.03], fov: 34 } },
  { t: 36.6, id: "page", mode: "cut", a: { cam: [-0.2, 0.42, 0.92], target: [0.016, 0.012, 0.03], fov: 34 }, b: { cam: [-0.12, 0.44, 0.9], target: [0.016, 0.012, 0.03], fov: 34 } },
  { t: 39.8, id: "third", mode: "cut", a: { cam: [0.2, 0.4, 0.93], target: [0.018, 0.012, 0.03], fov: 34 }, b: { cam: [0.24, 0.37, 0.9], target: [0.018, 0.012, 0.03], fov: 34 } },
  { t: 41.3, id: "lift", mode: "cut", a: { cam: [-0.24, 0.075, 0.2], target: [-0.085, 0.002, -0.02], fov: 32 }, b: { cam: [-0.2, 0.042, 0.165], target: [-0.093, 0.002, -0.028], fov: 30 } },
  { t: 44.0, id: "all", mode: "cut", a: { cam: [0.1, 0.3, 0.76], target: [0.0, 0.005, 0.04], fov: 34 }, b: { cam: [-0.17, 0.22, 0.27], target: [-0.05, -0.002, -0.01], fov: 34 } },
  { t: 48.0, id: "turn", mode: "cut", a: { cam: [-0.13, 0.38, 0.3], target: [-0.06, -0.005, -0.012], fov: 32 }, b: { cam: [-0.115, 0.34, 0.19], target: [-0.075, 0, -0.018], fov: 32 } },
  { t: 51.8, id: "swap", mode: "cut", a: { cam: [-0.17, -0.03, 0.46], target: [0.012, -0.125, 0.08], fov: 34 }, b: { cam: [-0.11, -0.05, 0.42], target: [0.01, -0.128, 0.07], fov: 34 } },
  { t: 53.2, id: "ship", mode: "cut", a: { cam: [-0.16, 0.3, 0.22], target: [-0.06, 0, -0.008], fov: 32 }, b: { cam: [-0.11, 0.27, 0.15], target: [-0.066, 0, -0.012], fov: 32 } },
  { t: 57.0, id: "close", mode: "none", a: { cam: [-0.42, 0.24, 0.3], target: [-0.075, 0.0, -0.01], fov: 34 }, b: HOOK_A },
];
export const SHOTS = DESIGN_SHOTS.map((shot) => ({ ...shot, t: warp(shot.t) }));

export function shotAt(t) {
  let i = 0;
  while (i + 1 < SHOTS.length && t >= SHOTS[i + 1].t) i++;
  const s = SHOTS[i];
  const end = i + 1 < SHOTS.length ? SHOTS[i + 1].t : DURATION;
  const p = Math.min(1, Math.max(0, (t - s.t) / (end - s.t)));
  // the last shot slows into the first frame; the first leaves it gently
  const k = s.id === "hook" ? p * p * (2 - p) : s.id === "close" ? 1 - (1 - p) ** 2.4 : easeInOut(p) * 0.6 + p * 0.4;
  const mix = (a, b) => a.map((v, j) => v + (b[j] - v) * k);
  return {
    index: i,
    id: s.id,
    mode: s.mode,
    start: s.t,
    end,
    progress: p,
    cam: mix(s.a.cam, s.b.cam),
    target: mix(s.a.target, s.b.target),
    up: [0, 1, 0],
    fov: s.a.fov + (s.b.fov - s.a.fov) * k,
  };
}
// which cams' words the machine writes, and which single cam is at work
export const programOf = (shot) => (shot.id === "ship" ? "ship" : "hello");
export const soloOf = (shot) => (shot.id === "side" || shot.id === "page" ? shot.id : null);

// ---------- labels pinned to parts: [start, end, text, anchor, side, stem], design time ----------
const DESIGN_TAGS = [
  [9.7, 13.8, "Key", "key", "left", 150],
  [11.6, 13.8, "Spring", "spring", "right", 190],
  [16.4, 19.0, "Gears", "gear", "right", 210],
  [21.2, 23.4, "Fan", "fan", "right", 130],
  [24.2, 26.1, "Metal discs", "discs", "right", 210],
  [28.9, 33.0, "Small wheel", "roller", "left down", 150],
  [31.2, 33.0, "Lever", "lever", "right down", 120],
];
export const TAGS = DESIGN_TAGS.map(([a, b, ...rest]) => [warp(a), warp(b), ...rest]);

// ---------- title cards: [start, end, id, class, html], design time ----------
const DESIGN_CARDS = [
  [4.0, 6.9, "card-name", "card", "<em>Automaton</em>"],
  [7.1, 9.2, "card-year", "card", "Since the <em>1700s</em>"],
  [26.3, 28.0, "card-memory", "card", "The edge = <em>memory</em>"],
  [33.4, 36.5, "card-one", "card one", "Disc 1: <em>left, right</em>"],
  [36.8, 39.7, "card-two", "card two", "Disc 2: <em>up, down</em>"],
  [40.0, 43.9, "card-three", "card three", "Disc 3: <em>pen off</em>"],
  [48.3, 51.7, "card-turn", "card", "1 turn = <em>1 word</em>"],
  [57.2, 59.4, "card-end", "card", "<em>0</em> computers"],
];
export const CARDS = DESIGN_CARDS.map(([a, b, ...rest]) => [warp(a), warp(b), ...rest]);
