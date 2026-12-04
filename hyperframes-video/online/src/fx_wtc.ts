// Effect cards for "The Day New York Walked Home" (Canvas2D through the Pen, our own drawings): billows of smoke and
// dust, the fireball of an impact (painted cartoon flame, no debris, no people), a tiny wire-walker with his pole, a
// paper coffee cup, a folded blanket, a tray of sandwiches, a bunch of flowers and a candle in a glass.
import { Pen } from "./toon";
type P2 = [number, number];
const rect = (x0: number, y0: number, x1: number, y1: number): P2[] => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
const hh = (i: number, s = 0) => { const v = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v); };
const grip = (p: Pen, x: number, y: number, r: number, skin: string) => {
  p.ell(x, y, r, r * 0.78, skin, 4);
  p.ell(x - r * 0.75, y - r * 0.55, r * 0.34, r * 0.5, skin, 3.5, 0, 360, -30);
};
/** a billow of smoke or dust, 256 x 256: overlapping round lobes, a lit top and a shaded base (seed varies the shape) */
export const fxPuff = (p: Pen, lit: string, shade: string, seed: number) => {
  const g = p.g;
  const lobes: [number, number, number][] = [];
  for (let k = 0; k < 9; k++) { const a = (k / 9) * Math.PI * 2 + hh(seed, k) * 0.6, r = 46 + 26 * hh(seed, k + 9); lobes.push([128 + Math.cos(a) * (58 - r * 0.35), 132 + Math.sin(a) * (50 - r * 0.3), r]); }
  lobes.push([128, 128, 70]);
  {
    g.save();
    const gr = g.createLinearGradient(0, 40, 0, 230); gr.addColorStop(0, lit); gr.addColorStop(1, shade);
    g.fillStyle = gr; g.beginPath(); for (const [x, y, r] of lobes) { g.moveTo(x + r, y); g.arc(x, y, r, 0, Math.PI * 2); } g.fill();
    g.globalAlpha = 0.35; g.fillStyle = shade; g.beginPath(); for (const [x, y, r] of lobes) if (y > 130) { g.moveTo(x + r * 0.7, y + 10); g.arc(x, y + 10, r * 0.7, 0, Math.PI * 2); } g.fill();
    g.restore();
  }
};
/** the fireball of an impact, 256 x 256: a white-yellow core in orange flame tongues edged with dark red (u = age 0..1) */
export const fxFire = (p: Pen, seed: number) => {
  const g = p.g;
  g.save();
  const lobes: [number, number, number][] = [];
  for (let k = 0; k < 11; k++) { const a = (k / 11) * Math.PI * 2 + hh(seed, k), r = 40 + 30 * hh(seed, k + 3); lobes.push([128 + Math.cos(a) * 62, 128 + Math.sin(a) * 56, r]); }
  const path = (k: number) => { g.beginPath(); for (const [x, y, r] of lobes) { g.moveTo(x + r * k, y); g.arc(x, y, r * k, 0, Math.PI * 2); } g.moveTo(128 + 72 * k, 128); g.arc(128, 128, 72 * k, 0, Math.PI * 2); };
  g.fillStyle = "#8a1e12"; path(1.0); g.fill();
  g.fillStyle = "#e8541e"; path(0.86); g.fill();
  g.fillStyle = "#ff9a2e"; path(0.66); g.fill();
  g.fillStyle = "#ffd76a"; g.beginPath(); g.arc(124, 124, 52, 0, Math.PI * 2); g.fill();
  g.fillStyle = "#fff6d8"; g.beginPath(); g.arc(120, 118, 26, 0, Math.PI * 2); g.fill();
  g.restore();
};
/** a band of fire showing in a gash, 256 x 64: flickering orange flames along a dark slot */
export const fxFireBand = (p: Pen, seed: number) => {
  const g = p.g;
  g.fillStyle = "#2a1a18"; g.fillRect(0, 18, 256, 30);
  for (let k = 0; k < 16; k++) { const x = k * 16 + hh(seed, k) * 8, h = 14 + 22 * hh(seed, k + 5);
    g.fillStyle = k % 3 ? "#ff8a2a" : "#ffd060"; g.beginPath(); g.moveTo(x - 8, 48); g.quadraticCurveTo(x, 48 - h * 1.4, x + 8, 48); g.fill(); }
};
/** the wire-walker far above: a black stick figure on the wire with his long balancing pole, 512 x 256 */
export const fxWireWalker = (p: Pen) => {
  p.ol = 6;
  p.stroke([[20, 150], [492, 162]], 10, "#2a2a30");                // the pole, bowed
  p.stroke([[256, 156], [256, 96]], 14, "#1e1d22");                // body
  p.ell(256, 78, 16, 18, "#1e1d22", 0);                            // head
  p.stroke([[256, 156], [240, 214]], 12, "#1e1d22"); p.stroke([[256, 156], [272, 214]], 12, "#1e1d22"); // legs
  p.stroke([[256, 112], [200, 150]], 9, "#1e1d22"); p.stroke([[256, 112], [312, 152]], 9, "#1e1d22");   // arms on the pole
};
/** a paper coffee cup with a lid, held, 140 x 180 */
export const fxCoffee = (p: Pen, skin: string) => {
  p.ol = 5;
  p.poly([[40, 40], [100, 40], [92, 160], [48, 160]], "#f2eee6", 5);
  p.poly(rect(34, 28, 106, 44), "#ece8e0", 4);
  p.poly(rect(44, 78, 96, 116), "#6a4a32", 3);
  grip(p, 60, 112, 22, skin);
};
/** a folded wool blanket carried in both arms, 260 x 150 */
export const fxBlanket = (p: Pen, c = "#8a3a3a") => {
  p.ol = 5;
  p.poly([[20, 40], [240, 34], [246, 116], [16, 122]], c, 5);
  for (let k = 0; k < 3; k++) p.stroke([[24, 62 + k * 20], [242, 58 + k * 20]], 4, "#e8dcc4");
  p.stroke([[18, 80], [244, 76]], 3, "#5a2424");
};
/** a tray of sandwiches and paper cups, carried flat, 280 x 140 */
export const fxTray = (p: Pen) => {
  p.ol = 5;
  p.poly([[14, 96], [266, 96], [252, 122], [28, 122]], "#b8bcc4", 5);
  for (let k = 0; k < 4; k++) { const x = 40 + k * 50; p.poly([[x - 18, 96], [x + 18, 96], [x, 64]], "#e8d4a0", 4); p.stroke([[x - 12, 88], [x + 12, 88]], 3, "#7a9a4a"); }
  for (let k = 0; k < 2; k++) p.poly(rect(232 - k * 26, 58, 252 - k * 26, 96), "#f2eee6", 4);
};
/** a bunch of flowers laid down, 200 x 200 */
export const fxFlowers = (p: Pen, seed: number) => {
  p.ol = 4;
  for (let k = 0; k < 7; k++) p.stroke([[100, 190], [40 + k * 20, 70 + hh(seed, k) * 30]], 4, "#3a6a3a");
  const C = ["#e8384a", "#f2f0ea", "#f4c430", "#e86aa0", "#f2f0ea", "#e8384a", "#9a6ad8"];
  for (let k = 0; k < 7; k++) { const x = 40 + k * 20, y = 64 + hh(seed, k) * 30; p.ell(x, y, 15, 13, C[(k + seed) % 7], 4); p.ell(x, y, 5, 5, "#f4d060", 0); }
  p.poly([[70, 150], [130, 150], [116, 196], [84, 196]], "#e8e4d8", 4);
};
/** a candle burning in a glass, 100 x 160 */
export const fxCandle = (p: Pen) => {
  p.ol = 4;
  p.poly(rect(28, 70, 72, 150), "#d8402a", 4);
  p.poly(rect(34, 56, 66, 72), "#f2eee2", 3);
  p.ell(50, 34, 9, 18, "#ffcf5a", 0); p.ell(50, 40, 4, 8, "#fff6d0", 0);
};
/** a burned young pear tree in a sack of soil: charred black stubs, one green sprig, 220 x 360 */
export const fxBurnedTree = (p: Pen) => {
  p.ol = 5;
  p.poly([[60, 300], [160, 300], [172, 356], [48, 356]], "#a8865a", 5);
  p.band([[110, 300], [106, 120]], "#2a2220", 18, 4, "round");
  p.band([[108, 210], [60, 140]], "#2a2220", 10, 3, "round"); p.band([[107, 170], [158, 104]], "#2a2220", 9, 3, "round");
  p.band([[106, 130], [92, 60]], "#2a2220", 8, 3, "round"); p.band([[60, 140], [44, 120]], "#2a2220", 6, 2, "round");
  for (const [x, y] of [[160, 100], [168, 92], [152, 90], [172, 104]] as P2[]) p.ell(x, y, 12, 8, "#5aa04a", 3, 0, 360, -30);
};
