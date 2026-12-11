// Effect cards for "The Dog Who Invented Velcro" (Canvas2D through the Pen, our own drawings): a scruffy dog trotting
// (side view, legs swinging with the walk phase) with burrs caught in its fur, a cluster of burrs for a trouser leg or
// a sock, the view down the microscope (hooks catching loops), two cloth strips pressed together, a single strip that
// frays, a strap patch, a silver food pouch, a hand-in-hand link. No words, numbers or emblems anywhere.
import { Pen, INK } from "./toon";
type P2 = [number, number];
const hh = (i: number, s = 0) => { const v = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v); };
const FUR = "#c89a62", FUR_D = "#a87a48", EAR = "#7a5032", BURR = "#6e4c2a", BURR_D = "#4a321c";

/** one burr: a brown ball with short spikes (hooks) */
const burr = (p: Pen, x: number, y: number, r: number) => {
  const g = p.g; g.strokeStyle = BURR_D; g.lineWidth = Math.max(1.5, r * 0.28); g.lineCap = "round";
  for (let k = 0; k < 10; k++) { const a = (k / 10) * Math.PI * 2 + r; g.beginPath(); g.moveTo(x + Math.cos(a) * r * 0.7, y + Math.sin(a) * r * 0.7); g.lineTo(x + Math.cos(a) * r * 1.45, y + Math.sin(a) * r * 1.45); g.stroke(); }
  p.ell(x, y, r, r, BURR, Math.max(1.5, r * 0.3));
  g.fillStyle = "rgba(255,230,190,0.45)"; g.beginPath(); g.arc(x - r * 0.3, y - r * 0.35, r * 0.3, 0, Math.PI * 2); g.fill();
};
/** a jagged (scruffy) outline round an ellipse */
const scruff = (cx: number, cy: number, rx: number, ry: number, n: number, j: number, seed: number): P2[] => {
  const out: P2[] = [];
  for (let k = 0; k < n; k++) { const a = (k / n) * Math.PI * 2, r = k % 2 ? 1 : 1 + j * (0.6 + 0.8 * hh(k, seed)); out.push([cx + Math.cos(a) * rx * r, cy + Math.sin(a) * ry * r]); }
  return out;
};
/** a scruffy dog, side view facing right, 320 x 240 (ground at y = 232): phase 0..1 swings the legs, n burrs in its
 *  fur (0..18), wag 0..1 the tail, sit = sitting */
export const fxDog = (p: Pen, phase: number, n = 0, wag = 0, sit = false) => {
  const sw = Math.sin(phase * Math.PI * 2) * (sit ? 0 : 0.42), bob = sit ? 0 : Math.abs(Math.sin(phase * Math.PI * 2)) * 4;
  const by = (sit ? 142 : 124) - bob, leg = (x: number, y: number, a: number, c: string, w = 13) => {
    const L = 232 - y, ex = x + Math.sin(a) * L, ey = y + Math.cos(a) * L;
    p.stroke([[x, y], [ex, ey]], w + 8, INK); p.stroke([[x, y], [ex, ey]], w, c); p.ell(ex + 5, ey - 3, 11, 7, c, 4);
  };
  // far legs (darker), tail, body, near legs, head
  if (!sit) { leg(206, by + 22, -sw, FUR_D); leg(98, by + 22, sw, FUR_D); }
  const ta = -0.9 + 0.35 * Math.sin(wag * Math.PI * 2);
  p.stroke([[70, by - 4], [70 - 34 * Math.cos(ta), by - 4 + 34 * Math.sin(ta)], [62 - 52 * Math.cos(ta + 0.5), by - 10 + 52 * Math.sin(ta + 0.5)]], 22, INK);
  p.stroke([[70, by - 4], [70 - 34 * Math.cos(ta), by - 4 + 34 * Math.sin(ta)], [62 - 52 * Math.cos(ta + 0.5), by - 10 + 52 * Math.sin(ta + 0.5)]], 13, FUR);
  if (sit) { p.poly(scruff(150, by + 10, 70, 52, 30, 0.12, 2), FUR, 6); leg(196, by + 40, 0.05, FUR); p.ell(120, 222, 40, 14, FUR_D, 5); }
  else p.poly(scruff(152, by, 84, 40, 34, 0.13, 1), FUR, 6);
  if (!sit) { leg(214, by + 24, sw, FUR); leg(106, by + 24, -sw, FUR); }
  const hx = sit ? 222 : 240, hy = (sit ? 72 : 88) - bob;
  p.poly(scruff(hx, hy, 40, 36, 24, 0.12, 3), FUR, 6);
  p.ell(hx + 38, hy + 14, 24, 16, FUR, 5);                                   // snout
  p.dot(hx + 60, hy + 8, 8); p.dot(hx + 10, hy - 6, 6);                       // nose, eye
  p.arc(hx + 46, hy + 24, 12, 7, 20, 150, 4);                                 // mouth
  p.poly([[hx - 26, hy - 26], [hx - 6, hy - 30], [hx - 10, hy + 18], [hx - 30, hy + 8]], EAR, 5);   // floppy ear
  // burrs: on the back, the chest, the legs and the head
  const spots: P2[] = [[150, by - 30], [110, by - 20], [190, by - 18], [130, by + 14], [176, by + 12], [86, by + 4], [214, by - 2], [hx - 4, hy - 30],
    [hx + 18, hy + 26], [100, by + 50], [212, by + 54], [160, by - 40], [124, by - 36], [200, by + 32], [hx - 30, hy + 20], [70, by - 14], [146, by + 32], [hx + 26, hy - 26]];
  for (let k = 0; k < Math.min(n, spots.length); k++) burr(p, spots[k][0] + 6 * (hh(k, 4) - 0.5), spots[k][1] + 6 * (hh(k, 5) - 0.5), 9 + 3 * hh(k, 6));
};
/** burrs caught on a trouser leg or a sock, 160 x 160: n of them (0..12) */
export const fxBurrs = (p: Pen, n: number) => {
  for (let k = 0; k < n; k++) burr(p, 30 + 100 * hh(k, 11), 24 + 112 * hh(k, 12), 10 + 4 * hh(k, 13));
};
/** the view down the microscope, 600 x 600: a bright round field on black; brown hooks rise from below, blue wool
 *  loops hang from above and come down onto them; u 0..1 = how far the loops have come down and caught */
export const fxHooks = (p: Pen, u: number) => {
  const g = p.g; g.fillStyle = "#08070a"; g.fillRect(0, 0, 600, 600);
  g.save(); g.beginPath(); g.arc(300, 300, 270, 0, Math.PI * 2); g.clip();
  const rg = g.createRadialGradient(300, 280, 40, 300, 300, 280); rg.addColorStop(0, "#fbf4dc"); rg.addColorStop(1, "#e2d2a8"); g.fillStyle = rg; g.fillRect(0, 0, 600, 600);
  // the burr's skin at the bottom, hooks rising from it
  g.fillStyle = "#8a6232"; g.beginPath(); g.ellipse(300, 640, 360, 150, 0, 0, Math.PI * 2); g.fill();
  for (let k = 0; k < 9; k++) {
    const x = 70 + k * 58 + 10 * hh(k, 2), y0 = 520 - 30 * Math.sin((k / 8) * Math.PI), top = 300 - 30 * hh(k, 3) - 18 * Math.sin((k / 8) * Math.PI), d = k % 2 ? 1 : -1;
    const pts: P2[] = [[x, y0], [x + 4 * d, (y0 + top) / 2], [x, top + 26], [x + 6 * d, top], [x + 26 * d, top + 4], [x + 30 * d, top + 26]];
    g.lineCap = "round"; g.lineJoin = "round";
    g.strokeStyle = INK; g.lineWidth = 22; g.beginPath(); pts.forEach(([a, b], i) => (i ? g.lineTo(a, b) : g.moveTo(a, b))); g.stroke();
    g.strokeStyle = "#a87a40"; g.lineWidth = 12; g.beginPath(); pts.forEach(([a, b], i) => (i ? g.lineTo(a, b) : g.moveTo(a, b))); g.stroke();
  }
  // wool loops hanging from above, coming down by u
  const dy = -90 + 235 * Math.min(1, Math.max(0, u));
  for (let k = 0; k < 6; k++) {
    const x = 110 + k * 78, bot = 200 + dy + 20 * hh(k, 7);
    g.lineCap = "round"; g.strokeStyle = INK; g.lineWidth = 24; g.beginPath(); g.moveTo(x - 26, 20); g.bezierCurveTo(x - 30, bot + 30, x + 30, bot + 30, x + 26, 20); g.stroke();
    g.strokeStyle = "#4a7ac0"; g.lineWidth = 14; g.beginPath(); g.moveTo(x - 26, 20); g.bezierCurveTo(x - 30, bot + 30, x + 30, bot + 30, x + 26, 20); g.stroke();
  }
  g.restore();
  g.strokeStyle = "#1a181c"; g.lineWidth = 18; g.beginPath(); g.arc(300, 300, 270, 0, Math.PI * 2); g.stroke();
};
/** a strip of hook tape: speckled face, stitched edges; fray 0..1 tears it into loose threads; nylon = dark grey */
const strip = (p: Pen, x: number, y: number, w: number, h: number, c: string, fray = 0, seed = 0) => {
  const g = p.g;
  if (fray > 0) {
    // the strip coming apart: gaps, threads hanging from both edges
    g.strokeStyle = c; g.lineCap = "round"; g.lineWidth = 3;
    for (let k = 0; k < 16; k++) { const tx = x + 6 + (w - 12) * hh(k, seed + 1), L = 8 + 30 * fray * hh(k, seed + 2), s = k % 2 ? 1 : -1, ty = s > 0 ? y + h : y;
      g.strokeStyle = INK; g.lineWidth = 5; g.beginPath(); g.moveTo(tx, ty); g.quadraticCurveTo(tx + 8 * (hh(k, 9) - 0.5), ty + s * L * 0.6, tx + 10 * (hh(k, 8) - 0.5), ty + s * L); g.stroke();
      g.strokeStyle = c; g.lineWidth = 2.5; g.stroke(); }
  }
  const cut = fray > 0.4 ? 0.48 : 2;   // a torn gap in the middle once it has frayed
  const segs: [number, number][] = cut < 1 ? [[x, x + w * cut - 4], [x + w * cut + 10, x + w]] : [[x, x + w]];
  for (const [a, b] of segs) {
    p.poly([[a, y], [b, y], [b, y + h], [a, y + h]], c, 4);
    g.fillStyle = "rgba(0,0,0,0.18)"; for (let k = 0; k < (b - a) / 5; k++) { g.beginPath(); g.arc(a + 4 + k * 5, y + 4 + (h - 8) * hh(k, seed + 3), 1.4, 0, Math.PI * 2); g.fill(); }
    g.strokeStyle = "rgba(255,255,255,0.5)"; g.setLineDash([5, 4]); g.lineWidth = 1.6; g.beginPath(); g.moveTo(a + 3, y + 4); g.lineTo(b - 3, y + 4); g.moveTo(a + 3, y + h - 4); g.lineTo(b - 3, y + h - 4); g.stroke(); g.setLineDash([]);
  }
};
/** two cloth strips held in both hands, 260 x 140: apart (0) or pressed together (1) */
export const fxStrips = (p: Pen, press: number) => {
  const k = Math.min(1, Math.max(0, press));
  strip(p, 20 + 40 * k, 30 + 22 * k, 120, 34, "#e6dcc4", 0, 1);
  strip(p, 120 - 40 * k, 76 - 22 * k, 120, 34, "#c8b898", 0, 2);
};
/** one strip held up, 240 x 120: cotton (pale) or nylon (dark); fray 0..1 */
export const fxStrip = (p: Pen, nylon: boolean, fray = 0) => strip(p, 20, 40, 200, 40, nylon ? "#4a4a52" : "#e6dcc4", fray, nylon ? 5 : 3);
/** a strap patch across a jacket front, 120 x 50 */
export const fxStrap = (p: Pen) => strip(p, 8, 8, 104, 34, "#3a3a40", 0, 7);
/** a silver food pouch with a coloured patch (no writing), 120 x 160; the dark tape square on its back is implied */
export const fxPouch = (p: Pen, c = "#e8743a") => {
  p.poly([[18, 20], [102, 20], [108, 150], [12, 150]], "#d8dce2", 5);
  p.poly([[18, 20], [102, 20], [100, 36], [20, 36]], "#b8bec8", 4);
  p.poly([[34, 62], [86, 62], [86, 112], [34, 112]], c, 4);
  const g = p.g; g.fillStyle = "rgba(255,255,255,0.6)"; g.beginPath(); g.ellipse(30, 90, 6, 34, 0, 0, Math.PI * 2); g.fill();
};
/** an arm-to-arm link between two kids holding hands (a short band in sleeve colour with a hand dot), 64 x 256 */
export const fxLink = (p: Pen, skin: string) => {
  p.stroke([[32, 10], [32, 246]], 26, INK); p.stroke([[32, 10], [32, 246]], 15, skin);
  p.ell(32, 128, 18, 18, skin, 5);
};
