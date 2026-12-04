// Effect cards for "The Tower Built in 410 Days" (Canvas2D through the Pen, our own drawings from period photographs):
// a newspaper waved by a newsboy (columns of grey lines, no readable words), a survey transit on its tripod, a ledger,
// a briefcase, a lunch pail and a sandwich, a felt hat held down in the wind, a broom, a red-hot rivet, a stainless
// spire section carried between two men, and the soft pool of light under a ceiling lamp.
import { Pen } from "./toon";
type P2 = [number, number];
const rect = (x0: number, y0: number, x1: number, y1: number): P2[] => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
const ellP = (cx: number, cy: number, rx: number, ry: number, n = 40): P2[] => Array.from({ length: n }, (_, i) => [cx + rx * Math.cos((i / n) * Math.PI * 2), cy + ry * Math.sin((i / n) * Math.PI * 2)] as P2);
const grip = (p: Pen, x: number, y: number, r: number, skin: string) => {
  p.ell(x, y, r, r * 0.78, skin, 4);
  p.ell(x - r * 0.75, y - r * 0.55, r * 0.34, r * 0.5, skin, 3.5, 0, 360, -30);
  for (let k = 0; k < 3; k++) p.stroke([[x - r * 0.35 + k * r * 0.35, y + r * 0.2], [x - r * 0.35 + k * r * 0.35, y + r * 0.62]], 2.5);
};

/** a folded newspaper held up, 240 x 200: masthead band, a photo block, columns of grey lines */
export const fxNewspaper = (p: Pen, skin: string) => {
  p.ol = 5;
  p.poly([[20, 30], [220, 18], [226, 178], [26, 186]], "#f2eee2", 5);
  p.poly([[34, 40], [210, 30], [211, 56], [35, 64]], "#2a2a30", 0);
  p.poly(rect(40, 78, 110, 128), "#9a9a9e", 3);
  for (let r = 0; r < 6; r++) p.stroke([[122, 82 + r * 9], [206, 80 + r * 9]], 3, "#8a8a90");
  for (let r = 0; r < 4; r++) p.stroke([[42, 140 + r * 10], [206, 138 + r * 10]], 3, "#8a8a90");
  grip(p, 34, 120, 20, skin);
};
/** a surveyor's transit on its wooden tripod, carried over the shoulder, 160 x 420 */
export const fxTripod = (p: Pen) => {
  p.ol = 5;
  for (const dx of [-26, 0, 26]) p.band([[80, 90], [80 + dx, 410]], "#a8784a", 9, 3, "round");
  p.poly(rect(56, 70, 104, 96), "#4a4c54", 4);
  p.poly([[60, 30], [100, 30], [104, 70], [56, 70]], "#c9a24a", 4);
  p.band([[40, 46], [128, 46]], "#3a3c44", 12, 3, "round");
  p.ell(128, 46, 8, 8, "#7fa6c0", 3);
};
/** a ledger book under the arm, 200 x 150: cloth cover, red spine, page edges */
export const fxLedger = (p: Pen, skin: string) => {
  p.ol = 5;
  p.poly(rect(30, 30, 180, 130), "#3a5a4a", 5);
  p.poly(rect(30, 30, 52, 130), "#8a2a2a", 4);
  p.poly(rect(178, 36, 186, 126), "#f4efe2", 3);
  p.poly(rect(90, 60, 150, 84), "#e8d9a8", 3);
  grip(p, 160, 120, 18, skin);
};
/** a leather briefcase held by its handle, 200 x 170 */
export const fxBriefcase = (p: Pen, skin?: string) => {
  p.ol = 5;
  p.arc(100, 52, 26, 22, 180, 360, 9, "#4a2e1e");
  p.poly(rect(24, 52, 176, 156), "#6a4028", 5);
  p.stroke([[24, 82], [176, 82]], 4, "#4a2e1e");
  p.poly(rect(92, 74, 108, 92), "#c9a24a", 3);
  if (skin) grip(p, 100, 36, 17, skin);
};
/** a round-topped lunch pail, 160 x 160 */
export const fxPail = (p: Pen, skin?: string) => {
  p.ol = 5;
  p.arc(80, 60, 40, 36, 180, 360, 6, "#3a3c44");
  p.poly(rect(30, 66, 130, 140), "#8d949c", 5);
  p.poly([[30, 66], [130, 66], [120, 40], [40, 40]], "#a8b0b8", 4);
  if (skin) grip(p, 80, 28, 15, skin);
};
/** a thick sandwich held in both hands at lunch, 200 x 120 */
export const fxSandwich = (p: Pen, skin: string) => {
  p.ol = 5;
  p.poly([[40, 56], [160, 56], [156, 76], [44, 76]], "#e8c88a", 4);
  p.poly([[40, 76], [160, 76], [158, 86], [42, 86]], "#c8484a", 3);
  p.poly([[42, 86], [158, 86], [154, 104], [46, 104]], "#e8c88a", 4);
  grip(p, 36, 82, 18, skin); grip(p, 166, 82, 18, skin);
};
/** a felt hat clamped to the head in the wind: just the hand on the crown, 160 x 120 (drawn over the head) */
export const fxHatHand = (p: Pen, skin: string) => { p.ol = 5; grip(p, 80, 60, 26, skin); };
/** a broom over the shoulder, 120 x 380 */
export const fxBroom = (p: Pen) => {
  p.ol = 5;
  p.band([[60, 20], [60, 300]], "#a8784a", 8, 3, "round");
  p.poly([[30, 300], [90, 300], [104, 372], [16, 372]], "#d8b85a", 5);
  for (let k = 0; k < 6; k++) p.stroke([[30 + k * 12, 310], [22 + k * 15, 366]], 2.5, "#a88a3a");
};
/** a push broom leaning back from its bristles (front, on the floor) to the hand, 220 x 380 */
export const fxBroomLean = (p: Pen) => {
  p.ol = 5;
  p.band([[178, 318], [34, 14]], "#a8784a", 8, 3, "round");
  p.poly([[146, 312], [206, 312], [214, 372], [134, 372]], "#d8b85a", 5);
  for (let k = 0; k < 6; k++) p.stroke([[148 + k * 11, 322], [140 + k * 14, 366]], 2.5, "#a88a3a");
};
/** a red-hot rivet in flight with a short glowing trail, 160 x 60 */
export const fxRivet = (p: Pen) => {
  p.g.globalAlpha = 0.45; p.band([[16, 34], [120, 30]], "#ff9a3a", 14, 0, "round"); p.g.globalAlpha = 1;
  p.ell(128, 30, 12, 10, "#ffd25a", 3);
  p.ell(128, 30, 6, 5, "#fff6c8", 0);
};
/** a stainless spire section (a long tapered drum) carried at both ends, 600 x 160 */
export const fxSpireSection = (p: Pen, skin: string) => {
  p.ol = 6;
  p.poly([[40, 40], [560, 58], [560, 106], [40, 124]], "#cfd4da", 6);
  p.poly([[40, 54], [560, 66], [560, 74], [40, 66]], "#f6f8fa", 0);
  for (let k = 1; k < 6; k++) { const x = 40 + k * 86; p.stroke([[x, 42 + k * 3], [x, 122 - k * 3]], 3, "#9aa2ac"); }
  p.ell(40, 82, 12, 42, "#b4bac2", 5);
  grip(p, 70, 120, 22, skin); grip(p, 530, 112, 22, skin);
};
/** the warm pool of light a ceiling lamp throws on the floor (soft, additive look), 256 x 256 */
export const fxLightPool = (p: Pen) => {
  const g = p.g, gr = g.createRadialGradient(128, 128, 0, 128, 128, 128);
  gr.addColorStop(0, "rgba(255,226,160,0.55)"); gr.addColorStop(0.6, "rgba(255,210,140,0.22)"); gr.addColorStop(1, "rgba(255,200,130,0)");
  g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
};
/** a lamp's glow halo (soft), 128 x 128 */
export const fxGlow = (p: Pen) => {
  const g = p.g, gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  gr.addColorStop(0, "rgba(255,236,190,0.9)"); gr.addColorStop(0.35, "rgba(255,220,160,0.35)"); gr.addColorStop(1, "rgba(255,210,150,0)");
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
};
export { ellP };
