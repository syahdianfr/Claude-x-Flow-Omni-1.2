// The plan in one place: script lines, shots (camera moves and cut modes), the
// slow-motion rate of the firing cycle in each shot, the moments things
// happen, labels and title cards.
//
// Everything is laid out on a 60 s draft ("design time", line starts in
// DESIGN_LINES). Once a voiceover exists, warp() maps design time onto it:
// each line start and a few named words are pinned to the moment they are
// spoken (vo-timing.js) and the time between pins is stretched evenly. With no
// voiceover yet, design time is the film's time.
import { SCRIPT } from "./script.js";
import { VO } from "./vo-timing.js";
import { P_PORT, P_EXIT, P_EJECT, P_STRIP, P_UNLOCKED, P_LOCKED, P_LOCKING, pOfBack, pOfHome, pOfBullet } from "./mech.js";
import { FREE } from "./layout.js";

const DESIGN_END = 60;
export const DURATION = VO ? Math.round((VO.speechEnd + 2.6) * 10) / 10 : DESIGN_END;
const DESIGN_LINES = [0, 3.2, 8.2, 13.2, 17.5, 21.4, 26.0, 30.3, 36.0, 40.6, 45.1, 49.4, 52.9];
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
    [6.4, 1, ["slow"]],
    [10.6, 2, ["bullet"]],
    [11.3, 2, ["powder"]],
    [12.3, 2, ["primer"]],
    [14.9, 3, ["hammer"]],
    [18.4, 4, ["hits"]],
    [20.2, 4, ["lights"]],
    [22.8, 5, ["hot"]],
    [24.6, 5, ["shoves"]],
    [28.2, 6, ["spin"]],
    [32.2, 7, ["escapes"]],
    [34.6, 7, ["pushes"]],
    [38.4, 8, ["twists"]],
    [39.8, 8, ["unlocks"]],
    [43.2, 9, ["kicks"]],
    [46.1, 10, ["throws"]],
    [47.6, 10, ["next"]],
    [51.3, 11, ["seventy", "70"]],
    [55.9, 12, ["ten", "10"]],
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

// ---------- the firing cycle, shot by shot: [design time, phase p] ----------
// The first pin of each list is the shot's start, so a hard cut may jump in p.
const PHASE = {
  hook: [[0, 3.5], [0.3, P_EXIT], [1.0, 4.9], [1.5, P_EJECT], [3.2, 9.0]],
  slice: [[3.2, 0]],
  cartridge: [[8.2, 0]],
  trigger: [[13.2, 0], [13.5, 0.05], [14.5, 0.8], [14.9, 0.9], [16.9, 1.93], [17.2, 2.0], [17.5, 2.05]],
  primer: [[17.5, 1.72], [18.4, 2.0], [18.75, 2.15], [19.6, 2.26], [20.2, 2.32], [21.4, 2.6]],
  burn: [[21.4, 2.42], [22.8, 2.75], [24.6, 2.98], [26.0, 3.34]],
  rifling: [[26.0, 3.1], [30.3, 3.74]],
  port: [[30.3, 3.62], [32.0, P_PORT], [33.2, P_PORT + 0.14], [34.6, 4.1], [36.0, pOfBack(0.022)]],
  unlock: [[36.0, 4.05], [36.6, 4.1], [38.4, pOfBack(FREE)], [39.8, P_UNLOCKED], [40.6, pOfBack(0.03)]],
  eject: [[40.6, pOfBack(0.018)], [43.2, P_EJECT], [45.1, 6.78]],
  feed: [[45.1, 6.5], [46.1, 6.82], [47.6, P_STRIP], [48.6, P_LOCKING], [49.1, P_LOCKED], [49.4, 9.35]],
  flight: [[49.4, 10]],
  burst: [[52.9, 10]],
};
export function phaseAt(shot, d) {
  const list = PHASE[shot.id];
  if (d <= list[0][0]) return list[0][1];
  for (let i = 1; i < list.length; i++) {
    const [d0, p0] = list[i - 1];
    const [d1, p1] = list[i];
    if (d <= d1) return p0 + ((d - d0) / (d1 - d0)) * (p1 - p0);
  }
  return list[list.length - 1][1];
}

// real seconds the thrown case has been in the air in the ejection shot (slowed about 60 times)
export const ejectFlight = (d) => (d < 43.2 ? -1 : (d - 43.2) * 0.016);

// ---------- the burst, in real time: ten rounds a second ----------
export const BURST = { start: warp(55.9), shots: 18, period: 0.1 };
BURST.end = BURST.start + BURST.shots * BURST.period;
// real seconds since each round of the burst was fired (its bullet left the muzzle)
export const shotTimes = Array.from({ length: BURST.shots }, (_, k) => BURST.start + k * BURST.period);

// ---------- moments, design seconds (start, end) ----------
const DESIGN_EV = {
  bang: [0.3, 0.9], // the hook's shot
  slice: [6.0, 7.7], // the X-ray plane sweeps through the rifle
  bullet: [10.6, 11.2],
  powder: [11.3, 11.9],
  primer: [12.3, 12.9],
  pull: [13.5, 14.5],
  release: [14.9, 15.1],
  swing: [14.9, 17.2],
  hit: [18.4, 18.75], // hammer on the pin, pin on the primer
  spark: [18.75, 19.6],
  light: [20.2, 21.4],
  hotgas: [22.8, 24.0],
  shove: [24.6, 26.0],
  spin: [28.2, 29.0],
  escape: [32.0, 33.2],
  push: [34.6, 36.0],
  drive: [36.6, 38.4],
  twist: [38.4, 39.8],
  extract: [40.8, 43.2],
  kick: [43.2, 43.5],
  spring: [46.1, 47.6],
  strip: [47.6, 48.6],
  lock: [48.6, 49.1],
  fly: [49.4, 52.9],
  seventy: [51.3, 51.6],
  unslice: [53.1, 54.4],
};
export const EV = Object.fromEntries(Object.entries(DESIGN_EV).map(([k, [a, b]]) => [k, [warp(a), warp(b)]]));
void pOfHome;
void pOfBullet;

// ---------- camera ----------
// Each shot moves the camera from `a` to `b` over its length (hard cuts between shots).
// mode: how the rifle is opened. none | slice | cut | unslice
const DESIGN_SHOTS = [
  { t: 0.0, id: "hook", mode: "none", a: { cam: [1.44, 0.0, 0.66], target: [0.215, -0.045, 0], fov: 30 }, b: { cam: [1.28, 0.05, 0.82], target: [0.17, -0.035, 0.02], fov: 30 } },
  { t: 3.2, id: "slice", mode: "slice", a: { cam: [1.42, 0.3, 1.26], target: [-0.005, -0.05, 0], fov: 34 }, b: { cam: [0.74, 0.26, 1.3], target: [-0.01, -0.045, 0], fov: 32 } },
  { t: 8.2, id: "cartridge", mode: "cut", a: { cam: [0.07, 0.07, 0.24], target: [0.018, -0.002, 0], fov: 30 }, b: { cam: [0.041, 0.04, 0.19], target: [0.022, 0, 0], fov: 30 } },
  { t: 13.2, id: "trigger", mode: "cut", a: { cam: [-0.02, 0.005, 0.34], target: [-0.085, -0.053, 0], fov: 32 }, b: { cam: [-0.05, -0.005, 0.27], target: [-0.08, -0.045, 0], fov: 32 } },
  { t: 17.5, id: "primer", mode: "cut", a: { cam: [-0.008, 0.03, 0.17], target: [-0.016, 0, 0], fov: 30 }, b: { cam: [0.02, 0.025, 0.12], target: [0.006, 0, 0], fov: 30 } },
  { t: 21.4, id: "burn", mode: "cut", a: { cam: [0.0, 0.045, 0.2], target: [0.028, 0, 0], fov: 30 }, b: { cam: [0.095, 0.04, 0.2], target: [0.076, 0, 0], fov: 30 } },
  { t: 26.0, id: "rifling", mode: "cut", track: "bullet", a: { cam: [0.1, 0.05, 0.155], target: [0.026, 0, 0], fov: 30 }, b: { cam: [0.075, 0.036, 0.13], target: [0.026, 0, 0], fov: 30 } },
  { t: 30.3, id: "port", mode: "cut", a: { cam: [0.27, 0.055, 0.24], target: [0.225, 0.007, 0], fov: 30 }, b: { cam: [0.206, 0.045, 0.22], target: [0.221, 0.009, 0], fov: 30 } },
  { t: 36.0, id: "unlock", mode: "cut", a: { cam: [0.13, 0.125, 0.27], target: [0.03, 0.005, 0], fov: 32 }, b: { cam: [0.06, 0.085, 0.17], target: [-0.022, -0.002, 0], fov: 32 } },
  { t: 40.6, id: "eject", mode: "cut", a: { cam: [0.09, 0.09, 0.3], target: [-0.03, 0.004, 0], fov: 32 }, b: { cam: [0.12, 0.1, 0.36], target: [-0.03, 0.02, 0.02], fov: 34 } },
  { t: 45.1, id: "feed", mode: "cut", a: { cam: [-0.18, 0.07, 0.36], target: [-0.155, -0.006, 0], fov: 32 }, b: { cam: [0.006, 0.05, 0.27], target: [-0.014, -0.01, 0], fov: 32 } },
  { t: 49.4, id: "flight", mode: "none", a: { cam: [0.075, 0.03, 0.1], target: [0.0, 0, 0], fov: 32 }, b: { cam: [0.1, 0.02, 0.06], target: [-0.012, 0, 0], fov: 34 } },
  { t: 52.9, id: "burst", mode: "unslice", a: { cam: [0.78, 0.26, 1.34], target: [0.0, -0.05, 0], fov: 34 }, b: { cam: [1.44, 0.0, 0.66], target: [0.215, -0.045, 0], fov: 30 } },
];
export const SHOTS = DESIGN_SHOTS.map((shot) => ({ ...shot, t: warp(shot.t) }));

export function shotAt(t) {
  let i = 0;
  while (i + 1 < SHOTS.length && t >= SHOTS[i + 1].t) i++;
  const s = SHOTS[i];
  let end = i + 1 < SHOTS.length ? SHOTS[i + 1].t : DURATION;
  if (s.id === "burst") end = BURST.end; // settle before the last frames
  const p = Math.min(1, Math.max(0, (t - s.t) / (end - s.t)));
  const k = easeInOut(p);
  const mix = (a, b) => a.map((v, j) => v + (b[j] - v) * k);
  return {
    index: i,
    id: s.id,
    mode: s.mode,
    track: s.track,
    start: s.t,
    progress: p,
    cam: mix(s.a.cam, s.b.cam),
    target: mix(s.a.target, s.b.target),
    up: mix(s.a.up ?? [0, 1, 0], s.b.up ?? [0, 1, 0]),
    fov: s.a.fov + (s.b.fov - s.a.fov) * k,
  };
}

// metres the bullet has flown in the flight shot (the counter)
export const metresAt = (t) => Math.round(70 * ramp(t, [EV.fly[0], EV.seventy[1]]));

// ---------- labels pinned to parts: [start, end, text, anchor, side, stem], design time ----------
const DESIGN_TAGS = [
  [10.6, 13.1, "Bullet", "bulletTip", "right", 200],
  [11.3, 13.1, "Powder", "powder", "right down", 125],
  [12.0, 13.1, "Primer", "primer", "left", 170],
  [13.6, 16.4, "Trigger", "trigger", "right down", 38],
  [15.0, 17.4, "Hammer", "hammer", "left", 170],
  [17.8, 19.9, "Firing pin", "pin", "left", 170],
  [28.3, 30.2, "Grooves", "groove", "right down", 120],
  [32.2, 35.9, "Gas port", "port", "right down", 150],
  [34.7, 35.9, "Piston", "pistonHead", "left", 160],
  [36.7, 39.65, "Bolt carrier", "carrier", "left", 150],
  [38.5, 40.5, "Bolt", "boltHead", "right down", 95],
  [41.0, 43.1, "Empty case", "case", "right down", 40],
  [45.3, 46.6, "Spring", "spring", "left", 170],
  [47.7, 49.3, "Next round", "feed", "right", 120],
];
export const TAGS = DESIGN_TAGS.map(([a, b, ...rest]) => [warp(a), warp(b), ...rest]);

// ---------- title cards: [start, end, id, class, html], design time ----------
const DESIGN_CARDS = [
  [3.5, 5.9, "card-time", "card", "1 shot = <em>0.1 second</em>"],
  [23.0, 25.92, "card-bar", "card hot", "<em>3,500×</em> air pressure"],
  [28.4, 30.22, "card-spin", "card", "<em>3,000</em> spins a second"],
  [39.65, 40.52, "card-open", "card", "<em>Unlocked</em>"],
  [49.5, 52.82, "dist", "hz", "<b>0</b> m"],
  [51.4, 52.82, "card-speed", "card small low", "after <em>0.1 second</em>"],
  [56.1, 59.4, "card-rpm", "card", "<em>600</em> rounds a minute"],
];
export const CARDS = DESIGN_CARDS.map(([a, b, ...rest]) => [warp(a), warp(b), ...rest]);
