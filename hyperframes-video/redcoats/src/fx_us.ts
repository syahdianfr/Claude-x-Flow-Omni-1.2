// Effect cards for "What If Britain Had Won?" (Canvas2D through the Pen, our own drawings): the British flags of the
// period (the 1606 King's Colours used in 1776, the Red Ensign of the navy, the modern Union flag), carried things
// (money bags, a scroll, a dictionary, a paper stack, a folder, a backpack, a bedroll), a coin with a crowned profile,
// the wooden letter "u" that hops through the last two shots, a rainbow, snowflakes, wildflowers, the map line.
import { Pen, INK } from "./toon";
type P2 = [number, number];
const RED = "#c8282e", BLUE = "#23407a", WHITE = "#f8f6ef";
const ellP = (cx: number, cy: number, rx: number, ry: number, n = 40): P2[] => Array.from({ length: n }, (_, i) => [cx + rx * Math.cos((i / n) * Math.PI * 2), cy + ry * Math.sin((i / n) * Math.PI * 2)] as P2);
const rect = (x0: number, y0: number, x1: number, y1: number): P2[] => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
/** a diagonal band from a to b, half-width w, as a polygon */
const diag = (a: P2, b: P2, w: number): P2[] => { const dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy), nx = (-dy / L) * w, ny = (dx / L) * w; return [[a[0] + nx, a[1] + ny], [b[0] + nx, b[1] + ny], [b[0] - nx, b[1] - ny], [a[0] - nx, a[1] - ny]]; };

/** a cartoon hand gripping the near edge of a carried thing: palm oval + thumb, ink outline */
const grip = (p: Pen, x: number, y: number, r: number, skin: string) => {
  p.ell(x, y, r, r * 0.78, skin, 4);
  p.ell(x - r * 0.75, y - r * 0.55, r * 0.34, r * 0.5, skin, 3.5, 0, 360, -30);
  for (let k = 0; k < 3; k++) p.stroke([[x - r * 0.35 + k * r * 0.35, y + r * 0.2], [x - r * 0.35 + k * r * 0.35, y + r * 0.62]], 2.5);
};
/** union flag in the box (x0, y0)-(x1, y1); jack = 1801 version with the red saltire of St Patrick */
const union = (p: Pen, x0: number, y0: number, x1: number, y1: number, jack: boolean) => {
  const W = x1 - x0, H = y1 - y0, u = H / 30;
  p.poly(rect(x0, y0, x1, y1), BLUE, 0);
  p.g.save(); p.path(rect(x0, y0, x1, y1), true); p.g.clip();
  for (const [a, b] of [[[x0, y0], [x1, y1]], [[x1, y0], [x0, y1]]] as [P2, P2][]) {
    p.poly(diag(a, b, 3 * u), WHITE, 0);
    if (jack) { const off = 1.0 * u; p.poly(diag([a[0], a[1] + off], [b[0], b[1] + off], 1 * u), RED, 0); }
  }
  p.poly(rect(x0 + W / 2 - 5 * u, y0, x0 + W / 2 + 5 * u, y1), WHITE, 0); p.poly(rect(x0, y0 + H / 2 - 5 * u, x1, y0 + H / 2 + 5 * u), WHITE, 0);
  p.poly(rect(x0 + W / 2 - 3 * u, y0, x0 + W / 2 + 3 * u, y1), RED, 0); p.poly(rect(x0, y0 + H / 2 - 3 * u, x1, y0 + H / 2 + 3 * u), RED, 0);
  p.g.restore();
};
/** flag on a 420 x 260 canvas, hoist at the left; kind: kings (1606 King's Colours), ensign (Red Ensign), jack (1801+);
 *  w = wave phase: shading folds slide along the fly */
export const fxFlagUK = (p: Pen, kind: "kings" | "ensign" | "jack", w: number) => {
  p.ol = 6;
  const x0 = 20, y0 = 20, x1 = 400, y1 = 240;
  const edge = (y: number, s: number): P2[] => Array.from({ length: 13 }, (_, i) => { const x = x0 + ((x1 - x0) * i) / 12; return [x, y + s * 8 * Math.sin(i * 0.7 + w * 6.283) * (i / 12)] as P2; });
  const top = edge(y0, 1), bot = edge(y1, 1).reverse(), shape = [...top, ...bot];
  p.g.save(); p.path(shape, true); p.g.clip();
  if (kind === "ensign") { p.poly(rect(0, 0, 420, 260), RED, 0); union(p, x0, y0, x0 + 190, y0 + 110, false); }
  else union(p, x0, y0, x1, y1, kind === "jack");
  for (let k = 0; k < 3; k++) { const x = x0 + ((((w + k / 3) % 1) + 1) % 1) * (x1 - x0); p.g.fillStyle = "rgba(20,20,40,0.13)"; p.g.fillRect(x, 0, 34, 260); p.g.fillStyle = "rgba(255,255,255,0.12)"; p.g.fillRect(x + 34, 0, 22, 260); }
  p.g.restore();
  p.poly(shape, null, 6);
};
/** a fat money bag tied with rope, a coin badge; canvas 220 x 260 */
export const fxMoneyBag = (p: Pen) => {
  p.ol = 6;
  p.poly([[60, 92], [36, 150], [34, 212], [70, 246], [150, 246], [186, 212], [184, 150], [160, 92]], "#c9a26a", 7);
  p.poly([[78, 96], [70, 40], [110, 66], [150, 40], [142, 96]], "#c9a26a", 6);
  p.stroke([[64, 98], [156, 98]], 10, "#7a5a3a");
  p.ell(110, 176, 34, 34, "#e8c45a", 5); p.ell(110, 176, 22, 22, null, 3);
  p.stroke([[70, 150], [84, 214]], 4, "#a8824e"); p.stroke([[150, 150], [140, 216]], 4, "#a8824e");
};
/** a gold coin seen at angle s (1 = face on), small; canvas 120 x 120 */
export const fxGold = (p: Pen, s: number) => { const w = Math.max(0.12, Math.abs(s)) * 48; p.ol = 4; p.poly(ellP(60, 60, w, 48), "#e2b84a", 4); if (Math.abs(s) > 0.4) p.poly(ellP(60, 60, w * 0.72, 34), null, 2.5); };
/** rolled parchment with a red ribbon and wax seal; canvas 300 x 140 */
export const fxScroll = (p: Pen, skin = "") => {
  p.ol = 6;
  p.poly(rect(40, 30, 260, 110), "#f2e3bf", 6);
  p.ell(40, 70, 18, 40, "#e6d2a6", 6); p.ell(260, 70, 18, 40, "#e6d2a6", 6);
  p.poly(rect(140, 30, 158, 110), "#b8302a", 4); p.ell(149, 112, 16, 14, "#a8282a", 4);
  if (skin) grip(p, 96, 92, 26, skin);
};
/** a huge dictionary, closed, seen from the fore-edge: cream page block with page lines, leather covers, a spine
 *  with gold bands at the left; canvas 260 x 200 */
export const fxBook = (p: Pen, skin = "") => {
  p.ol = 7;
  p.poly([[34, 30], [228, 22], [236, 46], [42, 56]], "#6a3a24", 6); // top cover
  p.poly([[42, 56], [236, 46], [236, 160], [42, 172]], "#f4ecd8", 6); // page block
  for (let k = 1; k < 9; k++) p.stroke([[46, 56 + k * 12.6], [232, 46 + k * 12.4]], 2, "#c9bda2");
  p.poly([[42, 172], [236, 160], [238, 178], [44, 190]], "#6a3a24", 6); // bottom cover
  p.poly([[14, 40], [42, 56], [44, 190], [16, 176]], "#5a2e1c", 6); // spine
  for (const y of [70, 100, 130, 160]) p.stroke([[18, y - 12], [42, y]], 5, "#d9b04a");
  if (skin) grip(p, 132, 172, 30, skin);
};
/** a tall wobbly stack of paper tied with red tape; canvas 220 x 420, k = wobble */
export const fxPaperStack = (p: Pen, k: number) => {
  p.ol = 5;
  for (let i = 0; i < 16; i++) { const y = 400 - i * 24, dx = Math.sin(i * 0.9 + k * 2) * 6 * (i / 16); p.poly(rect(30 + dx, y - 24, 190 + dx, y), i % 2 ? "#f8f6ef" : "#ecebe4", 4); }
  p.stroke([[30, 236], [190, 236]], 6, "#9a7a52"); p.stroke([[30, 248], [190, 248]], 4, "#9a7a52"); // brown twine, one way only
};
/** a manila folder; canvas 220 x 170 */
export const fxFolder = (p: Pen, skin = "") => { p.ol = 5; p.poly([[20, 40], [80, 40], [96, 24], [200, 24], [200, 150], [20, 150]], "#e3c27a", 6); p.poly(rect(28, 56, 192, 150), "#efd394", 4); p.stroke([[40, 80], [150, 80]], 3, "#b89a5a"); if (skin) grip(p, 110, 140, 22, skin); };
/** a single sheet of paper (the curfew list); canvas 140 x 180 */
export const fxSheet = (p: Pen) => { p.ol = 4; p.poly([[20, 16], [124, 10], [128, 164], [16, 170]], "#fbfaf4", 5); for (let i = 0; i < 6; i++) p.stroke([[34, 44 + i * 20], [110, 40 + i * 20]], 4, "#8a9ab0"); };
/** backpack seen from behind / the side; canvas 200 x 240 */
export const fxBackpack = (p: Pen, c = "#2f6a5a") => { p.ol = 6; p.poly([[40, 40], [160, 40], [176, 210], [24, 210]], c, 7); p.poly([[56, 120], [144, 120], [148, 186], [52, 186]], null, 4); p.ell(100, 44, 46, 18, c, 6); };
/** a rolled blanket bundle on a strap (the settler's pack); canvas 240 x 120 */
export const fxBedroll = (p: Pen) => { p.ol = 6; p.poly(rect(40, 30, 200, 96), "#8a4a3a", 6); p.ell(40, 63, 14, 33, "#a85a48", 5); p.ell(200, 63, 14, 33, "#a85a48", 5); for (const x of [84, 156]) p.stroke([[x, 26], [x, 100]], 7, "#4a3a2a"); };
/** a big gold coin with a crowned profile (generic king, no real person); canvas 600 x 600, s = turn (1 = face on) */
export const fxKingCoin = (p: Pen, s: number) => {
  const w = Math.max(0.08, Math.abs(s));
  p.ol = 10;
  p.g.save(); p.g.translate(300, 300); p.g.scale(w, 1); p.g.translate(-300, -300);
  p.poly(ellP(300, 300, 270, 270, 72), "#d8aa3e", 12);
  p.poly(ellP(300, 300, 236, 236, 72), "#e8c45a", 5);
  for (let i = 0; i < 48; i++) { const a = (i / 48) * Math.PI * 2; p.stroke([[300 + Math.cos(a) * 248, 300 + Math.sin(a) * 248], [300 + Math.cos(a) * 262, 300 + Math.sin(a) * 262]], 5, "#a8822e"); }
  if (s > 0.35) {
    // profile facing right: brow, nose, lips, chin, neck, back of the head
    const prof: P2[] = [[236, 470], [228, 400], [214, 352], [204, 300], [214, 238], [250, 196], [306, 182], [352, 198], [370, 232], [378, 262], [404, 300], [380, 310], [388, 330], [376, 342], [382, 356], [366, 372], [346, 380], [334, 410], [330, 470]];
    p.poly(prof, "#d4a640", 7);
    p.stroke([[352, 300], [366, 300]], 5, "#9a7428"); // eye
    p.stroke([[226, 300], [258, 262], [300, 252]], 5, "#9a7428"); // hair line
    // crown: band with points and pearls
    p.poly([[226, 210], [356, 196], [360, 160], [334, 184], [318, 132], [296, 180], [270, 128], [254, 184], [228, 150]], "#f0cf6a", 7);
    for (const [x, y] of [[228, 146], [270, 124], [318, 128], [360, 156]] as P2[]) p.ell(x, y, 10, 10, "#fff2c0", 4);
    p.stroke([[226, 204], [356, 190]], 8, "#b8302a");
  }
  p.g.restore();
};
/** the wooden letter u (a chunky lowercase toy block with a face: a round bowl and a stem on the right), canvas
 *  260 x 300; sq = squash (1 = rest) */
export const fxLetterU = (p: Pen, sq: number, blink = false) => {
  p.ol = 8;
  p.g.save(); p.g.translate(130, 290); p.g.scale(1 / Math.sqrt(sq), sq); p.g.translate(-130, -290);
  const pts: P2[] = [[24, 40], [92, 40], [92, 176]];
  for (let i = 0; i <= 12; i++) { const a = Math.PI * (1 - i / 12); pts.push([124 + 32 * Math.cos(a), 176 + 30 * Math.sin(a)]); }
  pts.push([156, 176], [156, 40], [224, 40], [224, 248], [244, 248], [244, 286], [176, 286], [168, 262]);
  for (let i = 0; i <= 12; i++) { const a = Math.PI * 0.42 + Math.PI * 0.58 * (i / 12); pts.push([124 + 100 * Math.cos(a), 186 + 100 * Math.sin(a)]); }
  p.poly(pts, "#dcae78", 8);
  for (const x of [44, 72]) p.stroke([[x, 60], [x, 160]], 4, "#c08f58");
  p.stroke([[190, 60], [190, 230]], 4, "#c08f58");
  if (blink) { p.stroke([[44, 118], [70, 118]], 6); p.stroke([[178, 118], [204, 118]], 6); }
  else { p.ell(58, 118, 9, 13, INK, 0); p.ell(190, 118, 9, 13, INK, 0); }
  p.arc(124, 232, 24, 14, 20, 160, 6);
  p.g.restore();
};
/** a rainbow arc; canvas 1024 x 520 (soft) */
export const fxRainbow = (p: Pen) => {
  const g = p.g, cols = ["#e8302a", "#f28a1e", "#f6d32a", "#3fae3a", "#2a6ee0", "#6a3ac8"];
  g.lineCap = "butt";
  cols.forEach((c, i) => { g.strokeStyle = c; g.globalAlpha = 0.85; g.lineWidth = 35; g.beginPath(); g.arc(512, 520, 470 - i * 34, Math.PI, 2 * Math.PI); g.stroke(); });
  g.globalAlpha = 1;
};
/** falling snow (a tile of flakes); canvas 512 x 512, soft */
export const fxSnow = (p: Pen, seed: number) => {
  const g = p.g;
  for (let i = 0; i < 70; i++) {
    const h = Math.sin((i + seed * 97) * 12.9898) * 43758.5453, h2 = Math.sin((i + seed * 31) * 78.233) * 12345.678;
    const x = (h - Math.floor(h)) * 512, y = (h2 - Math.floor(h2)) * 512, r = 3 + ((i * 7) % 5);
    g.fillStyle = "rgba(255,255,255,0.92)"; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
  }
};
/** a clump of wildflowers (stems, leaves, white / yellow / pink heads); canvas 300 x 260 */
export const fxFlowers = (p: Pen, seed: number) => {
  p.ol = 4;
  for (let i = 0; i < 9; i++) {
    const h = Math.sin((i + seed * 13) * 12.9898) * 43758.5453, k = h - Math.floor(h), x = 30 + i * 30 + k * 10, top = 60 + k * 90;
    p.stroke([[x, 255], [x + (k - 0.5) * 30, top]], 5, "#4f8a3a");
    p.ell(x - 10, 200 - k * 40, 14, 6, "#5d9a44", 3, 0, 360, -30);
    const c = ["#f8f6ef", "#f2c94a", "#f29ab0", "#b9a0f0"][(i + seed) % 4];
    for (let a = 0; a < 5; a++) { const an = (a / 5) * Math.PI * 2; p.ell(x + (k - 0.5) * 30 + Math.cos(an) * 10, top + Math.sin(an) * 10, 8, 8, c, 3); }
    p.ell(x + (k - 0.5) * 30, top, 6, 6, "#e8a43a", 2.5);
  }
};
/** a small songbird perched; canvas 160 x 140 */
export const fxBird = (p: Pen, beak: boolean) => {
  p.ol = 5;
  p.poly(ellP(80, 80, 44, 32), "#c8483a", 6); p.poly(ellP(108, 54, 24, 22), "#c8483a", 5);
  p.poly([[40, 76], [8, 64], [14, 88]], "#8a2a2a", 4);
  p.poly(beak ? [[128, 50], [150, 46], [130, 60]] : [[128, 52], [148, 56], [128, 60]], "#f2b23a", 3);
  p.dot(114, 50, 4.5); p.stroke([[70, 110], [66, 132]], 4); p.stroke([[90, 110], [94, 132]], 4);
};
/** a solid red map-line segment; canvas 64 x 16 */
export const fxLine = (p: Pen) => { p.g.fillStyle = "#d42a2a"; p.g.fillRect(0, 0, 64, 16); };
/** slam lines + dust puff at a door; canvas 400 x 400, t 0..1 */
export const fxSlam = (p: Pen, t: number) => {
  p.ol = 6;
  const r0 = 60 + 120 * t, r1 = 110 + 150 * t;
  for (let i = 0; i < 9; i++) { const a = (i / 9) * Math.PI * 2 + 0.2; p.stroke([[200 + Math.cos(a) * r0, 200 + Math.sin(a) * r0], [200 + Math.cos(a) * r1, 200 + Math.sin(a) * r1]], 10 * (1 - t) + 2, "#2a2420"); }
};
/** a red panelled front door leaf with a brass knob; canvas 200 x 430 */
export const fxDoor = (p: Pen) => {
  p.ol = 5;
  p.poly(rect(6, 6, 194, 424), "#b8352e", 6);
  for (const [x0, y0, x1, y1] of [[26, 30, 92, 190], [108, 30, 174, 190], [26, 220, 92, 400], [108, 220, 174, 400]]) p.poly(rect(x0, y0, x1, y1), "#a82e28", 3);
  p.ell(36, 216, 9, 9, "#e2b84a", 2.5);
};
