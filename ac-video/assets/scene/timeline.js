// The plan in one place: script lines, shots (camera moves, cut modes and
// backdrops), fan and compressor speeds, the moments things happen, labels
// and title cards.
//
// Everything is laid out on a 60 s draft ("design time", line starts in
// DESIGN_LINES). Once a voiceover exists, warp() maps design time onto it:
// each line start and a few named words are pinned to the moment they are
// spoken (vo-timing.js) and the time between pins is stretched evenly. With no
// voiceover yet, design time is the film's time.
import { SCRIPT } from "./script.js";
import { VO } from "./vo-timing.js";
import { ZC } from "./layout.js";

const DESIGN_END = 60;
export const DURATION = VO ? Math.round((VO.speechEnd + 1.9) * 10) / 10 : DESIGN_END;
const DESIGN_LINES = [0, 2.7, 6.0, 9.0, 13.1, 17.5, 21.6, 26.0, 30.4, 36.6, 42.1, 45.4, 49.9, 54.4];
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
    [11.6, 3, ["cold"]], // the coil turns cold
    [15.3, 4, ["soaks"]],
    [19.3, 5, ["moisture"]],
    [28.3, 7, ["hotter"]],
    [32.0, 8, ["blows"]],
    [34.4, 8, ["liquid"]],
    [37.6, 9, ["tiny"]],
    [39.2, 9, ["pressure"]],
    [40.6, 9, ["cold"]],
    [47.4, 11, ["it's", "its"]],
    [51.0, 12, ["up"]],
    [52.6, 12, ["hold"]],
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

// ---------- moments, design seconds (start, end) ----------
const DESIGN_EV = {
  heatTrip: [3.1, 5.8], // heat rides the pipe from the room to the outdoor unit
  hotOut: [3.8, 4.6],
  slice: [6.2, 8.0], // the X-ray plane sweeps through the house
  loopOn: [7.3, 8.9], // the refrigerant loop lights up
  airIn: [9.15, 10.1],
  coilCold: [11.6, 12.4],
  bubbles: [13.7, 14.6],
  heatIn: [15.2, 16.0],
  coolOut: [17.6, 18.3],
  drips: [19.3, 20.0],
  suction: [21.7, 22.6],
  squeeze: [26.4, 27.0],
  hotter: [28.3, 29.0],
  condHeat: [32.0, 32.8],
  liquid: [34.4, 35.6],
  valve: [37.6, 38.4],
  drop: [39.2, 39.6],
  cold: [40.6, 41.3],
  backUp: [42.2, 44.8],
  hotAir: [45.6, 46.4],
  inverter: [51.0, 53.3], // compressor slows as the room reaches its temperature
  unslice: [55.0, 57.0],
};
export const EV = Object.fromEntries(Object.entries(DESIGN_EV).map(([k, [a, b]]) => [k, [warp(a), warp(b)]]));
export const DESIGN = DESIGN_EV;

// ---------- speeds (revolutions per design second) and their running angles ----------
// The fans and the pump turn far slower than the real thing (a cross-flow fan
// spins ~1000 rpm, the compressor 30-90 times a second) so that blades and the
// roller can be followed by eye.
const hzK = (d) => ease(ramp(d, DESIGN_EV.inverter)); // 0 -> 1 as the inverter slows the compressor
export const hzAt = (d) => Math.round(90 - 55 * hzK(d)); // the counter: 90 Hz -> 35 Hz
const SPEED = {
  iduFan: () => 0.32,
  oduFan: (d) => (d < 49.9 ? 0.95 : d < 54.4 ? 0.95 - 0.5 * hzK(d) : 0.7),
  pump: (d) => (d < 26.0 ? 0.7 : d < 30.4 ? 0.5 : d < 49.9 ? 0.7 : d < 54.4 ? 1.05 - 0.7 * hzK(d) : 0.6),
  flow: (d) => (d < 49.9 ? 1 : d < 54.4 ? 1.1 - 0.6 * hzK(d) : 0.8), // refrigerant dashes
};
function integrate(speed) {
  const step = 1 / 240;
  const out = [0];
  let a = 0;
  for (let d = 0; d < DESIGN_END + 1; d += step) {
    a += ((speed(d) + speed(d + step)) / 2) * step;
    out.push(a);
  }
  return (d) => {
    const k = Math.min(out.length - 2, Math.max(0, d / step));
    const i = Math.floor(k);
    return out[i] + (out[i + 1] - out[i]) * (k - i);
  };
}
const TURNS = Object.fromEntries(Object.entries(SPEED).map(([k, f]) => [k, integrate(f)]));
export const turns = (name, d) => TURNS[name](d); // revolutions since the start

// ---------- camera ----------
// Each shot moves the camera from `a` to `b` over its length (hard cuts between shots).
// mode: how the house is opened. none | slice | xray | plan | cond | eev | unslice
// bg: the backdrop (room = a living room, yard = a sunny courtyard), turned by bgTurn
const WIDE = { cam: [0.0, 1.4, 4.05], target: [0.1, 1.28, 0], fov: 34 };
const DESIGN_SHOTS = [
  { t: 0.0, id: "hook", mode: "none", bg: "room", bgTurn: -1.66, a: { cam: [-1.05, 1.62, -1.55], target: [-0.2, 2.1, 0.1], fov: 38 }, b: { cam: [-0.9, 1.68, -1.36], target: [-0.2, 2.12, 0.1], fov: 38 } },
  { t: 2.7, id: "outside", mode: "none", bg: "yard", bgTurn: 0.0, a: { cam: [-0.4, 1.55, 4.6], target: [0.1, 1.22, 0], fov: 34 }, b: { cam: [0.0, 1.42, 4.5], target: [0.1, 1.22, 0], fov: 34 } },
  { t: 6.0, id: "xray", mode: "slice", bg: "yard", bgTurn: 0.0, a: { cam: [0.0, 1.42, 4.5], target: [0.1, 1.22, 0], fov: 34 }, b: WIDE },
  { t: 9.0, id: "intake", mode: "xray", bg: "room", bgTurn: 0.0, a: { cam: [-0.42, 2.26, 1.18], target: [-0.19, 2.17, ZC], fov: 30 }, b: { cam: [-0.34, 2.22, 1.02], target: [-0.19, 2.17, ZC], fov: 30 } },
  { t: 13.1, id: "boil", mode: "xray", bg: "room", bgTurn: 0.0, a: { cam: [-0.33, 2.3, 0.72], target: [-0.26, 2.272, ZC], fov: 30 }, b: { cam: [-0.3, 2.29, 0.6], target: [-0.26, 2.272, ZC], fov: 30 } },
  { t: 17.5, id: "cool", mode: "xray", bg: "room", bgTurn: 0.0, a: { cam: [-0.42, 2.0, 1.0], target: [-0.245, 2.1, ZC], fov: 30 }, b: { cam: [-0.36, 2.02, 0.86], target: [-0.245, 2.1, ZC], fov: 30 } },
  { t: 21.6, id: "suction", mode: "xray", bg: "yard", bgTurn: 0.0, a: { cam: [0.62, 2.24, 0.9], target: [0.0, 2.08, 0.25], fov: 32 }, b: { cam: [1.0, 0.82, 1.0], target: [0.3, 0.42, 0.2], fov: 34 } },
  { t: 26.0, id: "compressor", mode: "plan", bg: "yard", bgTurn: 0.0, a: { cam: [0.57, 0.62, 0.4], target: [0.475, 0.135, 0.3], fov: 30 }, b: { cam: [0.545, 0.52, 0.375], target: [0.475, 0.135, 0.3], fov: 30 } },
  { t: 30.4, id: "condenser", mode: "cond", bg: "yard", bgTurn: 0.0, a: { cam: [0.4, 0.46, -1.35], target: [0.46, 0.36, -0.12], fov: 32 }, b: { cam: [0.43, 0.42, -1.15], target: [0.46, 0.36, -0.12], fov: 32 } },
  { t: 36.6, id: "valve", mode: "eev", bg: "yard", bgTurn: 0.0, a: { cam: [0.37, 0.475, 0.49], target: [0.35, 0.452, 0.25], fov: 30 }, b: { cam: [0.358, 0.462, 0.42], target: [0.35, 0.452, 0.25], fov: 30 } },
  { t: 42.1, id: "back", mode: "xray", bg: "yard", bgTurn: 3.14, a: { cam: [1.4, 0.9, 1.75], target: [0.12, 0.95, 0.18], fov: 36 }, b: { cam: [1.15, 2.0, 1.5], target: [-0.08, 1.95, 0.2], fov: 36 } },
  { t: 45.4, id: "hotair", mode: "none", bg: "yard", bgTurn: 0.0, a: { cam: [1.75, 0.95, 1.55], target: [0.48, 0.42, -0.12], fov: 34 }, b: { cam: [1.55, 0.85, 1.3], target: [0.48, 0.42, -0.12], fov: 34 } },
  { t: 49.9, id: "inverter", mode: "xray", bg: "yard", bgTurn: 0.0, a: { cam: [0.55, 0.42, 1.0], target: [0.46, 0.38, 0.2], fov: 32 }, b: { cam: [0.52, 0.41, 0.85], target: [0.46, 0.38, 0.2], fov: 32 } },
  { t: 54.4, id: "end", mode: "unslice", bg: "yard", bgTurn: 0.0, a: { cam: [0.0, 1.4, 4.05], target: [0.1, 1.28, 0], fov: 34 }, b: { cam: [-0.12, 1.55, 5.2], target: [0.1, 1.3, 0], fov: 34 } },
];
export const SHOTS = DESIGN_SHOTS.map((shot) => ({ ...shot, t: warp(shot.t) }));

export function shotAt(t) {
  let i = 0;
  while (i + 1 < SHOTS.length && t >= SHOTS[i + 1].t) i++;
  const s = SHOTS[i];
  const end = i + 1 < SHOTS.length ? SHOTS[i + 1].t : DURATION;
  const p = Math.min(1, Math.max(0, (t - s.t) / (end - s.t)));
  const k = easeInOut(p);
  const mix = (a, b) => a.map((v, j) => v + (b[j] - v) * k);
  return {
    index: i,
    id: s.id,
    mode: s.mode,
    bg: s.bg,
    bgTurn: s.bgTurn,
    start: s.t,
    progress: p,
    cam: mix(s.a.cam, s.b.cam),
    target: mix(s.a.target, s.b.target),
    up: mix(s.a.up ?? [0, 1, 0], s.b.up ?? [0, 1, 0]),
    fov: s.a.fov + (s.b.fov - s.a.fov) * k,
  };
}

// ---------- labels pinned to parts: [start, end, text, anchor, side, stem], design time ----------
const DESIGN_TAGS = [
  [9.6, 12.95, "Fan", "iduFan", "left", 140],
  [11.5, 12.95, "Cold coil", "iduCoil", "right", 170],
  [13.6, 17.4, "Refrigerant", "refrigerant", "right", 150],
  [19.4, 21.5, "Drain pan", "drainPan", "right", 140],
  [24.4, 25.9, "Thick pipe", "pipeSuction", "right", 140],
  [26.4, 30.3, "Compressor", "compressor", "left", 150],
  [30.8, 36.5, "Condenser coil", "condenser", "left", 140],
  [32.1, 36.5, "Fan", "oduFan", "right", 140],
  [37.0, 42.0, "Expansion valve", "eevBody", "left", 170],
  [42.5, 44.2, "Thin pipe", "pipeLiquid", "left", 140],
  [50.4, 54.3, "Inverter board", "pcb", "right down", 150],
];
export const TAGS = DESIGN_TAGS.map(([a, b, ...rest]) => [warp(a), warp(b), ...rest]);

// ---------- title cards: [start, end, id, class, html], design time ----------
const DESIGN_CARDS = [
  [14.6, 17.42, "card-5", "card", "Boils at <em>5 °C</em>"],
  [18.4, 21.52, "card-13", "card", "Air out <em>13 °C</em>"],
  [28.3, 30.32, "card-80", "card hot", "Hot gas <em>80 °C</em>"],
  [28.9, 30.32, "card-35", "card small low", "outside air 35 °C"],
  [34.6, 36.52, "card-45", "card hot", "Liquid again <em>45 °C</em>"],
  [39.4, 42.02, "card-drop", "card", "Pressure drops: <em>5 °C</em>"],
  [47.4, 49.82, "card-heat", "card hot", "That's <em>your room's heat</em>"],
  [50.3, 54.32, "hz", "hz", "<b>90</b> Hz"],
  [51.6, 54.32, "card-room", "card small low", "Room <em>27 → 24 °C</em>"],
];
export const CARDS = DESIGN_CARDS.map(([a, b, ...rest]) => [warp(a), warp(b), ...rest]);
