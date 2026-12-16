// Effect cards for "The Smell That Saved London" (Canvas2D through the Pen, our own drawings): wavy stink lines, a
// white card, a stream of brown water, bubbles on the river, a dripping lime-soaked sheet, a stack of bricks, a short
// pipe, a bucket, a splash. No words, numbers, logos or marks anywhere.
import { Pen } from "./toon";
const hh = (i: number, s = 0) => { const v = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v); };
const INK = "#241726";

/** three wavy stink lines rising (256 x 512); phase 0..1 scrolls the waves */
export const fxStink = (p: Pen, phase: number, c = "#9ab83a") => {
  for (let k = 0; k < 3; k++) {
    const x0 = 60 + k * 68, pts: [number, number][] = [];
    for (let y = 480; y > 40 + k * 30; y -= 12) pts.push([x0 + 22 * Math.sin((y / 70 + phase * 6.283 + k * 1.7)), y]);
    p.stroke(pts, 26, INK); p.stroke(pts, 15, c);
  }
};
/** a white card, 120 x 160 */
export const fxCard = (p: Pen) => { p.poly([[14, 14], [106, 14], [106, 146], [14, 146]], "#fbfaf4", 6); };
/** a falling stream of murky water (64 x 512), phase scrolls the streaks */
export const fxStream = (p: Pen, phase: number, c = "#5a4a26") => {
  p.poly([[14, 0], [50, 0], [56, 512], [8, 512]], c, 5);
  const g = p.g; g.strokeStyle = "rgba(60,48,24,0.6)"; g.lineWidth = 4;
  for (let k = 0; k < 6; k++) { const y = ((k / 6 + phase) % 1) * 512; g.beginPath(); g.moveTo(22 + 6 * hh(k, 1), y); g.lineTo(24 + 6 * hh(k, 1), y + 50); g.stroke(); }
};
/** a splash ring where a stream hits the water (256 x 128) */
export const fxSplash = (p: Pen, phase: number, c = "#8a7a48") => {
  for (let k = 0; k < 5; k++) { const a = Math.PI * (0.15 + 0.7 * (k / 4)), r = 60 + 20 * Math.sin(phase * 6.283 + k);
    p.ell(128 + Math.cos(a) * r, 110 - Math.sin(a) * r * 0.6, 12, 12, c, 4); }
  p.ell(128, 112, 90, 14, c, 4);
};
/** a bubble on the river (64 x 64), s = 0..1 grows and pops */
export const fxBubble = (p: Pen, s: number, c = "#8a8a4a") => { const r = 6 + 20 * s; p.ell(32, 60 - r, r, r, c, 4); p.ell(32 - r * 0.35, 60 - r * 1.35, r * 0.22, r * 0.22, "#c8c88a", 0); };
/** a long dripping sheet carried between two people (512 x 160) */
export const fxSheet = (p: Pen, phase: number) => {
  // a wet cloth sagging between two hands at the top corners, folds, drips falling from its low middle
  const pts: [number, number][] = [[12, 14]];
  for (let k = 1; k < 12; k++) { const x = 12 + (k / 12) * 488; pts.push([x, 14 + 26 * Math.sin((k / 12) * Math.PI)]); }
  pts.push([500, 14]);
  for (let k = 12; k >= 0; k--) { const x = 12 + (k / 12) * 488; pts.push([x, 60 + 60 * Math.sin((k / 12) * Math.PI) + 6 * Math.sin(k * 2.3)]); }
  p.poly(pts, "#e6ecd4", 6);
  const g = p.g; g.strokeStyle = "rgba(120,140,100,0.55)"; g.lineWidth = 4;
  for (let k = 1; k < 6; k++) { const x = 60 + k * 70; g.beginPath(); g.moveTo(x, 30 + 20 * Math.sin((x / 512) * Math.PI)); g.lineTo(x + 8, 70 + 50 * Math.sin((x / 512) * Math.PI)); g.stroke(); }
  for (let k = 0; k < 6; k++) { const x = 150 + k * 42, y = 124 + 30 * Math.sin((x / 512) * Math.PI) - 30 + ((k * 0.37 + phase) % 1) * 30; p.ell(x, y, 5, 8, "#b8d0a0", 3); }
};
/** a hod of bricks on the shoulder (200 x 160) */
export const fxBricks = (p: Pen) => {
  for (let r = 0; r < 3; r++) for (let k = 0; k < 3 - (r === 2 ? 1 : 0); k++) p.poly([[30 + k * 48 + r * 12, 130 - r * 26], [74 + k * 48 + r * 12, 130 - r * 26], [74 + k * 48 + r * 12, 106 - r * 26], [30 + k * 48 + r * 12, 106 - r * 26]], ["#b8583a", "#a84a32", "#c8684a"][(k + r) % 3], 4);
};
/** a bucket of murky water, side view (160 x 160) */
export const fxBucket = (p: Pen, water = "#7a6a3a") => {
  p.poly([[34, 50], [126, 50], [114, 150], [46, 150]], "#8a6a44", 5);
  p.stroke([[34, 50], [126, 50]], 8, INK); p.ell(80, 50, 46, 8, water, 3);
  p.arc(80, 50, 44, 40, 180, 360, 5, INK);
};
/** a short pipe section (240 x 120) */
export const fxPipe = (p: Pen) => { p.poly([[20, 40], [200, 40], [200, 84], [20, 84]], "#6a6e74", 5); p.ell(204, 62, 14, 24, "#3a3e44", 4); };
