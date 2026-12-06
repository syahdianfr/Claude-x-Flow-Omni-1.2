// Effect cards for "The Decade America Logged On" (Canvas2D through the Pen, our own drawings): a stack of floppy
// disks, a beige monitor carried in both arms, a PC tower, silver trial discs (one, an armful, one in a mailbox), a
// small parcel, a stack of taped book parcels, a laser pointer, a banknote, a soap bubble and its pop, a smartphone
// held up, an office box with a plant, a phone receiver at the ear, a mail satchel, the big board's rising line.
// No logos and no lettering anywhere.
import { Pen } from "./toon";
type P2 = [number, number];
const rect = (x0: number, y0: number, x1: number, y1: number): P2[] => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
const hh = (i: number, s = 0) => { const v = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v); };
const grip = (p: Pen, x: number, y: number, r: number, skin: string) => {
  p.ell(x, y, r, r * 0.78, skin, 4);
  p.ell(x - r * 0.75, y - r * 0.55, r * 0.34, r * 0.5, skin, 3.5, 0, 360, -30);
};

/** a stack of 3.5-inch floppy disks held in one hand, 160 x 180 */
export const fxFloppies = (p: Pen, skin: string) => {
  p.ol = 5;
  const C = ["#26262c", "#2e4a8a", "#26262c", "#8a2a2a"];
  for (let k = 0; k < 4; k++) { // square 3.5-inch disks, fanned: a dark body, a silver shutter at the top, a blank label
    const x = 18 + k * 18, y = 30 + k * 22;
    p.rot = [(k - 1.5) * 0.12, x + 52, y + 52];
    p.poly([[x, y], [x + 96, y], [x + 104, y + 8], [x + 104, y + 104], [x, y + 104]], C[k], 4.5);
    p.poly(rect(x + 26, y, x + 74, y + 34), "#c8ccd4", 3.5); p.poly(rect(x + 56, y + 6, x + 66, y + 28), "#4a4e56", 2);
    p.poly(rect(x + 14, y + 52, x + 90, y + 100), "#eceae2", 3);
    p.rot = null;
  }
  grip(p, 52, 150, 22, skin);
};
/** a beige CRT monitor carried in both arms, 300 x 280 */
export const fxCRT = (p: Pen, skin: string) => {
  p.ol = 6;
  p.poly([[40, 40], [260, 40], [250, 230], [50, 230]], "#ddd5c0", 6);
  p.poly([[70, 64], [230, 64], [224, 186], [76, 186]], "#3a4a5a", 5);
  p.poly([[86, 76], [150, 76], [96, 130]], "rgba(255,255,255,0.25)", 0);
  p.poly(rect(110, 230, 190, 256), "#c8c0aa", 5);
  p.ell(214, 208, 7, 7, "#5ad86a", 2.5);
  grip(p, 46, 200, 26, skin); grip(p, 254, 200, 26, skin);
};
/** a beige PC tower carried against the chest, 200 x 300 */
export const fxTower = (p: Pen, skin: string) => {
  p.ol = 6;
  p.poly(rect(40, 30, 160, 270), "#ddd5c0", 6);
  p.poly(rect(56, 50, 144, 76), "#c8c0aa", 3.5); p.poly(rect(56, 88, 144, 112), "#c8c0aa", 3.5);
  p.poly(rect(70, 130, 130, 136), "#2a2a30", 2.5);
  p.ell(100, 230, 10, 10, "#c8c0aa", 3); p.ell(130, 200, 5, 5, "#5ad86a", 2);
  grip(p, 44, 180, 24, skin); grip(p, 156, 150, 24, skin);
};
/** one silver trial disc (a CD): rainbow sheen, a clear hub, no print, 200 x 200 */
export const fxDisc = (p: Pen) => {
  p.ol = 5;
  const g = p.g, gr = g.createLinearGradient(20, 20, 180, 180);
  gr.addColorStop(0, "#e8ecf2"); gr.addColorStop(0.3, "#c8d8f0"); gr.addColorStop(0.5, "#f2e0f0"); gr.addColorStop(0.7, "#d0f0e0"); gr.addColorStop(1, "#b8c0cc");
  p.ell(100, 100, 82, 82, null, 0); g.fillStyle = gr; g.fill(); p.ell(100, 100, 82, 82, null, 5);
  p.ell(100, 100, 26, 26, "#dfe4ea", 3); p.ell(100, 100, 10, 10, "#8a96a4", 3);
  p.arc(100, 100, 60, 60, 200, 250, 6, "rgba(255,255,255,0.8)");
};
/** an armful of trial discs in their sleeves, fanned, 300 x 220 */
export const fxDiscStack = (p: Pen, skin: string) => {
  p.ol = 5;
  const g = p.g;
  for (let k = 0; k < 6; k++) { // round silver discs fanned out, each with its rainbow sheen and the centre hole
    const x = 70 + k * 30, y = 104 - (k % 2) * 16;
    const gr = g.createLinearGradient(x - 50, y - 50, x + 50, y + 50);
    gr.addColorStop(0, "#e8ecf2"); gr.addColorStop(0.35, "#c8d8f0"); gr.addColorStop(0.5, "#f2e0f0"); gr.addColorStop(0.7, "#d0f0e0"); gr.addColorStop(1, "#b8c0cc");
    p.ell(x, y, 58, 58, null, 0); g.fillStyle = gr; g.fill(); p.ell(x, y, 58, 58, null, 4.5);
    p.ell(x, y, 17, 17, "#dfe4ea", 3); p.ell(x, y, 7, 7, "#6a7684", 2.5);
    p.arc(x, y, 42, 42, 200, 250, 5, "rgba(255,255,255,0.85)");
  }
  grip(p, 46, 150, 22, skin); grip(p, 262, 150, 22, skin);
};
/** a small brown parcel held in one hand, 180 x 160 */
export const fxParcel = (p: Pen, skin: string) => {
  p.ol = 5;
  p.poly([[30, 50], [150, 44], [156, 130], [26, 136]], "#c89a62", 5);
  p.stroke([[30, 92], [154, 86]], 8, "#e8d8a8"); p.stroke([[90, 47], [92, 133]], 8, "#e8d8a8");
  p.poly(rect(104, 96, 140, 120), "#f2eee4", 3);
  grip(p, 40, 116, 22, skin);
};
/** a stack of taped book parcels carried in both arms, 280 x 300 */
export const fxBooks = (p: Pen, skin: string) => {
  p.ol = 5;
  for (let k = 0; k < 3; k++) { const y = 250 - k * 74, x = 48 + (hh(k, 2) - 0.5) * 24, w = 184 - k * 14; p.poly(rect(x, y - 70, x + w, y), k % 2 ? "#c89a62" : "#b8885a", 5); p.stroke([[x + 4, y - 35], [x + w - 4, y - 35]], 9, "#e8d8a8"); p.poly(rect(x + w - 50, y - 60, x + w - 12, y - 42), "#f2eee4", 3); }
  grip(p, 54, 210, 26, skin); grip(p, 226, 210, 26, skin);
};
/** a laser pointer (a little silver tube) held between finger and thumb, 160 x 100 */
export const fxPointer = (p: Pen, skin: string) => {
  p.ol = 4;
  p.poly(rect(14, 40, 146, 60), "#2a2a30", 4); p.poly(rect(130, 37, 150, 63), "#9aa0a8", 3); p.ell(150, 50, 7, 7, "#e0302a", 2.5);
  p.poly(rect(56, 44, 70, 56), "#c8302a", 2);
  grip(p, 48, 62, 18, skin);
};
/** a banknote, green and pale, a plain oval in the middle (no numbers, no portrait), 200 x 100 */
export const fxBill = (p: Pen, seed: number) => {
  p.ol = 4;
  p.poly(rect(12, 18, 188, 82), seed % 2 ? "#cfe0bc" : "#c2d8b0", 4);
  p.poly(rect(22, 26, 178, 74), null, 2.5);
  p.ell(100, 50, 22, 18, "#9ab88a", 2.5);
  p.ell(46, 50, 8, 8, "#9ab88a", 0); p.ell(154, 50, 8, 8, "#9ab88a", 0);
};
/** a soap bubble: a clear disc with a rainbow rim and two highlights, 256 x 256 */
export const fxBubble = (p: Pen) => {
  const g = p.g, gr = g.createRadialGradient(128, 128, 70, 128, 128, 120);
  gr.addColorStop(0, "rgba(220,240,255,0.06)"); gr.addColorStop(0.6, "rgba(200,230,255,0.18)"); gr.addColorStop(0.82, "rgba(255,200,240,0.55)"); gr.addColorStop(0.92, "rgba(180,255,220,0.7)"); gr.addColorStop(1, "rgba(150,190,255,0.85)");
  g.beginPath(); g.arc(128, 128, 120, 0, Math.PI * 2); g.fillStyle = gr; g.fill();
  g.lineWidth = 4; g.strokeStyle = "rgba(60,70,110,0.55)"; g.stroke();
  g.fillStyle = "rgba(255,255,255,0.9)"; g.beginPath(); g.ellipse(84, 78, 26, 12, -0.7, 0, Math.PI * 2); g.fill();
  g.beginPath(); g.arc(170, 182, 7, 0, Math.PI * 2); g.fill();
};
/** the pop: a ring of droplets and dashes flying out (u = 0..1 grows the ring), 256 x 256 */
export const fxPop = (p: Pen, u: number) => {
  const g = p.g, r = 40 + 80 * u, a = 1 - u;
  for (let k = 0; k < 18; k++) {
    const th = (k / 18) * Math.PI * 2 + hh(k, 3) * 0.2, rr = r * (0.85 + 0.3 * hh(k, 4));
    g.strokeStyle = `rgba(190,225,255,${0.9 * a})`; g.lineWidth = 6; g.lineCap = "round";
    g.beginPath(); g.moveTo(128 + Math.cos(th) * rr * 0.75, 128 + Math.sin(th) * rr * 0.75); g.lineTo(128 + Math.cos(th) * rr, 128 + Math.sin(th) * rr); g.stroke();
    g.fillStyle = `rgba(230,245,255,${a})`; g.beginPath(); g.arc(128 + Math.cos(th + 0.17) * rr * 1.05, 128 + Math.sin(th + 0.17) * rr * 1.05, 5, 0, Math.PI * 2); g.fill();
  }
};
/** a smartphone held up in one hand, the screen lit (blank colour tiles, no text), 120 x 200 */
export const fxPhone = (p: Pen, skin: string) => {
  p.ol = 5;
  p.poly(rect(28, 20, 92, 150), "#1e1e24", 5);
  p.poly(rect(34, 30, 86, 140), "#7ab4e8", 0);
  for (let r = 0; r < 4; r++) for (let k = 0; k < 2; k++) p.poly(rect(38 + k * 24, 36 + r * 26, 58 + k * 24, 56 + r * 26), ["#f2f6fa", "#f2c43a", "#e8705a", "#5ac87a"][(r + k) % 4], 0);
  grip(p, 44, 138, 22, skin);
};
/** a 1990s mobile phone (a brick with an aerial) at the ear, 100 x 200 */
export const fxBrick = (p: Pen, skin: string) => {
  p.ol = 5;
  p.poly(rect(30, 50, 70, 180), "#2a2a30", 5); p.poly(rect(66, 14, 72, 52), "#2a2a30", 3);
  p.poly(rect(36, 60, 64, 82), "#7a9a6a", 3);
  for (let r = 0; r < 4; r++) for (let k = 0; k < 3; k++) p.poly(rect(36 + k * 10, 94 + r * 14, 42 + k * 10, 102 + r * 14), "#8a8a92", 0);
  grip(p, 44, 150, 22, skin);
};
/** an office box carried in both arms: files sticking up and a little potted plant, 280 x 260 */
export const fxBox = (p: Pen, skin: string) => {
  p.ol = 5;
  p.poly(rect(150, 40, 172, 120), "#f2eee4", 4); p.poly(rect(176, 56, 196, 120), "#e8d8a0", 4);
  p.poly([[70, 92], [110, 92], [104, 124], [76, 124]], "#c8603a", 4);
  for (let k = 0; k < 5; k++) { const a = -1.2 + k * 0.6; p.ell(90 + Math.cos(a - 1.57) * 22, 70 + Math.sin(a - 1.57) * 22, 9, 18, k % 2 ? "#4a9a45" : "#3f8a3e", 3, 0, 360, a * 57); }
  p.poly(rect(40, 116, 240, 230), "#c8a070", 5);
  p.poly(rect(110, 140, 170, 158), "#9a7a50", 3);
  grip(p, 44, 210, 26, skin); grip(p, 236, 210, 26, skin);
};
/** a beige phone receiver held to the ear, the cord coiling down, 140 x 240 */
export const fxReceiver = (p: Pen, skin: string) => {
  p.ol = 5;
  p.poly([[50, 30], [80, 24], [92, 70], [84, 150], [96, 196], [66, 204], [54, 156], [62, 72]], "#e2d8c2", 5);
  grip(p, 76, 120, 22, skin);
};
/** a coiled phone cord hanging between two points (card coordinates 0..W x 0..H, ends at (ax, 8) and (bx, by)) */
export const fxCord = (p: Pen, W: number, H: number, ax: number, ay: number, bx: number, by: number) => {
  const g = p.g, low = H - 10, sag = Math.max(0, low - Math.max(ay, by)), n = Math.max(10, Math.round(Math.hypot(bx - ax, sag * 2) / 12));
  const pt = (u: number): P2 => [ax + (bx - ax) * u, ay + (by - ay) * u + sag * 4 * u * (1 - u)];
  g.lineJoin = "round"; g.lineCap = "round";
  for (const [w, c] of [[9, "#241726"], [5, "#e2d8c2"]] as [number, string][]) {
    g.beginPath();
    for (let i = 0; i <= n * 8; i++) { const u = i / (n * 8), [x, y] = pt(u), a = u * n * Math.PI * 2, r = 5 * Math.min(1, u * 8, (1 - u) * 8); const px = x + Math.cos(a) * r, py = y + Math.sin(a) * r * 0.8; if (i) g.lineTo(px, py); else g.moveTo(px, py); }
    g.strokeStyle = c; g.lineWidth = w; g.stroke();
  }
  void W;
};
/** a snowflake (a soft white dot) */
export const fxFlake = (p: Pen) => { const g = p.g, gr = g.createRadialGradient(16, 16, 0, 16, 16, 15); gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(0.5, "rgba(255,255,255,0.9)"); gr.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = gr; g.fillRect(0, 0, 32, 32); };
/** a mail carrier's leather satchel on its strap (worn at the hip), 220 x 200 */
export const fxSatchel = (p: Pen) => {
  p.ol = 5;
  p.poly([[30, 80], [190, 76], [184, 186], [36, 190]], "#6a4a2e", 5);
  p.poly([[30, 80], [190, 76], [186, 120], [34, 124]], "#7a5636", 4);
  for (let k = 0; k < 5; k++) p.poly(rect(48 + k * 26, 50, 68 + k * 26, 82), k % 2 ? "#f2eee4" : "#dfe6ee", 3);
  p.poly(rect(98, 110, 122, 128), "#c8a04a", 3);
};
/** the big board's line: a green line climbing left to right up to progress u, a glowing head, 512 x 256 */
export const fxChart = (p: Pen, u: number) => {
  const g = p.g, N = 40, n = Math.max(2, Math.round(N * u));
  const y = (i: number) => { const x = i / N; return 226 - 190 * (0.08 + 0.9 * x ** 2.2) + 10 * Math.sin(i * 1.7) * (1 - x); };
  g.lineJoin = "round"; g.lineCap = "round";
  g.beginPath(); for (let i = 0; i < n; i++) { const x = 20 + (i / N) * 472; if (i) g.lineTo(x, y(i)); else g.moveTo(x, y(i)); }
  g.strokeStyle = "rgba(90,255,140,0.4)"; g.lineWidth = 44; g.stroke();
  g.strokeStyle = "#8aff9a"; g.lineWidth = 18; g.stroke();
  const hx = 20 + ((n - 1) / N) * 472, hy = y(n - 1);
  g.fillStyle = "#f2fff4"; g.beginPath(); g.arc(hx, hy, 20, 0, Math.PI * 2); g.fill();
};
