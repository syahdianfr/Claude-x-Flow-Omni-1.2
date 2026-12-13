// Effect cards for "The Glue That Failed" (Canvas2D through the Pen, our own drawings): a yellow sticky note, a stack of
// yellow pads, a lab flask of glue, a card with a slip that peels off, a hymn book with paper bookmarks, a falling
// bookmark, a glue pot and brush, a ream of yellow scrap paper, the close-up of the glue's tiny balls under a sheet of
// paper. No words, numbers or emblems anywhere.
import { Pen } from "./toon";
type P2 = [number, number];
const hh = (i: number, s = 0) => { const v = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v); };
export const YEL = "#f6d84a", YEL_D = "#e2bc2a", YEL_L = "#fbe98a";

/** one square yellow note, 160 x 160; curl 0..1 lifts the bottom-right corner */
export const fxNote = (p: Pen, curl = 0.2, scrib = false) => {
  const c = 40 * curl;
  p.poly([[14, 14], [146, 14], [146, 146 - c], [146 - c, 146], [14, 146]], YEL, 5);
  if (c > 2) p.poly([[146, 146 - c], [146 - c * 0.9, 146 - c * 0.9], [146 - c, 146]], YEL_D, 4);
  p.g.fillStyle = "rgba(0,0,0,0.08)"; p.g.fillRect(14, 14, 132, 22);   // the gummed strip, a little darker
  if (scrib) { const g = p.g; g.strokeStyle = "#3a4a8a"; g.lineWidth = 5; g.lineCap = "round";   // a doodle (no writing): a squiggle and a tick
    g.beginPath(); for (let k = 0; k <= 8; k++) { const x = 34 + k * 11, y = 70 + 8 * Math.sin(k * 1.4); k ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke();
    g.beginPath(); g.moveTo(40, 106); g.lineTo(56, 120); g.lineTo(86, 96); g.stroke(); }
};
/** a stack of pads seen at an angle, 200 x 160 */
export const fxPad = (p: Pen) => {
  p.poly([[20, 70], [120, 40], [184, 72], [84, 104]], YEL, 5);
  p.poly([[20, 70], [84, 104], [84, 140], [20, 106]], YEL_D, 5);
  p.poly([[84, 104], [184, 72], [184, 108], [84, 140]], "#e8c838", 5);
  const g = p.g; g.strokeStyle = "rgba(150,110,20,0.55)"; g.lineWidth = 2.5;
  for (let k = 1; k < 6; k++) { g.beginPath(); g.moveTo(22, 70 + k * 6); g.lineTo(84, 104 + k * 6); g.lineTo(182, 72 + k * 6); g.stroke(); }
};
/** a lab flask (conical) half full of milky glue, 140 x 200 */
export const fxFlask = (p: Pen) => {
  p.poly([[58, 20], [82, 20], [82, 70], [128, 184], [12, 184], [58, 70]], "#e8f2f6", 5);
  p.poly([[40, 116], [100, 116], [124, 180], [16, 180]], "#f2ecd8", 3);
  p.g.fillStyle = "rgba(255,255,255,0.6)"; p.g.fillRect(30, 130, 8, 40);
  p.poly([[54, 12], [86, 12], [86, 24], [54, 24]], "#c8a46a", 4);
};
/** a grey card with a yellow slip on it; peel 0..1 lifts the slip off and away (falls out of the card) */
export const fxPeel = (p: Pen, peel: number) => {
  p.poly([[16, 16], [204, 16], [204, 144], [16, 144]], "#cfd6da", 5);
  const u = Math.max(0, Math.min(1, peel)), lift = 70 * u;
  if (u < 0.98) { const g = p.g; g.save(); g.translate(110, 80 - 20 * u); g.rotate(-0.5 * u);
    p.poly([[-50, -34], [50, -34], [50 - lift * 0.3, 34 - lift * 0.6], [-50, 34]], YEL, 5); g.restore(); }
};
/** a hymn book held open, 260 x 180; tabs = how many paper bookmarks stick out of the top; yel = the bookmarks are yellow notes */
export const fxHymn = (p: Pen, tabs: number, yel = false) => {
  for (let k = 0; k < tabs; k++) { const x = 40 + k * 46 + 6 * hh(k, 2); p.poly([[x, 2 + 6 * hh(k, 3)], [x + (yel ? 34 : 26), 2 + 6 * hh(k, 3)], [x + (yel ? 34 : 26), 60], [x, 60]], yel ? YEL : "#f6f2e6", 4); }
  p.poly([[12, 44], [128, 32], [130, 160], [16, 160]], "#f6f0e0", 5);
  p.poly([[248, 44], [132, 32], [130, 160], [244, 160]], "#f2eada", 5);
  const g = p.g; g.strokeStyle = "#b0a890"; g.lineWidth = 4;
  for (let k = 0; k < 6; k++) { g.beginPath(); g.moveTo(28, 58 + k * 15); g.lineTo(112, 52 + k * 15); g.stroke(); g.beginPath(); g.moveTo(148, 52 + k * 15); g.lineTo(232, 58 + k * 15); g.stroke(); }
  p.poly([[8, 160], [130, 168], [252, 160], [252, 172], [8, 172]], "#6a1e2a", 4);
};
/** a paper bookmark strip falling (drawn upright), 60 x 160 */
export const fxSlip = (p: Pen) => { p.poly([[14, 10], [46, 14], [44, 150], [12, 146]], "#f6f2e6", 4); };
/** a small glue pot with a brush, 140 x 160 */
export const fxGlue = (p: Pen) => {
  p.stroke([[90, 14], [64, 90]], 9, "#8a5a32");
  p.poly([[24, 70], [116, 70], [110, 150], [30, 150]], "#7a8a9a", 5);
  p.ell(70, 70, 46, 12, "#f2ecd8", 4);
};
/** a ream of yellow scrap paper, 220 x 150 */
export const fxReam = (p: Pen) => {
  p.poly([[16, 50], [150, 24], [206, 50], [72, 76]], YEL_L, 5);
  p.poly([[16, 50], [72, 76], [72, 132], [16, 106]], YEL_D, 5);
  p.poly([[72, 76], [206, 50], [206, 106], [72, 132]], YEL, 5);
  const g = p.g; g.strokeStyle = "rgba(150,110,20,0.5)"; g.lineWidth = 2;
  for (let k = 1; k < 9; k++) { g.beginPath(); g.moveTo(18, 50 + k * 6); g.lineTo(72, 76 + k * 6); g.lineTo(204, 50 + k * 6); g.stroke(); }
};
/** the close-up: a sheet of paper resting on the glue's tiny balls, which sit on a surface; lift 0..1 peels the sheet
 *  up from the right (the balls stay behind on the note's side); 600 x 600 design units (draw scaled x2) */
export const fxBalls = (p: Pen, lift: number) => {
  const g = p.g; g.fillStyle = "#08070a"; g.fillRect(0, 0, 600, 600);
  g.save(); g.beginPath(); g.arc(300, 300, 270, 0, Math.PI * 2); g.clip();
  const rg = g.createRadialGradient(300, 260, 40, 300, 300, 290); rg.addColorStop(0, "#e8eef4"); rg.addColorStop(1, "#b8c8d8"); g.fillStyle = rg; g.fillRect(0, 0, 600, 600);
  // the surface (a page of a book, below)
  p.poly([[0, 420], [600, 420], [600, 600], [0, 600]], "#f2ead6", 6);
  const u = Math.max(0, Math.min(1, lift));
  // the yellow note (above), its gummed underside studded with balls; it tilts up from the left edge as it peels
  g.save(); g.translate(0, 300); g.rotate(-0.35 * u);
  p.poly([[-20, -140], [640, -140], [640, 40], [-20, 40]], YEL, 6);
  for (let k = 0; k < 13; k++) { const x = 30 + k * 46 + 8 * hh(k, 1), r = 18 + 8 * hh(k, 2); p.ell(x, 40 + r * 0.9, r, r, "#f4f6fa", 4.5); g.fillStyle = "rgba(255,255,255,0.8)"; g.beginPath(); g.arc(x - r * 0.3, 40 + r * 0.6, r * 0.3, 0, Math.PI * 2); g.fill(); }
  g.restore();
  // contact points: little sparks where the tops of the balls touch (only when resting)
  if (u < 0.05) for (let k = 0; k < 13; k++) { const x = 30 + k * 46 + 8 * hh(k, 1); g.fillStyle = "rgba(255,140,60,0.9)"; g.beginPath(); g.arc(x, 420, 6, 0, Math.PI * 2); g.fill(); }
  g.restore();
  g.strokeStyle = "#16121a"; g.lineWidth = 14; g.beginPath(); g.arc(300, 300, 270, 0, Math.PI * 2); g.stroke();
};
void ({} as P2);
