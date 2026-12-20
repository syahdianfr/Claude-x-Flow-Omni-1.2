// The plan in one place: script lines, shots (camera moves and cut modes), the
// crank angle over time, the moments things happen, labels and title cards.
//
// Everything is laid out on a 60 s draft ("design time", line starts in
// DESIGN_LINES). Once a voiceover exists, warp() maps design time onto it:
// each line start and a few named words are pinned to the moment they are
// spoken (vo-timing.js) and the time between pins is stretched evenly. With no
// voiceover yet, design time is the film's time.
import { SCRIPT } from "./script.js";
import { VO } from "./vo-timing.js";
import { toWorld } from "./layout.js";

const DESIGN_END = 60;
export const DURATION = VO ? Math.round((VO.speechEnd + 1.9) * 10) / 10 : DESIGN_END;
const DESIGN_LINES = [0, 2.8, 5.2, 9.0, 11.0, 16.0, 20.9, 25.2, 29.4, 33.6, 39.1, 44.6, 49.9, 54.6];
export const BEATS = SCRIPT.map((text, i) => [VO ? VO.lines[i] : DESIGN_LINES[i], text]);

const norm = (w) => w.toLowerCase().replace(/[^a-z0-9']/g, "");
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
    [13.2, 4, ["valves"]], // intake valves open
    [17.4, 5, ["shut"]],
    [19.4, 5, ["thirteen", "13"]],
    [22.0, 6, ["fires"]], // the spark
    [26.9, 7, ["pushes"]],
    [30.5, 8, ["connecting"]],
    [32.5, 8, ["crankshaft"]],
    [34.5, 9, ["camshafts"]],
    [37.7, 9, ["chain"]],
    [40.7, 10, ["one", "1"]], // firing order, one flash per word
    [41.2, 10, ["two", "2"]],
    [41.7, 10, ["four", "4"]],
    [42.2, 10, ["three", "3"]],
    [47.7, 11, ["hundred", "200"]],
    [50.8, 12, ["clutch"]],
    [51.4, 12, ["gearbox"]],
    [52.5, 12, ["chain"]],
    [53.7, 12, ["wheel"]],
  ];
  const pins = DESIGN_LINES.map((d, i) => [d, i === 0 ? 0 : VO.lines[i]]);
  for (const [d, line, texts] of named) {
    const v = word(line, texts);
    if (v != null) pins.push([d, v]);
  }
  pins.push([DESIGN_END, DURATION]);
  pins.sort((p, q) => p[0] - q[0]);
  // drop any pin that would run time backwards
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
const easeOut = (x) => 1 - (1 - x) ** 3;

// ---------- crank angle (degrees) against design time ----------
// 0 = cylinder 1 at top dead centre, start of intake. Firing order 1-2-4-3.
const W1 = 1944 / 9.45; // ~206 deg/s while the parts are named, landing so that...
const FIRE = (d) => 2520 + 360 * (d - 40.7); // ...cylinder 1 fires on "one" at 40.7, then 2, 4, 3 every half second
const RUN_TABLE = (() => {
  // after the firing shot: speed up for the rpm shot, steady for the power path, stop at the end
  const omega = (d) => {
    if (d < 44.8) return 360;
    if (d < 46.3) return 360 + (1080 * (d - 44.8)) / 1.5;
    if (d < 49.9) return 1440;
    if (d < 54.6) return 720;
    if (d < 56.4) return 720 * (1 - ease((d - 54.6) / 1.8));
    return 0;
  };
  const step = 1 / 1200;
  const out = [FIRE(44.6)];
  let th = out[0];
  for (let d = 44.6; d < DESIGN_END; d += step) {
    th += ((omega(d) + omega(d + step)) / 2) * step;
    out.push(th);
  }
  return { step, out };
})();
export function crankAt(d) {
  const seg = (a, b, th0, th1, f = easeInOut) => th0 + (th1 - th0) * f(ramp(d, [a, b]));
  if (d < 5.6) return -1080;
  if (d < 11.4) return seg(5.6, 8.6, -1080, -720); // displacement: one slow turn
  if (d < 16.3) return seg(11.4, 15.6, -720, -540); // intake
  if (d < 22.2) return seg(16.3, 20.5, -540, -360); // compression
  if (d < 25.6) return seg(22.2, 24.6, -360, -180, easeOut); // power: slammed down
  if (d < 29.4) return seg(25.6, 29.0, -180, 0); // exhaust
  if (d < 39.1) {
    const s = d - 29.4;
    return s < 0.5 ? (W1 * s * s) / 1.0 : W1 * (s - 0.25);
  }
  if (d < 44.6) return FIRE(d);
  const k = (d - 44.6) / RUN_TABLE.step;
  const i = Math.min(RUN_TABLE.out.length - 2, Math.floor(k));
  return RUN_TABLE.out[i] + (RUN_TABLE.out[i + 1] - RUN_TABLE.out[i]) * (k - i);
}
// crank speed in degrees per design second (for motion blur and the counter)
export const crankSpeed = (d) => (crankAt(d + 0.01) - crankAt(d - 0.01)) / 0.02;

// ---------- camera ----------
// A pose given in engine-local terms: look at a local point from a local direction.
const ENGINE_UP = [0.5, 0.866, 0];
function orbit(target, dir, dist, fov, up = [0, 1, 0]) {
  const n = Math.hypot(...dir);
  const t = toWorld(target);
  const c = toWorld(target.map((v, i) => v + (dir[i] / n) * dist));
  return { cam: c, target: t, fov, up };
}
// hook: from the front left, pushing in on the engine, the bike under the title
const HOOK = { cam: [3.16, 1.6, -3.76], target: [0.0, 0.64, 0.0], fov: 30, up: [0, 1, 0] };
const HOOK_IN = { cam: [2.5, 1.34, -2.93], target: [0.04, 0.6, 0.0], fov: 30, up: [0, 1, 0] };
// end: the whole bike
const WIDE = { cam: [4.6, 1.55, -2.95], target: [0.02, 0.74, 0.0], fov: 30, up: [0, 1, 0] };
const SIDE = orbit([0, 0.11, -0.15], [-0.08, 0.03, -1], 1.42, 30, ENGINE_UP);
const SIDE_IN = orbit([0, 0.12, -0.15], [-0.06, 0.02, -1], 1.24, 30, ENGINE_UP);
const SIDE_LOW = orbit([0, 0.1, -0.15], [-0.1, -0.02, -1], 1.26, 30, ENGINE_UP);
const FRONT = orbit([0, 0.09, 0.0], [-1, 0.55, -0.75], 1.45, 32);
const FRONT_IN = orbit([0, 0.09, 0.01], [-1, 0.5, -0.72], 1.32, 32);

// Each shot moves the camera from `a` to `b` over its length (hard cuts between shots).
// mode: how the engine is opened. none | slice | side | front | ghost | unslice
const DESIGN_SHOTS = [
  { t: 0.0, id: "hook", mode: "none", a: HOOK, b: HOOK_IN },
  { t: 2.8, id: "slice", mode: "slice", a: { cam: [1.35, 0.85, -2.3], target: [0.1, 0.52, -0.05], fov: 30 }, b: { cam: [0.3, 0.62, -1.45], target: [0.13, 0.5, -0.12], fov: 28 } },
  { t: 5.2, id: "displacement", mode: "front", a: FRONT, b: FRONT_IN },
  { t: 9.0, id: "strokes", mode: "side", a: orbit([0, 0.11, -0.15], [-0.25, 0.1, -1], 1.6, 30, ENGINE_UP), b: SIDE },
  { t: 11.0, id: "intake", mode: "side", a: SIDE, b: SIDE_IN },
  { t: 16.0, id: "compression", mode: "side", a: SIDE_IN, b: orbit([0, 0.13, -0.15], [-0.04, 0.03, -1], 1.14, 30, ENGINE_UP) },
  { t: 20.9, id: "power", mode: "side", a: orbit([0, 0.13, -0.15], [0.04, 0.02, -1], 1.1, 30, ENGINE_UP), b: SIDE_LOW },
  { t: 25.2, id: "exhaust", mode: "side", a: SIDE_LOW, b: orbit([0.01, 0.11, -0.15], [0.12, 0.04, -1], 1.32, 30, ENGINE_UP) },
  { t: 29.4, id: "rodCrank", mode: "front", a: orbit([0, 0.03, -0.06], [-1, 0.2, -0.55], 0.95, 32), b: orbit([0, 0.04, -0.04], [-1, 0.28, -0.5], 0.85, 32) },
  { t: 33.6, id: "cams", mode: "front", a: orbit([0.0, 0.17, 0.08], [-1, 0.42, 0.62], 1.05, 32), b: orbit([0.0, 0.17, 0.1], [-1, 0.38, 0.55], 0.95, 32) },
  { t: 39.1, id: "firing", mode: "front", a: FRONT, b: orbit([0, 0.1, 0.0], [-1, 0.5, -0.8], 1.36, 32) },
  { t: 44.6, id: "rpm", mode: "front", a: orbit([0, 0.08, 0.0], [-1, 0.35, -0.95], 1.25, 33), b: orbit([0, 0.1, 0.02], [-1, 0.4, -0.85], 1.05, 33) },
  { t: 49.9, id: "powerPath", mode: "ghost", a: { cam: [-2.05, 1.75, -1.25], target: [-0.3, 0.42, -0.05], fov: 32 }, b: { cam: [-1.85, 1.6, -1.12], target: [-0.3, 0.42, -0.05], fov: 32 } },
  { t: 54.6, id: "end", mode: "unslice", a: { cam: [2.2, 1.25, -3.6], target: [-0.02, 0.62, 0.0], fov: 30 }, b: WIDE },
];
export const SHOTS = DESIGN_SHOTS.map((shot) => ({ ...shot, t: warp(shot.t) }));

export function shotAt(t) {
  let i = 0;
  while (i + 1 < SHOTS.length && t >= SHOTS[i + 1].t) i++;
  const s = SHOTS[i];
  const end = i + 1 < SHOTS.length ? SHOTS[i + 1].t : DURATION;
  const k = easeInOut(Math.min(1, Math.max(0, (t - s.t) / (end - s.t))));
  const mix = (p, q) => p.map((v, j) => v + (q[j] - v) * k);
  return {
    index: i,
    id: s.id,
    mode: s.mode,
    progress: Math.min(1, Math.max(0, (t - s.t) / (end - s.t))),
    cam: mix(s.a.cam, s.b.cam),
    target: mix(s.a.target, s.b.target),
    up: mix(s.a.up ?? [0, 1, 0], s.b.up ?? [0, 1, 0]),
    fov: s.a.fov + (s.b.fov - s.a.fov) * k,
  };
}

// ---------- moments, design seconds (start, end) ----------
const DESIGN_EV = {
  scan: [3.0, 4.8], // the X-ray plane sweeps across the bike
  traces: [5.5, 5.9],
  tracesOff: [8.8, 9.0],
  intakeFlow: [12.7, 14.4],
  intakeFlowOff: [15.8, 16.5],
  mist: [13.2, 15.6],
  spray: [12.9, 15.4],
  spark: [22.0, 22.12],
  flame: [22.0, 22.3],
  exhaustFlow: [25.6, 27.4],
  exhaustFlowOff: [28.6, 29.3],
  rpmCount: [44.75, 45.9],
  glowCrank: [50.0, 50.6],
  glowClutch: [50.6, 51.1],
  glowGearbox: [51.1, 51.8],
  glowChain: [52.2, 52.9],
  glowWheel: [53.3, 54.0],
  unslice: [55.2, 57.2],
};
export const EV = Object.fromEntries(Object.entries(DESIGN_EV).map(([k, [a, b]]) => [k, [warp(a), warp(b)]]));
export const DESIGN = DESIGN_EV; // for effects driven in design time

// ---------- labels pinned to parts: [start, end, text, anchor, side, stem], design time ----------
const DESIGN_TAGS = [
  [6.3, 8.95, "250 cc", "cyl1", "right", 90],
  [6.55, 8.95, "250 cc", "cyl2", "right", 250],
  [6.8, 8.95, "250 cc", "cyl3", "right", 90],
  [7.05, 8.95, "250 cc", "cyl4", "right", 250],
  [12.9, 15.95, "Intake valves", "intakeValve1", "left", 140],
  [21.4, 24.0, "Spark plug", "plug1", "right", 160],
  [26.3, 29.35, "Exhaust valves", "exhaustValve1", "right", 140],
  [29.7, 33.55, "Piston", "piston1", "right", 140],
  [30.5, 33.55, "Connecting rod", "rod1", "left", 120],
  [32.3, 33.55, "Crankshaft", "crankshaft", "right", 120],
  [34.4, 39.05, "Camshafts", "camIn", "left", 150],
  [37.6, 39.05, "Cam chain", "camChain", "right", 140],
  [39.5, 44.55, "1", "cyl1", "right", 110],
  [39.5, 44.55, "2", "cyl2", "right", 110],
  [39.5, 44.55, "3", "cyl3", "right", 110],
  [39.5, 44.55, "4", "cyl4", "right", 110],
  [50.7, 54.55, "Clutch", "clutch", "right", 140],
  [51.3, 54.55, "Gearbox", "gearbox", "left", 120],
  [52.4, 54.55, "Chain", "chain", "right", 120],
];
export const TAGS = DESIGN_TAGS.map(([a, b, ...rest]) => [warp(a), warp(b), ...rest]);

// ---------- title cards: [start, end, id, class, html], design time ----------
const DESIGN_CARDS = [
  [6.9, 8.98, "card-cc", "card", "4 × 250 cc = <em>1000 cc</em>"],
  [9.2, 10.98, "card-strokes", "card small", "Intake · Compression · Power · Exhaust"],
  [11.0, 15.98, "stroke-1", "stroke", "<b>1</b><span>Intake</span>"],
  [16.0, 20.88, "stroke-2", "stroke", "<b>2</b><span>Compression</span>"],
  [19.3, 20.88, "card-cr", "card low", "squeezed <em>13 : 1</em>"],
  [20.9, 25.18, "stroke-3", "stroke", "<b>3</b><span>Power</span>"],
  [25.2, 29.38, "stroke-4", "stroke", "<b>4</b><span>Exhaust</span>"],
  [39.4, 44.58, "card-order", "card small", "Firing order <em>1 · 2 · 4 · 3</em>"],
  [44.7, 49.88, "rpm", "rpm", "<b>12,000</b> rpm"],
  [47.6, 49.88, "card-200", "card small low", "<em>200</em> up-and-downs a second"],
];
export const CARDS = DESIGN_CARDS.map(([a, b, ...rest]) => [warp(a), warp(b), ...rest]);
