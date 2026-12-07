// Effect cards for "The Two Missing Digits" (Canvas2D through the Pen, our own drawings): an armful of fan-fold
// printouts, the big board blinking 99, a tray of punch cards and one card held up with the year's two columns
// punched, the odometer rolling over, a portable generator, a grocery bag, a lunch box, binders, a rental tape, the
// receipt strip, a cup of coins, fireworks, confetti, a marker and the circle it draws. Digits appear only as story
// symbols (99 on the board, the odometer wheels); no words anywhere.
import { Pen } from "./toon";
type P2 = [number, number];
const rect = (x0: number, y0: number, x1: number, y1: number): P2[] => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
const hh = (i: number, s = 0) => { const v = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v); };
const grip = (p: Pen, x: number, y: number, r: number, skin: string) => {
  p.ell(x, y, r, r * 0.78, skin, 4);
  p.ell(x - r * 0.75, y - r * 0.55, r * 0.34, r * 0.5, skin, 3.5, 0, 360, -30);
};

/** an armful of fan-fold computer printouts (green-bar paper, sprocket holes), one fold hanging loose, 300 x 260 */
export const fxPrintout = (p: Pen, skin: string) => {
  p.ol = 5;
  for (let k = 0; k < 5; k++) { const y = 40 + k * 22; p.poly([[40, y], [260, y - 4], [262, y + 20], [38, y + 24]], k % 2 ? "#eef4e6" : "#f6f8f0", 4); }
  p.poly([[60, 150], [240, 146], [236, 248], [70, 240]], "#f6f8f0", 4.5);       // the loose fold hanging down
  for (let r = 0; r < 4; r++) p.poly([[64 + r, 160 + r * 22], [238 - r, 156 + r * 22], [237 - r, 166 + r * 22], [65 + r, 170 + r * 22]], "#cfe8c8", 0);
  for (let r = 0; r < 7; r++) { p.dot(76, 158 + r * 12, 2.2, "#9aa89a"); p.dot(226, 154 + r * 12, 2.2, "#9aa89a"); }
  grip(p, 42, 112, 24, skin); grip(p, 258, 108, 24, skin);
};
/** a seven-segment digit at (x, y), w x h, in colour c (dim segments drawn faintly) */
const seg7 = (p: Pen, d: number, x: number, y: number, w: number, h: number, c: string | null, dim: string | null) => {
  const S = [[1, 1, 1, 1, 1, 1, 0], [0, 1, 1, 0, 0, 0, 0], [1, 1, 0, 1, 1, 0, 1], [1, 1, 1, 1, 0, 0, 1], [0, 1, 1, 0, 0, 1, 1], [1, 0, 1, 1, 0, 1, 1], [1, 0, 1, 1, 1, 1, 1], [1, 1, 1, 0, 0, 0, 0], [1, 1, 1, 1, 1, 1, 1], [1, 1, 1, 1, 0, 1, 1]][d];
  const t = w * 0.2, g = p.g, hw = h / 2;
  const R: [number, number, number, number][] = [[x + t, y, w - 2 * t, t], [x + w - t, y + t, t, hw - 1.5 * t], [x + w - t, y + hw + 0.5 * t, t, hw - 1.5 * t], [x + t, y + h - t, w - 2 * t, t], [x, y + hw + 0.5 * t, t, hw - 1.5 * t], [x, y + t, t, hw - 1.5 * t], [x + t, y + hw - t / 2, w - 2 * t, t]];
  R.forEach(([a, b, c2, d2], i) => { const f = S[i] ? c : dim; if (!f) return; g.fillStyle = f; g.fillRect(a, b, c2, d2); });
};
/** the big board: the year 99 in huge red lamps, blinking (on = lit), 512 x 256 */
export const fxBoard99 = (p: Pen, on: boolean) => {
  const g = p.g;
  g.fillStyle = "#12161c"; g.fillRect(0, 0, 512, 256);
  const c = on ? "#ff3a2a" : "#5a1c18", dim = "#1f1719";
  seg7(p, 8, 120, 34, 120, 188, dim, null); seg7(p, 8, 272, 34, 120, 188, dim, null);   // unlit segments first, no glow
  if (on) { g.shadowColor = "rgba(255,80,50,0.9)"; g.shadowBlur = 24; }
  seg7(p, 9, 120, 34, 120, 188, c, null); seg7(p, 9, 272, 34, 120, 188, c, null);
  g.shadowBlur = 0;
  g.fillStyle = "rgba(255,255,255,0.05)"; for (let y = 0; y < 256; y += 8) g.fillRect(0, y, 512, 2);
};
/** a long wooden tray of punch cards carried in both hands, 300 x 170 */
export const fxCardTray = (p: Pen, skin: string) => {
  p.ol = 5;
  for (let k = 0; k < 22; k++) p.poly(rect(48 + k * 9.5, 38 - (k % 3) * 3, 56 + k * 9.5, 100), k % 6 === 3 ? "#e8b8a0" : "#f2ead2", 2);
  p.poly(rect(36, 80, 264, 140), "#9a6a3a", 5);
  p.poly(rect(36, 80, 264, 92), "#b07a44", 3);
  grip(p, 40, 124, 22, skin); grip(p, 260, 124, 22, skin);
};
/** one punch card held up at a corner: cream card with the clipped corner, faint printed columns, rows of punched holes;
 *  two columns of holes outlined in red (the year, two digits), 420 x 230 */
export const fxPunchCard = (p: Pen, skin: string) => {
  p.ol = 5;
  p.poly([[62, 40], [380, 40], [380, 200], [40, 200], [40, 62]], "#f2e8cc", 5);
  const g = p.g;
  g.fillStyle = "rgba(160,120,80,0.35)"; for (let c = 0; c < 40; c++) for (let r = 0; r < 10; r++) g.fillRect(56 + c * 8, 58 + r * 13, 3, 5);
  for (let c = 0; c < 40; c++) { const n = c >= 28 && c <= 29 ? 2 : hh(c, 4) < 0.55 ? 1 + Math.floor(hh(c, 5) * 2) : 0;
    for (let k = 0; k < n; k++) { const r = Math.floor(hh(c * 3 + k, 6) * 10); g.fillStyle = "#2a2420"; g.fillRect(55 + c * 8, 56 + (c === 28 ? (k ? 9 : 6) : c === 29 ? (k ? 9 : 2) : r) * 13, 5, 9); } }
  p.g.strokeStyle = "#d8302a"; p.g.lineWidth = 5; p.g.strokeRect(272, 46, 26, 140);
  grip(p, 52, 192, 24, skin);
};
/** the odometer: five white-on-black wheels rolling from 99999 (u = 0) to 00000 (u = 1), the right wheel leading; a
 *  chrome bezel, 420 x 150 */
export const fxOdometer = (p: Pen, u: number) => {
  const g = p.g;
  g.fillStyle = "#c8ccd2"; g.beginPath(); g.roundRect(6, 6, 408, 138, 22); g.fill();
  g.fillStyle = "#121216"; g.beginPath(); g.roundRect(20, 20, 380, 110, 12); g.fill();
  g.font = "bold 86px sans-serif"; g.textAlign = "center"; g.textBaseline = "middle";
  for (let k = 0; k < 5; k++) {
    const x = 36 + k * 70, w = 62, lag = (4 - k) * 0.12, v = Math.max(0, Math.min(1, (u - lag) / (1 - 0.48))), e = v * v * (3 - 2 * v);
    g.save(); g.beginPath(); g.rect(x, 26, w, 98); g.clip();
    g.fillStyle = k === 4 ? "#f4ece0" : "#e8e4dc"; g.fillRect(x, 26, w, 98);
    g.fillStyle = "#121216"; g.fillText("9", x + w / 2, 76 - e * 98); g.fillText("0", x + w / 2, 76 + 98 - e * 98);
    const sh = g.createLinearGradient(0, 26, 0, 124); sh.addColorStop(0, "rgba(0,0,0,0.45)"); sh.addColorStop(0.25, "rgba(0,0,0,0)"); sh.addColorStop(0.75, "rgba(0,0,0,0)"); sh.addColorStop(1, "rgba(0,0,0,0.45)");
    g.fillStyle = sh; g.fillRect(x, 26, w, 98); g.restore();
  }
  g.strokeStyle = "#2a2a30"; g.lineWidth = 5; g.beginPath(); g.roundRect(6, 6, 408, 138, 22); g.stroke();
};
/** a portable generator in a black tube frame, carried in both hands, 300 x 240 */
export const fxGenerator = (p: Pen, skin: string) => {
  p.ol = 6;
  p.poly(rect(62, 58, 238, 96), "#e8b83a", 5);                                   // the yellow fuel tank on top, with its cap
  p.ell(206, 54, 12, 8, "#2a2a30", 3);
  p.poly(rect(70, 104, 170, 196), "#4a4c52", 5);                                 // the engine block with cooling fins
  for (let k = 0; k < 5; k++) p.stroke([[78, 116 + k * 16], [162, 116 + k * 16]], 4, "#2a2a30");
  p.poly(rect(176, 112, 232, 196), "#d8402a", 4);                                // the red control panel: two sockets and a pull-start
  p.ell(192, 134, 9, 9, "#1e1d22", 3); p.ell(216, 134, 9, 9, "#1e1d22", 3); p.ell(204, 170, 12, 12, "#2a2a30", 3);
  p.stroke([[44, 210], [44, 46], [256, 46], [256, 210]], 12, "#1e1d22"); p.stroke([[40, 210], [260, 210]], 12, "#1e1d22"); // the tube frame
  p.stroke([[150, 46], [150, 210]], 8, "#1e1d22");
  grip(p, 44, 120, 24, skin); grip(p, 256, 120, 24, skin);
};
/** a brown paper grocery bag full (a loaf, tins, a bunch of bananas), held against the chest, 220 x 260 */
export const fxGroceryBag = (p: Pen, skin: string) => {
  p.ol = 5;
  p.poly([[70, 30], [120, 24], [126, 90], [76, 92]], "#d8a85a", 4); p.poly([[118, 50], [160, 44], [164, 96], [122, 98]], "#c8302a", 4);
  p.poly([[134, 36], [176, 40], [170, 70], [140, 64]], "#f2d04a", 4);
  p.poly([[40, 86], [180, 86], [170, 240], [50, 240]], "#c89a62", 5);
  p.stroke([[52, 110], [168, 110]], 3, "#a87a48");
  grip(p, 44, 170, 22, skin); grip(p, 176, 170, 22, skin);
};
/** a metal lunch box carried by its handle, 180 x 170 */
export const fxLunchbox = (p: Pen, skin: string, c = "#3a6a8a") => {
  p.ol = 5;
  p.arc(90, 52, 30, 26, 180, 360, 9, "#3a3a40");
  p.poly(rect(28, 52, 152, 150), c, 5); p.poly(rect(28, 52, 152, 72), "#d8dce0", 4);
  p.poly(rect(82, 88, 98, 104), "#d8dce0", 3);
  grip(p, 90, 40, 18, skin);
};
/** three ring binders and a printout under the arm, 220 x 200 */
export const fxBinders = (p: Pen, skin: string) => {
  p.ol = 5;
  const C = ["#3a6a4a", "#2a3a6a", "#3a6a4a"];  // two greens and a navy (no three-colour stripe that reads as a flag)
  for (let k = 0; k < 3; k++) { const y = 50 + k * 40; p.poly([[30, y], [190, y - 6], [192, y + 36], [32, y + 40]], C[k], 4.5); p.poly([[30, y], [48, y - 1], [50, y + 39], [32, y + 40]], "#2a2a30", 3); }
  grip(p, 176, 120, 22, skin);
};
/** a rental tape (a black cassette in a clear case) held in one hand, 180 x 140 */
export const fxTape = (p: Pen, skin: string) => {
  p.ol = 5;
  p.poly(rect(30, 30, 160, 110), "#1e1d22", 5);
  p.poly(rect(48, 42, 142, 64), "#f2eee4", 3);
  p.ell(66, 86, 12, 12, "#3a3a40", 3); p.ell(124, 86, 12, 12, "#3a3a40", 3);
  p.poly(rect(84, 78, 106, 98), "#5a4a3a", 2.5);
  grip(p, 40, 104, 20, skin);
};
/** one length of receipt paper lying flat (a tile of the spooling strip): white, faint grey printed rows, 64 x 256 */
export const fxReceipt = (p: Pen) => {
  const g = p.g;
  g.fillStyle = "#f8f6f0"; g.fillRect(4, 0, 56, 256);
  g.fillStyle = "rgba(90,90,100,0.45)"; for (let r = 0; r < 18; r++) { g.fillRect(10, 8 + r * 14, 18 + 14 * hh(r, 2), 4); g.fillRect(40, 8 + r * 14, 12, 4); }
  g.fillStyle = "rgba(0,0,0,0.25)"; g.fillRect(4, 0, 2, 256); g.fillRect(58, 0, 2, 256);
};
/** a plastic cup of coins held, 140 x 180 */
export const fxCoins = (p: Pen, skin: string) => {
  p.ol = 5;
  p.poly([[34, 50], [106, 50], [96, 160], [44, 160]], "#e8e4dc", 5);
  for (let k = 0; k < 5; k++) p.ell(46 + k * 12, 48 - (k % 2) * 4, 9, 5, "#d8b04a", 2.5);
  grip(p, 56, 120, 22, skin);
};
/** a firework burst: streaks of sparks from the centre, radius growing with u, fading at the end (soft card), 256 x 256 */
export const fxFirework = (p: Pen, c: string, u: number, seed: number) => {
  const g = p.g, R = 30 + 92 * Math.sqrt(u), a = u < 0.7 ? 1 : 1 - (u - 0.7) / 0.3;
  g.globalAlpha = a;
  const gl = g.createRadialGradient(128, 128, 0, 128, 128, R * 1.1); gl.addColorStop(0, "rgba(255,250,230,0.55)"); gl.addColorStop(1, "rgba(255,240,200,0)"); g.fillStyle = gl; g.fillRect(0, 0, 256, 256);
  for (let k = 0; k < 28; k++) { const an = (k / 28) * Math.PI * 2 + hh(seed, k) * 0.2, r0 = R * 0.35, r1 = R * (0.85 + 0.15 * hh(k, seed));
    g.strokeStyle = c; g.lineWidth = 4; g.lineCap = "round"; g.beginPath(); g.moveTo(128 + Math.cos(an) * r0, 128 + Math.sin(an) * r0 + 10 * u * u); g.lineTo(128 + Math.cos(an) * r1, 128 + Math.sin(an) * r1 + 22 * u * u); g.stroke();
    g.fillStyle = "#fffaf0"; g.beginPath(); g.arc(128 + Math.cos(an) * r1, 128 + Math.sin(an) * r1 + 22 * u * u, 4, 0, 7); g.fill(); }
  g.globalAlpha = 1;
};
/** a rising firework trail (a bright head, a fading tail), 32 x 128 */
export const fxTrail = (p: Pen) => {
  const g = p.g, gr = g.createLinearGradient(0, 0, 0, 128); gr.addColorStop(0, "rgba(255,240,200,1)"); gr.addColorStop(1, "rgba(255,200,120,0)");
  g.fillStyle = gr; g.fillRect(13, 6, 6, 122); g.fillStyle = "#fffaf0"; g.beginPath(); g.arc(16, 8, 7, 0, 7); g.fill();
};
/** a confetti flake in one colour, 32 x 20 */
export const fxConfetti = (p: Pen, c: string) => { p.g.fillStyle = c; p.g.fillRect(2, 2, 28, 16); };
/** a red marker held in a hand, 120 x 170 */
export const fxMarker = (p: Pen, skin: string) => {
  p.ol = 4.5;
  p.poly([[54, 20], [72, 20], [72, 120], [54, 120]], "#c8302a", 4.5); p.poly([[56, 8], [70, 8], [68, 20], [58, 20]], "#2a2a30", 3);
  p.stroke([[62, 126], [86, 168]], 26, skin); p.stroke([[66, 140], [92, 170]], 30, "#e8e8ee");   // the wrist and white sleeve running out of frame
  grip(p, 62, 118, 22, skin);
};
/** the hand-drawn red circle, drawn up to progress u (0..1), 200 x 150 */
export const fxCircle = (p: Pen, u: number) => {
  const g = p.g; if (u <= 0) return;
  g.strokeStyle = "#d8201e"; g.lineWidth = 11; g.lineCap = "round"; g.beginPath();
  const n = Math.max(2, Math.round(60 * u));
  for (let i = 0; i <= n; i++) { const a = -2.2 + (i / 60) * Math.PI * 2.15, r = 1 + 0.06 * Math.sin(i * 0.3); const x = 100 + Math.cos(a) * 82 * r, y = 75 + Math.sin(a) * 56 * r; if (i) g.lineTo(x, y); else g.moveTo(x, y); }
  g.stroke();
};
