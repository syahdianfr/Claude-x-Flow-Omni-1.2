// Effect cards for "The Spring That Walked" (Canvas2D through the Pen, our own drawings): a toy spring held in the hand,
// a tray of springs, a big open dictionary, a plain toy box, a wooden bucket of water, a field radio pack, a wrapped
// present. No words, numbers, logos or brand marks anywhere.
import { Pen } from "./toon";
const hh = (i: number, s = 0) => { const v = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v); };
export const STEEL = "#cdd3dc", STEEL_D = "#8e96a2";

/** rings of a spring seen from the side, stacked between y0 (bottom) and y1, centre x, half-width r */
const coils = (p: Pen, x: number, y0: number, y1: number, r: number, n = 14) => {
  const g = p.g;
  for (let k = 0; k < n; k++) { const y = y1 + ((y0 - y1) * k) / (n - 1);
    g.lineWidth = 7; g.strokeStyle = "#241726"; g.beginPath(); g.ellipse(x, y, r, r * 0.22, 0, 0, Math.PI * 2); g.stroke();
    g.lineWidth = 4; g.strokeStyle = k % 2 ? STEEL : "#e6eaf0"; g.beginPath(); g.ellipse(x, y, r, r * 0.22, 0, 0, Math.PI * 2); g.stroke(); }
  g.lineWidth = 3; g.strokeStyle = "rgba(255,255,255,0.8)"; g.beginPath(); g.moveTo(x - r * 0.55, y1 - 2); g.lineTo(x - r * 0.55, y0 + 2); g.stroke();
};
/** one spring held in the hand, 160 x 160 */
export const fxCoil = (p: Pen) => coils(p, 80, 124, 44, 52, 13);
/** a spring stretched between two hands (an arch), 300 x 180 */
export const fxArch = (p: Pen) => {
  const g = p.g;
  for (let k = 0; k < 22; k++) { const u = k / 21, a = Math.PI * u, x = 150 - 120 * Math.cos(a), y = 160 - 120 * Math.sin(a);
    g.save(); g.translate(x, y); g.rotate(a - Math.PI / 2);
    g.lineWidth = 7; g.strokeStyle = "#241726"; g.beginPath(); g.ellipse(0, 0, 28, 7, 0, 0, Math.PI * 2); g.stroke();
    g.lineWidth = 4; g.strokeStyle = k % 2 ? STEEL : "#e6eaf0"; g.beginPath(); g.ellipse(0, 0, 28, 7, 0, 0, Math.PI * 2); g.stroke(); g.restore(); }
};
/** a wooden tray of springs, 260 x 160 */
export const fxTray = (p: Pen) => {
  for (let k = 0; k < 4; k++) coils(p, 50 + k * 54, 112, 66 + 8 * hh(k, 1), 24, 8);
  p.poly([[10, 104], [250, 104], [236, 146], [24, 146]], "#9a6a3a", 5);
};
/** a big dictionary held open, 280 x 200; flip 0..1 turns a page over (from right to left) */
export const fxDict = (p: Pen, flip = -1) => {
  p.poly([[8, 40], [140, 30], [140, 182], [12, 186]], "#3a2a5a", 5);
  p.poly([[272, 40], [140, 30], [140, 182], [268, 186]], "#3a2a5a", 5);
  p.poly([[20, 46], [136, 38], [136, 172], [24, 176]], "#f6f0e0", 4);
  p.poly([[260, 46], [144, 38], [144, 172], [256, 176]], "#f2eada", 4);
  const g = p.g; g.strokeStyle = "#b0a890"; g.lineWidth = 3;
  for (let k = 0; k < 8; k++) { const y = 58 + k * 14; g.beginPath(); g.moveTo(34, y + 2); g.lineTo(122 - 20 * hh(k, 1), y); g.stroke(); g.beginPath(); g.moveTo(156, y); g.lineTo(244 - 20 * hh(k, 2), y + 2); g.stroke(); }
  if (flip >= 0 && flip <= 1) { const w = 116 * Math.cos(Math.PI * flip); p.poly([[140, 34], [140 + w, 40], [140 + w, 176], [140, 176]], "#fbf6ea", 4); }
};
/** a plain toy box (a spring drawn on its lid, no words), 200 x 160; c = box colour */
export const fxBox = (p: Pen, c = "#3a6aa8") => {
  p.poly([[20, 60], [120, 36], [184, 62], [84, 88]], "#f2e6c8", 5);
  p.poly([[20, 60], [84, 88], [84, 146], [20, 118]], c, 5);
  p.poly([[84, 88], [184, 62], [184, 120], [84, 146]], c, 5);
  const g = p.g; g.fillStyle = "rgba(255,255,255,0.18)"; g.beginPath(); g.moveTo(84, 88); g.lineTo(184, 62); g.lineTo(184, 74); g.lineTo(84, 100); g.fill();
  for (let k = 0; k < 5; k++) { g.lineWidth = 4; g.strokeStyle = "#8e96a2"; g.beginPath(); g.ellipse(104 - k * 0, 60 - k * 4, 22, 7, 0, 0, Math.PI * 2); g.stroke(); }
};
/** a wooden bucket of water, 160 x 160 */
export const fxBucket = (p: Pen) => {
  p.poly([[26, 52], [134, 52], [120, 148], [40, 148]], "#a8784a", 5);
  for (const y of [74, 126]) p.poly([[28 + (y - 52) * 0.14, y - 4], [132 - (y - 52) * 0.14, y - 4], [131 - (y - 52) * 0.14, y + 4], [29 + (y - 52) * 0.14, y + 4]], "#5a5a5e", 3);
  p.ell(80, 52, 54, 12, "#6ab0e0", 5);
  p.g.strokeStyle = "#241726"; p.g.lineWidth = 5; p.g.beginPath(); p.g.arc(80, 52, 56, Math.PI * 1.05, Math.PI * 1.95); p.g.stroke();
};
/** a field radio pack on someone's back (a box with a short whip), 140 x 200 */
export const fxRadio = (p: Pen) => {
  p.poly([[20, 70], [120, 70], [120, 190], [20, 190]], "#5a6a42", 5);
  p.poly([[34, 86], [106, 86], [106, 120], [34, 120]], "#3a4430", 4);
  for (let k = 0; k < 3; k++) p.ell(46 + k * 24, 150, 8, 8, "#2a2a2a", 3);
  p.stroke([[100, 70], [110, 14]], 6, "#2a2a2a");
};
/** a wrapped present with a ribbon bow, 160 x 160; c = paper colour */
export const fxGift = (p: Pen, c = "#c8352c", rib = "#f2d64a") => {
  p.poly([[24, 58], [136, 58], [136, 146], [24, 146]], c, 5);
  p.poly([[70, 58], [90, 58], [90, 146], [70, 146]], rib, 3);
  p.ell(62, 46, 20, 12, rib, 4); p.ell(98, 46, 20, 12, rib, 4); p.ell(80, 52, 8, 8, rib, 3);
};
