// Effect cards for "One Mouldy Melon" (Canvas2D through the Pen, our own drawings): a wobbling stack of culture dishes
// carried in both hands, one dish held up (yellow agar, bacteria dots, a fuzzy blue-green mould and the clear ring that
// spreads round it), a suitcase, a flask of yellow mould juice, an empty bottle, a balloon with a weak patch and its
// pop, a mouldy cantaloupe held in both hands, a broom head. No words, numbers or emblems anywhere.
import { Pen } from "./toon";
type P2 = [number, number];
const hh = (i: number, s = 0) => { const v = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v); };
const grip = (p: Pen, x: number, y: number, r: number, skin: string) => {
  if (!skin) return;   // the character card draws the hands
  p.ell(x, y, r, r * 0.78, skin, 4);
  p.ell(x - r * 0.75, y - r * 0.55, r * 0.34, r * 0.5, skin, 3.5, 0, 360, -30);
};
const GLASS = "#dcedf2", AGAR = "#ecc860", MOULD = ["#4a8a7a", "#6aa898", "#8ac4b0"];
/** a stack of glass culture dishes carried in both hands, tilting with `tilt`, 200 x 180 */
export const fxDishes = (p: Pen, skin: string, tilt = 0) => {
  p.ol = 4;
  for (let k = 0; k < 7; k++) { const x = 100 + Math.sin(k * 1.9) * 6 + tilt * k * 4, y = 140 - k * 16;
    p.ell(x, y, 62, 13, GLASS, 4); p.ell(x, y - 2, 54, 9, AGAR, 2.5); }
  grip(p, 36, 150, 20, skin); grip(p, 166, 150, 20, skin);
};
/** one dish held up face-on: mould 0..1 grows the fuzzy spot, ring 0..1 clears the bacteria round it, 220 x 230 */
export const fxDish = (p: Pen, skin: string, mould = 1, ring = 0) => {
  const cx = 110, cy = 100, R = 92, g = p.g;
  p.ol = 5; p.ell(cx, cy, R, R, GLASS, 5); p.ell(cx, cy, R - 9, R - 9, AGAR, 3);
  const mx = cx + 18, my = cy - 14, rr = 18 + 40 * ring;
  for (let i = 0; i < 70; i++) { const a = hh(i, 2) * Math.PI * 2, r = 12 + (R - 22) * Math.sqrt(hh(i, 3)), x = cx + Math.cos(a) * r, y = cy + Math.sin(a) * r;
    if (Math.hypot(x - mx, y - my) < rr) continue; g.fillStyle = i % 3 ? "#f6f0c8" : "#d8b040"; g.beginPath(); g.arc(x, y, 3.2 + 1.6 * hh(i, 4), 0, Math.PI * 2); g.fill(); }
  if (ring > 0) { g.strokeStyle = `rgba(250,236,170,${0.6 * ring})`; g.lineWidth = 3; g.beginPath(); g.arc(mx, my, rr, 0, Math.PI * 2); g.stroke(); }
  if (mould > 0) for (let i = 0; i < 26; i++) { const a = hh(i, 6) * Math.PI * 2, r = 16 * mould * Math.sqrt(hh(i, 7)); g.fillStyle = MOULD[i % 3];
    g.beginPath(); g.arc(mx + Math.cos(a) * r, my + Math.sin(a) * r, (6 + 5 * hh(i, 8)) * (0.5 + 0.5 * mould), 0, Math.PI * 2); g.fill(); }
  if (mould > 0) { g.fillStyle = "#f4f2ea"; for (let i = 0; i < 10; i++) { const a = hh(i, 9) * Math.PI * 2, r = 10 * mould * hh(i, 10); g.beginPath(); g.arc(mx + Math.cos(a) * r, my + Math.sin(a) * r, 2.2, 0, Math.PI * 2); g.fill(); } }
  g.fillStyle = "rgba(255,255,255,0.55)"; g.beginPath(); g.ellipse(cx - 46, cy - 50, 22, 9, -0.7, 0, Math.PI * 2); g.fill();
  grip(p, 40, 190, 22, skin); grip(p, 180, 190, 22, skin);
};
/** a brown leather suitcase with a handle, 200 x 160 */
export const fxSuitcase = (p: Pen) => {
  p.ol = 5; p.poly([[30, 50], [170, 50], [170, 150], [30, 150]], "#8a5a34", 5);
  p.stroke([[30, 98], [170, 98]], 4, "#5a3a20"); p.arc(100, 50, 26, 22, 180, 360, 9, "#5a3a20");
  for (const x of [50, 150]) p.poly([[x - 8, 46], [x + 8, 46], [x + 8, 60], [x - 8, 60]], "#d8b04a", 3);
};
/** a conical flask of yellow mould juice, held by the neck, 160 x 230 */
export const fxFlask = (p: Pen, skin: string) => {
  p.ol = 5;
  p.poly([[66, 30], [94, 30], [94, 90], [140, 196], [20, 196], [66, 90]], "#e4f0f4", 5);
  p.poly([[50, 130], [110, 130], [134, 190], [26, 190]], "#f0c838", 0);
  p.poly([[66, 30], [94, 30], [94, 90], [140, 196], [20, 196], [66, 90]], null, 5);
  p.g.fillStyle = "rgba(255,255,255,0.6)"; p.g.beginPath(); p.g.ellipse(52, 160, 6, 22, 0.35, 0, Math.PI * 2); p.g.fill();
  grip(p, 80, 66, 22, skin);
};
/** an empty glass bottle held up, 120 x 230 */
export const fxBottle = (p: Pen, skin: string) => {
  p.ol = 5; p.poly([[48, 20], [72, 20], [72, 60], [96, 90], [96, 206], [24, 206], [24, 90], [48, 60]], "#a8d4e4", 5);
  p.poly([[28, 196], [92, 196], [92, 202], [28, 202]], "#e8c040", 0);   // a last thin film of yellow at the bottom
  p.g.fillStyle = "rgba(255,255,255,0.6)"; p.g.beginPath(); p.g.ellipse(40, 140, 5, 34, 0, 0, Math.PI * 2); p.g.fill();
  grip(p, 60, 130, 24, skin);
};
/** a balloon of size s (0.3 .. 1) with a pale weak patch, its neck at the bottom of the 220 x 300 card */
export const fxBalloonW = (p: Pen, c: string, s: number) => {
  const cx = 110, cy = 270 - 150 * s, rx = 92 * s, ry = 112 * s;
  p.ol = 5; p.ell(cx, cy, rx, ry, c, 5);
  p.g.fillStyle = "rgba(255,255,255,0.45)"; p.g.beginPath(); p.g.ellipse(cx - rx * 0.35, cy - ry * 0.4, rx * 0.18, ry * 0.26, -0.5, 0, Math.PI * 2); p.g.fill();
  p.ell(cx + rx * 0.38, cy + ry * 0.1, rx * 0.2 * (0.6 + s), ry * 0.18 * (0.6 + s), "#f4b8b0", 2.5);   // the weak spot: thinner, paler
  p.poly([[cx - 10, cy + ry + 2], [cx + 10, cy + ry + 2], [cx, cy + ry - 8]], c, 3.5);
};
/** the pop: a white star burst and rubber scraps flying out, u 0..1, 260 x 260 */
export const fxPop = (p: Pen, c: string, u: number) => {
  const g = p.g, cx = 130, cy = 130, r0 = 30 + 90 * u;
  g.globalAlpha = Math.max(0, 1 - u * 1.2);
  const star: P2[] = []; for (let k = 0; k < 20; k++) { const a = (k / 20) * Math.PI * 2, r = k % 2 ? r0 * 0.45 : r0; star.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]); }
  p.poly(star, "#fff6d8", 4); g.globalAlpha = 1;
  for (let k = 0; k < 7; k++) { const a = k * 0.9 + 0.3, r = 20 + 100 * u, x = cx + Math.cos(a) * r, y = cy + Math.sin(a) * r + 30 * u * u;
    p.poly([[x - 9, y - 4], [x + 7, y - 7], [x + 9, y + 5], [x - 6, y + 6]], c, 3); }
};
/** a mouldy cantaloupe held in both hands, 220 x 200 */
export const fxMelon = (p: Pen, skin: string) => {
  const g = p.g; p.ol = 5; p.ell(110, 96, 82, 74, "#e8a454", 5);
  g.strokeStyle = "#a8743a"; g.lineWidth = 3; for (let k = -3; k <= 3; k++) { g.beginPath(); g.ellipse(110, 96, Math.abs(k) * 24 + 6, 74, 0, -Math.PI / 2, Math.PI / 2, k < 0); g.stroke(); }
  for (let i = 0; i < 26; i++) { const a = hh(i, 3) * Math.PI * 2, r = 20 * Math.sqrt(hh(i, 4)), x = 136 + Math.cos(a) * r, y = 70 + Math.sin(a) * r * 0.8; g.fillStyle = MOULD[i % 3];
    g.beginPath(); g.arc(x, y, 6 + 6 * hh(i, 5), 0, Math.PI * 2); g.fill(); }
  for (let i = 0; i < 8; i++) { const a = hh(i, 7) * Math.PI * 2, r = 16 * Math.sqrt(hh(i, 8)); g.fillStyle = MOULD[(i + 1) % 3]; g.beginPath(); g.arc(78 + Math.cos(a) * r, 124 + Math.sin(a) * r * 0.8, 5 + 4 * hh(i, 9), 0, Math.PI * 2); g.fill(); }
  g.fillStyle = "#f4f2ea"; for (let i = 0; i < 12; i++) { g.beginPath(); g.arc(130 + 30 * (hh(i, 11) - 0.5), 70 + 26 * (hh(i, 12) - 0.5), 2.4, 0, Math.PI * 2); g.fill(); }
  p.ell(110, 96, 82, 74, null, 5);
  grip(p, 34, 150, 22, skin); grip(p, 186, 150, 22, skin);
};
/** a broom head (bristles and a wooden block), 200 x 100 */
export const fxBroom = (p: Pen) => {
  p.ol = 4; p.poly([[40, 20], [160, 20], [160, 44], [40, 44]], "#8a5a34", 4);
  for (let k = 0; k < 16; k++) p.stroke([[46 + k * 7.2, 44], [40 + k * 7.8, 92]], 4, "#d8b868");
};
