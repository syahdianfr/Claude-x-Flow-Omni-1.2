// Effect cards for "The Tower That Leaned Too Soon" (Canvas2D through the Pen, our own drawings): a cut stone block
// carried on the shoulder, a sheep, a round plain shield, a grey lead ingot, a hand drill, a tourist's camera.
// No words, numbers, logos, heraldry or brand marks anywhere.
import { Pen } from "./toon";
const hh = (i: number, s = 0) => { const v = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v); };
const INK = "#241726";

/** a cut marble block, 200 x 160 */
export const fxStone = (p: Pen, c = "#efe8da") => {
  p.poly([[24, 58], [120, 40], [180, 60], [84, 80]], "#fbf7ee", 5);
  p.poly([[24, 58], [84, 80], [84, 140], [24, 118]], c, 5);
  p.poly([[84, 80], [180, 60], [180, 120], [84, 140]], "#d8cfbe", 5);
  const g = p.g; g.strokeStyle = "rgba(120,110,95,0.5)"; g.lineWidth = 2;
  for (let k = 0; k < 4; k++) { g.beginPath(); g.moveTo(96 + k * 18, 84 - k * 4 + 10 * hh(k, 1)); g.lineTo(104 + k * 18, 120 - k * 4); g.stroke(); }
};
/** a sheep side-on (facing right), 300 x 220; phase 0..1 = walk cycle */
export const fxSheep = (p: Pen, phase: number) => {
  const sw = Math.sin(phase * Math.PI * 2) * 0.35, bob = Math.abs(Math.sin(phase * Math.PI * 2)) * 4, by = 112 - bob;
  const leg = (x: number, a: number, c: string) => { const L = 214 - by - 30, ex = x + Math.sin(a) * L, ey = by + 30 + Math.cos(a) * L;
    p.stroke([[x, by + 30], [ex, ey]], 18, INK); p.stroke([[x, by + 30], [ex, ey]], 10, c); };
  leg(206, -sw, "#3a3036"); leg(96, sw, "#3a3036");
  for (let k = 0; k < 9; k++) { const a = (k / 9) * Math.PI * 2; p.ell(150 + Math.cos(a) * 62, by + Math.sin(a) * 30, 30, 26, "#f4f0e6", 5); }
  p.ell(150, by, 70, 36, "#f4f0e6", 0);
  leg(214, sw, "#2a2228"); leg(104, -sw, "#2a2228");
  p.ell(236, by - 34 + bob * 0.3, 26, 20, "#2a2228", 5);                    // head
  p.ell(222, by - 46, 12, 7, "#2a2228", 4, 0, 360, -30);                     // ear
  p.dot(246, by - 38, 4, "#f4f0e6");
  for (let k = 0; k < 3; k++) p.ell(214 + k * 10, by - 56 + (k % 2) * 3, 11, 9, "#f4f0e6", 4);   // a woolly top-knot
};
/** a plain round shield (no heraldry), 160 x 160 */
export const fxShield = (p: Pen, c = "#a8322c", rim = "#c8a04a") => {
  p.ell(80, 80, 66, 70, rim, 5); p.ell(80, 80, 56, 60, c, 3); p.ell(80, 80, 13, 13, rim, 4);
};
/** a grey lead ingot (a heavy slab), 200 x 120 */
export const fxLead = (p: Pen) => {
  p.poly([[20, 48], [130, 30], [184, 46], [74, 66]], "#9aa0a8", 5);
  p.poly([[20, 48], [74, 66], [74, 104], [20, 86]], "#7a8088", 5);
  p.poly([[74, 66], [184, 46], [184, 84], [74, 104]], "#5e646c", 5);
};
/** a small camera held up to the face, 120 x 100 */
export const fxCamera = (p: Pen, c = "#2a2a30") => {
  p.poly([[14, 30], [106, 30], [106, 86], [14, 86]], c, 5);
  p.ell(60, 58, 20, 20, "#5a6470", 4); p.ell(60, 58, 10, 10, "#1a1c22", 2);
  p.poly([[20, 20], [44, 20], [44, 30], [20, 30]], c, 4);
};
/** a coil of rubber hose for pumping grout, 180 x 140 */
export const fxHose = (p: Pen) => {
  const g = p.g;
  for (let k = 0; k < 4; k++) { g.lineWidth = 16; g.strokeStyle = INK; g.beginPath(); g.ellipse(90, 74 + k * 4, 70 - k * 8, 34 - k * 3, 0, 0, Math.PI * 2); g.stroke();
    g.lineWidth = 9; g.strokeStyle = "#3a3a3e"; g.beginPath(); g.ellipse(90, 74 + k * 4, 70 - k * 8, 34 - k * 3, 0, 0, Math.PI * 2); g.stroke(); }
};
/** a shepherd's crook: a long staff with a hook at the top, 120 x 600 */
export const fxCrook = (p: Pen) => {
  p.stroke([[60, 590], [60, 90]], 20, INK); p.stroke([[60, 590], [60, 90]], 11, "#8a6440");
  const g = p.g; for (const [w, c] of [[20, INK], [11, "#8a6440"]] as [number, string][]) { g.lineWidth = w; g.strokeStyle = c; g.lineCap = "round"; g.beginPath(); g.arc(88, 90, 28, Math.PI, Math.PI * 2.15); g.stroke(); }
};
/** a stretch of black rubber hose (the whole card is the hose), 32 x 512 */
export const fxHoseLine = (p: Pen) => { const g = p.g; g.fillStyle = "#1e1c1e"; g.fillRect(0, 0, 32, 512); g.fillStyle = "#4a484c"; g.fillRect(9, 0, 6, 512); };
