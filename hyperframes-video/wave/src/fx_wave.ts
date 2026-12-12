// Effect cards for "The Chocolate Bar That Invented the Microwave" (Canvas2D through the Pen, our own drawings): a
// chocolate bar that melts and drips, a striped paper bag of popcorn, single popcorn puffs and kernels, a small kettle,
// an egg, an egg splat, an open book, the radar tube's invisible waves (faint rings), the view of water molecules
// flipping back and forth, a steaming bowl of leftovers. No words, numbers or emblems anywhere.
import { Pen, INK } from "./toon";
type P2 = [number, number];
const hh = (i: number, s = 0) => { const v = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v); };
const CHOC = "#6a3a22", CHOC_L = "#8a5232", CHOC_D = "#4a2414";

/** a chocolate bar held up, 220 x 160: melt 0 = a neat bar in a plain wrapper, 1 = a sagging bar dripping goo */
export const fxChoc = (p: Pen, melt: number) => {
  const m = Math.max(0, Math.min(1, melt)), g = p.g, sag = 26 * m;
  // the wrapper (a plain red sleeve, no writing) on the left end
  p.poly([[20, 40], [92, 40 + sag * 0.2], [92, 100 + sag * 0.3], [20, 96]], "#c8352c", 5);
  p.poly([[20, 40], [32, 30], [32, 106], [20, 96]], "#e85a4a", 4);
  // the bar: a slab that bends down at its free end
  const top: P2[] = [[92, 46], [140, 48 + sag * 0.5], [200, 52 + sag * 1.4]], bot: P2[] = [[200, 94 + sag * 1.5], [140, 92 + sag * 0.6], [92, 92]];
  p.poly([...top, ...bot], CHOC, 5);
  if (m < 0.4) for (let k = 0; k < 3; k++) { const x = 104 + k * 32; p.poly([[x, 54 + sag * 0.2 * k], [x + 26, 54 + sag * 0.3 * k], [x + 26, 86 + sag * 0.3 * k], [x, 86 + sag * 0.2 * k]], CHOC_L, 2.5); }
  // drips: uneven, tapered goo runs with a bulb at the end
  if (m > 0.2) for (let k = 0; k < 3; k++) {
    const x = 122 + k * 30 + 8 * hh(k, 2), y0 = 88 + sag * (0.5 + k * 0.3), L = (14 + 46 * hh(k, 3)) * (m - 0.2) / 0.8, w = 9 + 5 * hh(k, 5);
    p.poly([[x - w, y0 - 4], [x + w, y0 - 4], [x + 3, y0 + L * 0.7], [x - 2, y0 + L * 0.7]], CHOC_D, 3.5);
    p.ell(x, y0 + L, 5 + 4 * hh(k, 6), 7 + 4 * hh(k, 6), CHOC_D, 3);
  }
  g.fillStyle = "rgba(255,230,200,0.35)"; g.beginPath(); g.ellipse(150, 58 + sag * 0.6, 34, 5, 0.1 + 0.15 * m, 0, Math.PI * 2); g.fill();
};

/** a striped paper bag of popcorn, 160 x 200 (no writing) */
export const fxBag = (p: Pen) => {
  const g = p.g;
  for (let k = 0; k < 9; k++) { const x = 40 + (k % 5) * 20 + 6 * hh(k, 1), y = 40 + Math.floor(k / 5) * 14 + 4 * hh(k, 2); puff(p, x, y, 14 + 3 * hh(k, 3), k); }
  p.poly([[28, 50], [132, 50], [120, 192], [40, 192]], "#f2ece0", 5);
  g.save(); g.beginPath(); g.moveTo(28, 50); g.lineTo(132, 50); g.lineTo(120, 192); g.lineTo(40, 192); g.closePath(); g.clip();
  g.fillStyle = "#d8402e"; for (let k = 0; k < 4; k++) g.fillRect(36 + k * 26, 40, 12, 160);
  g.restore(); p.poly([[28, 50], [132, 50], [120, 192], [40, 192]], null, 5);
};
/** one popped puff (white and cream lobes with a gold heart) */
const puff = (p: Pen, x: number, y: number, r: number, seed: number) => {
  for (let k = 0; k < 5; k++) { const a = k * 1.26 + seed, rx = r * (0.55 + 0.2 * hh(k, seed)); p.ell(x + Math.cos(a) * r * 0.5, y + Math.sin(a) * r * 0.45, rx, rx * 0.9, k % 2 ? "#fbf6e6" : "#f4ead0", 3); }
  p.ell(x, y, r * 0.22, r * 0.2, "#e8b84a", 2);
};
/** a single flying popcorn puff, 64 x 64 */
export const fxPopcorn = (p: Pen, seed: number) => puff(p, 32, 32, 20, seed);
/** a burst star (the moment a kernel pops), 96 x 96 */
export const fxPopStar = (p: Pen) => {
  const s: P2[] = []; for (let k = 0; k < 14; k++) { const a = (k / 14) * Math.PI * 2, r = k % 2 ? 18 : 42; s.push([48 + Math.cos(a) * r, 48 + Math.sin(a) * r]); }
  p.poly(s, "#fff4c8", 3.5);
};

/** a small steel kettle seen from the side, 200 x 180 */
export const fxKettle = (p: Pen) => {
  p.poly([[40, 170], [160, 170], [150, 70], [50, 70]], "#b8c0c8", 5);
  p.poly([[60, 70], [140, 70], [128, 52], [72, 52]], "#9aa2ac", 4);
  p.ell(100, 46, 12, 8, "#2a2a2e", 3);
  p.line([[150, 100], [188, 72], [196, 60]], "#b8c0c8", 14);
  p.arc(100, 70, 46, 40, 200, 340, 9, "#2a2a2e");
  p.g.fillStyle = "rgba(255,255,255,0.5)"; p.g.fillRect(64, 82, 10, 76);
};
/** an egg, 100 x 130: wob = wobble angle; crack 0..1 */
export const fxEgg = (p: Pen, wob = 0, crack = 0) => {
  const g = p.g; g.save(); g.translate(50, 120); g.rotate(wob); g.translate(-50, -120);
  p.ell(50, 70, 38, 50, "#f6ead2", 5);
  g.fillStyle = "rgba(255,255,255,0.6)"; g.beginPath(); g.ellipse(36, 50, 8, 16, -0.3, 0, Math.PI * 2); g.fill();
  if (crack > 0) p.stroke([[18, 64], [34, 54], [44, 70], [58, 56], [70, 70], [84, 60]].slice(0, 2 + Math.round(crack * 4)) as P2[], 4);
  g.restore();
};
/** an egg splat: yolk and white flying out, u 0..1 (burst then hanging blobs), 320 x 320 */
export const fxSplat = (p: Pen, u: number) => {
  const k = Math.max(0, Math.min(1, u)), r = 50 + 100 * Math.min(1, k * 2.2);
  const s: P2[] = []; for (let i = 0; i < 18; i++) { const a = (i / 18) * Math.PI * 2, rr = r * (i % 2 ? 0.62 + 0.15 * hh(i, 4) : 1 - 0.1 * hh(i, 5)); s.push([160 + Math.cos(a) * rr, 160 + Math.sin(a) * rr * 0.85]); }
  p.poly(s, "#fbf8ee", 5);
  p.ell(160 + 10 * k, 150, 34 + 14 * k, 30 + 12 * k, "#f2b82a", 4);
  for (let i = 0; i < 7; i++) { const a = i * 0.9 + 0.4, d = r * (1.05 + 0.25 * hh(i, 6)); p.ell(160 + Math.cos(a) * d, 160 + Math.sin(a) * d * 0.85 + 30 * k * k, 10, 12, i % 3 ? "#fbf8ee" : "#f2b82a", 3); }
  if (k < 0.5) for (let i = 0; i < 10; i++) shell(p, 160 + Math.cos(i * 0.63) * r * 1.3, 160 + Math.sin(i * 0.63) * r * 1.1, i);
};
const shell = (p: Pen, x: number, y: number, i: number) => p.poly([[x - 8, y - 4], [x + 6, y - 8], [x + 9, y + 4], [x - 5, y + 7]], "#f6ead2", 2.5 + (i % 2));
/** egg on a face: yolk dripping down from the forehead, 200 x 240 (placed over the head) */
export const fxYolk = (p: Pen, drip: number) => {
  const d = Math.max(0, Math.min(1, drip)), pts: [number, number][] = [];
  for (let k = 0; k < 16; k++) { const a = (k / 16) * Math.PI * 2, r = (k % 2 ? 46 : 70) + 14 * hh(k, 9) + (Math.sin(a) > 0.5 ? 34 * d : 0); pts.push([100 + Math.cos(a) * r * 1.1, 90 + Math.sin(a) * r * 0.8]); }
  p.poly(pts, "#fbf8ee", 4);
  p.ell(112, 82, 30, 24, "#f2b82a", 4);
  p.ell(78, 146 + 40 * d, 12, 16, "#f2b82a", 3);
  p.g.fillStyle = "rgba(255,255,255,0.6)"; p.g.beginPath(); p.g.ellipse(104, 74, 8, 5, -0.4, 0, Math.PI * 2); p.g.fill();
};

/** an open book (no writing: grey lines only), 240 x 160 */
export const fxBook = (p: Pen) => {
  p.poly([[10, 40], [118, 30], [120, 150], [14, 150]], "#f6f0e0", 5);
  p.poly([[230, 40], [122, 30], [120, 150], [226, 150]], "#f2eada", 5);
  const g = p.g; g.strokeStyle = "#b0a890"; g.lineWidth = 4;
  for (let k = 0; k < 6; k++) { g.beginPath(); g.moveTo(26, 56 + k * 15); g.lineTo(104, 50 + k * 15); g.stroke(); g.beginPath(); g.moveTo(136, 50 + k * 15); g.lineTo(214, 56 + k * 15); g.stroke(); }
  p.poly([[6, 150], [120, 158], [234, 150], [234, 160], [6, 160]], "#3a5a8a", 4);
};

/** the radar tube's invisible waves: thin pale rings spreading out from the left, ph 0..1, 512 x 512 */
export const fxWaves = (p: Pen, ph: number) => {
  const g = p.g;
  for (let k = 0; k < 5; k++) { const r = ((k + ph) / 5) * 470 + 20, a = Math.max(0, 1 - r / 490);
    g.strokeStyle = `rgba(255,170,190,${0.75 * a})`; g.lineWidth = 10; g.beginPath(); g.arc(0, 256, r, -0.7, 0.7); g.stroke(); }
};

/** the view of water molecules flipping back and forth (a round field in the dark), 600 x 600: ph = flip phase,
 *  heat 0..1 warms the field from blue to orange */
export const fxWater = (p: Pen, ph: number, heat: number) => {
  const g = p.g; g.fillStyle = "#08070a"; g.fillRect(0, 0, 600, 600);
  g.save(); g.beginPath(); g.arc(300, 300, 270, 0, Math.PI * 2); g.clip();
  const h = Math.max(0, Math.min(1, heat)), mix = (a: number[], b: number[]) => `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * h)).join(",")})`;
  const rg = g.createRadialGradient(300, 280, 40, 300, 300, 280); rg.addColorStop(0, mix([214, 236, 250], [255, 222, 170])); rg.addColorStop(1, mix([150, 196, 232], [240, 150, 90])); g.fillStyle = rg; g.fillRect(0, 0, 600, 600);
  for (let k = 0; k < 9; k++) {
    const cx = 120 + (k % 3) * 180 + 20 * hh(k, 1), cy = 140 + Math.floor(k / 3) * 160 + 20 * hh(k, 2), a = (k % 2 ? 1 : -1) * Math.sin(ph * Math.PI * 2 + k) * 0.9 + k;
    // motion arcs either side
    g.strokeStyle = "rgba(40,60,90,0.45)"; g.lineWidth = 5; g.lineCap = "round";
    for (const s of [-1, 1]) { g.beginPath(); g.arc(cx, cy, 70, a + s * 1.1 - 0.25, a + s * 1.1 + 0.25); g.stroke(); }
    for (const s of [-1, 1]) { const hx = cx + Math.cos(a + s * 0.92) * 44, hy = cy + Math.sin(a + s * 0.92) * 44; p.stroke([[cx, cy], [hx, hy]], 10, INK); p.ell(hx, hy, 20, 20, "#f4f6fa", 4.5); }
    p.ell(cx, cy, 34, 34, "#e2483a", 5);
    g.fillStyle = "rgba(255,255,255,0.5)"; g.beginPath(); g.arc(cx - 10, cy - 12, 8, 0, Math.PI * 2); g.fill();
  }
  g.restore();
  g.strokeStyle = "#1a1a1e"; g.lineWidth = 16; g.beginPath(); g.arc(300, 300, 272, 0, Math.PI * 2); g.stroke();
};

/** a bowl of leftovers with steam wisps (ph animates the steam), 220 x 220 */
export const fxBowl = (p: Pen, ph = 0, steam = true) => {
  const g = p.g;
  if (steam) { g.strokeStyle = "rgba(255,255,255,0.8)"; g.lineWidth = 9; g.lineCap = "round";
    for (let k = 0; k < 3; k++) { const x = 70 + k * 40; g.beginPath(); for (let j = 0; j <= 10; j++) { const y = 120 - j * 10, xx = x + 10 * Math.sin(j * 0.8 + ph * Math.PI * 2 + k); j ? g.lineTo(xx, y) : g.moveTo(xx, y); } g.stroke(); } }
  p.ell(110, 138, 84, 20, "#c8742a", 4);
  for (let k = 0; k < 5; k++) p.ell(64 + k * 22, 134 + 4 * hh(k, 2), 12, 8, ["#e8c040", "#4a8a3a", "#c8352c", "#e8c040", "#f2e6c8"][k], 2.5);
  p.poly([[26, 140], [194, 140], [170, 196], [50, 196]], "#3a8ad8", 5);
  p.g.fillStyle = "rgba(255,255,255,0.35)"; p.g.fillRect(48, 150, 12, 36);
};
/** cold breath puffs (two kids rubbing hands on a cold day), 160 x 120 */
export const fxBreath = (p: Pen, u: number) => {
  const g = p.g, k = Math.max(0, Math.min(1, u)); g.globalAlpha = 0.8 * (1 - k);
  for (let i = 0; i < 3; i++) { g.fillStyle = "#f4f8fc"; g.beginPath(); g.arc(30 + i * 30 + 40 * k, 60 - i * 6, 14 + 10 * k + 4 * i, 0, Math.PI * 2); g.fill(); }
  g.globalAlpha = 1;
};
/** short motion ticks beside rubbing hands, 120 x 80 */
export const fxRub = (p: Pen, ph: number) => {
  const g = p.g; g.strokeStyle = INK; g.lineWidth = 6; g.lineCap = "round"; const o = 6 * Math.sin(ph * Math.PI * 2);
  for (const s of [-1, 1]) for (let k = 0; k < 2; k++) { const x = 60 + s * (34 + 12 * k) + o; g.beginPath(); g.moveTo(x, 26 + k * 10); g.lineTo(x + s * 12, 20 + k * 10); g.stroke(); }
};
