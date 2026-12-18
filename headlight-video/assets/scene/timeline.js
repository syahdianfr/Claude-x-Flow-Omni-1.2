// The plan in one place: script lines, shots (camera moves), the moments
// things happen and the part labels.
//
// Everything below was laid out on a 60 s draft ("design time", with the
// line starts in DESIGN_LINES). warp() maps design time onto the recorded
// voiceover: each line start, plus a few named words, is pinned to the moment
// it is spoken (vo-timing.js), and the time between pins is stretched evenly.
import { SCRIPT } from "./script.js";
import { VO } from "./vo-timing.js";

// the voice plus a short hold on the last frame, so the loop lands cleanly
export const DURATION = Math.round((VO.speechEnd + 1.88) * 10) / 10;

export const BEATS = SCRIPT.map((text, i) => [VO.lines[i], text]);

const DESIGN_LINES = [0, 2.8, 6.35, 10.25, 13.8, 15.9, 20.9, 25.9, 29.1, 36.6, 40.9, 46.6, 50.1, 54.7];
const DESIGN_END = 60;

const norm = (w) => w.toLowerCase().replace(/[^a-z0-9']/g, "");
function word(line, text) {
  const w = VO.words.find((x) => x.line === line && norm(x.text) === text);
  if (!w) throw new Error(`"${text}" not heard in line ${line + 1}`);
  return w.start;
}

// [design time, voice time], strictly increasing in both
const PINS = [
  ...DESIGN_LINES.map((d, i) => [d, i === 0 ? 0 : VO.lines[i]]),
  [14.55, word(4, "flick")], // the stalk turns on "flick"
  [28.15, word(7, "click") - 0.18], // the armature snaps shut on "click"
  [28.3, word(7, "click")],
  [31.0, word(8, "first")], // the fuse close-up starts on "first through a fuse"
  [44.2, word(10, "glows")], // the filament is white-hot on "glows"
  [56.55, word(13, "go") - 0.1], // the armature springs open on "lets go"
  [57.6, word(13, "and")], // back to the start on "and the light waits"
  [DESIGN_END, DURATION],
].sort((p, q) => p[0] - q[0]);

export function warp(d) {
  for (let i = 1; i < PINS.length; i++) {
    const [d0, v0] = PINS[i - 1];
    const [d1, v1] = PINS[i];
    if (d <= d1) return Math.round((v0 + ((d - d0) / (d1 - d0)) * (v1 - v0)) * 1000) / 1000;
  }
  return DURATION;
}

// Camera poses
const HOOK = { cam: [-2.55, 2.1, 6.1], target: [0.1, 0.62, -0.55], fov: 40 };
const HOOK_IN = { cam: [-2.4, 2.0, 5.75], target: [0.1, 0.62, -0.55], fov: 40 };
const RELAY_MACRO = { cam: [-0.335, 0.684, 0.418], target: [-0.421, 0.6435, 0.315], fov: 26 };
const RELAY_CLOSE = { cam: [-0.36, 0.672, 0.392], target: [-0.426, 0.647, 0.318], fov: 24 };
const STALK = { cam: [0.765, 1.07, -1.0], target: [0.51, 0.955, -0.73], fov: 24 };

// Each shot moves the camera from `a` to `b` over its length (hard cuts between shots).
const DESIGN_SHOTS = [
  { t: 0.0, id: "hook", name: "Hook - car, lights off", a: HOOK, b: HOOK_IN },
  { t: 2.8, id: "slice", name: "Slice open", a: { cam: [-2.8, 2.6, 3.4], target: [-0.15, 0.6, -0.35], fov: 38 }, b: { cam: [-3.0, 2.3, 1.6], target: [-0.3, 0.62, -0.15], fov: 36 } },
  { t: 6.35, id: "battery", name: "Battery", a: { cam: [-1.3, 1.72, 0.95], target: [-0.47, 0.57, 0.0], fov: 30 }, b: { cam: [-1.18, 1.58, 0.84], target: [-0.47, 0.57, 0.0], fov: 30 } },
  { t: 10.25, id: "cable", name: "Thick cable to the fuse box", a: { cam: [-0.98, 0.98, 0.42], target: [-0.42, 0.63, 0.06], fov: 30 }, b: { cam: [-0.98, 1.06, 0.82], target: [-0.5, 0.62, 0.27], fov: 30 } },
  { t: 13.8, id: "switch", name: "Headlight switch", a: STALK, b: { cam: [0.745, 1.05, -0.965], target: [0.515, 0.958, -0.73], fov: 22 } },
  { t: 15.9, id: "control", name: "Control wire to the relay", a: { cam: [-1.3, 1.8, -0.7], target: [-0.1, 0.74, -0.05], fov: 38 }, b: { cam: [-1.15, 1.6, -0.25], target: [-0.32, 0.66, 0.16], fov: 36 } },
  { t: 20.9, id: "coil", name: "Relay - coil", a: { cam: [-0.31, 0.7, 0.45], target: [-0.421, 0.6435, 0.315], fov: 28 }, b: RELAY_MACRO },
  { t: 25.9, id: "contact", name: "Relay - contact closes", a: RELAY_MACRO, b: RELAY_CLOSE },
  { t: 29.1, id: "big", name: "Big current", a: { cam: [-1.25, 1.5, 0.95], target: [-0.46, 0.6, 0.2], fov: 34 }, b: { cam: [-1.12, 1.38, 0.85], target: [-0.46, 0.6, 0.22], fov: 34 } },
  { t: 31.0, id: "fuse", name: "Fuse macro", a: { cam: [-0.47, 0.675, 0.39], target: [-0.52, 0.637, 0.3], fov: 28 }, b: { cam: [-0.44, 0.668, 0.365], target: [-0.52, 0.637, 0.3], fov: 28 } },
  { t: 36.6, id: "wire", name: "Along the wire to the lamp", a: { cam: [-0.95, 1.45, 0.72], target: [-0.47, 0.65, 0.42], fov: 34 }, b: { cam: [-1.12, 1.25, 1.36], target: [-0.6, 0.72, 0.8], fov: 32 } },
  { t: 40.9, id: "filament", name: "Filament heats", a: { cam: [-1.0, 0.88, 1.2], target: [-0.59, 0.72, 0.8], fov: 30 }, b: { cam: [-0.73, 0.765, 0.92], target: [-0.6, 0.72, 0.798], fov: 28 } },
  { t: 46.6, id: "road", name: "Light onto the road", a: { cam: [-2.3, 2.9, -1.9], target: [-0.15, 0.4, 1.3], fov: 46 }, b: { cam: [-2.2, 2.8, -1.6], target: [-0.15, 0.35, 1.4], fov: 46 } }, // headlamp stays above the caption band
  { t: 50.1, id: "ground", name: "Return through the body", a: { cam: [-0.22, 1.55, 1.05], target: [-0.6, 0.55, 0.22], fov: 38 }, b: { cam: [-0.2, 1.45, 0.82], target: [-0.6, 0.55, 0.15], fov: 38 } },
  { t: 54.7, id: "switchOff", name: "Switch off", a: STALK, b: STALK },
  { t: 56.2, id: "relayOff", name: "Magnet lets go", a: RELAY_CLOSE, b: RELAY_MACRO },
  { t: 57.6, id: "end", name: "Back to the start", a: { cam: [-2.2, 1.9, 2.6], target: [-0.2, 0.62, -0.3], fov: 38 }, b: HOOK },
];
export const SHOTS = DESIGN_SHOTS.map((shot) => ({ ...shot, t: warp(shot.t) }));
export const shotStart = (id) => SHOTS.find((shot) => shot.id === id).t;

// Moments, in design seconds (start, end)
const DESIGN_EV = {
  slice: [3.3, 5.5],
  unslice: [57.9, 59.7],
  batteryXray: [6.8, 7.6],
  batteryClose: [10.0, 10.25],
  cells: [7.7, 9.4],
  cable: [10.6, 12.9],
  stalkOn: [14.55, 14.85],
  control: [16.2, 20.0],
  relayXray: [21.0, 21.8],
  coil: [22.2, 23.4],
  field: [24.0, 25.3],
  armature: [28.15, 28.3],
  bigCurrent: [29.3, 29.9],
  busIn: [29.4, 30.0],
  fuseStrip: [30.0, 30.9],
  busOut: [30.9, 31.4],
  lampWires: [37.2, 40.0],
  filament: [41.3, 44.2],
  beam: [44.0, 46.0],
  groundLamp: [50.4, 51.3],
  groundPath: [51.3, 52.7],
  groundBatt: [52.7, 53.9],
  stalkOff: [54.9, 55.15],
  controlOff: [55.2, 55.6],
  relayOff: [56.3, 56.7],
  armatureOpen: [56.55, 56.7],
  powerOff: [56.7, 57.3],
  filamentOff: [56.75, 57.8],
};
export const EV = Object.fromEntries(Object.entries(DESIGN_EV).map(([k, [a, b]]) => [k, [warp(a), warp(b)]]));

// Labels pinned to parts: [start, end, text, anchor xyz or point name, side, stem length], design time
const DESIGN_TAGS = [
  [6.7, 10.2, "12 V battery", [-0.47, 0.645, 0.06], "right"],
  [12.7, 13.75, "Fuse box", [-0.5, 0.64, 0.32], "right"], // the box only settles above the captions late in the shot
  [14.0, 15.85, "Headlight switch", [0.545, 0.96, -0.73], "left"],
  [18.6, 20.85, "Relay", [-0.42, 0.66, 0.315], "right"],
  [22.4, 25.85, "Copper coil", "coil", "left"],
  [26.2, 29.05, "Contact", "contact", "right"],
  [31.3, 36.55, "Fuse · 15 A", "fuse", "right", 300], // long stem: keep the printed "15" clear
  [42.2, 46.55, "Tungsten filament · 2,500 °C", [-0.6, 0.722, 0.797], "right"],
  [47.0, 50.05, "Reflector", [-0.6, 0.77, 0.86], "right", 220], // clear of the caption
  [51.0, 54.65, "Metal body = return path", [-0.626, 0.645, 0.2], "right"],
];
export const TAGS = DESIGN_TAGS.map(([a, b, ...rest]) => [warp(a), warp(b), ...rest]);

export const ramp = (t, [a, b]) => Math.min(1, Math.max(0, (t - a) / (b - a)));
export const ease = (x) => x * x * (3 - 2 * x);
export const easeInOut = (x) => (x < 0.5 ? 4 * x * x * x : 1 - (-2 * x + 2) ** 3 / 2);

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
    cam: mix(s.a.cam, s.b.cam),
    target: mix(s.a.target, s.b.target),
    fov: s.a.fov + (s.b.fov - s.a.fov) * k,
  };
}
