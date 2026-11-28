// 2D effect drawings for the Midway short (unlit cards): thought bubbles with a bomb / torpedo, flames, smoke, radio
// waves, ship wakes, clothes and cartoon bombs for the analogy, a deck hole, flak puffs, boiling bubbles, steam.
import { Pen, INK } from "./toon";
type P2 = [number, number];
const rad = (d: number) => (d * Math.PI) / 180;
const rr = (x0: number, y0: number, x1: number, y1: number, r: number, n = 6): P2[] => {
  const pts: P2[] = [];
  for (const [cx, cy, a] of [[x1 - r, y0 + r, -90], [x1 - r, y1 - r, 0], [x0 + r, y1 - r, 90], [x0 + r, y0 + r, 180]])
    for (let i = 0; i <= n; i++) pts.push([cx + r * Math.cos(rad(a + (90 * i) / n)), cy + r * Math.sin(rad(a + (90 * i) / n))]);
  return pts;
};

/** side-on aerial bomb, nose right, centred at (cx, cy), length L */
export const bombIcon = (p: Pen, cx: number, cy: number, L: number, body = "#4d5a4a") => {
  const r = L * 0.17;
  p.poly([[cx - L * 0.5, cy - r * 1.6], [cx - L * 0.32, cy - r * 0.5], [cx - L * 0.32, cy + r * 0.5], [cx - L * 0.5, cy + r * 1.6]], "#3b4639", L * 0.035);
  p.poly(rr(cx - L * 0.36, cy - r, cx + L * 0.42, cy + r, r), body, L * 0.04);
  p.band([[cx + L * 0.12, cy - r], [cx + L * 0.12, cy + r]], "#d9c24a", L * 0.05, L * 0.012);
};
/** side-on torpedo, nose right */
export const torpIcon = (p: Pen, cx: number, cy: number, L: number) => {
  const r = L * 0.07;
  p.poly([[cx - L * 0.5, cy - r * 2.2], [cx - L * 0.4, cy], [cx - L * 0.5, cy + r * 2.2]], "#6e7681", L * 0.025);
  p.poly(rr(cx - L * 0.44, cy - r, cx + L * 0.5, cy + r, r), "#a9b1ba", L * 0.03);
  p.band([[cx + L * 0.3, cy - r], [cx + L * 0.3, cy + r]], "#c94a3a", L * 0.04, L * 0.01);
  p.dot(cx - L * 0.47, cy, L * 0.03, INK);
};
/** thought bubble (500 x 420): cloud + trailing dots toward bottom-left, icon 0 = torpedo, 1 = bomb; pop 0..1 */
export const fxThought = (p: Pen, icon: number, pop: number) => {
  const s = 0.6 + 0.4 * Math.min(1, pop * 1.6);
  const cx = 280, cy = 170;
  const blobs: [number, number, number][] = [[-120, 10, 70], [-60, -55, 80], [40, -65, 85], [120, -10, 72], [80, 55, 70], [-20, 60, 75], [-100, 55, 55]];
  for (const [x, y, r] of blobs) p.ell(cx + x * s, cy + y * s, r * s + 10, r * s + 10, "#ffffff", 0);
  for (const [x, y, r] of blobs) p.ell(cx + x * s, cy + y * s, r * s, r * s, null, 9);
  for (const [x, y, r] of blobs) p.ell(cx + x * s, cy + y * s, r * s - 2, r * s - 2, "#ffffff", 0);
  p.ell(110, 330, 26, 22, "#ffffff", 8); p.ell(62, 385, 15, 13, "#ffffff", 7);
  if (icon === 0) torpIcon(p, cx, cy, 300 * s); else bombIcon(p, cx, cy, 250 * s);
};
/** flame tongue (300 x 500), t = phase 0..1 (loops) */
export const fxFlame = (p: Pen, t: number, seed = 0) => {
  const g = p.g;
  const layer = (w: number, h: number, colr: string, ph: number) => {
    const pts: P2[] = [];
    for (let i = 0; i <= 24; i++) {
      const a = (i / 24) * Math.PI * 2, s = Math.sin(a), c = Math.cos(a);
      const top = c < 0 ? 0 : 1; // upper half pulled into a wavy point
      const wob = 1 + 0.12 * Math.sin(3 * a + (t + ph + seed) * Math.PI * 2);
      const x = 150 + s * w * (top ? 1 : 1 - 0.75 * (-c) ** 1.4) * wob;
      const y = 470 - h * 0.25 + (top ? c * h * 0.25 : c * h * 0.75 * (1 + 0.15 * Math.sin((t + ph) * Math.PI * 4 + i)));
      pts.push([x + (top ? 0 : 18 * Math.sin((t + seed) * Math.PI * 2 + (-c) * 3) * (-c)), y]);
    }
    p.poly(pts, colr, 0);
  };
  g.save();
  layer(118, 430, "#e8452c", 0); layer(88, 330, "#ff8a2a", 0.3); layer(56, 220, "#ffd34a", 0.6); layer(26, 110, "#fff6c8", 0.1);
  g.restore();
};
/** soft smoke puff (256 x 256) */
export const fxSmoke = (p: Pen, dark: number, seed: number) => {
  const base = dark > 0.5 ? ["#3c3a44", "#4c4954", "#5c5966"] : ["#8f8d96", "#a3a1aa", "#b8b6be"];
  const g = p.g; g.save(); g.filter = "blur(3px)";
  for (let k = 0; k < 7; k++) {
    const a = seed * 1.7 + k * 0.9, r = 46 + 22 * Math.sin(seed + k * 2.1);
    p.ell(128 + 52 * Math.cos(a), 128 + 40 * Math.sin(a), r, r * 0.86, base[k % 3], 0);
  }
  p.ell(128, 128, 70, 62, base[1], 0);
  g.restore();
};
/** radio waves (400 x 300): three arcs expanding from the left, t 0..1 */
export const fxRadio = (p: Pen, t: number) => {
  for (let k = 0; k < 3; k++) {
    const u = (t + k / 3) % 1, r = 40 + 220 * u, w = 14 * (1 - u) + 3;
    p.arc(40, 150, r, r, -40, 40, w + 6, "#ffffff"); p.arc(40, 150, r, r, -40, 40, w, "#ffd34a");
  }
};
/** foam wake behind a ship (seen top-down, 256 x 1024): V of white foam, bright at the stern (top) */
export const fxWake = (p: Pen) => {
  const g = p.g;
  for (const s of [-1, 1]) {
    const gr = g.createLinearGradient(0, 0, 0, 1024);
    gr.addColorStop(0, "rgba(255,255,255,0.95)"); gr.addColorStop(0.5, "rgba(235,248,255,0.55)"); gr.addColorStop(1, "rgba(235,248,255,0)");
    g.fillStyle = gr; g.beginPath(); g.moveTo(128 + s * 18, 0); g.lineTo(128 + s * 128, 1024); g.lineTo(128 + s * 92, 1024); g.lineTo(128 + s * 6, 0); g.closePath(); g.fill();
  }
  const gr = g.createLinearGradient(0, 0, 0, 700);
  gr.addColorStop(0, "rgba(255,255,255,0.9)"); gr.addColorStop(1, "rgba(220,244,255,0)");
  g.fillStyle = gr; g.beginPath(); g.moveTo(104, 0); g.lineTo(152, 0); g.lineTo(140, 700); g.lineTo(116, 700); g.closePath(); g.fill();
};
/** bow wave (256 x 256): white crescent */
export const fxBow = (p: Pen) => {
  const g = p.g, gr = g.createRadialGradient(128, 40, 10, 128, 40, 200);
  gr.addColorStop(0, "rgba(255,255,255,0.95)"); gr.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = gr; g.beginPath(); g.moveTo(128, 10); g.lineTo(250, 250); g.lineTo(6, 250); g.closePath(); g.fill();
};
/** clothes seen top-down on a 300 x 300 card: 0 shirt, 1 trousers, 2 sock, 3 dress, 4 tie */
export const fxCloth = (p: Pen, kind: number, c: string) => {
  if (kind === 0) p.poly([[90, 60], [40, 100], [62, 140], [92, 120], [96, 250], [204, 250], [208, 120], [238, 140], [260, 100], [210, 60], [175, 72], [125, 72]], c, 8);
  else if (kind === 1) p.poly([[100, 40], [200, 40], [214, 260], [166, 260], [150, 110], [134, 260], [86, 260]], c, 8);
  else if (kind === 2) p.poly([[120, 50], [170, 50], [170, 190], [230, 220], [220, 262], [130, 240], [120, 200]], c, 8);
  else if (kind === 3) p.poly([[120, 40], [180, 40], [190, 110], [250, 260], [50, 260], [110, 110]], c, 8);
  else p.poly([[140, 30], [160, 30], [170, 60], [180, 240], [150, 272], [120, 240], [130, 60]], c, 7);
  if (kind === 0) for (let i = 0; i < 4; i++) p.dot(150, 100 + i * 36, 7, INK);
};
/** round cartoon bomb with a sparking fuse (300 x 300), t 0..1 spark flicker */
export const fxCartoonBomb = (p: Pen, t: number) => {
  p.ell(140, 180, 100, 100, "#2c2e36", 9);
  p.ell(108, 146, 26, 18, "#5a5e6c", 0, 0, 360, -35);
  p.poly(rr(160, 60, 214, 100, 8), "#4a4d58", 8);
  p.line([[200, 70], [232, 40], [250, 52]], "#c8a46a", 8);
  const k = 0.7 + 0.3 * Math.sin(t * Math.PI * 8);
  for (let i = 0; i < 8; i++) {
    const a = rad(i * 45 + t * 90), r0 = 10, r1 = 34 * k;
    p.stroke([[254 + r0 * Math.cos(a), 46 + r0 * Math.sin(a)], [254 + r1 * Math.cos(a), 46 + r1 * Math.sin(a)]], 7, i % 2 ? "#ffd34a" : "#ff8a2a");
  }
  p.ell(254, 46, 11, 11, "#fff6c8", 0);
};
/** jagged bomb hole in a wooden deck (top-down 300 x 220) */
export const fxHole = (p: Pen) => {
  const pts: P2[] = [];
  for (let i = 0; i < 18; i++) { const a = (i / 18) * Math.PI * 2, r = i % 2 ? 1 : 0.72; pts.push([150 + 120 * r * Math.cos(a), 110 + 80 * r * Math.sin(a)]); }
  p.poly(pts, "#1b1418", 8);
  p.ell(150, 118, 60, 30, "#3a1e14", 0);
};
/** flak / impact puff (256 x 256): dark core, ragged edge */
export const fxFlak = (p: Pen, t: number) => {
  const r = 40 + 70 * Math.min(1, t * 2);
  for (let k = 0; k < 8; k++) { const a = k * 0.8; p.ell(128 + r * 0.45 * Math.cos(a), 128 + r * 0.4 * Math.sin(a), r * 0.55, r * 0.5, k % 2 ? "#3b3940" : "#4d4a53", 0); }
  if (t < 0.25) p.ell(128, 128, r * 0.5, r * 0.5, "#ffb04a", 0);
};
/** boiling water surface (top-down 512 x 512): bubbles ring at phase t */
export const fxBoil = (p: Pen, t: number) => {
  p.ell(256, 256, 250, 250, "#bfe3f2", 0);
  for (let i = 0; i < 26; i++) {
    const a = i * 2.39996, d = 40 + ((i * 37) % 190), ph = (t + i * 0.137) % 1, r = 6 + 22 * Math.sin(ph * Math.PI);
    p.ell(256 + d * Math.cos(a), 256 + d * Math.sin(a), r, r, "#eaf7fd", 4);
  }
};
/** speed lines (512 x 512), streaks radiating from the centre */
export const fxSpeed = (p: Pen, t: number) => {
  for (let i = 0; i < 22; i++) {
    const a = i * 0.2856 + 0.4 * Math.sin(i * 3.1), r0 = 140 + 60 * ((i * 0.37 + t) % 1), r1 = r0 + 110;
    p.stroke([[256 + r0 * Math.cos(a), 256 + r0 * Math.sin(a)], [256 + r1 * Math.cos(a), 256 + r1 * Math.sin(a)]], 5, "rgba(255,255,255,0.8)");
  }
};
