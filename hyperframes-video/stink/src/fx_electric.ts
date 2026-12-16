// Effect cards for "Like Amber" (Canvas2D through the Pen, our own drawings): a lump of amber held up in the hand, bits
// of straw (or feathers, or confetti) leaping up to it, a Leyden jar, electric sparks and lightning bolts, a silk kite
// with its key and string, a sheet of rain, a short stack of metal discs carried in both hands, a bar magnet, a goat,
// a balloon. No words or letters anywhere (the magnet's poles are told apart by colour only).
import { Pen } from "./toon";
type P2 = [number, number];
const rect = (x0: number, y0: number, x1: number, y1: number): P2[] => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
const hh = (i: number, s = 0) => { const v = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v); };
const grip = (p: Pen, x: number, y: number, r: number, skin: string) => {
  p.ell(x, y, r, r * 0.78, skin, 4);
  p.ell(x - r * 0.75, y - r * 0.55, r * 0.34, r * 0.5, skin, 3.5, 0, 360, -30);
};
const radial = (p: Pen, x: number, y: number, r: number, stops: [number, string][]) => {
  const g = p.g, gr = g.createRadialGradient(x, y, 0, x, y, r);
  for (const [o, c] of stops) gr.addColorStop(o, c);
  g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
};
const sm = (u: number) => { const x = Math.max(0, Math.min(1, u)); return x * x * (3 - 2 * x); };

/** a lump of amber held up between finger and thumb, glowing honey-gold with the light through it, 160 x 180;
 *  glow > 0 adds a warm halo (the sun shining through) */
export const fxAmber = (p: Pen, skin: string, glow = 0) => {
  if (glow > 0) radial(p, 80, 70, 76, [[0, `rgba(255,200,90,${0.55 * glow})`], [0.5, `rgba(255,170,60,${0.25 * glow})`], [1, "rgba(255,160,60,0)"]]);
  p.ol = 5;
  const blob: P2[] = [[52, 46], [86, 30], [118, 44], [124, 78], [106, 104], [70, 108], [46, 88]];
  p.poly(blob, "#e8961e", 5);
  p.clip(blob, () => { radial(p, 92, 60, 52, [[0, "#ffe6a0"], [0.45, "#f4b23a"], [1, "rgba(200,110,20,0.9)"]]);
    p.g.fillStyle = "rgba(140,70,10,0.35)"; p.g.beginPath(); p.g.ellipse(70, 92, 36, 14, -0.3, 0, Math.PI * 2); p.g.fill(); });
  p.poly(blob, null, 5);
  p.g.fillStyle = "rgba(255,255,255,0.75)"; p.g.beginPath(); p.g.ellipse(98, 50, 10, 5, -0.6, 0, Math.PI * 2); p.g.fill();
  p.dot(78, 72, 3.2, "#8a4a10"); p.dot(96, 84, 2.2, "#8a4a10");   // two tiny specks caught inside
  grip(p, 74, 128, 22, skin);
};
/** bits of straw (or feathers, or confetti) lying spread at the bottom of a tall card and leaping up into a cluster at
 *  the top as u goes 0 -> 1 (each bit with its own delay), 128 x 512 */
export const fxLeap = (p: Pen, u: number, kind: "straw" | "feather" | "confetti", seed = 1) => {
  const n = kind === "confetti" ? 26 : 18, cs = kind === "straw" ? ["#e8c860", "#d4a840", "#f2d880"] : kind === "feather" ? ["#f6f2ea", "#e8e2d6", "#fbfaf6"] : ["#e8483a", "#f2c43a", "#3a8ad8", "#4ac87a", "#e86a9a"];
  const g = p.g;
  for (let i = 0; i < n; i++) {
    const d = hh(i, seed) * 0.45, k = sm((u - d) / 0.5), x0 = 10 + hh(i, seed + 1) * 108, x1 = 64 + (hh(i, seed + 2) - 0.5) * 34, y0 = 500 - hh(i, seed + 3) * 14, y1 = 22 + hh(i, seed + 4) * 30;
    const x = x0 + (x1 - x0) * k + Math.sin(k * 7 + i) * 6 * (1 - k) * (k > 0 ? 1 : 0), y = y0 + (y1 - y0) * k, a = hh(i, seed + 5) * 6.3 + k * (hh(i, seed + 6) - 0.5) * 5;
    g.save(); g.translate(x, y); g.rotate(a);
    if (kind === "straw") { g.fillStyle = "#3a2a14"; g.fillRect(-15, -2.6, 30, 5.2); g.fillStyle = cs[i % 3]; g.fillRect(-14, -1.6, 28, 3.2); }
    else if (kind === "feather") { g.fillStyle = "#3a3430"; g.beginPath(); g.ellipse(0, 0, 12, 5, 0, 0, Math.PI * 2); g.fill(); g.fillStyle = cs[i % 3]; g.beginPath(); g.ellipse(0, 0, 10.5, 3.8, 0, 0, Math.PI * 2); g.fill(); }
    else { g.fillStyle = cs[i % 5]; g.fillRect(-5, -3.5, 10, 7); }
    g.restore();
  }
};
/** a Leyden jar held at the side: a glass jar, its lower half lined with tinfoil, a brass rod through the cork with a
 *  ball on top, 140 x 240 */
export const fxJar = (p: Pen, skin: string) => {
  p.ol = 5;
  p.poly([[34, 96], [106, 96], [112, 110], [112, 214], [104, 226], [36, 226], [28, 214], [28, 110]], "#cfe2ea", 5);
  p.poly([[30, 150], [110, 150], [110, 214], [102, 224], [38, 224], [30, 214]], "#b8bcc4", 0);
  p.g.fillStyle = "rgba(255,255,255,0.55)"; p.g.fillRect(40, 108, 8, 38);
  p.poly([[30, 150], [110, 150], [110, 214], [104, 226], [36, 226], [30, 214]], null, 4);
  p.poly(rect(46, 82, 94, 98), "#8a5a3a", 4);
  p.stroke([[70, 82], [70, 30]], 7, "#2a2018"); p.stroke([[70, 82], [70, 30]], 4, "#d8a83a");
  p.ell(70, 24, 13, 13, "#e8b84a", 4);
  p.stroke([[70, 98], [70, 170]], 3, "#8a6a3a");                  // the chain down inside to the foil
  grip(p, 116, 168, 20, skin);
};
/** an electric spark: a bright blue-white zigzag along the card with a soft glow, 256 x 96 */
export const fxSpark = (p: Pen, seed: number) => {
  const g = p.g;
  radial(p, 48, 128, 120, [[0, "rgba(200,225,255,0.55)"], [0.5, "rgba(160,200,255,0.18)"], [1, "rgba(160,200,255,0)"]]);
  const pts: P2[] = [[48, 8]]; for (let k = 1; k < 9; k++) pts.push([48 + (hh(k, seed) - 0.5) * 56, 8 + k * 30]); pts.push([48, 248]);
  for (const [w, c] of [[12, "rgba(150,190,255,0.6)"], [5, "#e8f2ff"], [2.2, "#ffffff"]] as [number, string][]) {
    g.strokeStyle = c; g.lineWidth = w; g.lineJoin = "round"; g.lineCap = "round"; g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke(); }
};
/** a lightning bolt from the top of the card to the bottom, with two side branches, 128 x 512 */
export const fxBolt = (p: Pen, seed: number) => {
  const g = p.g, pts: P2[] = [[64 + (hh(0, seed) - 0.5) * 30, 0]];
  for (let k = 1; k <= 12; k++) pts.push([64 + (hh(k, seed) - 0.5) * 70, (k / 12) * 512]);
  const br = (i: number, s: number): P2[] => { const [x, y] = pts[i]; const q: P2[] = [[x, y]]; for (let k = 1; k <= 4; k++) q.push([x + s * k * 12 + (hh(k + i, seed + 7) - 0.5) * 14, y + k * 26]); return q; };
  const paths = [pts, br(3, 1), br(6, -1)];
  for (const [w, c] of [[16, "rgba(170,190,255,0.45)"], [7, "#e6eeff"], [3, "#ffffff"]] as [number, string][]) for (const q of paths) {
    g.strokeStyle = c; g.lineWidth = q === pts ? w : w * 0.55; g.lineJoin = "round"; g.lineCap = "round"; g.beginPath(); q.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke(); }
};
/** a diamond silk kite (cream with a red cross panel) on two cross sticks, a pointed wire at the top, a tail of bows,
 *  200 x 300 (the bridle point at 100, 120) */
export const fxKite = (p: Pen) => {
  p.ol = 5;
  p.poly([[100, 8], [184, 110], [100, 200], [16, 110]], "#f2ead6", 5);
  p.poly([[100, 8], [184, 110], [100, 110]], "#c8463a", 0); p.poly([[100, 110], [16, 110], [100, 200]], "#c8463a", 0);
  p.poly([[100, 8], [184, 110], [100, 200], [16, 110]], null, 5);
  p.stroke([[100, 8], [100, 200]], 3.5, "#6a4a2a"); p.stroke([[16, 110], [184, 110]], 3.5, "#6a4a2a");
  p.stroke([[100, 8], [100, -2]], 3, "#2a2a30");
  const tail: P2[] = []; for (let k = 0; k <= 8; k++) tail.push([100 + Math.sin(k * 0.9) * 14, 200 + k * 12]);
  p.stroke(tail, 2.5, "#3a3028");
  for (let k = 1; k < 8; k += 2) { const [x, y] = tail[k]; p.poly([[x - 9, y - 5], [x, y], [x - 9, y + 5]], "#c8463a", 2.5); p.poly([[x + 9, y - 5], [x, y], [x + 9, y + 5]], "#c8463a", 2.5); }
};
/** a kite string: a thin dark line slightly bowed, top to bottom of the card, 32 x 512 */
/** a straight piece of line the full height of a 32 x 512 card (long lines are chains of these: see rope in cast.ts) */
export const fxRope = (p: Pen) => { const g = p.g; g.fillStyle = "#2a2622"; g.fillRect(0, 0, 32, 512); };   // the whole card is the line: its width is the card's width
/** the same for a thin stick: brown with an ink edge */
export const fxRod = (p: Pen) => { const g = p.g; g.strokeStyle = "#2a1a12"; g.lineWidth = 24; g.beginPath(); g.moveTo(16, 0); g.lineTo(16, 512); g.stroke(); g.strokeStyle = "#8a5a32"; g.lineWidth = 13; g.beginPath(); g.moveTo(16, 0); g.lineTo(16, 512); g.stroke(); };
export const fxString = (p: Pen) => { const g = p.g; g.strokeStyle = "#2a2622"; g.lineWidth = 9; g.beginPath(); g.moveTo(16, 0); g.quadraticCurveTo(22, 256, 16, 512); g.stroke(); };
/** a brass key hanging on the string, 64 x 110 */
export const fxKey = (p: Pen) => {
  p.ol = 4; p.stroke([[32, 0], [32, 18]], 2.4, "#2a2622");
  p.ell(32, 32, 14, 14, "#d8a83a", 4); p.ell(32, 32, 6, 6, "#4a3a2a", 0);
  p.poly(rect(28, 44, 36, 96), "#d8a83a", 3.5); p.poly(rect(36, 78, 46, 84), "#d8a83a", 3); p.poly(rect(36, 88, 44, 94), "#d8a83a", 3);
};
/** a sheet of rain: long thin slanted streaks, 256 x 512 */
export const fxRain = (p: Pen, seed: number) => {
  const g = p.g; g.lineCap = "round";
  for (let k = 0; k < 70; k++) { const x = hh(k, seed) * 300 - 20, y = hh(k, seed + 1) * 560 - 40, L = 40 + 50 * hh(k, seed + 2);
    g.strokeStyle = `rgba(220,230,245,${0.35 + 0.35 * hh(k, seed + 3)})`; g.lineWidth = 1.6 + 1.4 * hh(k, seed + 4); g.beginPath(); g.moveTo(x, y); g.lineTo(x - L * 0.18, y + L); g.stroke(); }
};
/** a short stack of metal discs (copper and zinc) carried in both hands, 180 x 130 */
export const fxDiscs = (p: Pen, skin: string) => {
  p.ol = 4;
  for (let k = 0; k < 6; k++) { const y = 96 - k * 11; p.ell(90, y, 46, 12, ["#c8763a", "#b8bcc4", "#8a6a4a"][k % 3], 3.5); }
  p.ell(90, 41, 46, 12, "#d8843e", 3.5);
  grip(p, 38, 92, 20, skin); grip(p, 142, 92, 20, skin);
};
/** a bar magnet held in the hand: one half red, one half blue (no letters), 230 x 90 */
export const fxMagnet = (p: Pen, skin: string) => {
  p.ol = 5;
  p.poly(rect(20, 30, 115, 62), "#c8352c", 5); p.poly(rect(115, 30, 210, 62), "#2a5ab8", 5);
  p.g.fillStyle = "rgba(255,255,255,0.35)"; p.g.fillRect(26, 34, 180, 6);
  grip(p, 168, 50, 22, skin);
};
/** a long garden stick held at the top, 64 x 512 (the hand at the top) */
export const fxStick = (p: Pen, skin: string) => {
  p.stroke([[32, 30], [32, 500]], 12, "#3a2a1a"); p.stroke([[32, 30], [32, 500]], 7, "#9a6a3a");
  grip(p, 34, 40, 18, skin);
};
/** a rubbed balloon on a short string held at the knot, 160 x 240 */
export const fxBalloon = (p: Pen, c: string) => {
  p.ol = 5;
  p.ell(80, 82, 62, 74, c, 5);
  p.g.fillStyle = "rgba(255,255,255,0.45)"; p.g.beginPath(); p.g.ellipse(58, 52, 14, 22, -0.5, 0, Math.PI * 2); p.g.fill();
  p.poly([[72, 160], [88, 160], [80, 150]], c, 3.5);
  p.stroke([[80, 162], [76, 200], [84, 236]], 2.4, "#f4f2ec");
};
/** a goat side view, facing right (white with a brown saddle, little horns, a beard), 260 x 200 */
export const fxGoat = (p: Pen, chew: number) => {
  p.ol = 5;
  for (const x of [70, 96, 170, 194]) p.stroke([[x, 128], [x, 186]], 9, "#2a2420");
  for (const x of [70, 96, 170, 194]) p.stroke([[x, 128], [x, 184]], 5, "#e8e2d6");
  p.ell(132, 108, 78, 38, "#f2ece0", 5);
  p.ell(126, 96, 40, 18, "#a8784a", 0);
  p.ell(132, 108, 78, 38, null, 5);
  p.poly([[194, 86], [212, 46], [242, 52], [252, 74], [236, 92], [208, 100]], "#f2ece0", 5);
  p.stroke([[214, 48], [206, 26], [196, 22]], 4.5, "#6a5a4a"); p.ell(220, 58, 12, 5, "#e8d8c8", 3.5, 0, 360, -30);
  p.dot(232, 62, 3.4); p.stroke([[246, 80], [238, 84 + chew * 3]], 2.4);
  p.stroke([[236, 92], [232, 108], [238, 104]], 3, "#e8e2d6"); p.stroke([[60, 92], [46, 80]], 4, "#e8e2d6");
};
