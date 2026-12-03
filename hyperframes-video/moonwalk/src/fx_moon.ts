// Effect cards for "How America Walked to the Moon" (Canvas2D through the Pen, our own drawings from period references):
// the Earth seen from the Moon, a huge rising Moon, the 1969 US flag on its crossbar, Apollo boot prints, the portable
// suit ventilator, the Apollo guidance computer with its keyboard, a copper wire spool, a spacesuit and a bra on hangers,
// a slice of the budget pie, an empty helmet, a 1969 TV picture, the lunar module circuit-breaker panel, a gloved hand
// with a felt-tip pen, and the landing dust.
import { Pen, INK } from "./toon";
type P2 = [number, number];
const ellP = (cx: number, cy: number, rx: number, ry: number, n = 48): P2[] => Array.from({ length: n }, (_, i) => [cx + rx * Math.cos((i / n) * Math.PI * 2), cy + ry * Math.sin((i / n) * Math.PI * 2)] as P2);
const rect = (x0: number, y0: number, x1: number, y1: number): P2[] => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
const rr = (x0: number, y0: number, x1: number, y1: number, r: number): P2[] => {
  const out: P2[] = [], c: [number, number, number][] = [[x1 - r, y0 + r, -90], [x1 - r, y1 - r, 0], [x0 + r, y1 - r, 90], [x0 + r, y0 + r, 180]];
  for (const [cx, cy, a0] of c) for (let k = 0; k <= 6; k++) { const a = ((a0 + (k * 90) / 6) * Math.PI) / 180; out.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]); }
  return out;
};
const hh = (i: number, s = 0) => { const v = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v); };
/** a cartoon hand gripping something: palm oval + thumb (glove colour for astronauts) */
const grip = (p: Pen, x: number, y: number, r: number, skin: string) => {
  p.ell(x, y, r, r * 0.78, skin, 4);
  p.ell(x - r * 0.75, y - r * 0.55, r * 0.34, r * 0.5, skin, 3.5, 0, 360, -30);
  for (let k = 0; k < 3; k++) p.stroke([[x - r * 0.35 + k * r * 0.35, y + r * 0.2], [x - r * 0.35 + k * r * 0.35, y + r * 0.62]], 2.5);
};

/** the Earth from the Moon, 512 x 512: blue ocean, green-brown land, white cloud swirls, the night side in shadow */
export const fxEarth = (p: Pen) => {
  const c = 256, R = 236, disc = ellP(c, c, R, R, 96);
  p.g.save(); p.path(disc, true); p.g.clip();
  p.poly(rect(0, 0, 512, 512), "#2f73c6", 0);
  const land: P2[][] = [[[150, 120], [230, 96], [290, 140], [270, 210], [300, 260], [250, 330], [210, 300], [180, 230], [130, 200]],
    [[320, 300], [380, 280], [420, 330], [400, 410], [350, 440], [330, 380]], [[90, 330], [140, 320], [160, 380], [120, 420], [80, 390]]];
  land.forEach((l, i) => p.poly(l, i === 1 ? "#b89a62" : "#5fa04e", 0));
  for (let k = 0; k < 9; k++) { const x = 80 + hh(k, 1) * 360, y = 60 + hh(k, 2) * 400, w = 50 + hh(k, 3) * 90;
    p.g.globalAlpha = 0.9; p.band([[x - w / 2, y], [x, y - 10 - hh(k, 4) * 14], [x + w / 2, y + 4]], "#ffffff", 16, 0, "round"); p.g.globalAlpha = 1; }
  p.ell(c, 40, 170, 40, "#f4f8fc", 0); // polar cloud cap
  p.g.globalAlpha = 0.72; p.poly(ellP(c + 330, c, R + 140, R + 100), "#081226", 0); p.g.globalAlpha = 1; // night side
  p.g.restore();
  p.g.globalAlpha = 0.35; p.ell(c - 70, c - 80, 70, 50, "#ffffff", 0); p.g.globalAlpha = 1;
  p.poly(disc, null, 7);
};

/** a huge Moon disc, 512 x 512: pale with grey seas and a few craters (pale = the daytime Moon) */
export const fxMoonBig = (p: Pen, pale = false) => {
  const c = 256, R = 236, disc = ellP(c, c, R, R, 96);
  p.poly(disc, pale ? "#eef0f4" : "#f6efd8", 0);
  p.g.save(); p.path(disc, true); p.g.clip();
  const sea = pale ? "#d4d8e2" : "#d9cfb2";
  for (const [x, y, rx, ry] of [[190, 170, 80, 60], [300, 150, 60, 50], [260, 260, 90, 54], [170, 300, 50, 70], [330, 330, 46, 40]]) p.poly(ellP(x, y, rx, ry, 32), sea, 0);
  for (let k = 0; k < 10; k++) { const x = 80 + hh(k, 5) * 350, y = 80 + hh(k, 6) * 350, r = 8 + hh(k, 7) * 18; p.ell(x, y, r, r, pale ? "#e2e5ec" : "#ebe1c4", 2.4); }
  p.g.restore();
  p.poly(disc, null, pale ? 4 : 7);
};

/** the 1969 flag (50 stars) on its crossbar, 420 x 270: hoist at the left, the top hemmed over a horizontal rod, the cloth
 *  crinkled (it hung in a vacuum, no wind) */
export const fxUSFlag = (p: Pen) => {
  p.ol = 6;
  const x0 = 24, y0 = 26, x1 = 400, y1 = 246;
  const bot: P2[] = Array.from({ length: 13 }, (_, i) => [x0 + ((x1 - x0) * i) / 12, y1 - 6 * Math.sin(i * 1.9) * (i / 12)] as P2);
  const shape: P2[] = [[x0, y0], [x1, y0], ...bot.slice().reverse()];
  p.g.save(); p.path(shape, true); p.g.clip();
  for (let i = 0; i < 13; i++) p.poly(rect(0, y0 + ((y1 - y0) * i) / 13, 420, y0 + ((y1 - y0) * (i + 1)) / 13), i % 2 ? "#f8f6ef" : "#c8282e", 0);
  const cx1 = x0 + 0.4 * (x1 - x0), cy1 = y0 + (7 / 13) * (y1 - y0);
  p.poly(rect(x0, y0, cx1, cy1), "#23407a", 0);
  for (let r = 0; r < 9; r++) for (let k = 0; k < (r % 2 ? 5 : 6); k++) p.dot(x0 + 12 + k * 24 + (r % 2 ? 12 : 0), y0 + 10 + r * 12.5, 3.4, "#f8f6ef");
  for (let k = 0; k < 4; k++) { p.g.globalAlpha = 0.16; p.band([[x0 + 60 + k * 90, y0], [x0 + 40 + k * 90, y1]], "#000000", 14, 0); p.g.globalAlpha = 1; } // crinkles
  p.g.restore();
  p.poly(shape, null, 6);
  p.band([[x0 - 8, y0 - 2], [x1 + 8, y0 - 2]], "#d9dce0", 8, 3, "round"); // crossbar
};

/** an Apollo boot print seen from above, 128 x 256: a darker sole with the ribbed tread */
export const fxPrint = (p: Pen) => {
  p.g.globalAlpha = 0.85;
  p.poly(rr(26, 14, 102, 242, 34), "#55575e", 0);
  for (let k = 0; k < 11; k++) p.poly(rect(34, 28 + k * 19, 94, 36 + k * 19), "#3a3c42", 0);
  p.g.globalAlpha = 1;
};

/** the portable suit ventilator the crews carried to the van: a silver case, a hose up to the suit, a hand */
export const fxVent = (p: Pen) => {
  p.ol = 5;
  p.band([[150, 40], [170, 10], [196, 6]], "#3a5aa8", 10, 3, "round");
  p.poly(rr(30, 40, 170, 140, 10), "#d4d8de", 5);
  p.poly(rect(40, 56, 160, 68), "#b8bdc6", 2); p.dot(60, 110, 6, "#3a3d47"); p.dot(80, 110, 6, "#c8352c");
  p.band([[70, 40], [76, 22], [124, 22], [130, 40]], "#8d949c", 8, 2.5);
  grip(p, 100, 30, 16, "#f2f2ee");
};

/** the Apollo guidance computer and its display-and-keyboard, carried: 300 x 220 */
export const fxAGC = (p: Pen, skin: string) => {
  p.ol = 5;
  p.poly(rr(20, 70, 280, 200, 8), "#8a9478", 6); // the computer case
  for (let k = 0; k < 7; k++) p.stroke([[40 + k * 36, 84], [40 + k * 36, 186]], 3, "#6a745a");
  p.poly(rr(70, 14, 230, 92, 6), "#5a5e66", 5); // the DSKY on top
  p.poly(rect(84, 22, 150, 52), "#1d2a22", 3); for (let r = 0; r < 3; r++) p.stroke([[90, 28 + r * 9], [142, 28 + r * 9]], 4, "#7af07a");
  for (let r = 0; r < 3; r++) for (let k = 0; k < 4; k++) p.poly(rect(160 + k * 16, 24 + r * 20, 172 + k * 16, 38 + r * 20), "#e9e6dc", 1.5);
  grip(p, 40, 150, 22, skin); grip(p, 260, 150, 22, skin);
};

/** a copper wire spool with a long needle: 160 x 200 */
export const fxSpool = (p: Pen, skin: string) => {
  p.ol = 5;
  p.poly(rect(40, 60, 120, 150), "#c8783a", 5);
  for (let k = 0; k < 6; k++) p.stroke([[42, 70 + k * 14], [118, 74 + k * 14]], 3, "#e09a5a");
  p.ell(80, 58, 52, 14, "#a8855a", 5); p.ell(80, 152, 52, 14, "#a8855a", 5);
  p.band([[120, 100], [150, 12]], "#d9dce0", 4, 1.5, "round");
  grip(p, 80, 170, 20, skin);
};

/** an empty white spacesuit on a hanger (held by its hook), 220 x 440 */
export const fxSuitHang = (p: Pen, skin = "") => {
  p.ol = 6;
  p.stroke([[110, 8], [110, 30]], 5); p.arc(110, 14, 10, 10, 180, 360, 5);
  p.poly([[40, 40], [180, 40], [200, 70], [196, 220], [170, 220], [160, 120], [150, 300], [150, 430], [118, 430], [110, 300], [102, 430], [70, 430], [70, 300], [60, 120], [50, 220], [24, 220], [20, 70]], "#f2f2ee", 6);
  p.poly(rect(88, 90, 132, 120), "#d9dce0", 3); p.dot(78, 150, 6, "#3a5aa8"); p.dot(142, 150, 6, "#c8352c");
  p.ell(110, 40, 40, 10, "#c9ccd2", 4);
  for (const y of [210, 330]) p.stroke([[74, y], [146, y]], 3, "#c9ccd2");
  if (skin) grip(p, 110, 22, 16, skin);
};

/** a bra on a hanger (Playtex made both), 200 x 170 */
export const fxBra = (p: Pen, c = "#f2b8c6") => {
  p.ol = 5;
  p.stroke([[100, 6], [100, 24]], 4); p.arc(100, 12, 9, 9, 180, 360, 4);
  p.stroke([[30, 40], [170, 40]], 6, "#8a6a4a");
  p.stroke([[60, 40], [70, 90]], 4, c); p.stroke([[140, 40], [130, 90]], 4, c);
  p.ell(70, 112, 34, 30, c, 5, 0, 360, -10); p.ell(130, 112, 34, 30, c, 5, 0, 360, 10);
  p.band([[30, 120], [170, 120]], c, 8, 2);
};

/** a slice of pie, 220 x 160 (its tip forward), the hand under it */
export const fxPieSlice = (p: Pen, skin: string) => {
  p.ol = 5;
  p.poly([[20, 70], [200, 40], [200, 110], [20, 120]], "#e7b46a", 5); // crust side
  p.poly([[20, 70], [200, 40], [190, 26], [30, 58]], "#c43a4a", 4); // cherry top
  for (let k = 0; k < 5; k++) p.dot(60 + k * 30, 54 - k * 5, 6, "#a02232");
  p.band([[196, 30], [204, 116]], "#d79a4a", 14, 4, "round");
  grip(p, 110, 128, 22, skin);
};

/** an empty white helmet resting, 200 x 180 */
export const fxHelmetRest = (p: Pen) => {
  p.ol = 6;
  p.poly(ellP(100, 92, 78, 74), "#f4f4f0", 6);
  p.poly([[40, 70], [160, 70], [150, 120], [50, 120]], "#3a4048", 4);
  p.arc(70, 84, 14, 8, 200, 330, 4, "#9fb6c8");
  p.ell(100, 168, 74, 12, "#c9ccd2", 5);
};

/** a 1969 TV picture: grey, scanlines, the ghostly astronaut on the ladder, 320 x 240 */
export const fxTVScreen = (p: Pen, k: number) => {
  p.poly(rr(0, 0, 320, 240, 30), "#b9bcc0", 0);
  p.poly(rect(0, 150, 320, 240), "#8a8c90", 0);
  p.poly([[60, 30], [150, 30], [170, 150], [40, 150]], "#3a3c40", 0); // the LM
  for (let r = 0; r < 7; r++) p.stroke([[150, 50 + r * 14], [180, 50 + r * 14]], 3, "#d9dbde");
  const y = 70 + 40 * k;
  p.ell(185, y, 14, 14, "#f2f2f2", 0); p.poly([[172, y + 12], [198, y + 12], [204, y + 56], [166, y + 56]], "#f2f2f2", 0);
  p.g.globalAlpha = 0.18; for (let r = 0; r < 240; r += 6) p.poly(rect(0, r, 320, r + 2), "#000000", 0); p.g.globalAlpha = 1;
};

/** the lunar module circuit-breaker panel, 1024 x 640: grey panel, rows of black breaker knobs with white bands, the
 *  broken one missing (k = 0..1: the pen tip goes in) */
export const fxPanel = (p: Pen) => {
  p.poly(rect(0, 0, 1024, 640), "#7d838c", 0);
  for (let r = 0; r < 5; r++) {
    p.poly(rect(40, 60 + r * 112, 984, 150 + r * 112), "#6a7078", 3);
    for (let k = 0; k < 14; k++) {
      const x = 80 + k * 64, y = 105 + r * 112;
      if (r === 2 && k === 7) { p.ell(x, y, 15, 15, "#1d1f24", 3); continue; } // the broken breaker: an empty hole
      p.ell(x, y, 16, 16, "#2a2c32", 4); p.ell(x, y, 9, 9, "#f4f2ea", 0); p.ell(x - 4, y - 4, 4, 3, "#ffffff", 0);
      p.poly(rect(x - 14, y - 40, x + 14, y - 30), "#e9e6dc", 0); // label plate (no text)
    }
  }
  for (const [x, y] of [[20, 20], [1004, 20], [20, 620], [1004, 620]]) p.ell(x, y, 8, 8, "#5a5e66", 2);
};

/** a gloved hand pushing a felt-tip pen forward (tip at the right), 420 x 260 */
export const fxPenHand = (p: Pen) => {
  p.ol = 6;
  p.band([[150, 130], [380, 120]], "#2a2a30", 22, 5, "round"); // pen barrel
  p.band([[340, 121], [372, 120]], "#f4f2ea", 22, 0); // the white band
  p.poly([[380, 108], [410, 120], [380, 132]], "#1d1d22", 4); // felt tip
  p.poly(rr(60, 70, 210, 200, 40), "#e9e9e4", 6); // glove
  p.poly(rect(0, 90, 90, 190), "#f2f2ee", 5); // cuff
  for (let k = 0; k < 3; k++) p.stroke([[150 + k * 18, 150], [150 + k * 18, 190]], 4, "#b8bcc4");
  p.ell(170, 110, 30, 18, "#e9e9e4", 5, 0, 360, -20); // thumb over the pen
};

/** the landing dust: soft grey streaks blown out from under the engine (k = 0..1 thickness), 512 x 256 */
export const fxDust = (p: Pen, k: number) => {
  for (let i = 0; i < 26; i++) {
    const a = (i / 26) * Math.PI, r = 120 + hh(i, 8) * 130, x = 256 + Math.cos(a) * r * (1.1 - (i % 2) * 0.2), y = 200 - Math.sin(a) * r * 0.25;
    p.g.globalAlpha = 0.18 * k; p.band([[256, 210], [x, y]], "#c9c9cc", 22 + hh(i, 9) * 18, 0, "round");
  }
  p.g.globalAlpha = 0.3 * k; p.poly(ellP(256, 214, 220, 34), "#d4d4d6", 0); p.g.globalAlpha = 1;
};

/** a clipboard with a sheet, held: 160 x 210 */
export const fxClipboard = (p: Pen, skin: string) => {
  p.ol = 5;
  p.poly(rr(20, 20, 140, 200, 8), "#a8784a", 5); p.poly(rect(32, 40, 128, 190), "#fbfaf4", 3);
  p.poly(rect(56, 12, 104, 32), "#c9ccd2", 3);
  for (let i = 0; i < 6; i++) p.stroke([[44, 64 + i * 20], [116, 64 + i * 20]], 3, "#8a9ab0");
  grip(p, 40, 170, 20, skin);
};
/** a slide rule held at the side, 260 x 80 */
export const fxSlideRule = (p: Pen, skin: string) => {
  p.ol = 4;
  p.poly(rect(10, 26, 250, 56), "#f4f0e2", 4); p.poly(rect(10, 36, 250, 46), "#e2dcc4", 2);
  for (let k = 0; k < 24; k++) p.stroke([[18 + k * 10, 26], [18 + k * 10, k % 5 ? 32 : 36]], 1.6);
  p.poly(rect(120, 20, 140, 62), "rgba(200,230,255,0.4)", 2.5);
  grip(p, 60, 52, 18, skin);
};
export { INK };
