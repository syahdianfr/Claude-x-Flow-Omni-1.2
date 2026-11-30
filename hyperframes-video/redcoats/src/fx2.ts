// Flat 2D cards for the Nusantara short, drawn with the same Pen (plum ink, flat fills, soft crescent shade):
// the sacred white cow of Kudus with its flower garland, a water buffalo, wayang kulit shadows on the screen
// (the gunungan and two figures), Chinese cash coins with a square hole (Malacca's small change), monsoon wind
// streaks, a warm lamp glow and the soft light dots of the map.
import { Pen, INK } from "./toon";

type P2 = [number, number];
const ell = (cx: number, cy: number, rx: number, ry: number, a0 = 0, a1 = 360, n = 40): P2[] =>
  Array.from({ length: n + 1 }, (_, i) => { const a = ((a0 + ((a1 - a0) * i) / n) * Math.PI) / 180; return [cx + rx * Math.cos(a), cy + ry * Math.sin(a)]; });

export type Moo = "calm" | "relief" | "worried" | "chew";
/** side view, facing screen right, canvas 700 x 500, hooves at y = 480, in the same bean-shaped cartoon language as
 *  the people: round body, short tapered legs, big head with a soft muzzle. kind: sapi (white Ongole zebu, the cattle
 *  of Kudus) / kerbau (water buffalo with swept-back horns). */
export const fxCattle = (p: Pen, kind: "sapi" | "kerbau", mood: Moo = "calm", garland = false, chew = 0) => {
  const sapi = kind === "sapi", body = sapi ? "#f3eee4" : "#636871", dark = sapi ? "#d9d0c2" : "#4a4e56", hoof = "#3a2e2a";
  const muzzle = sapi ? "#efc3b4" : "#4a4d55", L = -2.3;
  p.ol = 8;
  const leg = (x: number, y0: number, near: boolean) => {
    const c = near ? body : dark;
    p.poly([[x - 17, y0], [x + 17, y0], [x + 13, 462], [x - 13, 462]], c, 7);
    p.poly([[x - 14, 458], [x + 14, 458], [x + 15, 480], [x - 15, 480]], hoof, 6);
  };
  leg(262, 330, false); leg(492, 330, false);
  // tail with a tuft
  p.stroke([[132, 262], [112, 320], [112, 392]], 15); p.stroke([[132, 262], [112, 320], [112, 392]], 6, body);
  p.poly(ell(112, 404, 11, 19), sapi ? "#cfc4b4" : "#33363c", 5);
  if (sapi) { const hump = ell(470, 214, 48, 38); p.gradFill(hump, body, dark, L); p.poly(hump, null, 8); }
  const bod = ell(330, 285, 212, 98);
  p.gradFill(bod, body, dark, L, 0.4); p.poly(bod, null, 9);
  if (!sapi) for (let i = 0; i < 5; i++) p.arc(250 + i * 40, 250, 18, 10, 200, 340, 3, "#565a62"); // hide folds
  leg(212, 340, true); leg(522, 340, true);
  // neck, dewlap, head
  const neck = ell(532, 252, 62, 66); p.gradFill(neck, body, dark, L); p.poly(neck, null, 8);
  if (sapi) { const dw = [[515, 300], [568, 296], [556, 356], [532, 348]] as P2[]; p.poly(dw, body, 7); }
  if (!sapi) p.poly([[540, 296], [574, 316], [548, 322]], "#e9e4da", 4); // pale throat chevron
  const head = ell(604, 246, 58, 52); p.gradFill(head, body, dark, L); p.poly(head, null, 9);
  const mz = ell(642, 282, 40, 30); p.poly(mz, muzzle, 7);
  p.dot(650, 276, 4.5); p.dot(664, 280, 4.5);
  // ears and horns
  p.poly(ell(556, 228, 30, 13), dark, 7);
  if (sapi) { p.poly([[586, 202], [580, 170], [594, 166], [600, 200]], "#efe2c4", 6); p.poly([[612, 198], [616, 168], [630, 170], [622, 200]], "#efe2c4", 6); }
  else { p.poly([[580, 206], [540, 166], [480, 160], [500, 176], [540, 186], [566, 214]], "#ddd4c4", 7); p.poly([[622, 202], [662, 160], [706, 156], [686, 172], [654, 182], [636, 210]], "#ddd4c4", 7); }
  // face
  const ex = 618, ey = 236;
  if (mood === "relief") { p.arc(ex, ey + 4, 10, 7, 200, 340, 5); p.arc(642, 300, 14, 7, 20, 160, 4.5); }
  else if (mood === "worried") { p.ell(ex, ey, 6, 8, INK, 0); p.ell(ex + 30, ey - 34, 6, 9, "#9fd4ff", 3); p.arc(642, 304, 11, 5, 200, 340, 4); }
  else { p.ell(ex, ey, 5.5, 7.5, INK, 0); p.stroke([[ex - 10, ey - 15], [ex + 9, ey - 17]], 4); }
  if (mood === "chew") { const k = Math.sin(chew * Math.PI * 2); p.stroke([[628, 302 + 2 * k], [652, 304 - 2 * k]], 4); }
  else if (mood === "calm") p.arc(642, 300, 10, 4, 30, 150, 3.5);
  if (garland) { // jasmine (white) and marigold (orange) garland round the neck
    for (let i = 0; i < 11; i++) {
      const t = i / 10, x = 506 + 62 * t, y = 222 + 82 * Math.sin(Math.PI * t) + 12 * t;
      p.poly(ell(x, y, 12, 12), i % 2 ? "#f6f1e4" : "#f29a2e", 4);
      p.dot(x, y, 3.2, i % 2 ? "#e9d38a" : "#c0561a");
    }
  }
};

/** wayang kulit shadows as seen on the screen from the audience side (soft, warm-black); canvas 1200 x 600.
 *  t = animation phase 0..1 (figures sway on their rods). */
export const fxWayang = (p: Pen, t: number, scene: 0 | 1) => {
  const g = p.g;
  g.save(); g.filter = "blur(5px)";
  const ink = "rgba(28,16,10,0.88)";
  const fig = (x: number, y: number, s: number, dir: 1 | -1, arm: number) => {
    g.fillStyle = ink; g.beginPath();
    const P = (px: number, py: number): P2 => [x + px * s * dir, y + py * s];
    const pts: P2[] = [P(-20, 0), P(25, 0), P(30, -90), P(22, -170), P(36, -200), P(30, -235), P(52, -238), P(18, -262), P(0, -300), P(-18, -270), P(-26, -220), P(-22, -170), P(-30, -90)];
    pts.forEach(([a, b], i) => (i ? g.lineTo(a, b) : g.moveTo(a, b))); g.closePath(); g.fill();
    // long thin arms on their rods
    g.strokeStyle = ink; g.lineWidth = 9 * s; g.lineCap = "round";
    const sh = P(20, -175), el = P(70 + 10 * arm, -120 - 30 * arm), hd = P(110 + 25 * arm, -170 - 50 * arm);
    g.beginPath(); g.moveTo(...sh); g.lineTo(...el); g.lineTo(...hd); g.stroke();
    g.lineWidth = 4 * s; g.beginPath(); g.moveTo(...hd); g.lineTo(hd[0], y + 140 * s); g.stroke();
    g.lineWidth = 8 * s; g.beginPath(); g.moveTo(...P(-5, 0)); g.lineTo(P(-5, 0)[0], y + 160 * s); g.stroke(); // main rod
  };
  if (scene === 0) {
    // the gunungan (kayon): the tree-of-life leaf that opens and closes every wayang
    const sway = 0.05 * Math.sin(t * Math.PI * 2);
    g.translate(600, 560); g.rotate(sway);
    g.fillStyle = ink; g.beginPath(); g.moveTo(-118, -20); g.bezierCurveTo(-150, -200, -40, -380, 0, -540); g.bezierCurveTo(40, -380, 150, -200, 118, -20); g.closePath(); g.fill();
    g.fillRect(-60, -24, 120, 24); g.fillRect(-20, 0, 40, 40); // base and handle
    g.globalCompositeOperation = "destination-out"; // pierced detail lets the lamp through: the tree of life, its branches, the gate
    g.fillStyle = "rgba(0,0,0,0.8)";
    g.fillRect(-7, -420, 14, 300); // trunk
    for (let i = 0; i < 7; i++) {
      const y = -400 + i * 44, w = 34 + i * 9;
      for (const sd of [-1, 1]) { g.beginPath(); g.ellipse(sd * w * 0.55, y, w * 0.45, 8, sd * -0.5, 0, Math.PI * 2); g.fill(); }
    }
    g.beginPath(); g.moveTo(-34, -40); g.lineTo(-34, -96); g.lineTo(0, -122); g.lineTo(34, -96); g.lineTo(34, -40); g.closePath(); g.fill(); // gate
    g.globalCompositeOperation = "source-over";
    g.fillStyle = ink; g.fillRect(-12, -88, 24, 48);
  } else {
    const k = Math.sin(t * Math.PI * 2);
    fig(330, 470, 1.0, 1, 0.5 + 0.5 * k);
    fig(880, 470, 0.95, -1, 0.5 - 0.5 * k);
  }
  g.restore();
};

/** Chinese cash coin (round, square hole) spinning: s = 1 face-on .. 0 edge-on; canvas 200 x 200 */
export const fxCoin = (p: Pen, s: number, round = false) => {
  const w = Math.max(0.12, Math.abs(s)) * 80;
  p.ol = 5;
  p.poly(ell(100, 100, w, 80), "#d4a640", 5);
  p.poly(ell(100, 100, w * 0.8, 64), null, 2.5);
  if (round) { if (Math.abs(s) > 0.3) p.poly(ell(100, 100, w * 0.42, 34), "#e8c45a", 2); return; } // European ducat
  if (Math.abs(s) > 0.3) p.poly([[100 - w * 0.22, 82], [100 + w * 0.22, 82], [100 + w * 0.22, 118], [100 - w * 0.22, 118]], "#7a5a2a", 3);
};
/** monsoon wind streaks (curved white strokes), u = phase; canvas 800 x 300 */
export const fxWind = (p: Pen, u: number) => {
  for (let k = 0; k < 3; k++) {
    const y = 70 + k * 80, x0 = 40 + ((u + k * 0.3) % 1) * 300, len = 360;
    const pts: P2[] = [];
    for (let i = 0; i <= 16; i++) { const t = i / 16; pts.push([x0 + t * len, y + 18 * Math.sin(t * Math.PI * 1.6 + k)]); }
    p.stroke(pts, 13, INK); p.stroke(pts, 7, "#ffffff");
    const [ex, ey] = pts[pts.length - 1];
    p.stroke([[ex, ey], [ex + 22, ey - 18], [ex + 6, ey - 34]], 12, INK); p.stroke([[ex, ey], [ex + 22, ey - 18], [ex + 6, ey - 34]], 6, "#ffffff");
  }
};
/** soft radial glow (lamp light pool, map light), canvas 256 */
export const fxGlow = (p: Pen, c: string) => {
  const g = p.g, gr = g.createRadialGradient(128, 128, 0, 128, 128, 128);
  gr.addColorStop(0, c); gr.addColorStop(0.35, c + "aa"); gr.addColorStop(1, c + "00");
  g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
};
/** a crisp warm map lamp: bright core, thin ink ring, small soft halo (canvas 256) */
export const fxLamp = (p: Pen, big: boolean) => {
  const g = p.g, gr = g.createRadialGradient(128, 128, 0, 128, 128, 128);
  gr.addColorStop(0, "rgba(255,214,110,0.55)"); gr.addColorStop(1, "rgba(255,214,110,0)");
  g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
  p.ol = 0; p.ell(128, 128, big ? 52 : 44, big ? 52 : 44, "#2a1a14", 0); p.ell(128, 128, big ? 40 : 33, big ? 40 : 33, big ? "#ffd56a" : "#ffe7a0", 0);
  p.ell(118, 118, 12, 12, "#fff8e0", 0);
};
/** small flame for torches and the blencong lamp, canvas 200 x 300, ph = flicker phase */
export const fxTorch = (p: Pen, ph: number) => {
  const k = Math.sin(ph * Math.PI * 2), w = 46 + 6 * k;
  p.ol = 6;
  p.poly([[100 - w, 250], [100 - w * 0.6, 150], [100 + 8 * k, 30], [100 + w * 0.6, 150], [100 + w, 250], [100, 290]], "#ffb43c", 6);
  p.poly([[100 - w * 0.5, 255], [100 - w * 0.3, 190], [100 - 4 * k, 110], [100 + w * 0.3, 190], [100 + w * 0.5, 255], [100, 280]], "#fff1a8", 0);
};
/** a dried clove (the "nail"): dark-brown stem with a round four-pointed head, canvas 300 x 600 */
export const fxClove = (p: Pen) => {
  p.ol = 8;
  p.poly([[132, 560], [168, 560], [178, 230], [122, 230]], "#6b3a24", 8);
  for (const [dx, dy] of [[-46, -6], [46, -6], [0, -40], [0, 22]] as const) p.poly([[150 + dx * 0.4, 200 + dy * 0.4], [150 + dx, 200 + dy], [150 + dx * 0.6, 236 + dy * 0.2]], "#7a4430", 6);
  p.ell(150, 170, 40, 40, "#8a5038", 7);
  p.stroke([[146, 300], [140, 520]], 5, "#8a5038");
};
/** a white flag of surrender on a short pole, canvas 300 x 300, k = wave phase */
export const fxFlag = (p: Pen, k: number) => {
  p.ol = 6;
  p.band([[60, 290], [60, 20]], "#6a4a30", 8, 3, "round");
  const w = k ? 8 : -8;
  p.poly([[64, 30], [170, 30 + w], [270, 40], [266, 140], [170, 130 - w], [64, 130]], "#f8f6ef", 6);
};
/** a clove branch: glossy leaves and clusters of pink-red flower buds on short stalks, canvas 700 x 700 */
export const fxCloveBranch = (p: Pen) => {
  p.ol = 7;
  p.stroke([[80, 650], [260, 430], [430, 300], [600, 160]], 22); p.stroke([[80, 650], [260, 430], [430, 300], [600, 160]], 13, "#7d6a58");
  const leaf = (x: number, y: number, a: number, L: number) => {
    const c = Math.cos(a), s = Math.sin(a), n = -s, m = c;
    p.poly([[x, y], [x + c * L * 0.5 + n * L * 0.2, y + s * L * 0.5 + m * L * 0.2], [x + c * L, y + s * L], [x + c * L * 0.5 - n * L * 0.2, y + s * L * 0.5 - m * L * 0.2]], "#3f8a45", 6);
    p.stroke([[x, y], [x + c * L * 0.95, y + s * L * 0.95]], 3, "#2a6a33");
  };
  for (const [x, y, a] of [[200, 500, -2.4], [260, 430, 0.4], [330, 380, -2.0], [430, 300, 0.7], [500, 250, -1.9], [560, 200, 0.2]] as const) leaf(x, y, a, 170);
  for (const [cx, cy] of [[300, 330], [470, 190], [620, 120]] as const) {
    // a dense upright cluster of club-shaped buds: green stalks, red bodies flaring under four sepals, a dark-red ball
    // of unopened petals on top (no pale round "heads": a loose row of those read as tiny people)
    for (let i = 0; i < 14; i++) {
      const a = -Math.PI / 2 + (i - 6.5) * 0.17, L = 46 + (i % 4) * 10, bx = cx + Math.cos(a) * L, by = cy + Math.sin(a) * L;
      p.stroke([[cx, cy + 30], [bx, by + 26]], 5, "#8aa04a");
      p.poly([[bx - 4, by + 28], [bx + 4, by + 28], [bx + 9, by - 2], [bx - 9, by - 2]], i % 3 ? "#c9503f" : "#b8462f", 3);
      p.poly([[bx - 9, by - 1], [bx - 14, by - 13], [bx - 3, by - 5]], "#d86a4a", 2.4); p.poly([[bx + 9, by - 1], [bx + 14, by - 13], [bx + 3, by - 5]], "#d86a4a", 2.4);
      p.ell(bx, by - 9, 7.5, 7.5, "#97302c", 3);
    }
  }
};
