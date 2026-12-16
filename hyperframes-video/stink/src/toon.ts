// Our own flat 2D cartoon cast (riflemen, officer, townsfolk, kid, parent) + 2D effects, drawn on a canvas.
// Construction v2 (characters.md, our own cast): superellipse heads (pointed crown 1.75 / full jaw 2.3, chin taper,
// seeded side bulge + tilt), bean torsos, single-stroke limbs with ink-dot hands, a thick-thin plum outline weighted
// away from the light, soft painted crescents, deadpan lidded eyes, no blush, no catchlights.
// Design space 600 x 1000 units (soles at y = 975); the canvas transform scales it.
export const INK = "#241726";
export const SKIN = "#ffe2c2";
const WHITE = "#ffffff";
const MOUTH = "#5a1e28";
const TONGUE = "#e86e78";
type C3 = [number, number, number];
const SH_SKIN: C3 = [0.96, 0.86, 0.84]; // measured shadow/lit ratio on skin heads
const SH_CLOTH: C3 = [0.64, 0.66, 0.74]; // torsos: lit side -> far side ~0.65
const SH_FELT: C3 = [0.62, 0.62, 0.7];

export type Build = "adult" | "stout" | "kid";
export type Outfit = {
  jacket: string; pants: string; boots: string; hat?: string | null; belt?: string | null; buttons?: string; rifle?: boolean;
  sash?: string; sword?: boolean; moustache?: string; skin?: string; head?: number; cap?: string; hair?: string; dress?: string;
  build?: Build; glasses?: boolean; scarf?: string; beard?: string; band?: string; wrap?: boolean;
  /** coat facings (lapels) colour; 18th-century wig side rolls + queue colour (also drawn under a hat) */
  lapel?: string; rolls?: string;
  /** 1960s: necktie colour, shirt colour (a V under a dark suit coat), spacesuit details, life-support backpack colour */
  tie?: string; shirt?: string; suit?: boolean; pack?: string;
  /** 1930s: trouser braces (two straps over the shirt), a bib-overall front panel colour */
  braces?: string; bib?: string;
  /** 2001: two reflective bands round a turnout coat */
  stripes?: string;
  /** 1999: a zipped fleece vest (jacket colour) over a shirt of this colour: shirt shoulders and sleeves, a zip */
  vest?: string;
  /** New Year's Eve 1999: a striped paper party cone on top of the head, in this colour */
  party?: string;
  /** 1990 clean room: a face mask over the nose and mouth in this colour (the hood is hat "hijab" in white) */
  mask?: string;
  /** 1746: a small gold crown on top of the head (over the wig), in this colour */
  crown?: string;
  /** static electricity: the hair stands on end in a fan of strands round the head (hair colour) */
  fuzz?: boolean;
};
type P2 = [number, number];

const rad = (d: number) => (d * Math.PI) / 180;
const clamp = (x: number, a: number, b: number) => Math.max(a, Math.min(b, x));
export const mul = (c: string, m: C3) => {
  const n = parseInt(c.slice(1), 16);
  const ch = (v: number, k: number) => Math.min(255, Math.round(v * k)).toString(16).padStart(2, "0");
  return `#${ch((n >> 16) & 255, m[0])}${ch((n >> 8) & 255, m[1])}${ch(n & 255, m[2])}`;
};
export const shade = (c: string, k: number) => mul(c, [k, k, k]);
/** relative luminance 0..1 of a hex colour (sRGB, rough) */
export const lum = (c: string) => { const n = parseInt(c.slice(1), 16); return (0.2126 * ((n >> 16) & 255) + 0.7152 * ((n >> 8) & 255) + 0.0722 * (n & 255)) / 255; };
export const mix = (a: string, b: string, t: number) => {
  const A = parseInt(a.slice(1), 16), B = parseInt(b.slice(1), 16);
  const ch = (s: number) => Math.round(((A >> s) & 255) * (1 - t) + ((B >> s) & 255) * t).toString(16).padStart(2, "0");
  return `#${ch(16)}${ch(8)}${ch(0)}`;
};
/** deterministic per-character random in [0, 1) */
const rnd = (seed: number, k: number) => { const x = Math.sin(seed * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); };
const rotPts = (pts: P2[], a: number, cx: number, cy: number): P2[] =>
  pts.map(([x, y]) => [cx + (x - cx) * Math.cos(a) - (y - cy) * Math.sin(a), cy + (x - cx) * Math.sin(a) + (y - cy) * Math.cos(a)]);
const rotAbout = (q: P2, a: number, c: P2): P2 => rotPts([q], a, c[0], c[1])[0];
const lerp2 = (a: P2, b: P2, t: number): P2 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
/** smooth curve from a through (near) k to b, as a polyline */
const curve = (a: P2, k: P2, b: P2, n = 10): P2[] => {
  const c: P2 = [2 * k[0] - (a[0] + b[0]) / 2, 2 * k[1] - (a[1] + b[1]) / 2], out: P2[] = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n, s = 1 - t;
    out.push([s * s * a[0] + 2 * s * t * c[0] + t * t * b[0], s * s * a[1] + 2 * s * t * c[1] + t * t * b[1]]);
  }
  return out;
};

export const RIFLEMAN: Outfit = { jacket: "#357650", pants: "#3d4440", boots: INK, hat: "shako", belt: "#f1efe6", buttons: "#d9dde0", rifle: true };
export const OFFICER: Outfit = { ...RIFLEMAN, hat: "shako_tall", buttons: "#e8c45a", sash: "#c0353a", sword: true, moustache: "#4a3020", rifle: false, belt: null, build: "stout" };
export const KID: Outfit = { jacket: "#f08a2c", pants: "#3b5b9a", boots: "#f4f1ea", hat: "cap", cap: "#e2453c", build: "kid" };
export const PARENT: Outfit = { jacket: "#7b5ac9", pants: "#3b3f52", boots: "#5a3b2a", hat: "hair", hair: "#5a3b2a" };
export const SKINS = [SKIN, "#f5c9a0", "#ecd0b6", "#c99067"];

export const soldier = (v = 0, extra: Partial<Outfit> = {}): Outfit => {
  const o: Outfit = { ...RIFLEMAN, skin: SKINS[v % 4] };
  if (v % 4 === 1) o.moustache = "#4a3426";
  if (v % 4 === 3) o.moustache = "#2a201a";
  return { ...o, ...extra };
};

export const townsfolk = (v = 0): Outfit => {
  const coats = ["#3f6fb5", "#8c3b4a", "#5d7a3a", "#b5653f", "#2f5f6a", "#7b5ac9"];
  const o: Outfit = { jacket: coats[v % 6], pants: "#3b3f52", boots: "#4a3426", skin: SKINS[v % 4] };
  return v % 2 ? { ...o, hat: "bonnet", dress: ["#d9a441", "#c25a7a", "#5a8fc2"][v % 3] } : { ...o, hat: "tophat" };
};

export class Pen {
  g: CanvasRenderingContext2D;
  ol = 12;
  /** [angle, cx, cy] rotation about (cx, cy), optional post-translation [.., dx, dy] */
  rot: number[] | null = null;
  constructor(g: CanvasRenderingContext2D) { this.g = g; }
  P(x: number, y: number): P2 {
    if (!this.rot) return [x, y];
    const r = this.rot, a = r[0], cx = r[1], cy = r[2], dx = r.length > 3 ? r[3] : 0, dy = r.length > 4 ? r[4] : 0, c = Math.cos(a), s = Math.sin(a);
    return [cx + (x - cx) * c - (y - cy) * s + dx, cy + (x - cx) * s + (y - cy) * c + dy];
  }
  path(pts: P2[], close: boolean) {
    const g = this.g;
    g.beginPath();
    pts.forEach((p, i) => { const [x, y] = this.P(p[0], p[1]); if (i) g.lineTo(x, y); else g.moveTo(x, y); });
    if (close) g.closePath();
  }
  /** filled shape with an ink outline; fill=null draws the outline only */
  poly(pts: P2[], fill: string | null, ol?: number) {
    const g = this.g, w = ol ?? this.ol;
    this.path(pts, true);
    if (fill) { g.fillStyle = fill; g.fill(); }
    if (w) { g.lineWidth = w; g.strokeStyle = INK; g.lineJoin = "round"; g.stroke(); }
  }
  ell(cx: number, cy: number, rx: number, ry: number, fill: string | null, ol?: number, a0 = 0, a1 = 360, rot = 0) {
    this.poly(ellPts(cx, cy, rx, ry, a0, a1, rot), fill, ol);
  }
  /** thick round-capped limb with an ink rim (effects, rope) */
  line(pts: P2[], fill: string, w: number, ink = true) {
    const g = this.g;
    g.lineCap = "round"; g.lineJoin = "round";
    if (ink) { this.path(pts, false); g.strokeStyle = INK; g.lineWidth = w + 2 * this.ol * 0.9; g.stroke(); }
    this.path(pts, false); g.strokeStyle = fill; g.lineWidth = w; g.stroke();
  }
  stroke(pts: P2[], w: number, fill = INK) {
    const g = this.g;
    g.lineCap = "round"; g.lineJoin = "round";
    this.path(pts, false); g.strokeStyle = fill; g.lineWidth = w; g.stroke();
  }
  arc(cx: number, cy: number, rx: number, ry: number, a0: number, a1: number, w: number, fill = INK) {
    const pts: P2[] = [];
    for (let i = 0; i <= 24; i++) pts.push([cx + rx * Math.cos(rad(a0 + ((a1 - a0) * i) / 24)), cy + ry * Math.sin(rad(a0 + ((a1 - a0) * i) / 24))]);
    this.stroke(pts, w, fill);
  }
  dot(cx: number, cy: number, r: number, fill = INK) {
    const [x, y] = this.P(cx, cy);
    this.g.beginPath(); this.g.arc(x, y, r, 0, Math.PI * 2); this.g.fillStyle = fill; this.g.fill();
  }
  /** draw with a closed shape as clip */
  clip(pts: P2[], fn: () => void) { const g = this.g; g.save(); this.path(pts, true); g.clip(); fn(); g.restore(); }
  /** flat fill + soft crescent on the side away from the light (light = canvas angle the light comes FROM).
   *  Radial ramp centred `shift` R toward the light: flat out to ~0.6 R on the far side, full shadow by ~0.8 R. */
  shadedFill(pts: P2[], base: string, shadow: string, light: number, R: number, shift = 0.45, r0 = 1.05, r1 = 1.25) {
    const g = this.g, n = pts.length;
    let cx = 0, cy = 0;
    for (const [x, y] of pts) { cx += x / n; cy += y / n; }
    const [gx, gy] = this.P(cx + Math.cos(light) * shift * R, cy + Math.sin(light) * shift * R);
    const gr = g.createRadialGradient(gx, gy, 0, gx, gy, r1 * R);
    gr.addColorStop(0, base); gr.addColorStop(r0 / r1, base); gr.addColorStop(1, shadow);
    this.path(pts, true); g.fillStyle = gr; g.fill();
  }
  /** broad gradient across a shape along the light: lit edge = base, far edge = shadow (torsos, coats) */
  gradFill(pts: P2[], base: string, shadow: string, light: number, flat = 0.22) {
    const g = this.g, dx = Math.cos(light), dy = Math.sin(light), n = pts.length;
    let cx = 0, cy = 0, lo = Infinity, hi = -Infinity;
    for (const [x, y] of pts) { cx += x / n; cy += y / n; const d = x * dx + y * dy; lo = Math.min(lo, d); hi = Math.max(hi, d); }
    const dc = cx * dx + cy * dy;
    const [ax, ay] = this.P(cx + dx * (hi - dc), cy + dy * (hi - dc)), [bx, by] = this.P(cx + dx * (lo - dc), cy + dy * (lo - dc));
    const gr = g.createLinearGradient(ax, ay, bx, by);
    gr.addColorStop(0, base); gr.addColorStop(flat, base); gr.addColorStop(1, shadow);
    this.path(pts, true); g.fillStyle = gr; g.fill();
  }
  /** thick-thin ink ring: w(θ) = w0 (1 + k cos(θ − thick)), θ from the contour centroid (canvas angles) */
  inkRing(pts: P2[], w0: number, thick: number, k = 0.45, col = INK) {
    const n = pts.length;
    let cx = 0, cy = 0;
    for (const [x, y] of pts) { cx += x / n; cy += y / n; }
    const out: P2[] = [], inn: P2[] = [];
    pts.forEach((q, i) => {
      const a = pts[(i + n - 1) % n], b = pts[(i + 1) % n];
      let nx = b[1] - a[1], ny = a[0] - b[0]; // outward normal for clockwise-on-screen contours
      const l = Math.hypot(nx, ny) || 1; nx /= l; ny /= l;
      const h = 0.5 * w0 * (1 + k * Math.cos(Math.atan2(q[1] - cy, q[0] - cx) - thick));
      out.push([q[0] + nx * h, q[1] + ny * h]); inn.push([q[0] - nx * h, q[1] - ny * h]);
    });
    const g = this.g;
    const trace = (r: P2[]) => { r.forEach(([x0, y0], i) => { const [x, y] = this.P(x0, y0); if (i) g.lineTo(x, y); else g.moveTo(x, y); }); g.closePath(); };
    g.beginPath(); trace(out); trace(inn.reverse());
    g.fillStyle = col; g.fill("evenodd");
  }
  /** flat strap with a thin ink rim (cross belts, sash, rifle, handles) */
  band(pts: P2[], fill: string, w: number, rim: number, cap: CanvasLineCap = "butt") {
    const g = this.g; g.lineCap = cap; g.lineJoin = "round";
    this.path(pts, false); g.strokeStyle = INK; g.lineWidth = w + 2 * rim; g.stroke();
    this.path(pts, false); g.strokeStyle = fill; g.lineWidth = w; g.stroke();
    g.lineCap = "round";
  }
}

const ellPts = (cx: number, cy: number, rx: number, ry: number, a0 = 0, a1 = 360, rot = 0, n = 48): P2[] => {
  const r = rad(rot), pts: P2[] = [];
  for (let i = 0; i <= n; i++) {
    const a = rad(a0 + ((a1 - a0) * i) / n), x = rx * Math.cos(a), y = ry * Math.sin(a);
    pts.push([cx + x * Math.cos(r) - y * Math.sin(r), cy + x * Math.sin(r) + y * Math.cos(r)]);
  }
  return pts;
};

const rrect = (x0: number, y0: number, x1: number, y1: number, r: number, n = 8): P2[] => {
  const pts: P2[] = [];
  for (const [cx, cy, a] of [[x1 - r, y0 + r, -90], [x1 - r, y1 - r, 0], [x0 + r, y1 - r, 90], [x0 + r, y0 + r, 180]])
    for (let i = 0; i <= n; i++) pts.push([cx + r * Math.cos(rad(a + (90 * i) / n)), cy + r * Math.sin(rad(a + (90 * i) / n))]);
  return pts;
};

/** tapered stroke, thick end at a: brows, moustache halves */
const taper = (p: Pen, a: P2, b: P2, wa: number, wb: number, col = INK) => {
  const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, nx = -dy / l, ny = dx / l;
  p.poly([[a[0] + nx * wa / 2, a[1] + ny * wa / 2], [b[0] + nx * wb / 2, b[1] + ny * wb / 2],
    [b[0] - nx * wb / 2, b[1] - ny * wb / 2], [a[0] - nx * wa / 2, a[1] - ny * wa / 2]], col, 0);
  p.dot(a[0], a[1], wa / 2, col); p.dot(b[0], b[1], wb / 2, col);
};

// ---------------- contours ----------------
export type Blob = { a: number; b: number; nTop: number; nBot: number; egg: number; asym: number; rot: number; noise: number; seed: number };

/** superellipse "bean": separate crown / jaw exponents, egg taper (neg = narrower chin), one-side bulge, soft noise.
 *  Points run right -> down -> left -> up (clockwise on screen). */
export const blobPts = (cx: number, cy: number, B: Blob, n = 72): P2[] => {
  const ph = [rnd(B.seed, 11), rnd(B.seed, 12), rnd(B.seed, 13)].map((v) => v * Math.PI * 2);
  const pts: P2[] = [];
  for (let i = 0; i < n; i++) {
    const t = (i / n) * Math.PI * 2, c = Math.cos(t), s = Math.sin(t), e = 2 / (s < 0 ? B.nTop : B.nBot);
    let X = Math.sign(c) * Math.abs(c) ** e;
    const Y = Math.sign(s) * Math.abs(s) ** e;
    X *= (1 + B.egg * Y) * (1 + B.asym * Math.sign(X));
    const r = 1 + B.noise * (Math.cos(2 * t + ph[0]) + 0.7 * Math.cos(3 * t + ph[1]) + 0.5 * Math.cos(4 * t + ph[2]));
    const x = B.a * X * r, y = B.b * Y * r;
    pts.push([cx + x * Math.cos(B.rot) - y * Math.sin(B.rot), cy + x * Math.sin(B.rot) + y * Math.cos(B.rot)]);
  }
  return pts;
};

/** measured head: H/W 0.94, slightly pointed crown (1.75), fuller jaw (2.3), chin taper -0.12, 8 % bulge to the facing side */
/** perch mode: how far the hips sit above the soles, in design units (to seat a percher on a beam top) */
export const perchHip = (o: { build?: Build }, seed = 1) => { const Bd = BUILD[o.build ?? "adult"], HH = 2 * Bd.a * (0.94 + 0.08 * (rnd(seed, 1) - 0.5)); return (0.62 * Bd.legs + 0.12) * HH; };
export const headBlob = (seed: number, a = 118, facing = 0): Blob => ({
  a, b: a * (0.94 + 0.08 * (rnd(seed, 1) - 0.5)),
  nTop: 1.75 + 0.3 * (rnd(seed, 2) - 0.5), nBot: 2.3 + 0.3 * (rnd(seed, 3) - 0.5),
  egg: -0.12 + 0.06 * (rnd(seed, 4) - 0.5),
  asym: (0.06 + 0.04 * rnd(seed, 5)) * (facing || (rnd(seed, 6) < 0.5 ? -1 : 1)),
  rot: rad(8 * (rnd(seed, 7) - 0.5)), noise: 0.008, seed,
});

/** thickest outline direction: away from the light, pulled toward the ground (64 deg measured for upper-left light) */
export const thickAngle = (light: number) => Math.atan2(-Math.sin(light) + 0.8, -Math.cos(light));
const DEF_LIGHT = rad(-120);

// ---------------- faces ----------------
export type Expr = "neutral" | "stern" | "grin" | "laugh" | "whistle" | "nervous" | "shock" | "relief" | "relief_open" | "dazed"
  | "pained" | "smile" | "smile_closed" | "lick" | "sad";
type EyeK = "dot" | "small" | "lid" | "slit" | "happy" | "dash" | "squeeze" | "shock" | "shockHalf" | "spiral";
type MouthK = "dash" | "frown" | "smirk" | "smile" | "smileWide" | "grin" | "laugh" | "o" | "O" | "wave" | "teeth" | "lick";
/** eyes [back, front], brows [inner, outer] offsets in u (+ = down), mouth kind */
const FACE: Record<Expr, { eye: [EyeK, EyeK]; brow: [number, number]; mouth: MouthK }> = {
  neutral: { eye: ["lid", "lid"], brow: [0, -1], mouth: "dash" },
  stern: { eye: ["dot", "dot"], brow: [3, -2], mouth: "dash" },
  grin: { eye: ["happy", "happy"], brow: [-3, -3], mouth: "grin" },
  laugh: { eye: ["squeeze", "squeeze"], brow: [-4, -4], mouth: "laugh" },
  whistle: { eye: ["dash", "dash"], brow: [-2, -4], mouth: "o" },
  nervous: { eye: ["dot", "dot"], brow: [-5, 2], mouth: "frown" },
  shock: { eye: ["shock", "shock"], brow: [-7, -6], mouth: "O" },
  relief: { eye: ["happy", "happy"], brow: [-2, 1], mouth: "smileWide" },
  relief_open: { eye: ["happy", "happy"], brow: [-2, 1], mouth: "grin" },
  dazed: { eye: ["small", "small"], brow: [-4, 2], mouth: "frown" },
  pained: { eye: ["squeeze", "lid"], brow: [-3, 2], mouth: "teeth" },
  smile: { eye: ["dot", "dot"], brow: [0, -1], mouth: "smirk" },
  smile_closed: { eye: ["happy", "happy"], brow: [0, -1], mouth: "smile" },
  lick: { eye: ["dot", "dot"], brow: [0, -1], mouth: "lick" },
  sad: { eye: ["small", "small"], brow: [-6, 3], mouth: "frown" },
};
const halfLid = (k: EyeK): EyeK => (k === "dot" || k === "small" ? "lid" : k === "lid" ? "slit" : k === "shock" ? "shockHalf" : k);
const eyeKind = (k: EyeK, lid: number): EyeK =>
  lid >= 1 && k !== "happy" && k !== "squeeze" && k !== "spiral" ? "dash" : lid > 0 ? halfLid(k) : k;
const lidOf = (b: boolean | number | undefined) => (b === true ? 1 : Number(b) || 0);

const eye = (p: Pen, kind: EyeK, x: number, ey: number, u: number, side: number, look: number, skin: string) => {
  const lx = x + look * 3 * u, lw = 3.8 * u;
  switch (kind) {
    case "dot": p.ell(lx, ey, 3.8 * u, 5.5 * u, INK, 0); break;
    case "small": p.ell(lx, ey, 3 * u, 4.4 * u, INK, 0); break;
    case "lid": p.ell(lx, ey - u, 7 * u, 6 * u, INK, 0, 0, 180); p.stroke([[x - 9 * u, ey - u], [x + 9 * u, ey - u]], lw); break;
    case "slit": p.ell(lx, ey, 7 * u, 2.6 * u, INK, 0, 0, 180); p.stroke([[x - 9 * u, ey], [x + 9 * u, ey]], lw); break;
    case "happy": p.arc(x, ey + 3 * u, 8 * u, 6 * u, 200, 340, lw); break;
    case "dash": p.stroke([[x - 8.5 * u, ey], [x + 8.5 * u, ey]], lw); break;
    case "squeeze": p.stroke([[x + 6 * u * side, ey - 5 * u], [x - 6 * u * side, ey], [x + 6 * u * side, ey + 5 * u]], lw); break;
    case "shock": case "shockHalf":
      p.ell(x, ey, 11 * u, 11 * u, WHITE, 2.6 * u); p.dot(lx - side * 1.5 * u, ey + 1.5 * u, 3 * u);
      if (kind === "shockHalf") { p.ell(x, ey, 11 * u, 11 * u, skin, 0, 180, 360); p.stroke([[x - 11 * u, ey], [x + 11 * u, ey]], 2.6 * u); }
      break;
    default: {
      const s: P2[] = [];
      for (let t = 1; t < 15; t++) s.push([x + Math.cos(t * 0.9) * t * 0.55 * u, ey + Math.sin(t * 0.9) * t * 0.55 * u]);
      p.stroke(s, 2.4 * u);
    }
  }
};

/** open "D" mouth with a white teeth band (+ tongue) */
const dmouth = (p: Pen, mx: number, y: number, rx: number, ry: number, u: number, tongue = false) => {
  p.ell(mx, y, rx, ry, MOUTH, 0, 0, 180);
  p.clip([[mx - rx, y], [mx + rx, y], [mx + rx, y + 3 * u], [mx - rx, y + 3 * u]], () => p.ell(mx, y, rx, ry, WHITE, 0, 0, 180));
  if (tongue) p.ell(mx + 2 * u, y + 0.62 * ry, 0.4 * rx, 0.28 * ry, TONGUE, 0);
  p.ell(mx, y, rx, ry, null, 3 * u, 0, 180);
};

const mouth = (p: Pen, kind: MouthK, mx: number, my: number, u: number, k = 1) => {
  const mw = 4 * u;
  switch (kind) {
    case "dash": p.stroke([[mx - 5.5 * u * k, my], [mx + 5.5 * u * k, my - 0.8 * u]], mw); break;
    case "frown": p.arc(mx, my + 3 * u, 6.5 * u * k, 3.5 * u, 200, 340, mw); break;
    case "smirk": p.arc(mx + u, my - 3 * u, 7 * u * k, 4 * u, 10, 150, mw); break;
    case "smile": p.arc(mx, my - 3 * u, 8 * u * k, 4.5 * u, 20, 160, mw); break;
    case "smileWide": p.arc(mx, my - 4 * u, 11 * u * k, 6 * u, 15, 165, mw); break;
    case "grin": dmouth(p, mx, my - u, 12 * u * k, 8 * u, u); break;
    case "laugh": dmouth(p, mx, my, 16 * u * k, 11 * u, u, true); break;
    case "o": p.ell(mx + 4 * u, my, 3.5 * u, 4 * u, MOUTH, 2.8 * u); break;
    case "O": p.ell(mx, my + 2 * u, 9 * u * k, 11 * u, MOUTH, 3.2 * u); break;
    case "wave": { const s: P2[] = []; for (let i = 0; i <= 12; i++) s.push([mx - 9 * u * k + i * 1.5 * u * k, my + 1.5 * u * Math.sin(i * 1.3)]); p.stroke(s, 3 * u); break; }
    case "teeth":
      p.poly([[mx - 12 * u * k, my - 4 * u], [mx + 12 * u * k, my - 4 * u], [mx + 11 * u * k, my + 4 * u], [mx - 11 * u * k, my + 4 * u]], WHITE, 3 * u);
      for (const j of [-1, 0, 1]) p.stroke([[mx + j * 6 * u * k, my - 4 * u], [mx + j * 6 * u * k, my + 4 * u]], 1.5 * u);
      break;
    case "lick": p.arc(mx, my - 3 * u, 8 * u * k, 4.5 * u, 20, 160, mw); p.ell(mx + 6 * u * k, my + 3 * u, 3.6 * u, 4.6 * u, TONGUE, 2.4 * u); break;
  }
};

/** face v2 (front / 3-4). u = 1 % of the head path width W. Eyes 26u apart on the centre line, brows 20u up, mouth 20u
 *  down, everything slid toward the facing side. No blush, no catchlights. */
const faceFront = (p: Pen, cx: number, cy: number, W: number, expr: Expr, facing: number, look: number, lid: number, brim: boolean,
  skin: string, moustache?: string, stout = false) => {
  const u = W / 100, F = FACE[expr], fx = cx + 7 * u * facing;
  const ex = (F.eye[0] === "shock" ? 12 : 13) * u, ey = cy;
  for (const side of [-1, 1]) {
    const x = fx + side * ex;
    const kind = eyeKind(F.eye[(facing ? side === facing : side > 0) ? 1 : 0], lid);
    eye(p, kind, x, ey, u, side, look, skin);
    const [dI, dO] = F.brow, by = ey - (brim ? 17 : 20) * u;
    if (kind === "shock" || kind === "shockHalf") p.arc(x, by - 6 * u, 9 * u, 3 * u, 200, 340, 4 * u);
    else taper(p, [x - side * 8.5 * u, by + dI * u], [x + side * 8.5 * u, by + dO * u], 5 * u, 2.5 * u);
  }
  const mx = cx + 8 * u * facing, my = cy + 20 * u;
  mouth(p, F.mouth, mx, my, u);
  if (moustache) for (const s of [-1, 1])
    taper(p, [mx + s * 1.5 * u, cy + 12.5 * u], [mx + s * (stout ? 19 : 15) * u, cy + (stout ? 10.5 : 15) * u], stout ? 5.5 * u : 4.5 * u, 1.6 * u, moustache);
};

/** profile face (facing screen-right): one eye, brow, nose tick, mouth near the front edge; no skin bump nose, no ear */
const faceSide = (p: Pen, hx: number, hy: number, W: number, expr: Expr, lid: number, brim: boolean, skin: string, moustache?: string, stout = false) => {
  const u = W / 100, F = FACE[expr], ex = hx + 27 * u, ey = hy;
  const kind = eyeKind(F.eye[1], lid);
  eye(p, kind, ex, ey, u, 1, 0.6, skin);
  const by = ey - (brim ? 17 : 20) * u, [dI, dO] = F.brow;
  if (kind === "shock" || kind === "shockHalf") p.arc(ex, by - 6 * u, 9 * u, 3 * u, 200, 340, 4 * u);
  else taper(p, [ex + 8 * u, by + dI * u], [ex - 7 * u, by - u + dO * u], 5 * u, 2.5 * u);
  p.stroke([[hx + 44 * u, hy + 4 * u], [hx + 47.5 * u, hy + 9 * u], [hx + 43 * u, hy + 10 * u]], 3 * u);
  mouth(p, F.mouth, hx + 33 * u, hy + 21 * u, u, 0.62);
  if (moustache) taper(p, [hx + 41 * u, hy + 13.5 * u], [hx + 25 * u, hy + (stout ? 11.5 : 16) * u], stout ? 5.5 * u : 4.5 * u, 1.6 * u, moustache);
};

// ---------------- hats ----------------
const BONNET = "#e9cf8f", BONNET_BRIM = "#d6b46a";
/** parts of a hat that sit behind the head (bonnet) */
const hatBehind = (p: Pen, o: Outfit, H: Blob, cx: number, hc: number, light: number, thick: number, ow: number, side: boolean) => {
  if (o.hat === "selendang") {
    const c = o.cap ?? "#d4a23c", HH = 2 * H.b;
    const drape: P2[] = curve([cx + H.a * 0.35, hc - 0.42 * HH], [cx - H.a * 0.95, hc - 0.38 * HH], [cx - H.a * 1.18, hc + 0.2 * HH], 10)
      .concat(curve([cx - H.a * 1.18, hc + 0.2 * HH], [cx - H.a * 1.32, hc + 0.75 * HH], [cx - H.a * 0.95, hc + 1.15 * HH], 8))
      .concat([[cx - H.a * 0.55, hc + 1.05 * HH], [cx - H.a * 0.72, hc + 0.3 * HH], [cx - H.a * 0.2, hc - 0.2 * HH]]);
    p.shadedFill(drape, c, mul(c, SH_CLOTH), light, H.a * 1.3); p.poly(drape, null, ow * 0.8);
    return;
  }
  if (o.hat === "hijab" || o.hat === "veil") {
    // cloth falling from the crown over the neck and shoulders, behind the head
    const c = o.cap ?? "#3f6f8a", u = (2 * H.a) / 100, HH = 2 * H.b;
    const drop = o.hat === "hijab" ? 0.62 : 0.5;
    const bb = blobPts(cx - (side ? 10 * u : 0), hc + 0.04 * HH, { ...H, a: H.a * 1.2, b: H.b * 1.16, asym: 0, egg: -0.05, seed: H.seed + 3 });
    const drape: P2[] = [[cx - H.a * 1.12, hc + 0.1 * HH], [cx - H.a * 1.32, hc + drop * HH + 0.3 * HH], [cx + H.a * 1.32, hc + drop * HH + 0.3 * HH], [cx + H.a * 1.12, hc + 0.1 * HH]];
    p.shadedFill(drape, c, mul(c, SH_CLOTH), light, H.a * 1.3);
    p.poly(drape, null, ow * 0.8);
    p.shadedFill(bb, c, mul(c, SH_CLOTH), light, H.a * 1.2);
    p.inkRing(bb, ow * 0.85, thick);
    return;
  }
  if (o.hat !== "bonnet") return;
  const bb = blobPts(cx - (side ? 12 : 0) * (H.a / 50), hc - 0.07 * 2 * H.b, { ...H, a: H.a * 1.17, b: H.b * 1.13, asym: 0, egg: 0.04, seed: H.seed + 3 });
  p.shadedFill(bb, BONNET, mul(BONNET, SH_CLOTH), light, H.a * 1.17);
  p.inkRing(bb, ow * 0.85, thick);
};

/** a striped paper party cone tipped a little to one side, a pom-pom on top (drawn over the hair) */
const partyHat = (p: Pen, o: Outfit, H: Blob, cx: number, hc: number, light: number, seed: number, side: boolean) => {
  const W = 2 * H.a, HH = 2 * H.b, u = W / 100, crown = hc - H.b, ow = 0.85 * 5 * u, c = o.party!;
  const a = H.rot + rad((side ? 10 : 14) * (rnd(seed, 23) < 0.5 ? -1 : 1));
  const bx = cx + (side ? -4 * u : 0), by = crown + 0.07 * HH, wb = 0.24 * W, ht = 0.5 * HH;
  const body = rotPts([[bx - wb, by], [bx + wb, by], [bx, by - ht]], a, bx, by);
  p.shadedFill(body, c, mul(c, SH_CLOTH), light, wb, 0.4);
  p.clip(body, () => { for (let k = 0; k < 3; k++) { const y = by - (0.22 + 0.25 * k) * ht; p.band(rotPts([[bx - wb, y + 6 * u], [bx + wb, y - 6 * u]], a, bx, by), "#f4ecd8", 0.07 * HH, 0); } });
  p.poly(body, null, ow);
  const [tx, ty] = rotPts([[bx, by - ht]], a, bx, by)[0];
  p.ell(tx, ty, 7 * u, 7 * u, "#f4d040", 2.4 * u);
};
/** a small gold crown: a band with five points tipped with pearls, a red and a blue jewel (drawn over the wig) */
const crownOn = (p: Pen, o: Outfit, H: Blob, cx: number, hc: number, light: number, side: boolean) => {
  const W = 2 * H.a, HH = 2 * H.b, u = W / 100, top = hc - H.b, ow = 0.85 * 5 * u, c = o.crown!;
  const bx = cx + (side ? -4 * u : 0), by = top + 0.12 * HH, wb = 0.3 * W, hb = 0.1 * HH, hp = 0.13 * HH;
  const pts: P2[] = [[bx - wb, by], [bx + wb, by], [bx + wb, by - hb]];
  for (let k = 4; k >= 0; k--) { const x = bx - wb + (k / 4) * 2 * wb; pts.push([x + (k < 4 ? 0.12 * wb : 0), by - hb - (k % 2 ? 0 : 0.2 * hp)]); pts.push([x, by - hb - hp * (k % 2 ? 0.75 : 1)]); if (k > 0) pts.push([x - 0.12 * wb, by - hb - (k % 2 ? 0.2 * hp : 0)]); }
  const R = rotPts(pts, H.rot, bx, by);
  p.shadedFill(R, c, mul(c, SH_CLOTH), light, wb, 0.4);
  p.poly(R, null, ow);
  for (let k = 0; k <= 4; k++) { const [x, y] = rotPts([[bx - wb + (k / 4) * 2 * wb, by - hb - hp * (k % 2 ? 0.75 : 1)]], H.rot, bx, by)[0]; p.dot(x, y, 4 * u, INK); p.dot(x, y, 2.8 * u, "#f8f4ea"); }
  for (const [dx, cc] of [[-0.42, "#c8283a"], [0.42, "#2a4ab8"]] as [number, string][]) { const [x, y] = rotPts([[bx + dx * wb, by - hb * 0.5]], H.rot, bx, by)[0]; p.ell(x, y, 4.4 * u, 3.6 * u, cc, 1.6 * u); }
};
/** hair standing on end: a fan of wavy strands out of the top and sides of the head, drawn behind the head */
const fuzzOn = (p: Pen, o: Outfit, H: Blob, cx: number, hc: number, side: boolean) => {
  const W = 2 * H.a, HH = 2 * H.b, u = W / 100, c = o.hair ?? "#5a3b2a";
  for (let k = 0; k <= 18; k++) {
    const a = -1.45 + (2.9 * k) / 18 + (side ? 0.15 : 0), L = (0.34 + 0.12 * rnd(k, 31)) * HH, s = Math.sin(a), co = Math.cos(a);
    const x0 = cx + s * H.a * 0.8, y0 = hc - co * H.b * 0.8, x2 = cx + s * (H.a * 0.8 + L), y2 = hc - co * (H.b * 0.8 + L), w = (rnd(k, 33) - 0.5) * 14 * u;
    const pts: P2[] = [[x0, y0], [(x0 + x2) / 2 + co * w, (y0 + y2) / 2 + s * w], [x2, y2]];
    p.stroke(pts, 7.5 * u, INK); p.stroke(pts, 4.2 * u, c);
  }
};
const hatOn = (p: Pen, o: Outfit, hp: P2[], H: Blob, cx: number, hc: number, light: number, seed: number, facing: number, side: boolean) => {
  const W = 2 * H.a, HH = 2 * H.b, u = W / 100, crown = hc - H.b, ow = 0.85 * 5 * u;
  const a = H.rot + rad(4 * (rnd(seed, 20) - 0.5)); // tilt with the head, +-2 deg extra
  const R = (pts: P2[]) => rotPts(pts, a, cx, hc);
  const sag = (yb: number, wb: number): P2[] => {
    const base: P2[] = [];
    for (let i = 0; i <= 12; i++) { const t = i / 12; base.push([cx + wb * (2 * t - 1), yb + 3 * u * (1 - (2 * t - 1) ** 2)]); }
    return base;
  };
  if (o.hat === "shako" || o.hat === "shako_tall") {
    const tall = o.hat === "shako_tall", yb = crown + 0.25 * HH, ht = (tall ? 0.66 : 0.56) * HH, wb = 46 * u, wt = 52 * u;
    const body = R([...sag(yb, wb).reverse(), [cx - wt, yb - ht], [cx + wt, yb - ht]]);
    p.shadedFill(body, "#3a3d47", "#24262d", light, wt, 0.4);
    if (tall) p.clip(body, () => p.band(R([[cx - wt - 5 * u, yb - ht + 0.07 * HH], [cx + wt + 5 * u, yb - ht + 0.07 * HH]]), "#e8c45a", 0.06 * HH, 1.5 * u));
    p.poly(body, null, ow);
    const deg = (a * 180) / Math.PI;
    if (side) {
      p.poly(R([[cx + 36 * u, yb - 1 * u], [cx + 60 * u, yb + 8 * u], [cx + 34 * u, yb + 6 * u]]), "#16171b", 2.5 * u);
      const [tx, ty] = R([[cx + 24 * u, yb - ht - 6 * u]])[0];
      p.ell(tx, ty, 7 * u, 7 * u, "#2b7a4b", 2.5 * u);
    } else {
      const [px, py] = R([[cx + 3 * u * facing, yb + 3 * u]])[0];
      p.ell(px, py, 34 * u, 0.045 * HH, "#16171b", 2.5 * u, 0, 180, deg); // peak
      const [bx, by] = R([[cx, yb - 0.45 * ht]])[0];
      p.ell(bx, by, 7 * u, 6 * u, tall ? "#e8c45a" : "#c9ccd2", 2 * u, 0, 360, deg); // badge plate
      p.arc(bx, by, 3.5 * u, 2.8 * u, 200, 500, 1.6 * u);
      const [tx, ty] = R([[cx, yb - ht - 6 * u]])[0];
      p.ell(tx, ty, 7 * u, 7 * u, "#2b7a4b", 2.5 * u); // green tuft
    }
  } else if (o.hat === "cap" || o.hat === "hair" || o.hat === "wig" || o.hat === "newsboy") {
    const nb = o.hat === "newsboy";
    const cut = crown + (o.hat === "cap" || nb ? 0.3 : o.hat === "wig" ? 0.34 : o.glasses ? 0.32 : 0.42) * HH;   // a fringe stays clear of glasses
    const keep = (x: number, y: number) => y < cut || (side && o.hat !== "cap" && !nb && x < cx - 6 * u && y < hc + 0.42 * H.b);
    // start the arc at the first kept point after a dropped one, so the kept run is contiguous and the cut closes it
    const n = hp.length, startIdx = Math.max(0, hp.findIndex(([x, y], i) => keep(x, y) && !keep(hp[(i + n - 1) % n][0], hp[(i + n - 1) % n][1])));
    const arc = [...hp.slice(startIdx), ...hp.slice(0, startIdx)].filter(([x, y]) => keep(x, y))
      .map(([x, y]) => nb ? [cx + (x - cx) * 1.13 + (side ? 6 * u : 0), hc + (y - hc) * 1.08 - 2 * u] as P2 : [cx + (x - cx) * 1.03, hc + (y - hc) * 1.03] as P2);
    if (arc.length < 3) return;
    if (o.hat === "wig") { // curled lower edge: three round scallops
      const [x0, y0] = arc[arc.length - 1], [x1, y1] = arc[0];
      for (let i = 1; i < 12; i++) arc.push([x0 + ((x1 - x0) * i) / 12, y0 + ((y1 - y0) * i) / 12 + Math.abs(Math.sin((i / 12) * Math.PI * 3)) * 6 * u]);
    }
    if (o.hat === "hair") { // scalloped lower edge
      const [x0, y0] = arc[arc.length - 1], [x1, y1] = arc[0];
      for (let i = 1; i < 6; i++) arc.push([x0 + ((x1 - x0) * i) / 6, y0 + ((y1 - y0) * i) / 6 + (i % 2 ? 4 * u : 0)]);
    }
    const col = o.hat === "cap" || nb ? o.cap! : o.hair!;
    p.shadedFill(arc, col, mul(col, o.hat === "wig" ? SH_CLOTH : SH_FELT), light, H.a, 0.35);
    p.poly(arc, null, ow);
    if (o.hat === "hair") {
      const s = side ? -1 : facing || 1;
      p.stroke([[cx + s * 10 * u, cut - 30 * u], [cx + s * 2 * u, cut - 12 * u]], 1.2 * u);
    }
    if (nb) { // eight-panel seams, a top button and a short stiff peak
      const deg = (a * 180) / Math.PI, top = R([[cx + (side ? 6 * u : 0), crown - 0.04 * HH]])[0];
      for (const k of [-0.5, 0, 0.5]) p.stroke(R([[cx + (side ? 6 * u : 0) + k * 0.2 * W, crown - 0.03 * HH], [cx + (side ? 6 * u : 0) + k * 0.55 * W, cut - 2 * u]]), 1.2 * u, shade(col, 0.7));
      p.dot(top[0], top[1], 3.2 * u, shade(col, 0.75));
      if (side) p.poly(R([[cx + 44 * u, cut - 3 * u], [cx + 68 * u, cut + 3 * u], [cx + 44 * u, cut + 5 * u]]), shade(col, 0.72), ow);
      else { const sg = facing || 1, [px, py] = R([[cx + sg * 6 * u, cut + 1.5 * u]])[0]; p.ell(px, py, 27 * u, 0.05 * HH, shade(col, 0.72), ow, 0, 180, deg); }
    }
    if (o.hat === "cap") {
      const deg = (a * 180) / Math.PI;
      if (side) p.poly(R([[cx + 40 * u, cut - 2 * u], [cx + 74 * u, cut + 4 * u], [cx + 40 * u, cut + 6 * u]]), shade(col, 0.8), ow);
      else {
        const s = facing || (rnd(seed, 21) < 0.5 ? -1 : 1), [px, py] = R([[cx + s * 4 * u, cut + 1.5 * u]])[0];
        p.ell(px, py, 32 * u, 0.06 * HH, shade(col, 0.8), ow, 0, 180, deg);
      }
    }
  } else if (o.hat === "navycap" || o.hat === "uscap") {
    // peaked officer's cap: white (IJN summer) or khaki crown, dark band, gold badge, black peak
    const us = o.hat === "uscap", yb = crown + 0.2 * HH, ht = 0.2 * HH, wb = 0.47 * W, wt = 0.6 * W;
    const top = us ? "#c9b48a" : "#f4f2ea", band = "#22232b";
    const crownPts = R([[cx - wb, yb], [cx - wt, yb - ht], [cx - wt * 0.8, yb - ht - 0.06 * HH], [cx + wt * 0.8, yb - ht - 0.06 * HH], [cx + wt, yb - ht], [cx + wb, yb]]);
    p.shadedFill(crownPts, top, mul(top, SH_CLOTH), light, wt, 0.4);
    p.poly(crownPts, null, ow);
    p.poly(R([[cx - wb, yb + 0.005 * HH], [cx + wb, yb + 0.005 * HH], [cx + wb, yb - 0.075 * HH], [cx - wb, yb - 0.075 * HH]]), band, ow * 0.8);
    const [bx, by] = R([[cx + (side ? 22 * u : 0), yb - 0.04 * HH]])[0];
    p.ell(bx, by, 6 * u, 5 * u, "#e8c45a", 1.6 * u);
    if (side) p.poly(R([[cx + 30 * u, yb], [cx + 62 * u, yb + 9 * u], [cx + 30 * u, yb + 7 * u]]), "#16171b", 2.5 * u);
    else { const [px, py] = R([[cx + 3 * u * facing, yb + 2 * u]])[0]; p.ell(px, py, 36 * u, 0.05 * HH, "#16171b", 2.5 * u, 0, 180, (a * 180) / Math.PI); }
  } else if (o.hat === "flight" || o.hat === "helmet") {
    // leather flying helmet (covers crown, ears) with goggles pushed up on the forehead
    const leather = o.cap ?? "#6b4a30", cut = crown + (o.hat === "helmet" ? 0.26 : 0.47) * HH; // the comm cap sits above the brows
    const n = hp.length, keep = (x: number, y: number) => y < cut;
    const startIdx = Math.max(0, hp.findIndex(([x, y], i) => keep(x, y) && !keep(hp[(i + n - 1) % n][0], hp[(i + n - 1) % n][1])));
    const arc = [...hp.slice(startIdx), ...hp.slice(0, startIdx)].filter(([x, y]) => keep(x, y)).map(([x, y]) => [cx + (x - cx) * 1.05, hc + (y - hc) * 1.05] as P2);
    if (arc.length > 2) { p.shadedFill(arc, leather, mul(leather, SH_FELT), light, H.a, 0.35); p.poly(arc, null, ow); }
    if (!side) for (const s2 of [-1, 1]) p.poly(R([[cx + s2 * 0.42 * W, cut - 0.02 * HH], [cx + s2 * 0.5 * W, cut - 0.02 * HH], [cx + s2 * 0.48 * W, cut + 0.24 * HH], [cx + s2 * 0.4 * W, cut + 0.22 * HH]]), shade(leather, 0.85), 2.4 * u);
    if (o.hat === "helmet") return;
    const gy = crown + 0.3 * HH;
    p.band(R([[cx - 0.5 * W, gy], [cx + 0.5 * W, gy]]), "#3a2a22", 5 * u, 1.4 * u);
    for (const gx of side ? [cx + 0.26 * W] : [cx - 0.15 * W + 4 * u * facing, cx + 0.15 * W + 4 * u * facing]) {
      const [x, y] = R([[gx, gy]])[0];
      p.ell(x, y, 11 * u, 9 * u, "#9fc6d8", 3 * u); p.ell(x - 3 * u, y - 3 * u, 3 * u, 2.4 * u, "#e6f4fa", 0);
    }
  } else if (o.hat === "firehelmet" || o.hat === "hardhat") {
    // 2001: a firefighter's helmet (dome, a plain front shield, the long brim swept down at the back) or a construction
    // hard hat (dome with a centre ridge, a short brim all round)
    const fire = o.hat === "firehelmet", cc = o.cap ?? (fire ? "#1e1d22" : "#f2ead8"), yb = crown + 0.27 * HH, sx = side ? 4 * u : 0;
    if (fire) {
      const brim = side
        ? R([[cx + sx + 0.5 * W, yb - 0.02 * HH], [cx + sx + 0.2 * W, yb + 0.05 * HH], [cx + sx - 0.4 * W, yb + 0.08 * HH], [cx + sx - 0.78 * W, yb + 0.2 * HH], [cx + sx - 0.8 * W, yb + 0.1 * HH], [cx + sx - 0.4 * W, yb - 0.02 * HH], [cx + sx + 0.2 * W, yb - 0.07 * HH]])
        : R(curve([cx - 0.66 * W, yb + 0.02 * HH], [cx, yb + 0.14 * HH], [cx + 0.66 * W, yb + 0.02 * HH], 14).concat(curve([cx + 0.6 * W, yb - 0.06 * HH], [cx, yb + 0.04 * HH], [cx - 0.6 * W, yb - 0.06 * HH], 14)));
      p.poly(brim, shade(cc, 1.25), ow * 0.8);
    }
    const dome = R(curve([cx + sx - 0.41 * W, yb], [cx + sx, yb - (fire ? 0.64 : 0.6) * HH], [cx + sx + 0.41 * W, yb], 16));
    p.shadedFill(dome, cc, mul(cc, fire ? [0.7, 0.7, 0.78] : [0.78, 0.76, 0.8]), light, 0.42 * W, 0.4); p.poly(dome, null, ow);
    p.stroke(R(curve([cx + sx - 0.05 * W, yb - 0.02 * HH], [cx + sx + (side ? -0.04 : 0) * W, yb - 0.6 * HH], [cx + sx + 0.05 * W, yb - 0.02 * HH], 8)), 2.2 * u, shade(cc, fire ? 1.6 : 0.82));
    if (fire && !side) p.poly(R([[cx - 0.13 * W, yb - 0.04 * HH], [cx - 0.15 * W, yb - 0.26 * HH], [cx, yb - 0.33 * HH], [cx + 0.15 * W, yb - 0.26 * HH], [cx + 0.13 * W, yb - 0.04 * HH]]), "#e8e2d2", 2 * u); // the leather front shield, blank
    if (fire && side) p.poly(R([[cx + sx + 0.3 * W, yb - 0.03 * HH], [cx + sx + 0.27 * W, yb - 0.26 * HH], [cx + sx + 0.38 * W, yb - 0.24 * HH], [cx + sx + 0.42 * W, yb - 0.03 * HH]]), "#e8e2d2", 2 * u);
    if (!fire) { const [bx, by] = R([[cx + sx, yb + 0.005 * HH]])[0]; p.ell(bx, by, (side ? 0.5 : 0.48) * W, 0.05 * HH, shade(cc, 0.9), ow * 0.8, 0, 360, (a * 180) / Math.PI); }
  } else if (o.hat === "dixie") {
    // US sailor's white cap: rounded crown, rolled brim
    const yb = crown + 0.2 * HH, w0 = 0.42 * W, top = "#f6f5f0";
    const c = R([[cx - w0, yb], [cx - w0 * 0.9, yb - 0.16 * HH], [cx - w0 * 0.5, yb - 0.22 * HH], [cx + w0 * 0.5, yb - 0.22 * HH], [cx + w0 * 0.9, yb - 0.16 * HH], [cx + w0, yb]]);
    p.shadedFill(c, top, mul(top, SH_CLOTH), light, w0, 0.4); p.poly(c, null, ow);
    const [bx, by] = R([[cx, yb + 1 * u]])[0];
    p.ell(bx, by, 0.5 * W, 0.06 * HH, "#e9e8e2", ow, 0, 360, (a * 180) / Math.PI);
  } else if (o.hat === "tophat") {
    const yb = crown + 0.22 * HH, ht = 0.8 * HH, wb = 0.31 * W, wt = 0.33 * W, col = "#2e2a36";
    const body = R([...sag(yb, wb).reverse(), [cx - wt, yb - ht], [cx + wt, yb - ht]]);
    p.shadedFill(body, col, mul(col, SH_FELT), light, wt, 0.4);
    p.clip(body, () => p.band(R([[cx - wt - 4 * u, yb - 0.13 * HH], [cx + wt + 4 * u, yb - 0.13 * HH]]), shade(o.jacket, 0.9), 0.14 * HH, 0.8 * u));
    p.poly(body, null, ow);
    const [bx, by] = R([[cx, yb + 1 * u]])[0];
    p.ell(bx, by, 0.45 * W, 0.05 * HH, "#1d1b22", ow, 0, 360, (a * 180) / Math.PI);
  } else if (o.hat === "kufi" || o.hat === "peci") {
    // kufi: white knitted skullcap; peci (songkok): black velvet truncated oval cap
    const peci = o.hat === "peci", col = peci ? "#1f1c22" : o.cap ?? "#f4f1e8";
    const yb = crown + (peci ? 0.24 : 0.2) * HH, ht = (peci ? 0.24 : 0.15) * HH, wb = (peci ? 0.47 : 0.45) * W, wt = (peci ? 0.43 : 0.36) * W;
    const body = R(peci ? [[cx - wb, yb], [cx - wt, yb - ht], [cx + wt, yb - ht], [cx + wb, yb]]
      : [[cx - wb, yb], [cx - wb * 0.95, yb - ht * 0.6], [cx - wt, yb - ht], [cx + wt, yb - ht], [cx + wb * 0.95, yb - ht * 0.6], [cx + wb, yb]]);
    p.shadedFill(body, col, mul(col, peci ? [0.7, 0.7, 0.8] : SH_CLOTH), light, wb, 0.4);
    if (peci) { const [tx, ty] = R([[cx, yb - ht]])[0]; p.ell(tx, ty, wt, 0.035 * HH, shade(col, 1.25), 1.6 * u, 0, 360, (a * 180) / Math.PI); }
    else for (let i = 1; i < 4; i++) p.stroke(R([[cx - wb * 0.9, yb - ht * i / 4], [cx + wb * 0.9, yb - ht * i / 4]]), 1.2 * u, mix(col, INK, 0.25));
    p.poly(body, null, ow);
  } else if (o.hat === "turban" || o.hat === "pagri") {
    // wrapped turban (Arab imama: white; Gujarati pagri: saffron / red) with visible wraps
    const c = o.cap ?? "#f4f1e8", yb = crown + 0.3 * HH, w0 = o.hat === "pagri" ? 0.6 * W : 0.56 * W, ht = o.hat === "pagri" ? 0.3 * HH : 0.33 * HH;
    const pts: P2[] = [];
    for (let i = 0; i <= 24; i++) { const t = i / 24, ang = Math.PI * (1 + t); pts.push([cx + w0 * Math.cos(ang), yb + ht * Math.sin(ang)]); }
    pts.push([cx + w0, yb + 0.03 * HH], [cx - w0, yb + 0.03 * HH]);
    const body = R(pts);
    p.shadedFill(body, c, mul(c, SH_CLOTH), light, w0, 0.4);
    for (let k = 1; k <= 3; k++) {
      const yy = yb - ht * (0.22 * k), xx = w0 * Math.sqrt(Math.max(0, 1 - (0.22 * k) ** 2)) * 0.97;
      p.stroke(R(curve([cx - xx, yy + 0.02 * HH], [cx + (k % 2 ? 8 : -8) * u, yy - 0.05 * HH], [cx + xx, yy + 0.02 * HH])), 1.5 * u, mix(c, INK, 0.35));
    }
    if (o.band) p.band(R([[cx - w0 * 0.9, yb - ht * 0.2], [cx + w0 * 0.9, yb - ht * 0.2]]), o.band, 3.4 * u, 0.6 * u);
    p.poly(body, null, ow);
  } else if (o.hat === "iket" || o.hat === "udeng") {
    // iket: Javanese batik headcloth tied at the back with two small upturned tips; udeng: white cloth band with a
    // folded crest over the forehead (worn by the Hindu neighbour)
    const iket = o.hat === "iket", c = o.cap ?? (iket ? "#6b4a2e" : "#f2efe6");
    const cut = crown + (iket ? 0.33 : 0.3) * HH, n = hp.length, keep = (x: number, y: number) => y < cut && (iket || y > crown + 0.12 * HH);
    if (iket && side) p.poly(R([[cx - 0.4 * W, crown + 0.16 * HH], [cx - 0.62 * W, crown + 0.06 * HH], [cx - 0.58 * W, crown + 0.26 * HH]]), shade(c, 0.85), 2 * u); // knot at the back
    const startIdx = Math.max(0, hp.findIndex(([x, y], i) => keep(x, y) && !keep(hp[(i + n - 1) % n][0], hp[(i + n - 1) % n][1])));
    const arc = [...hp.slice(startIdx), ...hp.slice(0, startIdx)].filter(([x, y]) => keep(x, y)).map(([x, y]) => [cx + (x - cx) * 1.05, hc + (y - hc) * 1.05] as P2);
    if (arc.length > 2) {
      p.shadedFill(arc, c, mul(c, SH_FELT), light, H.a, 0.35);
      if (iket) p.clip(arc, () => { // wrapped cloth: diagonal folds and a pale edge band (no dots: they read as a crochet cap)
        for (let k = 0; k < 3; k++) p.stroke([[cx - 0.62 * W + k * 0.36 * W, cut - 0.02 * HH], [cx - 0.3 * W + k * 0.36 * W, crown - 0.02 * HH]], 3 * u, shade(c, 0.72));
        p.stroke([[cx - 0.6 * W, cut - 0.045 * HH], [cx + 0.6 * W, cut - 0.045 * HH]], 5 * u, mix(c, "#e8c87a", 0.45)); });
      p.poly(arc, null, ow);
    }
    if (!iket) { const [fx, fy] = R([[cx + 4 * u * facing, crown + 0.14 * HH]])[0]; p.poly([[fx - 8 * u, fy + 6 * u], [fx, fy - 16 * u], [fx + 8 * u, fy + 6 * u]], shade(c, 0.94), 2 * u); }
  } else if (o.hat === "tengkolok") {
    // Malay royal headdress: folded cloth band with a tall folded peak, yellow with gold thread
    const c = o.cap ?? "#e3b23c", yb = crown + 0.3 * HH, w0 = 0.52 * W;
    const band = R([[cx - w0, yb], [cx - w0 * 0.98, yb - 0.16 * HH], [cx + w0 * 0.98, yb - 0.16 * HH], [cx + w0, yb]]);
    const peak = R(curve([cx - 0.52 * W, yb - 0.1 * HH], [cx - 0.05 * W, yb - 0.5 * HH], [cx + 0.34 * W, yb - 0.62 * HH], 12).concat([[cx + 0.42 * W, yb - 0.44 * HH], [cx + 0.52 * W, yb - 0.1 * HH]]));
    p.shadedFill(peak, c, mul(c, SH_CLOTH), light, w0, 0.4); p.poly(peak, null, ow);
    for (const k of [0.25, 0.5, 0.75]) p.stroke(R([[cx - 0.45 * W + 0.8 * W * k, yb - 0.16 * HH], [cx - 0.2 * W + 0.55 * W * k, yb - 0.3 * HH - 0.16 * HH * k]]), 1.6 * u, "#a8701e");
    p.shadedFill(band, c, mul(c, SH_CLOTH), light, w0, 0.4); p.poly(band, null, ow);
    p.band(R([[cx - w0 * 0.95, yb - 0.08 * HH], [cx + w0 * 0.95, yb - 0.08 * HH]]), "#c7902a", 2.6 * u, 0.6 * u);
  } else if (o.hat === "hijab" || o.hat === "veil") {
    // the front of the head-cloth: covers the crown, forehead and ears, framing the face oval (evenodd ring)
    const c = o.cap ?? "#3f6f8a", g = p.g;
    const outer = hp.map(([x, y]) => [cx + (x - cx) * 1.08, hc + (y - hc) * 1.07] as P2);
    const fy = hc + 0.07 * HH, rx = (o.hat === "veil" ? 0.39 : 0.36) * W, ry = (o.hat === "veil" ? 0.43 : 0.4) * HH;
    const inner = ellPts(cx + 4 * u * facing, fy, rx, ry, 0, 360, 0, 40).reverse();
    g.beginPath();
    outer.forEach((q, i) => { const [x, y] = p.P(q[0], q[1]); if (i) g.lineTo(x, y); else g.moveTo(x, y); }); g.closePath();
    inner.forEach((q, i) => { const [x, y] = p.P(q[0], q[1]); if (i) g.lineTo(x, y); else g.moveTo(x, y); }); g.closePath();
    g.fillStyle = c; g.fill("evenodd");
    p.poly(inner, null, 2.4 * u);
    p.poly(outer, null, ow);
    if (o.band) p.band(R([[cx - rx * 0.9, fy - ry * 0.86], [cx + rx * 0.9, fy - ry * 0.86]]), o.band, 3 * u, 0.6 * u);
  } else if (o.hat === "sanggul" || o.hat === "selendang") {
    // hair drawn back into a low bun (sanggul) behind the head
    const c = o.hair ?? "#2a1d18", cut = crown + 0.36 * HH, n = hp.length, keep = (_x: number, y: number) => y < cut;
    const [bx, by] = R([[cx + (side ? -0.42 : 0.42) * W * (side ? 1 : 0) , hc - 0.02 * HH]])[0];
    if (side) p.ell(bx - 0.08 * W, by + 0.1 * HH, 0.2 * W, 0.16 * HH, c, ow * 0.8);
    const startIdx = Math.max(0, hp.findIndex(([x, y], i) => keep(x, y) && !keep(hp[(i + n - 1) % n][0], hp[(i + n - 1) % n][1])));
    const arc = [...hp.slice(startIdx), ...hp.slice(0, startIdx)].filter(([x, y]) => keep(x, y)).map(([x, y]) => [cx + (x - cx) * 1.03, hc + (y - hc) * 1.03] as P2);
    if (arc.length > 2) { p.shadedFill(arc, c, mul(c, SH_FELT), light, H.a, 0.35); p.poly(arc, null, ow); }
    p.stroke([[cx, crown + 0.02 * HH], [cx + 2 * u, cut - 0.04 * HH]], 1.4 * u, mix(c, "#ffffff", 0.2));
    if (o.band && o.hat === "sanggul") { const [fx, fy] = R([[cx + 0.3 * W, crown + 0.16 * HH]])[0]; p.ell(fx, fy, 6 * u, 6 * u, o.band, 1.6 * u); }
    if (o.hat === "selendang") { // the cloth laid loosely over the back of the hair, falling to one side; a small gold pin
      const c2 = o.cap ?? "#d4a23c";
      const fold = R(curve([cx + 0.18 * W, crown + 0.02 * HH], [cx - 0.22 * W, crown - 0.07 * HH], [cx - 0.52 * W, hc - 0.05 * HH], 10).concat(
        curve([cx - 0.52 * W, hc - 0.05 * HH], [cx - 0.36 * W, crown + 0.14 * HH], [cx + 0.18 * W, crown + 0.02 * HH], 8)));
      p.shadedFill(fold, c2, mul(c2, SH_CLOTH), light, H.a); p.poly(fold, null, ow * 0.7);
      if (o.band) { const [fx, fy] = R([[cx + 0.26 * W, crown + 0.12 * HH]])[0]; p.ell(fx, fy, 5 * u, 5 * u, o.band, 1.4 * u); p.dot(fx, fy, 1.8 * u, "#fff3c0"); }
    }
  } else if (o.hat === "wusha" || o.hat === "imperial") {
    // Ming court headwear: black gauze cap (wusha) with two stiff side wings; the emperor's in black with gold edging
    const imp = o.hat === "imperial", c = "#1c1a20", yb = crown + 0.26 * HH, ht = 0.3 * HH, wb = 0.44 * W;
    const capP = R([[cx - wb, yb], [cx - wb * 0.95, yb - ht * 0.55], [cx - wb * 0.6, yb - ht * 0.62], [cx - wb * 0.5, yb - ht], [cx + wb * 0.5, yb - ht], [cx + wb * 0.6, yb - ht * 0.62], [cx + wb * 0.95, yb - ht * 0.55], [cx + wb, yb]]);
    if (!imp) for (const sd of [-1, 1]) p.poly(R([[cx + sd * wb * 0.6, yb - ht * 0.62], [cx + sd * (wb + 0.42 * W), yb - ht * 0.72], [cx + sd * (wb + 0.44 * W), yb - ht * 0.48], [cx + sd * wb * 0.6, yb - ht * 0.42]]), c, 2 * u);
    p.shadedFill(capP, c, mul(c, [0.8, 0.8, 0.9]), light, wb, 0.4); p.poly(capP, null, ow);
    if (imp) { // yishan guan: two wings standing up behind the crown, gold edging (no front badge: it read as a police cap)
      for (const sd of [-1, 1]) { const [ex, ey] = R([[cx + sd * (wb * 0.66), yb - ht * 1.3]])[0]; p.ell(ex, ey, 0.065 * W, 0.19 * HH, c, 2 * u, 0, 360, sd * 22); } // two slim upturned wings (yishan guan)
      p.shadedFill(capP, c, mul(c, [0.8, 0.8, 0.9]), light, wb, 0.4); p.poly(capP, null, ow);
      p.band(R([[cx - wb * 0.98, yb - 0.04 * HH], [cx + wb * 0.98, yb - 0.04 * HH]]), "#d9b04a", 3 * u, 0.6 * u); }
  } else if (o.hat === "fedora") { // 1930s felt fedora: pinched crown with a centre dent, ribbon band, brim snapped down at the front
    const cc = o.cap ?? "#4a4038", yb = crown + 0.22 * HH, sx = side ? 5 * u : 0;
    const [bx, by] = R([[cx + sx, yb + 0.01 * HH]])[0];
    p.ell(bx, by, (side ? 0.66 : 0.6) * W, 0.065 * HH, shade(cc, 0.86), ow, 0, 360, (a * 180) / Math.PI);
    const crownP = R([[cx + sx - 0.31 * W, yb], [cx + sx - 0.29 * W, yb - 0.3 * HH], [cx + sx - 0.17 * W, yb - 0.39 * HH], [cx + sx - 0.05 * W, yb - 0.37 * HH], [cx + sx, yb - 0.32 * HH],
      [cx + sx + 0.05 * W, yb - 0.37 * HH], [cx + sx + 0.17 * W, yb - 0.39 * HH], [cx + sx + 0.29 * W, yb - 0.3 * HH], [cx + sx + 0.31 * W, yb]]);
    p.shadedFill(crownP, cc, mul(cc, SH_FELT), light, 0.32 * W, 0.4); p.poly(crownP, null, ow);
    p.clip(crownP, () => p.band(R([[cx + sx - 0.34 * W, yb - 0.07 * HH], [cx + sx + 0.34 * W, yb - 0.07 * HH]]), o.band ?? "#1e1b1c", 0.07 * HH, 0));
    p.stroke(R([[cx + sx - 0.31 * W, yb - 0.105 * HH], [cx + sx + 0.31 * W, yb - 0.105 * HH]]), 1.4 * u);
  } else if (o.hat === "morion" || o.hat === "flatcap" || o.hat === "widebrim" || o.hat === "tricorne") {
    // European headwear: morion helmet (16th c Portuguese soldiers), flat cap (Renaissance merchant), wide-brimmed felt
    // hat (17th c Dutch), tricorne (18th c Frenchman)
    const kind = o.hat, yb = crown + 0.24 * HH;
    if (kind === "morion") {
      const st = "#a9b0b8", dome = R(curve([cx - 0.42 * W, yb], [cx, yb - 0.62 * HH], [cx + 0.42 * W, yb], 14));
      p.shadedFill(dome, st, mul(st, [0.62, 0.64, 0.72]), light, 0.45 * W, 0.4); p.poly(dome, null, ow);
      p.poly(R(curve([cx - 0.12 * W, yb - 0.3 * HH], [cx, yb - 0.66 * HH], [cx + 0.12 * W, yb - 0.3 * HH], 8)), "#c3c9cf", 2 * u); // comb
      const brim = R(curve([cx - 0.62 * W, yb - 0.12 * HH], [cx, yb + 0.1 * HH], [cx + 0.62 * W, yb - 0.12 * HH], 14).concat(curve([cx + 0.6 * W, yb - 0.06 * HH], [cx, yb + 0.16 * HH], [cx - 0.6 * W, yb - 0.06 * HH], 14)));
      p.poly(brim, "#b9c0c7", ow * 0.8);
    } else if (kind === "flatcap") {
      const cc = o.cap ?? "#2a2430", body = R(ellPts(cx + 0.05 * W, yb - 0.08 * HH, 0.56 * W, 0.16 * HH));
      p.shadedFill(body, cc, mul(cc, SH_FELT), light, 0.56 * W, 0.4); p.poly(body, null, ow);
      p.band(R([[cx - 0.44 * W, yb + 0.03 * HH], [cx + 0.44 * W, yb + 0.03 * HH]]), shade(cc, 0.8), 4 * u, 0.6 * u);
    } else if (kind === "widebrim") {
      const cc = o.cap ?? "#2a2a2e", crownP = R([[cx - 0.32 * W, yb], [cx - 0.3 * W, yb - 0.42 * HH], [cx + 0.3 * W, yb - 0.44 * HH], [cx + 0.32 * W, yb]]);
      p.shadedFill(crownP, cc, mul(cc, SH_FELT), light, 0.32 * W, 0.4); p.poly(crownP, null, ow);
      p.band(R([[cx - 0.31 * W, yb - 0.06 * HH], [cx + 0.31 * W, yb - 0.06 * HH]]), o.band ?? "#e07a2a", 5 * u, 0.6 * u);
      const [bx, by] = R([[cx, yb + 0.01 * HH]])[0]; p.ell(bx, by, 0.72 * W, 0.07 * HH, cc, ow, 0, 360, (a * 180) / Math.PI);
    } else {
      const cc = o.cap ?? "#1f1e24", tri = R([[cx - 0.66 * W, yb - 0.06 * HH], [cx - 0.2 * W, yb - 0.46 * HH], [cx, yb - 0.3 * HH], [cx + 0.2 * W, yb - 0.46 * HH], [cx + 0.66 * W, yb - 0.06 * HH], [cx, yb + 0.06 * HH]]);
      p.shadedFill(tri, cc, mul(cc, SH_FELT), light, 0.6 * W, 0.4); p.poly(tri, null, ow);
      p.stroke(R([[cx - 0.6 * W, yb - 0.08 * HH], [cx, yb + 0.03 * HH], [cx + 0.6 * W, yb - 0.08 * HH]]), 2.2 * u, "#c9a24a");
    }
  } else if (o.hat === "bonnet") {
    const [bx, by] = R([[cx + (side ? 6 * u : 0), crown + 0.16 * HH]])[0];
    p.arc(bx, by, 0.5 * W, 0.2 * HH, 200, 340, 7 * u, BONNET_BRIM);
    p.arc(bx, by, 0.5 * W + 3.5 * u, 0.2 * HH + 3.5 * u, 200, 340, 1.2 * u);
    const cy = hc + H.b * 0.98;
    p.stroke([[cx - 14 * u, cy - 4 * u], [cx, cy + 2 * u], [cx + 14 * u, cy - 4 * u]], 2 * u, BONNET_BRIM);
  }
  if (o.hat === "wig" || o.rolls) { // 18th-century hair: small curls at the temples tucked inside the head outline
    const c = o.rolls ?? o.hair ?? "#e6e2da", edge = mix(c, INK, 0.35);
    for (const s2 of side ? [0] : [-1, 1]) for (let k = 0; k < 3; k++) {
      const rx = side ? cx - 0.16 * W + k * 0.03 * W : cx + s2 * (0.415 - 0.012 * k) * W, ry = hc - 0.16 * HH + k * 0.09 * HH;
      p.ell(rx, ry, 0.07 * W, 0.045 * HH, c, ow * 0.55); p.arc(rx, ry, 0.035 * W, 0.02 * HH, 200, 340, 1.2 * u, edge);
    }
    if (side) { // the queue: a short tail at the nape with a small dark-brown bow
      p.band([[cx - 0.44 * W, hc - 0.02 * HH], [cx - 0.5 * W, hc + 0.3 * HH]], c, 7 * u, 1.4 * u, "round");
      p.poly([[cx - 0.47 * W, hc + 0.06 * HH], [cx - 0.55 * W, hc + 0.02 * HH], [cx - 0.54 * W, hc + 0.12 * HH], [cx - 0.4 * W, hc + 0.12 * HH], [cx - 0.41 * W, hc + 0.02 * HH]], "#4a3426", 1.2 * u);
    }
  }
};

// ---------------- 1960s details: astronaut bubble helmet, spacesuit chest, necktie ----------------
/** clear bubble helmet over the head (face shows through), the gold sun visor raised (o.band), metal neck ring */
const bubble = (p: Pen, o: Outfit, cx: number, hc: number, W: number, HH: number, ow: number, side: boolean) => {
  const u = W / 100, cy = hc - 0.03 * HH, rx = 0.64 * W, ry = 0.61 * HH;
  p.ell(cx, hc + 0.56 * HH, 0.44 * W, 0.075 * HH, "#c9ccd2", ow * 0.75); // neck ring
  const pts = Array.from({ length: 48 }, (_, i) => [cx + rx * Math.cos((i / 48) * Math.PI * 2), cy + ry * Math.sin((i / 48) * Math.PI * 2)] as P2);
  p.poly(pts, "rgba(206,232,255,0.2)", 0);
  if (o.band) p.clip(pts, () => { p.poly([[cx - rx - 4 * u, cy - ry - 4 * u], [cx + rx + 4 * u, cy - ry - 4 * u], [cx + rx + 4 * u, cy - 0.36 * HH], [cx - rx - 4 * u, cy - 0.3 * HH]], o.band!, 0);
    p.stroke([[cx - rx, cy - 0.3 * HH], [cx + rx, cy - 0.36 * HH]], 2.4 * u); });
  p.poly(pts, null, ow);
  p.arc(cx - 0.12 * W * (side ? -1 : 1), cy - 0.05 * HH, rx * 0.78, ry * 0.8, side ? 285 : 200, side ? 330 : 245, 3.6 * u, "#ffffff");
  p.dot(cx + 0.36 * W * (side ? -1 : 1), cy - 0.22 * HH, 3.4 * u, "#ffffff");
};
/** spacesuit chest: control box, red and blue hose connectors, a small US flag patch on the shoulder */
const suitFront = (p: Pen, tcx: number, chin: number, Ta: number, HH: number, u: number) => {
  p.poly([[tcx - 0.34 * Ta, chin + 0.17 * HH], [tcx + 0.34 * Ta, chin + 0.17 * HH], [tcx + 0.34 * Ta, chin + 0.35 * HH], [tcx - 0.34 * Ta, chin + 0.35 * HH]], "#d9dce0", 1.6 * u);
  p.dot(tcx - 0.18 * Ta, chin + 0.26 * HH, 2.6 * u, "#3a3d47"); p.dot(tcx + 0.18 * Ta, chin + 0.26 * HH, 2.6 * u, "#e8c45a");
  p.dot(tcx - 0.5 * Ta, chin + 0.5 * HH, 4 * u, "#3a5aa8"); p.dot(tcx + 0.5 * Ta, chin + 0.5 * HH, 4 * u, "#c8352c");
  const x0 = tcx - 0.92 * Ta, y0 = chin + 0.05 * HH, w = 0.34 * Ta, h = 0.13 * HH;
  for (let i = 0; i < 5; i++) p.poly([[x0, y0 + (i * h) / 5], [x0 + w, y0 + (i * h) / 5], [x0 + w, y0 + ((i + 1) * h) / 5], [x0, y0 + ((i + 1) * h) / 5]], i % 2 ? "#f8f6ef" : "#c8282e", 0);
  p.poly([[x0, y0], [x0 + w * 0.42, y0], [x0 + w * 0.42, y0 + h * 0.6], [x0, y0 + h * 0.6]], "#23407a", 0);
  p.poly([[x0, y0], [x0 + w, y0], [x0 + w, y0 + h], [x0, y0 + h]], null, 1.4 * u);
};
/** a narrow 1960s necktie (and, under a dark coat, the white shirt V) */
const tieFront = (p: Pen, o: Outfit, x: number, chin: number, Ta: number, HH: number, u: number) => {
  if (o.shirt) p.poly([[x - 0.34 * Ta, chin - 0.02 * HH], [x + 0.34 * Ta, chin - 0.02 * HH], [x, chin + 0.46 * HH]], o.shirt, 1.4 * u);
  p.poly([[x - 5 * u, chin + 0.01 * HH], [x + 5 * u, chin + 0.01 * HH], [x + 3.5 * u, chin + 0.07 * HH], [x - 3.5 * u, chin + 0.07 * HH]], o.tie!, 1.4 * u);
  p.poly([[x - 3.5 * u, chin + 0.07 * HH], [x + 3.5 * u, chin + 0.07 * HH], [x + 5.5 * u, chin + 0.5 * HH], [x, chin + 0.56 * HH], [x - 5.5 * u, chin + 0.5 * HH]], o.tie!, 1.4 * u);
};

// ---------------- bodies ----------------
export type Arms = [P2[], P2[]];
/** held prop; for the hammer the number is the strike 0 (raised) .. 1 (struck) */
export type Prop = null | "grab" | "icecream" | "shako" | ["hammer", number] | "mic" | "binoculars" | "bomb" | ["shirt", string] | "point" | "crossed"
  | "sack" | "heart" | "palm" | "puppet" | "bowl" | "hug" | "play" | ["play", number] | "hands" | "hold" | "tray" | "shake" | "kretek" | "rake" | "pot" | "torch" | "coin" | "bags" | "tuck" | "phone" | "link" | "raise" | "pushup" | "pinch";

const BUILD: Record<Build, { a: number; torso: number; legs: number; tw: number }> = {
  adult: { a: 118, torso: 1.1, legs: 1.4, tw: 0.8 },
  stout: { a: 118, torso: 1.15, legs: 1.32, tw: 0.92 },
  kid: { a: 112, torso: 0.85, legs: 1.0, tw: 0.72 },
};

export type FrontOpts = {
  phase?: number; expr?: Expr; mode?: "march" | "stroll" | "stand" | "sit" | "perch" | "fall" | "cross"; look?: number; blink?: boolean | number; lift?: number;
  prop?: Prop; tilt?: number; headTilt?: number; wave?: number; scale?: number;
  /** canvas angle the key light comes FROM (painted crescent + thick outline side) */
  light?: number; facing?: -1 | 0 | 1; seed?: number;
};

const footStroke = (p: Pen, a: P2, b: P2, w: number, col: string) => {
  if (col !== INK) p.stroke([a, b], w + 3, INK);
  p.stroke([a, b], w, col);
};

export const bodyFront = (p: Pen, o: Outfit, opts: FrontOpts) => {
  const { phase = 0, expr = "neutral", mode = "march", look = 0, blink = false, lift = 60, prop = null, tilt = 0, headTilt = 0, wave,
    light = DEF_LIGHT, facing = 0, seed = 1 } = opts;
  const Bd = BUILD[o.build ?? "adult"], skin = o.skin ?? SKIN, two = Math.PI * 2, lid = lidOf(blink);
  const H = headBlob(seed, Bd.a, facing), W = 2 * H.a, HH = 2 * H.b, u = W / 100;
  const tall = (1 + Bd.torso + Bd.legs) * HH, sole = 975;
  // body bob 5 % (march) / 3 % (stroll) of the height, lowest at contact (phase 0 and 0.5)
  const bob = mode === "march" ? 0.025 * tall * Math.cos(2 * two * phase) : mode === "stroll" ? 0.015 * tall * Math.cos(2 * two * phase) : 0;
  const torsoBot = mode === "sit" ? sole - 0.2 * HH : mode === "perch" ? sole - 0.62 * Bd.legs * HH : mode === "cross" ? sole - 0.3 * HH : sole - Bd.legs * HH + bob;
  const chin = torsoBot - Bd.torso * HH, hc = chin - H.b, crown = hc - H.b, hipY = torsoBot - 0.12 * HH;
  const thick = thickAngle(light), ow = 5 * u;
  const darkCoat = lum(o.jacket) < 0.2, legCol = mix(o.pants, INK, 0.55), armCol = o.vest ? mix(o.vest, INK, 0.25) : darkCoat ? mix(o.jacket, "#ffffff", 0.3) : mix(o.jacket, INK, 0.5), footCol = o.boots;
  const legW = 5.8 * u, footW = 7.5 * u;
  // ---- legs + feet (not rotated) ----
  p.rot = null;
  if (mode === "cross") {
    // sitting cross-legged on the floor: the folded legs make a wide low lap, two feet tucked at the front
    const lapC = o.dress ?? o.pants;
    const lap = ellPts(300, sole - 0.14 * HH, 0.82 * W, 0.17 * HH);
    p.gradFill(lap, lapC, mul(lapC, SH_CLOTH), light); p.poly(lap, null, 5 * u);
    for (const side of [-1, 1]) p.ell(300 + side * 0.3 * W, sole - 0.06 * HH, 0.11 * W, 0.05 * HH, skin, 2.4 * u);
  } else if (mode === "perch") {
    // sitting on the edge of a beam, legs hanging: thighs come at us (short), shins hang straight down to the soles
    for (const side of [-1, 1]) {
      const h: P2 = [300 + side * 15 * u, hipY], k: P2 = [300 + side * 25 * u, hipY + 0.16 * HH], f: P2 = [300 + side * (27 + 3 * Math.sin(seed + side)) * u, sole - 8 * u];
      p.stroke(curve(h, k, f), legW, legCol);
      footStroke(p, [f[0] - side * 2 * u, f[1]], [f[0] + side * 9 * u, f[1] + 3 * u], footW, footCol);
    }
  } else if (mode === "sit") {
    for (const side of [-1, 1]) {
      const h: P2 = [300 + side * 15 * u, hipY], k: P2 = [300 + side * 36 * u, hipY + 0.2 * HH], f: P2 = [300 + side * 44 * u, sole - 8 * u];
      p.stroke(curve(h, k, f), legW, legCol);
      footStroke(p, [f[0] - side * 2 * u, f[1]], [f[0] + side * 12 * u, f[1] - 5 * u], footW, footCol);
    }
  } else if (mode === "fall") {
    const legs: [P2, P2, P2][] = [
      [[300 - 15 * u, hipY], [300 - 46 * u, hipY + 0.5 * HH], [300 - 70 * u, hipY + 0.72 * HH]],
      [[300 + 15 * u, hipY], [300 + 50 * u, hipY + 0.45 * HH], [300 + 76 * u, hipY + 0.22 * HH]],
    ];
    legs.forEach(([h, k, f], i) => {
      p.stroke(curve(h, k, f), legW, legCol);
      footStroke(p, f, [f[0] + (i ? 14 : -14) * u, f[1] + (i ? -6 : 4) * u], footW, footCol);
    });
  } else if (o.dress) {
    for (const side of [-1, 1]) {
      const fx = 300 + side * 12 * u, fy = sole - 4 * u;
      p.stroke([[fx, sole - 0.4 * HH], [fx + side * u, fy]], legW, legCol);
      footStroke(p, [fx - side * 3 * u, fy], [fx + side * 12 * u, fy + u], footW, footCol);
    }
  } else {
    const L = mode === "march" ? lift * 1.25 : mode === "stroll" ? lift * 0.55 : 0;
    for (const [side, ph] of [[-1, 0], [1, 0.5]] as const) {
      const up = Math.max(0, Math.sin(two * (phase + ph))) * L;
      const hx = 300 + side * 15 * u, fx = 300 + side * 22 * u, fy = sole - 4 * u - up;
      const k: P2 = [(hx + fx) / 2 + side * (1.5 * u + up * 0.16), (hipY + fy) / 2 - up * 0.08];
      p.stroke(curve([hx, hipY], k, [fx, fy]), legW, legCol);
      footStroke(p, [fx - side * 3 * u, fy], [fx + side * 13 * u, fy + 0.5 * u], footW, footCol);
    }
  }
  // ---- upper body: rotates about the hips (tilt + a small weight-shift sway on every step) ----
  const sway = mode === "march" ? 1.6 * Math.sin(two * phase) : mode === "stroll" ? 1.0 * Math.sin(two * phase) : 0;
  const A = tilt + sway;
  p.rot = A ? [rad(A), 300, hipY] : null;
  const dress = !!o.dress && mode !== "sit" && mode !== "perch" && mode !== "fall" && mode !== "cross";
  const T: Blob = { a: ((Bd.tw / 2) * W) / 1.06, b: 0.5 * (torsoBot - (chin - 0.25 * HH)), nTop: 2.2, nBot: 2.6, egg: o.build === "stout" ? 0.17 : 0.12,
    asym: 0.04 * facing, rot: 0, noise: 0.006, seed: seed + 7 };
  const tcx = 300 + 3 * u * facing, tcy = torsoBot - T.b, tp = blobPts(tcx, tcy, T);
  const sh = (side: number): P2 => [tcx + side * 0.85 * T.a, chin + 0.12 * HH];
  const hang = (side: number, fwd: number): [P2, P2, P2] => {
    const S = sh(side), ex = tcx + side * (1.12 * T.a + 4 * u);
    const hx = ex + side * 3 * u - side * 6 * u * Math.max(0, fwd) + side * 4 * u * Math.max(0, -fwd);
    return [S, [ex, S[1] + 0.48 * HH], [hx, chin + 1.04 * HH - Math.abs(fwd) * 9 * u]];
  };
  const sw = mode === "march" || mode === "stroll" ? Math.sin(two * phase) : 0;
  // rifle at the order: butt by the right hip, held by the hanging right hand, muzzle past the crown
  const R0: P2 = [300 + 47 * u, torsoBot + 0.12 * HH], R1: P2 = [300 + 64 * u, crown - 0.32 * HH];
  const rifle = !!o.rifle && (mode === "march" || mode === "stand" || mode === "stroll");
  type Arm = { pts: [P2, P2, P2]; front: boolean };
  const arms: Arm[] = [];
  if ((mode === "sit" || mode === "perch" || mode === "cross") && !prop) for (const side of [-1, 1]) arms.push({ pts: [sh(side), [tcx + side * (1.1 * T.a + 6 * u), sh(side)[1] + 0.4 * HH], [tcx + side * (1.2 * T.a + 10 * u), torsoBot + 0.04 * HH]], front: false });
  else if (mode === "fall") for (const side of [-1, 1]) arms.push({ pts: [sh(side), [tcx + side * (1.15 * T.a + 12 * u), sh(side)[1] - 0.25 * HH], [tcx + side * (1.3 * T.a + 24 * u), sh(side)[1] - 0.68 * HH]], front: false });
  else if (prop === "bags") for (const side of [-1, 1]) arms.push({ pts: [sh(side), [tcx + side * (1.18 * T.a + 6 * u), sh(side)[1] + 0.44 * HH], [tcx + side * (1.3 * T.a + 9 * u), chin + 0.98 * HH]], front: true });
  else if (prop === "sack" || prop === "bowl" || prop === "hug" || prop === "hands" || prop === "tray" || prop === "pot") {
    const hy = prop === "sack" ? chin + 0.6 * HH : prop === "bowl" || prop === "tray" ? chin + 0.55 * HH : prop === "hands" ? chin + 0.5 * HH : chin + 0.5 * HH;
    const hx = prop === "hug" ? 0.75 : prop === "hands" ? 0.2 : 0.55;
    for (const side of [-1, 1]) arms.push({ pts: [sh(side), [tcx + side * (1.1 * T.a + 6 * u), sh(side)[1] + 0.32 * HH], [tcx + side * hx * T.a, hy]], front: true });
  } else if (prop === "play" || (Array.isArray(prop) && prop[0] === "play")) {
    const k = Array.isArray(prop) ? clamp(prop[1] as number, 0, 1) : 0;
    for (const side of [-1, 1]) { const lift = side > 0 ? k : 1 - k; arms.push({ pts: [sh(side), [tcx + side * (1.15 * T.a + 6 * u), sh(side)[1] + 0.36 * HH], [tcx + side * 0.6 * T.a, torsoBot - (0.02 + 0.16 * lift) * HH]], front: true }); }
  } else if (prop === "puppet") {
    arms.push({ pts: [sh(-1), [tcx - 1.2 * T.a - 12 * u, sh(-1)[1] + 0.12 * HH], [tcx - 1.25 * T.a - 30 * u, chin - 0.02 * HH]], front: true });
    arms.push({ pts: [sh(1), [tcx + 1.2 * T.a + 12 * u, sh(1)[1] + 0.12 * HH], [tcx + 1.25 * T.a + 30 * u, chin - 0.02 * HH]], front: true });
  } else if (prop === "grab") { // both hands reach out to one side at chest height, gripping something big (the box in orbit)
    arms.push({ pts: [sh(-1), [tcx - 0.1 * T.a, sh(-1)[1] + 0.34 * HH], [tcx + 1.3 * T.a + 40 * u, chin + 0.44 * HH]], front: true });
    arms.push({ pts: [sh(1), [tcx + 1.2 * T.a + 16 * u, sh(1)[1] + 0.12 * HH], [tcx + 1.4 * T.a + 46 * u, chin + 0.3 * HH]], front: false });
  } else if (prop === "pushup") { // both arms straight up and out to the left, palms flat: "holding up" something leaning over
    for (const side of [-1, 1]) arms.push({ pts: [sh(side), [tcx - 0.9 * T.a - 30 * u + side * 6 * u, sh(side)[1] - 0.55 * HH], [tcx - 1.5 * T.a - 62 * u + side * 10 * u, chin - 1.3 * HH - side * 6 * u]], front: true });
  } else if (prop === "raise") { // both hands up over the head, holding something up high
    for (const side of [-1, 1]) arms.push({ pts: [sh(side), [tcx + side * (1.2 * T.a + 8 * u), sh(side)[1] - 0.45 * HH], [tcx + side * (1.25 * T.a + 12 * u), chin - 1.55 * HH]], front: true });
  } else if (prop === "link") { // both arms angled out and down to the neighbours' hands (kids holding hands in a line)
    for (const side of [-1, 1]) arms.push({ pts: [sh(side), [tcx + side * (1.2 * T.a + 14 * u), sh(side)[1] + 0.3 * HH], [tcx + side * (1.5 * T.a + 60 * u), chin + 0.7 * HH]], front: true });
  } else if (prop === "bomb" || Array.isArray(prop) && prop[0] === "shirt" || prop === "crossed") {
    const hy = prop === "crossed" ? chin + 0.42 * HH : Array.isArray(prop) ? chin + 0.2 * HH : chin + 0.62 * HH;
    for (const side of [-1, 1]) arms.push({ pts: [sh(side), [tcx + side * (1.1 * T.a + 6 * u), sh(side)[1] + 0.32 * HH], [tcx - side * (prop === "crossed" ? 0.5 : -0.55) * T.a, hy]], front: true });
  } else {
    arms.push({ pts: prop === "shako" ? hang(-1, 0) : prop === "binoculars" ? [sh(-1), [tcx - 1.0 * T.a - 6 * u, sh(-1)[1] + 0.2 * HH], [tcx - 0.3 * T.a, chin - 0.32 * HH]] : hang(-1, -sw), front: prop === "binoculars" });
    if (rifle) {
      const G = lerp2(R0, R1, 0.1);
      arms.push({ pts: [sh(1), [tcx + 1.12 * T.a + 5 * u, sh(1)[1] + 0.45 * HH], G], front: false });
    } else if (wave !== undefined) {
      const S = sh(1);
      arms.push({ pts: [S, [tcx + 1.1 * T.a + 10 * u + 3 * u * wave, S[1] - 0.22 * HH], [tcx + 1.18 * T.a + 16 * u + 12 * u * wave, S[1] - 0.6 * HH]], front: false });
    } else if (prop === "mic") {
      const S = sh(1);
      arms.push({ pts: [S, [tcx + 1.05 * T.a + 6 * u, S[1] + 0.3 * HH], [tcx + 0.38 * T.a, chin - 0.1 * HH]], front: true });
    } else if (prop === "heart") {
      const S = sh(1);
      arms.push({ pts: [S, [tcx + 1.0 * T.a + 4 * u, S[1] + 0.42 * HH], [tcx + 0.28 * T.a, chin + 0.3 * HH]], front: true });
    } else if (prop === "palm") {
      const S = sh(1);
      arms.push({ pts: [S, [tcx + 1.2 * T.a + 8 * u, S[1] + 0.2 * HH], [tcx + 1.25 * T.a + 12 * u, S[1] - 0.22 * HH]], front: false });
    } else if (prop === "kretek") {
      const S = sh(1);
      arms.push({ pts: [S, [tcx + 1.2 * T.a + 12 * u, S[1] + 0.2 * HH], [300 + 0.6 * W, chin - 0.3 * HH]], front: false });
    } else if (prop === "rake" || prop === "torch") {
      const S = sh(1);
      arms.push({ pts: [S, [tcx + 1.15 * T.a + 8 * u, S[1] + 0.3 * HH], [tcx + 1.2 * T.a + 14 * u, chin + 0.36 * HH]], front: true });
    } else if (prop === "coin") {
      const S = sh(1);
      arms.push({ pts: [S, [tcx + 1.2 * T.a + 10 * u, S[1] - 0.05 * HH], [tcx + 1.3 * T.a + 18 * u, S[1] - 0.5 * HH]], front: false });
    } else if (prop === "shake") {
      const S = sh(1), fx = facing || 1;
      arms.push({ pts: [S, [tcx + 0.9 * T.a * fx + 14 * u * fx, S[1] + 0.42 * HH], [tcx + 1.5 * T.a * fx + 40 * u * fx, chin + 0.52 * HH]], front: true });
    } else if (prop === "pinch") { // the right hand pinching the nose (a terrible smell)
      const S = sh(1);
      arms.push({ pts: [S, [tcx + 1.05 * T.a + 8 * u, S[1] + 0.2 * HH], [300 + 0.1 * H.a, hc + 0.3 * H.b]], front: true });
    } else if (prop === "phone") { // the right hand up at the ear (the receiver card rides in front of it)
      const S = sh(1);
      arms.push({ pts: [S, [tcx + 1.25 * T.a + 18 * u, S[1] + 0.04 * HH], [300 + 0.98 * H.a, hc + 0.3 * H.b]], front: false });
    } else if (prop === "hold") {
      const S = sh(1);
      arms.push({ pts: [S, [tcx + 1.1 * T.a + 6 * u, S[1] + 0.4 * HH], [tcx + 1.15 * T.a + 14 * u, chin + 0.62 * HH]], front: false });
    } else if (prop === "point") {
      const S = sh(1);
      arms.push({ pts: [S, [tcx + 1.2 * T.a + 14 * u, S[1] - 0.12 * HH], [tcx + 1.4 * T.a + 34 * u, S[1] - 0.42 * HH]], front: false });
    } else if (prop === "binoculars") {
      const S = sh(1);
      arms.push({ pts: [S, [tcx + 1.0 * T.a + 6 * u, S[1] + 0.2 * HH], [tcx + 0.3 * T.a, chin - 0.32 * HH]], front: true });
    } else if (prop === "icecream") {
      const S = sh(1);
      arms.push({ pts: [S, [tcx + 1.05 * T.a + 4 * u, S[1] + 0.45 * HH], [tcx + 0.5 * T.a, S[1] + 0.4 * HH]], front: true });
    } else if (Array.isArray(prop) && prop[0] === "hammer") {
      const S = sh(1), k = clamp(prop[1], 0, 1);
      const E = lerp2([tcx + 1.1 * T.a + 10 * u, S[1] - 0.15 * HH], [tcx + 1.2 * T.a + 10 * u, S[1] + 0.3 * HH], k);
      const Hd = lerp2([tcx + 1.15 * T.a + 14 * u, S[1] - 0.55 * HH], [tcx + 1.45 * T.a + 22 * u, S[1] + 0.35 * HH], k);
      arms.push({ pts: [S, E, Hd], front: true });
    } else arms.push({ pts: hang(1, sw), front: false });
  }
  const drawArm = (a: Arm) => {
    if (darkCoat && a.front) p.stroke(curve(a.pts[0], a.pts[1], a.pts[2]), 8.4 * u, INK);
    p.stroke(curve(a.pts[0], a.pts[1], a.pts[2]), 5.2 * u, armCol);
    if (prop === "pushup") { const [x, y] = a.pts[2]; p.ell(x, y, 8 * u, 8 * u, skin, 2 * u); for (let k = -1; k <= 1; k++) p.stroke([[x - 4 * u, y + k * 4 * u], [x - 13 * u, y + k * 4.5 * u - 4 * u]], 3 * u, skin); }
    else if (prop === "palm" && a === arms[arms.length - 1]) { const [x, y] = a.pts[2]; p.ell(x, y - 2 * u, 7 * u, 9 * u, skin, 2 * u); for (let k = -1; k <= 1; k++) p.stroke([[x + k * 3.5 * u, y - 8 * u], [x + k * 4 * u, y - 15 * u]], 3 * u, skin); }
    else if (prop === "kretek" && a === arms[arms.length - 1]) { const [x, y] = a.pts[2]; p.band([[x + 2 * u, y - 4 * u], [x + 24 * u, y - 13 * u]], "#efe6d2", 3.4 * u, 0.7 * u, "round"); p.dot(x + 25 * u, y - 13 * u, 2.8 * u, "#ff8a3a"); p.dot(x, y, 5.5 * u); }
    else p.dot(a.pts[2][0], a.pts[2][1], 5.5 * u);
  };
  // behind the body: rifle, sword, arms
  if (rifle) {
    p.band([R0, R1], "#7a4b2a", 5 * u, 1.5 * u, "round");
    p.band([lerp2(R0, R1, 0.6), R1], "#8d949c", 2.4 * u, 1.2 * u, "round");
  }
  if (o.sword && mode !== "sit") {
    const s0: P2 = [tcx - 0.75 * T.a, torsoBot - 0.2 * HH];
    p.band([s0, [s0[0] - Math.sin(rad(25)) * 0.8 * HH, s0[1] + Math.cos(rad(25)) * 0.8 * HH]], "#c9ccd2", 3 * u, 1.2 * u, "round");
  }
  if (o.pack) p.poly(rrect(tcx - 1.08 * T.a, chin - 0.07 * HH, tcx + 1.08 * T.a, chin + 0.4 * HH, 8 * u), o.pack, ow * 0.8); // life-support pack behind the shoulders
  for (const a of arms) if (!a.front) drawArm(a);
  // torso / dress: shaded fill -> clothing clipped to it -> thick-thin ink ring
  if (dress) {
    const D: Blob = { a: 0.5 * W * 0.98, b: 0.5 * ((sole - 0.35 * HH) - (chin - 0.2 * HH)), nTop: 2.0, nBot: 3.0, egg: 0.35, asym: 0.03 * facing, rot: 0, noise: 0.006, seed: seed + 9 };
    const dp = blobPts(300, sole - 0.35 * HH - D.b, D);
    p.gradFill(dp, o.dress!, mul(o.dress!, SH_CLOTH), light);
    p.inkRing(dp, ow, thick);
    const Sw: Blob = { a: 0.37 * W, b: 0.3 * HH, nTop: 2.2, nBot: 2.4, egg: 0.1, asym: 0, rot: 0, noise: 0.006, seed: seed + 8 };
    const sp = blobPts(300, chin + 0.12 * HH, Sw);
    p.gradFill(sp, o.jacket, mul(o.jacket, SH_CLOTH), light);
    p.inkRing(sp, ow * 0.9, thick);
  } else {
    p.gradFill(tp, o.jacket, mul(o.jacket, SH_CLOTH), light);
    p.clip(tp, () => {
      if (o.belt) {
        for (const s of [-1, 1]) p.band([[tcx - s * 0.75 * T.a, chin - 0.05 * HH], [tcx + s * 0.8 * T.a, torsoBot - 0.1 * HH]], o.belt!, 5.5 * u, 1.8 * u);
        const xc = tcx + 0.025 * T.a, yc = chin - 0.05 * HH + (torsoBot - 0.1 * HH - (chin - 0.05 * HH)) * (0.75 / 1.55);
        p.poly([[xc - 3.5 * u, yc - 3.5 * u], [xc + 3.5 * u, yc - 3.5 * u], [xc + 3.5 * u, yc + 3.5 * u], [xc - 3.5 * u, yc + 3.5 * u]], "#d9dde0", 1.5 * u);
      }
      if (o.stripes) for (const yy of [chin + 0.5 * HH, torsoBot - 0.12 * HH]) p.band([[tcx - 1.4 * T.a, yy], [tcx + 1.4 * T.a, yy]], o.stripes, 0.06 * HH, 1.2 * u);
      if (o.vest) { // the shirt at the armholes, a stand-up collar and a zip down the front
        for (const s2 of [-1, 1]) p.ell(tcx + s2 * 1.02 * T.a, chin + 0.16 * HH, 0.34 * T.a, 0.3 * HH, o.vest, 1.6 * u);
        p.stroke([[tcx, chin + 0.04 * HH], [tcx, torsoBot + 0.04 * HH]], 3.2 * u, shade(o.jacket, 0.55)); p.stroke([[tcx, chin + 0.04 * HH], [tcx, torsoBot + 0.04 * HH]], 1.2 * u, "#d8dce0");
        p.band([[tcx - 0.55 * T.a, chin + 0.03 * HH], [tcx + 0.55 * T.a, chin + 0.03 * HH]], shade(o.jacket, 0.82), 0.09 * HH, 1.4 * u);
      }
      if (o.sash) p.band([[tcx - 1.3 * T.a, torsoBot - 0.32 * HH], [tcx + 1.3 * T.a, torsoBot - 0.32 * HH]], o.sash, 0.13 * HH, 1.8 * u);
      if (o.bib) { p.poly([[tcx - 0.5 * T.a, chin + 0.3 * HH], [tcx + 0.5 * T.a, chin + 0.3 * HH], [tcx + 0.62 * T.a, torsoBot + 0.04 * HH], [tcx - 0.62 * T.a, torsoBot + 0.04 * HH]], o.bib, 1.6 * u);
        p.poly([[tcx - 0.24 * T.a, chin + 0.4 * HH], [tcx + 0.24 * T.a, chin + 0.4 * HH], [tcx + 0.24 * T.a, chin + 0.56 * HH], [tcx - 0.24 * T.a, chin + 0.56 * HH]], shade(o.bib, 0.85), 1.2 * u); }
      if (o.braces || o.bib) for (const s2 of [-1, 1]) p.band([[tcx + s2 * 0.62 * T.a, chin - 0.05 * HH], [tcx + s2 * 0.42 * T.a, o.bib ? chin + 0.32 * HH : torsoBot + 0.04 * HH]], o.braces ?? o.bib!, 4.5 * u, 1.4 * u);
      if (o.lapel) for (const s2 of [-1, 1]) p.poly([[tcx + s2 * 6 * u, chin - 0.02 * HH], [tcx + s2 * 0.42 * T.a, chin - 0.02 * HH], [tcx + s2 * 0.3 * T.a, torsoBot + 0.02 * HH], [tcx + s2 * 6 * u, torsoBot + 0.02 * HH]], o.lapel, 1.6 * u); // coat facings
      if (o.suit) suitFront(p, tcx, chin, T.a, HH, u);
      else if (o.wrap || o.dress) p.stroke([[tcx - 0.62 * T.a, chin + 0.02 * HH], [tcx + 0.3 * T.a, chin + 0.52 * HH]], 2.6 * u, shade(o.jacket, 0.62)); // wrap front, no buttons
      else if (!o.vest) for (let i = 0; i < 4; i++) {
        const y = chin + 0.12 * HH + i * 0.2 * HH;
        if (o.sash && Math.abs(y - (torsoBot - 0.32 * HH)) < 0.08 * HH) continue;
        p.dot(tcx + 2 * u * facing, y, 2.2 * u + 0.8 * u, INK); p.dot(tcx + 2 * u * facing, y, 2.2 * u, o.buttons ?? shade(o.jacket, 0.7));
      }
      if (o.tie) tieFront(p, o, tcx + 2 * u * facing, chin, T.a, HH, u);
    });
    if (o.sash) { const s = facing || 1; p.poly([[tcx + s * 0.55 * T.a, torsoBot - 0.3 * HH], [tcx + s * 0.75 * T.a, torsoBot + 0.05 * HH], [tcx + s * 0.45 * T.a, torsoBot + 0.02 * HH]], o.sash, 1.6 * u); }
    p.inkRing(tp, ow, thick);
  }
  // in front of the body: hands holding props
  for (const a of arms) if (a.front) {
    drawArm(a);
    const [hx, hy] = a.pts[2];
    if (prop === "bags") { // a fat tied money bag hanging from the hand, a coin badge
      const bw = 26 * u, bh = 0.34 * HH, top = hy + 2 * u;
      p.poly([[hx - 7 * u, top + 6 * u], [hx - bw, top + 0.45 * bh], [hx - bw * 0.95, top + 0.9 * bh], [hx, top + bh], [hx + bw * 0.95, top + 0.9 * bh], [hx + bw, top + 0.45 * bh], [hx + 7 * u, top + 6 * u]], "#c9a26a", 2.4 * u);
      p.poly([[hx - 8 * u, top + 7 * u], [hx - 11 * u, top - 6 * u], [hx, top - 1 * u], [hx + 11 * u, top - 6 * u], [hx + 8 * u, top + 7 * u]], "#c9a26a", 2 * u);
      p.stroke([[hx - 9 * u, top + 6 * u], [hx + 9 * u, top + 6 * u]], 3 * u, "#7a5a3a");
      p.ell(hx, top + 0.58 * bh, 9 * u, 9 * u, "#e8c45a", 1.8 * u);
      p.dot(hx, hy, 5.5 * u);
    }
    if (prop === "icecream") {
      p.poly([[hx - 8 * u, hy - 12 * u], [hx + 8 * u, hy - 12 * u], [hx, hy + 7 * u]], "#e0a35a", 1.8 * u);
      p.ell(hx, hy - 19 * u, 11 * u, 10 * u, "#f7c6d9", 2.2 * u);
      p.dot(hx, hy, 5.5 * u);
    } else if (prop === "mic") {
      p.band([[hx + 4 * u, hy + 8 * u], [hx + 40 * u, hy + 0.5 * HH]], "#2a2a2e", 2 * u, 1 * u, "round");
      p.poly(rrect(hx - 7 * u, hy - 16 * u, hx + 7 * u, hy + 6 * u, 6 * u), "#3a3d45", 2 * u);
      p.dot(hx, hy, 5.5 * u);
    } else if (prop === "bomb" && a === arms[arms.length - 1]) {
      const by = hy + 4 * u;
      p.poly(rrect(300 - 0.62 * T.a, by - 16 * u, 300 + 0.62 * T.a, by + 16 * u, 16 * u), "#4d5a4a", 2.4 * u);
      p.poly([[300 + 0.62 * T.a - 2 * u, by], [300 + 0.62 * T.a + 18 * u, by - 14 * u], [300 + 0.62 * T.a + 18 * u, by + 14 * u]], "#3b4639", 2 * u);
      p.band([[300 - 0.2 * T.a, by - 16 * u], [300 - 0.2 * T.a, by + 16 * u]], "#d9c24a", 3 * u, 1 * u);
      for (const q2 of arms) if (q2.front) p.dot(q2.pts[2][0], q2.pts[2][1], 5.5 * u);
    } else if (Array.isArray(prop) && prop[0] === "shirt" && a === arms[arms.length - 1]) {
      const c2 = prop[1], y0 = hy - 4 * u, w2 = 0.9 * T.a;
      p.poly([[300 - w2, y0], [300 - w2 - 22 * u, y0 + 18 * u], [300 - w2 - 12 * u, y0 + 30 * u], [300 - w2 + 4 * u, y0 + 22 * u], [300 - w2 + 6 * u, y0 + 0.62 * HH],
        [300 + w2 - 6 * u, y0 + 0.62 * HH], [300 + w2 - 4 * u, y0 + 22 * u], [300 + w2 + 12 * u, y0 + 30 * u], [300 + w2 + 22 * u, y0 + 18 * u], [300 + w2, y0], [300 + 12 * u, y0 + 6 * u], [300 - 12 * u, y0 + 6 * u]], c2, 2.6 * u);
      for (const q2 of arms) if (q2.front) p.dot(q2.pts[2][0], q2.pts[2][1], 5.5 * u);
    } else if (prop === "sack" && a === arms[arms.length - 1]) {
      const by = hy + 6 * u, sw2 = 0.75 * T.a;
      const sk: P2[] = [[300 - sw2 * 0.8, by - 26 * u], [300 + sw2 * 0.8, by - 26 * u], [300 + sw2, by + 18 * u], [300 + sw2 * 0.6, by + 30 * u], [300 - sw2 * 0.6, by + 30 * u], [300 - sw2, by + 18 * u]];
      p.poly(sk, "#c9a873", 2.4 * u);
      p.ell(300, by - 26 * u, sw2 * 0.82, 6 * u, "#2b2624", 2 * u);
      p.band([[300 - sw2 * 0.7, by - 18 * u], [300 + sw2 * 0.7, by - 18 * u]], "#a8884e", 2 * u, 0.6 * u);
      for (const q2 of arms) if (q2.front) p.dot(q2.pts[2][0], q2.pts[2][1], 5.5 * u);
    } else if (prop === "kretek") {
      p.band([[hx + 2 * u, hy - 4 * u], [hx + 22 * u, hy - 10 * u]], "#efe6d2", 3.2 * u, 0.7 * u, "round");
      p.dot(hx + 23 * u, hy - 10 * u, 2.6 * u, "#ff8a3a"); p.dot(hx, hy, 5.5 * u);
    } else if (prop === "rake" || prop === "torch") {
      const top: P2 = prop === "rake" ? [hx + 30 * u, hy - 0.9 * HH] : [hx + 6 * u, hy - 0.7 * HH], bot: P2 = prop === "rake" ? [hx - 34 * u, hy + 0.85 * HH] : [hx - 4 * u, hy + 0.4 * HH];
      p.band([bot, top], "#8a6a40", 3.2 * u, 0.8 * u, "round");
      if (prop === "rake") { p.band([[bot[0] - 26 * u, bot[1] + 4 * u], [bot[0] + 26 * u, bot[1] - 2 * u]], "#6a5a4a", 3 * u, 0.8 * u); for (let k = -3; k <= 3; k++) p.stroke([[bot[0] + k * 8 * u, bot[1] + 1 * u], [bot[0] + k * 8 * u, bot[1] + 10 * u]], 2 * u, INK); }
      else { p.poly([[top[0] - 7 * u, top[1] + 6 * u], [top[0] + 7 * u, top[1] + 6 * u], [top[0] + 5 * u, top[1] + 14 * u], [top[0] - 5 * u, top[1] + 14 * u]], "#5a4a3a", 1.4 * u);
        p.poly([[top[0] - 11 * u, top[1] + 4 * u], [top[0] - 6 * u, top[1] - 18 * u], [top[0], top[1] - 34 * u], [top[0] + 6 * u, top[1] - 16 * u], [top[0] + 11 * u, top[1] + 4 * u]], "#ff8a2a", 1.6 * u); // lit
        p.poly([[top[0] - 5 * u, top[1] + 2 * u], [top[0], top[1] - 18 * u], [top[0] + 5 * u, top[1] + 2 * u]], "#ffe07a", 0); }
      p.dot(hx, hy, 5.5 * u);
    } else if (prop === "pot" && a === arms[arms.length - 1]) {
      const by = hy + 2 * u;
      p.poly([[300 - 0.5 * T.a, by - 14 * u], [300 + 0.5 * T.a, by - 14 * u], [300 + 0.38 * T.a, by + 18 * u], [300 - 0.38 * T.a, by + 18 * u]], "#b5653f", 2.2 * u);
      p.band([[300, by - 14 * u], [300, by - 44 * u]], "#5a8a3a", 2.4 * u, 0.6 * u, "round");
      for (const sd of [-1, 1]) p.poly([[300, by - 34 * u], [300 + sd * 16 * u, by - 46 * u], [300 + sd * 6 * u, by - 30 * u]], "#5ea83f", 1.4 * u);
      for (const q2 of arms) if (q2.front) p.dot(q2.pts[2][0], q2.pts[2][1], 5.5 * u);
    } else if (prop === "tray" && a === arms[arms.length - 1]) {
      const by = hy - 2 * u;
      p.poly(ellPts(300, by, 0.9 * T.a, 9 * u), "#b8862e", 2.2 * u);
      for (let i = 0; i < 7; i++) p.ell(300 - 0.6 * T.a + i * 0.2 * T.a, by - 7 * u - (i % 2) * 4 * u, 7 * u, 6 * u, i % 2 ? "#f6f1e4" : "#f29a2e", 1.4 * u);
      for (const q2 of arms) if (q2.front) p.dot(q2.pts[2][0], q2.pts[2][1], 5.5 * u);
    } else if (prop === "bowl" && a === arms[arms.length - 1]) {
      const by = hy - 2 * u;
      p.poly(ellPts(300, by, 0.62 * T.a, 14 * u, 0, 180), "#f4f1ea", 2.4 * u);
      p.ell(300, by, 0.62 * T.a, 5 * u, "#d7a84a", 2 * u);
      for (const q2 of arms) if (q2.front) p.dot(q2.pts[2][0], q2.pts[2][1], 5.5 * u);
    } else if (prop === "hug" && a === arms[arms.length - 1]) {
      p.ell(300, hy - 4 * u, 0.85 * T.a, 0.85 * T.a, "#c79a3c", 2.6 * u);
      p.ell(300, hy - 4 * u, 0.3 * T.a, 0.3 * T.a, "#d9b25a", 2 * u);
      for (const q2 of arms) if (q2.front) { p.stroke(curve(q2.pts[0], q2.pts[1], q2.pts[2]), 5.2 * u, armCol); p.dot(q2.pts[2][0], q2.pts[2][1], 5.5 * u); }
    } else if ((prop === "play" || (Array.isArray(prop) && prop[0] === "play"))) {
      p.band([[hx, hy], [hx + (hx > 300 ? -10 : 10) * u, hy + 26 * u]], "#8a5a34", 2.6 * u, 0.8 * u, "round");
      p.ell(hx + (hx > 300 ? -10 : 10) * u, hy + 28 * u, 5 * u, 4 * u, "#5a3a24", 1.2 * u);
      p.dot(hx, hy, 5.5 * u);
    } else if (prop === "puppet" && a === arms[arms.length - 1]) {
      // the dalang lifts two wayang kulit figures on their horn rods (gold and red leather, pierced detail)
      for (const q2 of arms) {
        const [px, py] = q2.pts[2], sd = px > 300 ? 1 : -1;
        // horn rod through a wayang kulit figure in profile facing inward: swept-back crown, long thin nose, slim neck,
        // narrow chest, wide stride with a flared kain, long thin arms to the knees on their own rods, pierced lacework
        const k = -sd, X = (x: number) => px + x * u * k, Y = (y: number) => py - y * u;
        const leather = sd > 0 ? "#3a2418" : "#2c1c14", gold = "#c9a24a";
        p.band([[px, py + 40 * u], [px, py - 150 * u]], "#3a2a20", 2.2 * u, 0.5 * u, "round");
        const fig: P2[] = [[X(-34), Y(0)], [X(38), Y(0)], [X(16), Y(28)], [X(8), Y(58)], [X(12), Y(70)], [X(8), Y(92)], [X(5), Y(102)], [X(7), Y(110)],
          [X(20), Y(112)], [X(40), Y(117)], [X(20), Y(120)], [X(13), Y(128)], [X(9), Y(140)], [X(-4), Y(150)], [X(-30), Y(166)], [X(-42), Y(160)],
          [X(-22), Y(146)], [X(-13), Y(132)], [X(-14), Y(118)], [X(-9), Y(104)], [X(-16), Y(94)], [X(-14), Y(66)], [X(-8), Y(40)], [X(-14), Y(26)]];
        p.poly(fig, leather, 1.8 * u);
        p.poly([[X(-4), Y(150)], [X(-30), Y(166)], [X(-42), Y(160)], [X(-22), Y(146)], [X(-13), Y(134)], [X(9), Y(140)]], gold, 1.2 * u); // crown
        p.stroke([[X(8), Y(124)], [X(14), Y(125)]], 1.4 * u, "#f6e6b0"); // almond eye
        for (const [lx, ly] of [[-2, 82], [0, 70], [-4, 48], [6, 36], [-12, 18], [14, 14], [0, 26]]) p.dot(X(lx), Y(ly), 1.7 * u, "#b8925a"); // pierced lace
        for (const [sx2, ex, hx2] of [[8, 30, 34], [-8, -18, -20]] as const) { // long thin arms to the knees, each on its own rod
          p.band([[X(sx2), Y(98)], [X(ex), Y(60)], [X(hx2), Y(22)]], leather, 2.6 * u, 0.4 * u, "round");
          p.dot(X(ex * 0.55), Y(82), 2 * u, gold);
          p.band([[X(hx2), Y(22)], [X(hx2 + 2), Y(-36)]], "#3a2a20", 1.2 * u, 0.3 * u, "round");
        }
        p.dot(px, py, 5.5 * u);
      }
    } else if (Array.isArray(prop) && prop[0] === "hammer") {
      const ang = rad(-70 + 105 * clamp(prop[1] as number, 0, 1));
      const Rh = (pts: P2[]) => rotPts(pts, ang, hx, hy);
      p.band(Rh([[hx, hy + 12 * u], [hx, hy - 44 * u]]), "#8a5a34", 5 * u, 1.5 * u, "round");
      p.poly(Rh([[hx - 12 * u, hy - 58 * u], [hx + 20 * u, hy - 58 * u], [hx + 20 * u, hy - 42 * u], [hx - 12 * u, hy - 42 * u]]), "#7d848c", 2.2 * u);
      p.dot(hx, hy, 5.5 * u);
    }
  }
  if (prop === "shako") { // carried by the left hand
    const [hx, hy] = arms[0].pts[2];
    p.poly([[hx - 14 * u, hy + 3 * u], [hx + 14 * u, hy + 3 * u], [hx + 16 * u, hy + 30 * u], [hx - 16 * u, hy + 30 * u]], "#3a3d47", 2.2 * u);
    p.ell(hx, hy + 31 * u, 3.5 * u, 3.5 * u, "#2b7a4b", 1.5 * u);
    p.dot(hx, hy, 5.5 * u);
  }
  // ---- head: rotates with the body, plus its own tilt about the chin ----
  const Ah = A + headTilt, [cpx, cpy] = rotAbout([300, chin], rad(A), [300, hipY]);
  p.rot = Ah ? [rad(Ah), 300, chin, cpx - 300, cpy - chin] : null;
  hatBehind(p, o, H, 300, hc, light, thick, ow, false);
  if (o.fuzz) fuzzOn(p, o, H, 300, hc, false);
  const hp = blobPts(300, hc, H);
  p.shadedFill(hp, skin, mul(skin, SH_SKIN), light, H.a);
  p.inkRing(hp, ow, thick);
  hatOn(p, o, hp, H, 300, hc, light, seed, facing, false);
  if (o.party) partyHat(p, o, H, 300, hc, light, seed, false);
  if (o.crown) crownOn(p, o, H, 300, hc, light, false);
  if (o.beard) {
    // full beard along the jaw (kept short and tidy), a skin patch around the mouth so the mouth still reads
    const jaw = hp.filter(([, y]) => y > hc + 0.1 * HH).map(([x, y]) => [300 + (x - 300) * 1.02, hc + (y - hc) * 1.06 + 4 * u] as P2);
    if (jaw.length > 3) { jaw.sort((p1, p2) => Math.atan2(p1[1] - hc, p1[0] - 300) - Math.atan2(p2[1] - hc, p2[0] - 300)); p.poly(jaw, o.beard, ow * 0.7); }
    p.ell(300 + 8 * u * facing, hc + 20 * u, 13 * u, 7.5 * u, skin, 0);
    if (o.moustache === undefined) taper(p, [300 + 8 * u * facing - 12 * u, hc + 14 * u], [300 + 8 * u * facing + 12 * u, hc + 14 * u], 4 * u, 4 * u, o.beard);
  }
  const brim = !!o.hat && !["hair", "wig", "bonnet", "cap", "newsboy", "flight", "helmet", "kufi", "peci", "turban", "pagri", "iket", "udeng", "tengkolok", "hijab", "veil", "sanggul", "selendang", "wusha", "imperial", "flatcap", "tricorne"].includes(o.hat);
  faceFront(p, 300, hc, W, expr, facing, look, lid, brim, skin, o.moustache, o.build === "stout");
  if (o.glasses) glassesFront(p, 300, hc, W, facing);
  if (prop === "binoculars") binocs(p, 300, hc, W, facing);
  if (o.scarf) p.poly([[300 - 0.3 * W, chin - 0.02 * HH], [300 + 0.3 * W, chin - 0.02 * HH], [300 + 0.26 * W, chin + 0.1 * HH], [300 - 0.26 * W, chin + 0.1 * HH]], o.scarf, 2.4 * u);
  if (o.mask) { // a clean-room mask: from under the eyes to the chin, pleats, ties back to the hood
    const mx = 300 + 5 * u * facing, mk: P2[] = [[mx - 30 * u, hc + 9 * u], [mx + 30 * u, hc + 9 * u], [mx + 31 * u, hc + 26 * u], [mx + 18 * u, hc + 40 * u], [mx - 18 * u, hc + 40 * u], [mx - 31 * u, hc + 26 * u]];
    p.poly(mk, o.mask, 2.6 * u);
    for (const y of [17, 25]) p.stroke([[mx - 27 * u, hc + y * u], [mx + 27 * u, hc + y * u]], 1.6 * u, mul(o.mask, [0.82, 0.84, 0.88]));
  }
  if (o.hat === "helmet") bubble(p, o, 300, hc, W, HH, ow, false);
  p.rot = null;
};

export type SideOpts = {
  phase?: number; expr?: Expr; mode?: "march" | "stand" | "swing" | "push"; blink?: boolean | number; stomp?: number; pose?: number; reach?: boolean; easy?: boolean;
  /** step length as a multiple of 0.8 m (370 units): matches 1.6 m/s at 2 steps/s; scale by the view's foreshortening */
  stride?: number; light?: number; seed?: number;
  prop?: Prop;
  /** push mode: where the hands land at pose 1, in final canvas units (e.g. the swing kid's back) */
  hand?: [number, number];
};

/** two-bone leg, knee bending forward (+x) */
const ik = (hip: P2, ank: P2, l1: number, l2: number): P2 => {
  const dx = ank[0] - hip[0], dy = ank[1] - hip[1], d = clamp(Math.hypot(dx, dy), 1, l1 + l2 - 0.01);
  const A = Math.acos(clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1)), k = Math.atan2(dy, dx) - A;
  return [hip[0] + l1 * Math.cos(k), hip[1] + l1 * Math.sin(k)];
};

/** hip height of the seated kid in `swing` mode (design units); swingKid seats the torso bottom on the plank */
const SWING_HIP = 733;

/** side view facing screen-right; march footfalls land at phase 0 (near foot) and 0.5 (far foot), like the front view.
 *  The stance foot is planted: it slides back at exactly the walking speed while the hip rises and falls over it. */
export const bodySide = (p: Pen, o: Outfit, opts: SideOpts) => {
  const { phase = 0, expr = "neutral", mode = "march", blink = false, stomp = 1, pose = 0, stride = 1, light = DEF_LIGHT, seed = 1 } = opts;
  const Bd = BUILD[o.build ?? "adult"], skin = o.skin ?? SKIN, two = Math.PI * 2, lid = lidOf(blink);
  const H: Blob = { ...headBlob(seed, Bd.a, 1), asym: 0.12, rot: rad(3 + 3 * (rnd(seed, 7) - 0.5)) };
  const W = 2 * H.a, HH = 2 * H.b, u = W / 100, sole = 975, ankY = sole - 4 * u;
  const thick = thickAngle(light), ow = 5 * u;
  const legLen = (Bd.legs + 0.12) * HH - 4 * u, l1 = legLen / 2, l2 = legLen / 2;
  const nearCol = mix(o.pants, INK, 0.55), farCol = mix(o.pants, INK, 0.75), footCol = o.boots;
  type LegS = { ank: P2; pitch: number; near: boolean };
  const legs: LegS[] = [];
  let hipY = ankY - legLen * 0.995, lean = 0, nearFwd = 0;
  if (mode === "march") {
    const S = 370 * stride, liftH = Math.max(22, 40 + 70 * (stomp - 1));
    const st = (ph: number) => {
      const c = (((phase + ph) % 1) + 1) % 1;
      if (c < 0.5) { const s = c / 0.5; return { x: S / 2 - S * s, h: 0, stance: true, s }; }
      const s = (c - 0.5) / 0.5; // swing: cycloid in world space, so the foot leaves and lands at zero ground speed
      return { x: -S / 2 + S * s - (S / Math.PI) * Math.sin(2 * Math.PI * s), h: liftH * Math.sin(Math.PI * s), stance: false, s };
    };
    const nL = st(0), fL = st(0.5), stance = nL.stance ? nL : fL;
    const Leff = legLen * (1 - 0.035 * Math.sin(Math.PI * stance.s));
    hipY = ankY - Math.sqrt(Math.max(1, Leff * Leff - stance.x * stance.x));
    for (const [L, near] of [[fL, false], [nL, true]] as const)
      legs.push({ ank: [300 + L.x, ankY - L.h], pitch: L.stance ? 0 : rad(35 * Math.sin(Math.PI * L.s) * (1 - 1.6 * L.s)), near });
    lean = 4 + 3 * Math.cos(2 * two * phase); // 7 deg at contact, 1 deg at passing
    if (opts.reach) lean += 7; // leaning into a push
    nearFwd = nL.x / (S / 2);
  } else if (mode === "push") {
    // easy: someone working at a bench (a narrow stance, a slight lean), not a lunge
    const e = opts.easy ? 0.32 : 1;
    hipY = ankY - (opts.easy ? 0.97 : 0.87) * legLen;
    legs.push({ ank: [300 - 0.5 * e * legLen, ankY], pitch: rad(-8 * e), near: false }, { ank: [300 + 0.32 * e * legLen, ankY], pitch: 0, near: true });
    lean = (opts.easy ? 6 : 14) * pose;
  } else if (mode === "swing") {
    hipY = SWING_HIP;
    const a = rad(60 * pose);
    for (const [dx, near] of [[-6, false], [0, true]] as const) {
      const knee: P2 = [300 + l1 * 0.98 + dx * u, hipY + 6 * u];
      legs.push({ ank: [knee[0] + l2 * Math.sin(a), knee[1] + l2 * Math.cos(a)], pitch: -a * 0.5, near });
    }
  } else {
    legs.push({ ank: [300 - 4 * u, ankY], pitch: 0, near: false }, { ank: [300 + 4 * u, ankY], pitch: 0, near: true });
  }
  const torsoBot = hipY + 0.12 * HH, chin = torsoBot - Bd.torso * HH, hc = chin - H.b, crown = hc - H.b, hip: P2 = [300, hipY];
  p.rot = null;
  for (const L of legs) {
    const knee = mode === "swing" ? ([300 + l1 * 0.98 + (L.near ? 0 : -6 * u), hipY + 6 * u] as P2) : ik(hip, L.ank, l1, l2);
    const hp0: P2 = [300 + (L.near ? 0 : -5 * u), hipY];
    p.stroke([hp0, knee, L.ank], 5.8 * u, L.near ? nearCol : farCol);
    const c = Math.cos(L.pitch), s = Math.sin(L.pitch);
    footStroke(p, [L.ank[0] - 3 * u * c, L.ank[1] - 3 * u * s], [L.ank[0] + 13 * u * c, L.ank[1] + 13 * u * s + 0.5 * u],
      7.5 * u, L.near ? footCol : footCol === INK ? INK : shade(footCol, 0.82));
  }
  // ---- upper body leans about the hip ----
  p.rot = lean ? [rad(lean), 300, hipY] : null;
  const T: Blob = { a: (o.build === "stout" ? 0.36 : 0.31) * W, b: 0.5 * (torsoBot - (chin - 0.25 * HH)), nTop: 2.2, nBot: 2.5, egg: 0.1, asym: 0.06,
    rot: 0, noise: 0.006, seed: seed + 7 };
  const tcx = 300 + 2 * u, tcy = torsoBot - T.b, tp = blobPts(tcx, tcy, T);
  const darkCoat = lum(o.jacket) < 0.2, armCol = o.vest ? mix(o.vest, INK, 0.25) : darkCoat ? mix(o.jacket, "#ffffff", 0.3) : mix(o.jacket, INK, 0.5), farArm = o.vest ? mix(o.vest, INK, 0.5) : mix(o.jacket, INK, 0.68);
  const S: P2 = [tcx + 0.05 * T.a, chin + 0.14 * HH], aLen = 0.95 * HH;
  const swingArm = (ang: number): [P2, P2, P2] => {
    const e: P2 = [S[0] + Math.sin(ang) * aLen * 0.5, S[1] + Math.cos(ang) * aLen * 0.5], a2 = ang + rad(16) * Math.sign(ang || 1);
    return [S, e, [e[0] + Math.sin(a2) * aLen * 0.5, e[1] + Math.cos(a2) * aLen * 0.5]];
  };
  const rifle = !!o.rifle && (mode === "march" || mode === "stand");
  const B0: P2 = [tcx + 0.72 * T.a, chin + 0.58 * HH], B1: P2 = [tcx - 0.95 * T.a - 22 * u, crown - 0.4 * HH];
  let near: [P2, P2, P2], far: [P2, P2, P2] | null;
  if (mode === "swing") { near = [S, [S[0] + 12 * u, S[1] - 0.16 * HH], [300 + 6 * u, chin - 0.3 * HH]]; far = [S, [S[0] + 8 * u, S[1] - 0.18 * HH], [300 + 2 * u, chin - 0.36 * HH]]; }
  else if (mode === "push" || opts.reach) {
    const reach = 0.55 * HH + 0.45 * HH * pose;
    let hN: P2 = [S[0] + reach, S[1] + 0.06 * HH];
    if (opts.hand) {
      // target is in final canvas units; the arm is drawn inside the lean rotation, so undo it
      const th = -rad(lean), dx = opts.hand[0] - 300, dy = opts.hand[1] - hipY;
      const tg: P2 = [300 + dx * Math.cos(th) - dy * Math.sin(th), hipY + dx * Math.sin(th) + dy * Math.cos(th)];
      hN = [hN[0] + (tg[0] - hN[0]) * pose, hN[1] + (tg[1] - hN[1]) * pose];
    }
    near = [S, [(S[0] + hN[0]) / 2, (S[1] + hN[1]) / 2 + 0.06 * HH], hN];
    far = [S, [(S[0] + hN[0]) / 2 - 4 * u, (S[1] + hN[1]) / 2 - 0.02 * HH], [hN[0] - 6 * u, hN[1] - 0.08 * HH]];
  } else if (rifle) { near = [S, [S[0] - 4 * u, S[1] + 0.42 * HH], B0]; far = mode === "march" ? swingArm(rad(30) * nearFwd) : swingArm(0); }
  else if (opts.prop === "pinch") { near = [S, S, S]; far = mode === "march" ? swingArm(rad(30) * nearFwd) : null; }
  else if (opts.prop === "tuck") { near = [S, [S[0] + 0.12 * aLen, S[1] + 0.48 * aLen], [S[0] + 0.46 * aLen, S[1] + 0.3 * aLen]]; far = mode === "march" ? swingArm(rad(30) * nearFwd) : null; }
  else { near = swingArm(rad(-30) * nearFwd); far = mode === "march" ? swingArm(rad(30) * nearFwd) : null; }
  if (far) { p.stroke(curve(far[0], far[1], far[2]), 5.2 * u, farArm); p.dot(far[2][0], far[2][1], 5.5 * u); }
  if (o.pack) p.poly(rrect(tcx - 1.45 * T.a, chin - 0.06 * HH, tcx - 0.45 * T.a, torsoBot - 0.18 * HH, 8 * u), o.pack, ow * 0.8); // life-support pack on the back
  p.gradFill(tp, o.jacket, mul(o.jacket, SH_CLOTH), light);
  p.clip(tp, () => {
    if (o.belt) p.band([[tcx - 0.65 * T.a, chin - 0.05 * HH], [tcx + 0.75 * T.a, torsoBot - 0.1 * HH]], o.belt!, 5.5 * u, 1.8 * u);
    if (o.stripes) for (const yy of [chin + 0.5 * HH, torsoBot - 0.12 * HH]) p.band([[tcx - 1.6 * T.a, yy], [tcx + 1.6 * T.a, yy]], o.stripes, 0.06 * HH, 1.2 * u);
    if (o.sash) p.band([[tcx - 1.3 * T.a, torsoBot - 0.32 * HH], [tcx + 1.3 * T.a, torsoBot - 0.32 * HH]], o.sash, 0.13 * HH, 1.8 * u);
    if (o.bib) p.poly([[tcx + 0.1 * T.a, chin + 0.3 * HH], [tcx + 1.2 * T.a, chin + 0.3 * HH], [tcx + 1.2 * T.a, torsoBot + 0.04 * HH], [tcx + 0.05 * T.a, torsoBot + 0.04 * HH]], o.bib, 1.6 * u);
    if (o.braces || o.bib) p.band([[tcx + 0.1 * T.a, chin - 0.05 * HH], [tcx + 0.3 * T.a, o.bib ? chin + 0.32 * HH : torsoBot + 0.04 * HH]], o.braces ?? o.bib!, 4.5 * u, 1.4 * u);
    if (o.lapel) p.poly([[tcx + 0.55 * T.a, chin], [tcx + 1.2 * T.a, chin], [tcx + 1.2 * T.a, torsoBot + 0.04 * HH], [tcx + 0.62 * T.a, torsoBot + 0.04 * HH]], o.lapel, 1.6 * u);
    if (o.suit) { p.poly(rrect(tcx + 0.55 * T.a, chin + 0.18 * HH, tcx + 1.1 * T.a, chin + 0.36 * HH, 3 * u), "#d9dce0", 1.6 * u); p.dot(tcx + 0.5 * T.a, chin + 0.52 * HH, 3.5 * u, "#3a5aa8"); }
    else if (o.vest) { p.ell(tcx, chin + 0.16 * HH, 0.42 * T.a, 0.3 * HH, o.vest, 1.6 * u); p.stroke([[tcx + 1.05 * T.a, chin + 0.04 * HH], [tcx + 1.05 * T.a, torsoBot]], 2.4 * u, "#d8dce0"); }
    else if (!o.dress && !o.wrap) for (let i = 0; i < 3; i++) { const y = chin + 0.16 * HH + i * 0.24 * HH; p.dot(tcx + 0.8 * T.a, y, 3 * u, INK); p.dot(tcx + 0.8 * T.a, y, 2.2 * u, o.buttons ?? shade(o.jacket, 0.7)); }
  });
  p.inkRing(tp, ow, thick);
  if (rifle) {
    p.band([B0, B1], "#7a4b2a", 5 * u, 1.5 * u, "round");
    p.band([lerp2(B0, B1, 0.6), B1], "#8d949c", 2.4 * u, 1.2 * u, "round");
  }
  if (darkCoat) p.stroke(curve(near[0], near[1], near[2]), 8.4 * u, INK);
  if (opts.prop !== "pinch") { p.stroke(curve(near[0], near[1], near[2]), 5.2 * u, armCol); p.dot(near[2][0], near[2][1], 5.5 * u); }
  // ---- head ----
  const hx = 300 + 4 * u;
  hatBehind(p, o, H, hx, hc, light, thick, ow, true);
  if (o.fuzz) fuzzOn(p, o, H, hx, hc, true);
  const hp = blobPts(hx, hc, H);
  p.shadedFill(hp, skin, mul(skin, SH_SKIN), light, H.a);
  p.inkRing(hp, ow, thick);
  hatOn(p, o, hp, H, hx, hc, light, seed, 1, true);
  if (o.party) partyHat(p, o, H, hx, hc, light, seed, true);
  if (o.crown) crownOn(p, o, H, hx, hc, light, true);
  const brim = !!o.hat && !["hair", "wig", "bonnet", "cap", "newsboy", "flight", "helmet", "kufi", "peci", "turban", "pagri", "iket", "udeng", "tengkolok", "hijab", "veil", "sanggul"].includes(o.hat);
  faceSide(p, hx, hc, W, expr, lid, brim, skin, o.moustache, o.build === "stout");
  if (opts.prop === "pinch") { // the near hand pinching the nose, drawn over the face
    const N: P2 = [hx + 0.98 * H.a, hc + 0.22 * H.b], E: P2 = [S[0] + 0.42 * aLen, S[1] + 0.12 * aLen];
    if (darkCoat) p.stroke(curve(S, E, N), 8.4 * u, INK);
    p.stroke(curve(S, E, N), 5.2 * u, armCol); p.ell(N[0], N[1], 7 * u, 8 * u, skin, 2 * u);
  }
  if (o.glasses) { const u2 = W / 100; p.ell(hx + 27 * u2, hc, 11 * u2, 10 * u2, null, 2.6 * u2); p.stroke([[hx + 16 * u2, hc - 2 * u2], [hx - 10 * u2, hc - 6 * u2]], 2.4 * u2); }
  if (opts.prop === "binoculars") { const u2 = W / 100; p.poly(rrect(hx + 20 * u2, hc - 12 * u2, hx + 62 * u2, hc + 10 * u2, 6 * u2), "#2b2e36", 2.6 * u2); p.ell(hx + 62 * u2, hc - 1 * u2, 5 * u2, 10 * u2, "#7fa6c0", 2 * u2); }
  if (o.scarf) p.poly([[hx - 0.2 * W, chin - 0.02 * HH], [hx + 0.24 * W, chin - 0.02 * HH], [hx + 0.2 * W, chin + 0.1 * HH], [hx - 0.24 * W, chin + 0.12 * HH]], o.scarf, 2.4 * W / 100);
  if (o.mask) { const u2 = W / 100;
    p.poly([[hx + 6 * u2, hc + 8 * u2], [hx + 50 * u2, hc + 8 * u2], [hx + 54 * u2, hc + 24 * u2], [hx + 44 * u2, hc + 38 * u2], [hx + 12 * u2, hc + 42 * u2]], o.mask, 2.6 * u2);
    p.stroke([[hx + 8 * u2, hc + 12 * u2], [hx - 18 * u2, hc + 4 * u2]], 1.8 * u2); }
  if (o.hat === "helmet") bubble(p, o, hx + 4 * (W / 100), hc, W, HH, ow, true);
  p.rot = null;
};

/** rope + seat + seated kid on a 700 x 2300 canvas; the pivot is design (350, 20); kid drawn at 0.92 scale */
/** round spectacles on a front / 3-4 face */
const glassesFront = (p: Pen, cx: number, cy: number, W: number, facing: number) => {
  const u = W / 100, fx = cx + 7 * u * facing;
  for (const s of [-1, 1]) p.ell(fx + s * 13 * u, cy, 10 * u, 9 * u, null, 2.6 * u);
  p.stroke([[fx - 3 * u, cy - 1 * u], [fx + 3 * u, cy - 1 * u]], 2.4 * u);
};
/** binoculars held over the eyes (front view) */
const binocs = (p: Pen, cx: number, cy: number, W: number, facing: number) => {
  const u = W / 100, fx = cx + 7 * u * facing;
  for (const s of [-1, 1]) { p.poly(rrect(fx + s * 13 * u - 11 * u, cy - 14 * u, fx + s * 13 * u + 11 * u, cy + 12 * u, 5 * u), "#2b2e36", 2.6 * u); p.ell(fx + s * 13 * u, cy - 1 * u, 7 * u, 7 * u, "#7fa6c0", 2 * u); }
  p.poly(rrect(fx - 4 * u, cy - 6 * u, fx + 4 * u, cy + 4 * u, 2 * u), "#2b2e36", 1.6 * u);
};

export const swingKid = (p: Pen, o: Outfit, kick: number, expr: Expr, light = DEF_LIGHT, blink: number = 0) => {
  const rope = 1830, k = 1.1, HH = 2 * headBlob(5, BUILD[o.build ?? "adult"].a, 1).b;
  // two ropes from the pivot to the ends of a wide plank, the kid framed between them: a single rope behind the kid
  // ended at the cap and read as a hanging. Far rope behind the kid, near rope drawn over (clear of the face).
  const seat = rope + 18, x0 = 150, x1 = 550;
  p.line([[350, 20], [x0 + 16, seat + 4]], "#a07a4c", 10);
  p.poly(rrect(x0, seat, x1, seat + 36, 10), "#b5653f", 9);
  const g = p.g;
  g.save();
  g.translate(350 - 300 * k, rope + 18 - (SWING_HIP + 0.12 * HH) * k);
  g.scale(k, k);
  bodySide(new Pen(g), o, { expr, mode: "swing", pose: kick, light, seed: 5, blink });
  g.restore();
  p.line([[350, 20], [x1 - 16, seat + 4]], "#a07a4c", 10);
};

// ---------------- effects ----------------
export const fxNote = (p: Pen, kind: number, col = "#1f2a44") => {
  p.ell(70, 200, 46, 34, col, 8, 0, 360, -20);
  p.stroke([[110, 190], [110, 40]], 14);
  if (kind === 0) p.poly([[110, 40], [170, 70], [170, 110], [110, 82]], col, 8);
  else {
    p.ell(150, 170, 40, 30, col, 8, 0, 360, -20);
    p.stroke([[186, 160], [186, 20]], 14);
    p.poly([[110, 40], [186, 20], [186, 50], [110, 70]], col, 8);
  }
};

/** spark / impact star on a 500 x 500 canvas; t in 0..1 */
export const fxBurst = (p: Pen, t: number, col = "#fff3b0", rays = 10, r0 = 40, r1 = 230) => {
  const c = 250, e = 1 - (1 - t) ** 3;
  for (let i = 0; i < rays; i++) {
    const a = rad((i * 360) / rays + 7 * (i % 2)), ra = r0 + (r1 - r0) * e * (0.75 + 0.25 * (i % 2));
    p.poly([[c + r0 * 0.5 * Math.cos(a + 0.18), c + r0 * 0.5 * Math.sin(a + 0.18)], [c + ra * Math.cos(a), c + ra * Math.sin(a)],
      [c + r0 * 0.5 * Math.cos(a - 0.18), c + r0 * 0.5 * Math.sin(a - 0.18)]], col, Math.max(3, 8 * (1 - t)));
  }
  if (t < 0.5) p.ell(c, c, r0 * (1.4 - t), r0 * (1.4 - t), WHITE, 8);
};

/** water splash crown on an 800 x 800 canvas; t in 0..1 */
export const fxSplash = (p: Pen, t: number) => {
  const c = 400, size = 800, rise = Math.sin(Math.min(1, t * 1.3) * Math.PI);
  const blue = "#bfe8ff", deep = "#6cc0f0";
  if (rise > 0.02) {
    const pts: P2[] = [];
    for (let i = 0; i < 19; i++) {
      const h = (i % 2 ? 260 : 130) * rise * (0.7 + 0.3 * Math.sin(i * 1.7));
      pts.push([c - 330 + (660 * i) / 18, size - 120 - h]);
    }
    p.poly([...pts, [c + 330, size - 90], [c - 330, size - 90]], blue, 10);
    p.ell(c, size - 100, 360, 46, deep, 10);
  }
  for (let i = 0; i < 8; i++) {
    const a = rad(200 + i * 18), d = 120 + 380 * t, y = size - 160 + d * Math.sin(a) + 520 * t * t, r = 26 * (1 - t) + 6;
    if (t > 0.08 && y < size - 40) p.ell(c + d * Math.cos(a), y, r, r * 1.25, blue, 7);
  }
};

/** dust puff on a 300 x 300 canvas; t in 0..1 */
export const fxPuff = (p: Pen, t: number) => {
  for (let i = 0; i < 5; i++) {
    const a = rad(160 + i * 55), d = 40 + 70 * t, r = (34 + 20 * (i % 2)) * (1 - 0.6 * t);
    p.ell(150 + d * Math.cos(a), 180 + d * 0.45 * Math.sin(a), r, r * 0.8, `rgba(238,225,205,${(1 - t).toFixed(3)})`, 0);
  }
};

/** circling stars on a 420 x 210 canvas */
export const fxStars = (p: Pen, t: number) => {
  for (let i = 0; i < 4; i++) {
    const a = t * Math.PI * 2 + (i * Math.PI) / 2, x = 210 + 150 * Math.cos(a), y = 110 + 40 * Math.sin(a), pts: P2[] = [];
    for (let k = 0; k < 10; k++) { const r = k % 2 ? 14 : 34, b = rad(k * 36 - 90); pts.push([x + r * Math.cos(b), y + r * Math.sin(b)]); }
    p.poly(pts, "#ffd84a", 6);
  }
};

/** three jittering strain ticks on a 300 x 300 canvas */
export const fxCreak = (p: Pen, t: number) => {
  const j = 6 * Math.sin(t * 40);
  for (const a of [-30, 0, 30]) {
    const b = rad(a - 90);
    p.stroke([[150 + 70 * Math.cos(b) + j, 230 + 70 * Math.sin(b)], [150 + 100 * Math.cos(b) + 10 + j, 230 + 100 * Math.sin(b)],
      [150 + 130 * Math.cos(b) + j, 230 + 130 * Math.sin(b)]], 10);
  }
};

/** flat water ring (drawn top-down) on a 600 x 600 canvas; t in 0..1 */
export const fxRing = (p: Pen, t: number) => {
  // thin light water rings (white crest, pale blue trailing rings), thinning as they spread
  const g = p.g;
  for (let k = 0; k < 3; k++) {
    const u = t - k * 0.22;
    if (u <= 0 || u >= 1) continue;
    g.beginPath(); g.ellipse(300, 300, 60 + 230 * u, 60 + 230 * u, 0, 0, Math.PI * 2);
    g.strokeStyle = k === 0 ? "#f6fcff" : "#cfe8fa"; g.lineWidth = 9 * (1 - u) + 3; g.stroke();
  }
};

/** text-free sign on a 700 x 520 canvas: "no marching in step on the bridge". A bridge (deck + arch + piers), four
 *  identical pairs of marching legs in the same stride (in step), a bold red X over all of it. */
export const fxSign = (p: Pen) => {
  const g = p.g, RED = "#d42f2f";
  p.poly(rrect(14, 14, 686, 506, 40), "#f6ecd2", 0);
  p.poly(rrect(14, 14, 686, 506, 40), null, 14);
  // bridge: deck, stone arch underneath, two piers
  p.poly(rrect(70, 352, 630, 384, 8), "#8a5a3a", 9);
  g.beginPath(); g.moveTo(112, 470); g.quadraticCurveTo(350, 300, 588, 470);
  g.strokeStyle = INK; g.lineWidth = 16; g.lineCap = "round"; g.stroke();
  for (const x of [88, 612]) p.poly(rrect(x - 16, 384, x + 16, 470, 4), "#8a5a3a", 9);
  // four identical soldiers' legs mid-stride: same leg forward on every one = in step
  for (const x of [150, 278, 406, 534]) {
    p.poly(rrect(x - 30, 150, x + 30, 214, 14), "#357650", 9);                  // coat hem
    p.stroke([[x - 8, 210], [x + 34, 262], [x + 46, 338]], 15, INK);           // front leg
    p.stroke([[x + 6, 210], [x - 12, 274], [x - 36, 336]], 15, INK);           // back leg
    p.poly(rrect(x + 30, 330, x + 74, 350, 9), INK, 0);                          // boots point forward
    p.poly(rrect(x - 52, 328, x - 8, 348, 9), INK, 0);
  }
  // big red X
  for (const [a, b] of [[[96, 70], [604, 452]], [[604, 70], [96, 452]]] as [[number, number], [number, number]][]) {
    p.stroke([a, b], 58, "#ffffff");
    p.stroke([a, b], 42, RED);
  }
};

/** soft cartoon cloud on a 600 x 300 canvas */
export const fxCloud = (p: Pen, seed: number) => {
  const blobs: [number, number, number][] = [[150, 190, 80], [250, 150, 105], [360, 160, 95], [450, 195, 70], [300, 210, 90]];
  for (const [x, y, r] of blobs) p.ell(x + ((seed * 37) % 20) - 10, y, r, r * 0.8, "#ffffff", 0);
  p.ell(300, 235, 230, 40, "#ffffff", 0);
};

/** cast shadow on a 128 x 256 canvas: dark soft contact pool at the feet (y 205) and a softer tail that runs up the
 *  canvas = away from the sun, fading with distance; multiply colour (sRGB-encoded linear ratio), white = no change */
export const fxShadow = (p: Pen, col: string) => {
  const g = p.g;
  g.fillStyle = WHITE; g.fillRect(0, 0, 128, 256);
  g.save(); g.filter = "blur(9px)";
  const lg = g.createLinearGradient(0, 205, 0, 22);
  lg.addColorStop(0, mix(col, WHITE, 0.08)); lg.addColorStop(0.55, mix(col, WHITE, 0.3)); lg.addColorStop(1, mix(col, WHITE, 0.85));
  g.fillStyle = lg;
  g.beginPath(); g.moveTo(40, 205); g.bezierCurveTo(36, 120, 46, 50, 64, 30); g.bezierCurveTo(82, 50, 92, 120, 88, 205); g.closePath(); g.fill();
  g.fillStyle = col; g.beginPath(); g.ellipse(64, 205, 30, 17, 0, 0, Math.PI * 2); g.fill();
  g.restore();
};

/** tight contact shadow right under the feet on a 128 x 128 canvas: dark core, short fall-off (multiply colour) */
export const fxContact = (p: Pen, col: string) => {
  const g = p.g;
  g.fillStyle = WHITE; g.fillRect(0, 0, 128, 128);
  const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  for (const [r, k] of [[0, 0], [0.32, 0.02], [0.5, 0.22], [0.66, 0.58], [0.82, 0.88], [1, 1]] as const) gr.addColorStop(r, mix(col, WHITE, k));
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
};

/** floating wooden plank, side-on, on a 320 x 110 canvas */
export const fxPlank = (p: Pen) => {
  p.poly(rrect(14, 30, 306, 78, 10), "#a8744a", 9);
  p.line([[40, 46], [150, 44], [270, 50]], "#7d5234", 4);
  p.line([[60, 62], [200, 64], [284, 60]], "#7d5234", 4);
  p.dot(36, 54, 5, INK); p.dot(284, 54, 5, INK);
};

/** floating marching drum (no text) on a 260 x 240 canvas: white shell, red hoops, ink zig-zag cord */
export const fxDrum = (p: Pen) => {
  p.poly(rrect(40, 70, 220, 190, 16), "#f1ece0", 9);
  p.poly(rrect(32, 58, 228, 86, 12), "#c9373a", 8);
  p.poly(rrect(32, 176, 228, 204, 12), "#c9373a", 8);
  p.line([[52, 88], [82, 172], [112, 88], [142, 172], [172, 88], [202, 172]], INK, 6);
  p.ell(130, 58, 98, 18, "#f7f3ea", 8);
};

/** soft ground contact blob on a 128 x 128 canvas, multiply colour (sRGB-encoded linear ratio) in the centre */
export const fxBlob = (p: Pen, col: string) => {
  const g = p.g;
  g.fillStyle = WHITE; g.fillRect(0, 0, 128, 128);
  // soft contact shadow: flat core, then a long smooth (roughly gaussian) fall-off to white = no change
  const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  for (const [r, k] of [[0, 0], [0.5, 0.04], [0.64, 0.18], [0.76, 0.42], [0.87, 0.72], [0.95, 0.92], [1, 1]] as const) gr.addColorStop(r, mix(col, WHITE, k));
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
};

/** seated figure seen from behind (audience in front of the wayang screen): torso, shoulders, the back of the head
 *  with its hair / headcloth; no face. Same canvas as bodyFront (600 x 1000, seat at the sole line). */
export const bodyBack = (p: Pen, o: Outfit, opts: { light?: number; seed?: number; lean?: number } = {}) => {
  const light = opts.light ?? DEF_LIGHT, seed = opts.seed ?? 1, Bd = BUILD[o.build ?? "adult"];
  const H = headBlob(seed, Bd.a, 0), W = 2 * H.a, HH = 2 * H.b, u = W / 100, thick = thickAngle(light), ow = 5 * u;
  const sole = 975, torsoBot = sole - 0.15 * HH, chin = torsoBot - Bd.torso * HH, hc = chin - H.b + 0.08 * HH;
  p.rot = opts.lean ? [rad(opts.lean), 300, torsoBot] : null;
  const T: Blob = { a: ((Bd.tw / 2) * W) / 1.0, b: 0.5 * (torsoBot - (chin - 0.25 * HH)), nTop: 2.4, nBot: 2.0, egg: 0.1, asym: 0, rot: 0, noise: 0.006, seed: seed + 7 };
  const body = o.dress ?? o.jacket;
  const tp = blobPts(300, torsoBot - T.b, T);
  p.gradFill(tp, o.jacket, mul(o.jacket, SH_CLOTH), light); p.inkRing(tp, ow, thick);
  { const lap = ellPts(300, sole - 0.06 * HH, T.a * 1.35, 0.12 * HH, 180, 360); p.poly(lap, body, ow * 0.8); }
  const hp = blobPts(300, hc, H);
  const hairC = o.hat === "hijab" || o.hat === "veil" || o.hat === "iket" || o.hat === "peci" || o.hat === "udeng" || o.hat === "kufi" || o.hat === "turban" ? (o.cap ?? "#2a2020") : (o.hair ?? "#1d1512");
  if (o.hat === "hijab" || o.hat === "veil") {
    const dr: P2[] = [[300 - H.a * 1.15, hc], [300 - H.a * 1.35, chin + 0.35 * HH], [300 + H.a * 1.35, chin + 0.35 * HH], [300 + H.a * 1.15, hc]];
    p.shadedFill(dr, hairC, mul(hairC, SH_CLOTH), light, H.a * 1.3); p.poly(dr, null, ow * 0.8);
  }
  p.shadedFill(hp, hairC, mul(hairC, SH_FELT), light, H.a); p.inkRing(hp, ow, thick);
  if (o.hat === "peci") p.poly([[300 - 0.47 * W, hc - 0.2 * HH], [300 - 0.43 * W, hc - 0.48 * HH], [300 + 0.43 * W, hc - 0.48 * HH], [300 + 0.47 * W, hc - 0.2 * HH]], "#1f1c22", ow);
  if (o.hat === "iket") for (const sd of [-1, 1]) p.poly([[300 + sd * 0.1 * W, hc + 0.02 * HH], [300 + sd * 0.3 * W, hc + 0.2 * HH], [300 + sd * 0.05 * W, hc + 0.16 * HH]], shade(hairC, 0.8), 2 * u);
  if (o.hat === "sanggul") p.ell(300, hc + 0.2 * HH, 0.22 * W, 0.16 * HH, hairC, ow * 0.8);
  p.rot = null;
};
