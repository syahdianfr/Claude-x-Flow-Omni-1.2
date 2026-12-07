// Effect cards for "The Telescope That Needed Glasses" (Canvas2D through the Pen, our own drawings): the shuttle's
// flame and smoke puffs, a speech bubble with a turkey wearing an antenna, the magnifying-glass view of the mirror's
// edge against a hair, a fleck of paint and the laser glint, a folding lawn chair, the moving star, a pair of glasses,
// a white helmet carried at the hip, the before/after pictures held up, camera flashes. No words anywhere.
import { Pen, INK } from "./toon";
import { PH } from "./assets";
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

/** the shuttle's exhaust: a white-hot core in a yellow-orange flame, pointing down the canvas, 128 x 320 */
export const fxFlame = (p: Pen, k: number) => {
  const g = p.g, L = 300 * (0.92 + 0.08 * k);
  g.save(); g.translate(64, 10); g.scale(1, L / 300);
  for (const [w, c] of [[60, "rgba(255,150,60,0.55)"], [44, "rgba(255,200,90,0.85)"], [26, "rgba(255,246,210,1)"]] as [number, string][]) {
    g.fillStyle = c; g.beginPath(); g.moveTo(-w * 0.55, 0); g.bezierCurveTo(-w, 90, -w * 0.4, 230, 0, 300 - (60 - w) * 1.6); g.bezierCurveTo(w * 0.4, 230, w, 90, w * 0.55, 0); g.closePath(); g.fill();
  }
  g.restore();
};
/** one soft round puff of exhaust smoke (lit from one side), 256 x 256 */
export const fxSmoke = (p: Pen, seed: number, lit = "#fbf8f2", dark = "#c9c4bc") => {
  for (let k = 0; k < 6; k++) {
    const a = hh(seed, k) * 6.28, d = 30 + 40 * hh(seed, k + 9), x = 128 + d * Math.cos(a), y = 128 + d * 0.8 * Math.sin(a), r = 52 + 30 * hh(seed, k + 20);
    radial(p, x, y, r, [[0, k % 2 ? lit : dark], [0.65, k % 2 ? lit : dark], [1, "rgba(240,236,228,0)"]]);
  }
  radial(p, 110, 110, 90, [[0, lit], [0.7, "rgba(255,255,255,0.6)"], [1, "rgba(255,255,255,0)"]]);
};
/** a speech bubble (tail at the bottom left) holding a cartoon turkey wearing an antenna and a little dish: the
 *  "techno-turkey", 360 x 320 */
export const fxTurkey = (p: Pen) => {
  p.ol = 7;
  p.poly([[40, 40], [320, 40], [330, 50], [330, 240], [320, 250], [120, 250], [70, 306], [84, 250], [40, 250], [30, 240], [30, 50]], "#fbfaf6", 7);
  // tail feathers: a fan of four colours
  const F = ["#8a4a2a", "#c8782a", "#e8b84a", "#a85a2a", "#c8782a", "#8a4a2a"];
  F.forEach((c, i) => { const a = (-150 + i * 24) * Math.PI / 180; p.poly([[176, 178], [176 + 104 * Math.cos(a - 0.12), 178 + 104 * Math.sin(a - 0.12)], [176 + 112 * Math.cos(a + 0.12), 178 + 112 * Math.sin(a + 0.12)]], c, 4); });
  p.ell(176, 182, 50, 44, "#6a3a22", 6);                                   // body
  p.ell(222, 132, 22, 24, "#8a5a3a", 5);                                   // head
  p.poly([[240, 128], [262, 136], [240, 142]], "#f2b83a", 4);              // beak
  p.poly([[238, 142], [246, 162], [234, 160]], "#d8302a", 3.5);            // wattle
  p.dot(226, 126, 4.5);
  p.stroke([[214, 110], [206, 74]], 5); p.dot(206, 70, 7, "#d8302a");      // the antenna with a red bulb
  // a big satellite dish on the back of the head, clear of the tail fan (it was lost in the feathers)
  p.stroke([[232, 112], [252, 86]], 5); p.ell(262, 76, 30, 17, "#e2e6ec", 5, 0, 360, -30);
  p.ell(260, 75, 17, 9, "#aab2be", 0, 0, 360, -30); p.stroke([[262, 76], [276, 58]], 3.5); p.dot(278, 55, 5, "#2a2a30");
  for (const x of [162, 188]) p.stroke([[x, 222], [x - 4, 244], [x - 14, 246]], 5, "#e8a03a");   // legs
  p.stroke([[150, 196], [168, 182], [186, 196], [204, 182]], 3, "#c8a44a"); p.dot(176, 190, 4, "#7ad0ff");   // a circuit stripe and a lamp
};
/** the view through a magnifying glass at the mirror's rim: the polished glass edge (blue), a human hair across it (a
 *  thick brown band) and, at the very edge, the tiny sliver the curve is off by, picked out in red; u reveals it,
 *  300 x 360 (the handle hangs below) */
export const fxMagnifier = (p: Pen, u: number, skin: string) => {
  const g = p.g;
  p.ol = 7;
  p.poly([[138, 250], [162, 250], [168, 346], [132, 346]], "#3a2a22", 6);  // handle
  p.poly([[118, 334], [182, 334], [190, 360], [110, 360]], "#f4f6f8", 6);  // the bunny suit's white cuff
  void skin; grip(p, 150, 318, 24, "#f2f4f6");                            // a white cleanroom glove
  p.ell(150, 140, 122, 122, "#2a2e36", 8);
  g.save(); g.beginPath(); g.arc(150, 140, 108, 0, Math.PI * 2); g.clip();
  g.fillStyle = "#e8eef4"; g.fillRect(0, 0, 300, 300);
  // the mirror's surface seen edge-on: a gentle curve, glass below it
  g.fillStyle = "#9cc0dc"; g.beginPath(); g.moveTo(20, 200); g.quadraticCurveTo(150, 150, 280, 120); g.lineTo(280, 300); g.lineTo(20, 300); g.closePath(); g.fill();
  g.strokeStyle = "#f8fcff"; g.lineWidth = 5; g.beginPath(); g.moveTo(20, 198); g.quadraticCurveTo(150, 148, 280, 118); g.stroke();
  // where the curve should have gone at the edge (dashed) and the missing sliver in red
  if (u > 0.3) {                                                           // the tiny error, right in the middle of the lens
    const k = Math.min(1, (u - 0.3) / 0.4), pulse = 0.75 + 0.25 * Math.sin(u * 40);
    g.strokeStyle = `rgba(255,255,255,${(0.9 * k).toFixed(3)})`; g.lineWidth = 6; g.beginPath(); g.moveTo(105, 178); g.quadraticCurveTo(150, 166, 200, 152); g.stroke();
    g.strokeStyle = `rgba(225,30,25,${(k * pulse).toFixed(3)})`; g.lineWidth = 2.5; g.beginPath(); g.moveTo(105, 178); g.quadraticCurveTo(150, 166, 200, 152); g.stroke();
    g.strokeStyle = `rgba(225,30,25,${(0.8 * k).toFixed(3)})`; g.lineWidth = 4; g.beginPath(); g.arc(152, 166, 58, 0, Math.PI * 2); g.stroke();
  }
  // the hair: a thin, slightly wavy strand right across the middle of the lens, the red sliver just below it
  if (u > 0) {
    const k = Math.min(1, u / 0.3), y0 = 128 - 170 * (1 - k), pts: [number, number][] = [];
    for (let i = 0; i <= 32; i++) { const x = -10 + i * 10; pts.push([x, y0 - x * 0.12 + 4 * Math.sin(i * 0.55)]); }
    g.lineCap = "round"; g.lineJoin = "round"; g.strokeStyle = INK; g.lineWidth = 9; g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke();
    g.strokeStyle = "#3a2618"; g.lineWidth = 5; g.stroke();
    g.strokeStyle = "#8a6446"; g.lineWidth = 1.5; g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y - 1.2) : g.moveTo(x, y - 1.2))); g.stroke();
  }
  g.fillStyle = "rgba(255,255,255,0.35)"; g.beginPath(); g.ellipse(104, 82, 38, 18, -0.7, 0, Math.PI * 2); g.fill();  // glint
  g.restore();
  p.ell(150, 140, 108, 108, null, 6);
};
/** a fleck of paint: a small dark chip, 64 x 64 */
export const fxFleck = (p: Pen) => { p.ol = 2.5;                       // an irregular, slightly curled chip of black paint (not a neat hexagon)
  p.poly([[8, 30], [20, 16], [30, 20], [44, 10], [56, 22], [48, 34], [52, 46], [34, 52], [26, 44], [12, 48]], "#141416", 2.5);
  p.poly([[20, 24], [30, 26], [42, 18], [46, 24], [34, 32], [22, 32]], "#5a5a64", 0); };
/** a thin laser beam (soft, additive look), 16 x 256 */
export const fxLaser = (p: Pen) => { const g = p.g, gr = g.createLinearGradient(0, 0, 16, 0); gr.addColorStop(0, "rgba(255,40,30,0)"); gr.addColorStop(0.5, "rgba(255,90,70,1)"); gr.addColorStop(1, "rgba(255,40,30,0)"); g.fillStyle = gr; g.fillRect(0, 0, 16, 256); };
/** a small glint star (the laser bouncing off bare metal, a camera flash at distance), 128 x 128 */
export const fxGlint = (p: Pen, c = "#ffffff") => {
  radial(p, 64, 64, 60, [[0, c], [0.15, c], [0.4, "rgba(255,255,255,0.35)"], [1, "rgba(255,255,255,0)"]]);
  const g = p.g; g.fillStyle = c;
  for (const [w, h] of [[120, 6], [6, 120]]) { g.beginPath(); g.ellipse(64, 64, w / 2, h / 2, 0, 0, Math.PI * 2); g.fill(); }
};
/** a moving point of light in the night sky (the telescope crossing overhead), 64 x 64 */
export const fxSatellite = (p: Pen) => radial(p, 32, 32, 30, [[0, "#ffffff"], [0.18, "#fff8e8"], [0.45, "rgba(255,248,230,0.3)"], [1, "rgba(255,248,230,0)"]]);
/** a folded aluminium lawn chair with green-and-white webbing, carried at the side by the top bar, 200 x 300 */
export const fxChair = (p: Pen, skin: string) => {
  p.ol = 5;
  p.poly(rect(40, 40, 160, 260), null, 0);
  for (let k = 0; k < 7; k++) p.poly(rect(48, 52 + k * 28, 152, 72 + k * 28), k % 2 ? "#f2f0ea" : "#3a8a5a", 3);
  for (let k = 0; k < 4; k++) p.poly(rect(56 + k * 26, 50, 70 + k * 26, 250), k % 2 ? "rgba(58,138,90,0.85)" : "rgba(242,240,234,0.85)", 0);
  p.poly(rect(38, 38, 48, 280), "#c8ccd2", 4); p.poly(rect(152, 38, 162, 280), "#c8ccd2", 4);
  p.poly(rect(38, 34, 162, 46), "#c8ccd2", 4);
  grip(p, 100, 38, 20, skin);
};
/** a pair of glasses held out by the arm (frames dark red), 180 x 110 */
export const fxSpecs = (p: Pen, skin: string) => {
  p.ol = 4;
  for (const x of [56, 124]) { p.ell(x, 50, 28, 22, "rgba(200,228,248,0.6)", 6); }
  p.stroke([[84, 46], [96, 46]], 6, "#7a2a2a"); p.stroke([[28, 46], [10, 40]], 5, "#7a2a2a"); p.stroke([[152, 46], [170, 40]], 5, "#7a2a2a");
  for (const x of [56, 124]) p.ell(x, 50, 28, 22, null, 5);
  grip(p, 20, 70, 16, skin);
};
/** a white launch-suit helmet with a dark visor, carried at the hip, 220 x 220 */
export const fxHelmet = (p: Pen, skin: string) => {
  p.ol = 6;
  p.ell(110, 100, 78, 82, "#f2f2ee", 6);
  p.poly([[50, 86], [170, 86], [164, 140], [56, 140]], "#2a3040", 5);
  p.g.fillStyle = "rgba(255,255,255,0.3)"; p.g.fillRect(64, 94, 40, 10);
  p.poly(rect(70, 170, 150, 190), "#c8ccd2", 4);
  grip(p, 176, 150, 22, skin);
};
/** two photographs pinned side by side on a board, held up in both hands: the blurry galaxy of 1990 and the sharp one
 *  of 1994, 440 x 280 */
export const fxPictures = (p: Pen, skin: string) => {
  p.ol = 6;
  p.poly(rect(14, 20, 426, 250), "#f4f2ec", 6);
  const g = p.g, a = PH.tex.galblur?.image as CanvasImageSource | undefined, b = PH.tex.galsharp?.image as CanvasImageSource | undefined;
  g.fillStyle = "#05060b"; g.fillRect(34, 40, 176, 190); g.fillRect(230, 40, 176, 190);
  if (a) g.drawImage(a, 34, 40, 176, 190);
  if (b) g.drawImage(b, 230, 40, 176, 190);
  p.poly(rect(34, 40, 210, 230), null, 4); p.poly(rect(230, 40, 406, 230), null, 4);
  grip(p, 20, 210, 26, skin); grip(p, 420, 210, 26, skin);
};
/** a camera flash: a white star burst with a soft halo, 256 x 256 */
export const fxFlash = (p: Pen) => {
  radial(p, 128, 128, 126, [[0, "#ffffff"], [0.12, "#ffffff"], [0.35, "rgba(240,246,255,0.45)"], [1, "rgba(240,246,255,0)"]]);
  const g = p.g; g.fillStyle = "#ffffff";
  for (let k = 0; k < 4; k++) { g.save(); g.translate(128, 128); g.rotate(k * Math.PI / 4); g.beginPath(); g.ellipse(0, 0, 120 - (k % 2) * 50, 5, 0, 0, Math.PI * 2); g.fill(); g.restore(); }
};
/** a 35 mm press camera held up to the face (dark body, a flash on top), 200 x 160 */
export const fxCamera = (p: Pen, skin: string) => {
  p.ol = 5;
  p.poly(rect(30, 54, 170, 130), "#2a2a30", 5);
  p.poly(rect(60, 20, 120, 54), "#3a3a42", 4); p.poly(rect(66, 26, 114, 44), "#e8eef4", 3);
  p.ell(100, 92, 30, 30, "#1a1a1e", 5); p.ell(100, 92, 16, 16, "#4a6a8a", 3);
  grip(p, 30, 112, 20, skin); grip(p, 170, 112, 20, skin);
};
/** a reporter's microphone held out, 120 x 200 */
export const fxMic = (p: Pen, skin: string) => {
  p.ol = 5;
  p.poly([[50, 70], [70, 70], [66, 190], [54, 190]], "#2a2a30", 4);
  p.ell(60, 52, 26, 30, "#4a4a52", 5);
  for (let k = 0; k < 3; k++) p.stroke([[38, 40 + k * 12], [82, 40 + k * 12]], 2, "#6a6a72");
  p.poly(rect(42, 78, 78, 104), "#c83a2a", 4);
  grip(p, 60, 150, 20, skin);
};
/** the moving star's faint trail (fades out behind it, to the right), 256 x 16 */
export const fxTrail = (p: Pen) => { const g = p.g, gr = g.createLinearGradient(0, 0, 256, 0); gr.addColorStop(0, "rgba(255,255,240,0.9)"); gr.addColorStop(1, "rgba(255,255,240,0)");
  const gv = g.createLinearGradient(0, 0, 0, 16); void gv; g.fillStyle = gr; g.beginPath(); g.moveTo(0, 6); g.lineTo(256, 7.5); g.lineTo(256, 8.5); g.lineTo(0, 10); g.closePath(); g.fill(); };
