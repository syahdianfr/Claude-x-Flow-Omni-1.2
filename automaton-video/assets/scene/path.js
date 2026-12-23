// What the machine writes, as a pen path over one turn of the cams: for every
// step of the turn, where the pen point is (x, z on the desk) and how high.
import { GLYPHS } from "./glyphs.js";
import { TEXT, PAPER } from "./layout.js";

export const STEPS = 2880; // samples per turn (an eighth of a degree)
const LIFT = 0.0058; // pen height between strokes

const parse = (d) => d.trim().split("M").filter(Boolean).map((s) => s.trim().replace(/L/g, " ").split(/\s+/).map((p) => p.split(",").map(Number)));

// smooth curve through a stroke's points (centripetal-like Catmull-Rom), evenly spaced
function smooth(pts, gap) {
  const out = [];
  const at = (i) => pts[Math.min(pts.length - 1, Math.max(0, i))];
  for (let i = 0; i < pts.length - 1; i++) {
    const [p0, p1, p2, p3] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    for (let k = 0; k < 16; k++) {
      const t = k / 16;
      out.push([0, 1].map((c) => 0.5 * (2 * p1[c] + (p2[c] - p0[c]) * t + (2 * p0[c] - 5 * p1[c] + 4 * p2[c] - p3[c]) * t * t + (3 * p1[c] - p0[c] - 3 * p2[c] + p3[c]) * t * t * t)));
    }
  }
  out.push(pts[pts.length - 1]);
  return even(out, gap);
}
function even(pts, gap) {
  const s = [0];
  for (let i = 1; i < pts.length; i++) s.push(s[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  const n = Math.max(2, Math.round(s[s.length - 1] / gap));
  const out = [];
  let j = 1;
  for (let k = 0; k <= n; k++) {
    const q = (s[s.length - 1] * k) / n;
    while (j < s.length - 1 && s[j] < q) j++;
    const f = (q - s[j - 1]) / (s[j] - s[j - 1] || 1);
    out.push([0, 1].map((c) => pts[j - 1][c] + (pts[j][c] - pts[j - 1][c]) * f));
  }
  return out;
}

// letters set side by side; strokes whose ends meet are joined into one
function word(text) {
  let x = 0;
  const strokes = [];
  for (const ch of text) {
    const g = GLYPHS[ch];
    for (const s of parse(g.d)) {
      const moved = s.map(([a, b]) => [a + x, b]);
      const last = strokes[strokes.length - 1];
      const end = last?.[last.length - 1];
      if (end && Math.hypot(end[0] - moved[0][0], end[1] - moved[0][1]) < 3.7 && ch !== "H") last.push(...moved.slice(1));
      else strokes.push(moved);
    }
    x += 2 * g.o;
  }
  return strokes;
}

// the second set of cams draws a little sailing ship (own drawing, 100 x 62 units)
// The sea comes first and the right-hand sail last: when the drawing is finished, the hand
// stands to the right of it and hides nothing.
const SHIP = [
  [[97, 60], [90, 63], [82, 61], [74, 65], [66, 63.5], [58, 61.5], [50, 65], [41, 62.5], [33, 60], [25, 63], [17, 60.5], [10, 57], [3, 60]], // sea
  [[14, 42], [20, 52], [34, 56], [54, 56.5], [72, 55], [82, 49], [88, 40]], // hull
  [[88, 40], [70, 43], [50, 44], [30, 43.5], [14, 42]], // deck
  [[21, 38], [25, 30], [34, 20], [46, 12], [44, 25], [46, 38], [33, 37], [21, 38]], // jib
  [[49, 43], [49, 30], [49, 16], [49, 4]], // mast
  [[49, 4], [56, 2], [62, 5], [68, 2.5], [61, 9], [49, 9]], // pennant
  [[79, 37], [76, 27], [66, 18], [52, 13], [56, 25], [52, 38], [66, 36], [79, 37]], // mainsail
];

// `reach`: extra degrees for each metre of a hop. A long hop in a short part of the turn would
// need an edge too steep for the follower's wheel. `soft`: how much sharp corners are rounded.
function build(strokes, width, { rest = 14, reach = 0, home = 46, soft = 1 } = {}) {
  // to metres, centred on the writing area
  const all = strokes.flat();
  const [x0, x1] = [Math.min(...all.map((p) => p[0])), Math.max(...all.map((p) => p[0]))];
  const [y0, y1] = [Math.min(...all.map((p) => p[1])), Math.max(...all.map((p) => p[1]))];
  const k = width / (x1 - x0);
  const lines = strokes.map((s) => smooth(s, 0.12).map(([a, b]) => [TEXT.x + (a - (x0 + x1) / 2) * k, TEXT.z + (b - (y0 + y1) / 2) * k]));
  const lengths = lines.map((l) => l.slice(1).reduce((sum, p, i) => sum + Math.hypot(p[0] - l[i][0], p[1] - l[i][1]), 0));
  const total = lengths.reduce((a, b) => a + b, 0);

  // share the turn out: strokes by length, a short hop between them, a longer way home
  const hops = lines.slice(1).map((l, i) => {
    const from = lines[i][lines[i].length - 1];
    return rest + reach * Math.hypot(l[0][0] - from[0], l[0][1] - from[1]);
  });
  const free = 360 - home - hops.reduce((a, b) => a + b, 0);
  const pos = [];
  const put = (deg, x, z, lift) => pos.push([deg, x, z, lift]);
  const ease = (t) => t * t * (3 - 2 * t);
  const move = (from, to, a, b, high) => {
    // up, across, down: the pen is off the paper before it travels
    for (let i = 0; i <= 40; i++) {
      const t = i / 40;
      const f = ease(Math.min(1, Math.max(0, (t - 0.16) / 0.68)));
      const up = Math.min(ease(Math.min(1, t / (b - a > 20 ? 0.16 : 0.46))), ease(Math.min(1, (1 - t) / (b - a > 20 ? 0.16 : 0.46))));
      put(a + (b - a) * t, from[0] + (to[0] - from[0]) * f, from[1] + (to[1] - from[1]) * f, up * high);
    }
  };
  let deg = 0;
  lines.forEach((l, i) => {
    const span = (free * lengths[i]) / total;
    l.forEach((p, j) => put(deg + (span * j) / (l.length - 1), p[0], p[1], 0));
    deg += span;
    const next = lines[(i + 1) % lines.length][0];
    const d = i === lines.length - 1 ? home : hops[i];
    move(l[l.length - 1], next, deg, deg + d, i === lines.length - 1 ? LIFT * 1.15 : LIFT);
    deg += d;
  });

  // sample evenly over the turn, then round off the corners a cam could not follow
  const raw = { x: new Float64Array(STEPS), z: new Float64Array(STEPS), lift: new Float64Array(STEPS) };
  let j = 1;
  for (let i = 0; i < STEPS; i++) {
    const q = (i / STEPS) * 360;
    while (j < pos.length - 1 && pos[j][0] < q) j++;
    const [a, b] = [pos[j - 1], pos[j]];
    const f = b[0] > a[0] ? (q - a[0]) / (b[0] - a[0]) : 0;
    raw.x[i] = a[1] + (b[1] - a[1]) * f;
    raw.z[i] = a[2] + (b[2] - a[2]) * f;
    raw.lift[i] = a[3] + (b[3] - a[3]) * f;
  }
  const blur = (arr, sigma) => {
    const r = Math.ceil(3 * sigma);
    const w = Array.from({ length: 2 * r + 1 }, (_, i) => Math.exp(-((i - r) ** 2) / (2 * sigma * sigma)));
    const sum = w.reduce((p, q) => p + q, 0);
    return arr.map((_, i) => w.reduce((acc, g, m) => acc + g * arr[(i + m - r + STEPS) % STEPS], 0) / sum);
  };
  const x = blur(raw.x, 11 * soft);
  const z = blur(raw.z, 9 * soft);
  const lift = blur(raw.lift, 8);
  const down = Array.from(lift, (v) => v < 0.0005);
  return { x, z, lift, down, strokes: lines.length, inkEnd: (360 - home) };
}

export const PROGRAMS = { hello: build(word("Hello"), 0.1), ship: build(SHIP, 0.098, { rest: 12, reach: 450, soft: 1.3 }) };

// the pen point at a cam angle in degrees (any turn)
export function penAt(program, deg) {
  const p = PROGRAMS[program];
  const q = ((((deg / 360) % 1) + 1) % 1) * STEPS;
  const i = Math.floor(q) % STEPS;
  const j = (i + 1) % STEPS;
  const f = q - Math.floor(q);
  const mix = (arr) => arr[i] + (arr[j] - arr[i]) * f;
  return { x: mix(p.x), z: mix(p.z), y: PAPER.y + mix(p.lift), lift: mix(p.lift) };
}
