// Our cast as lit flat cards in the 3D world (pool / actor / fx machinery from the bridge, Midway and Nusantara
// shorts) and who walks where in every shot of "The Two Missing Digits": office workers hurrying with printouts under a
// board blinking 99, 1960s programmers past the tape drives and a punch card held up, a man walking up to his station
// wagon as the odometer rolls over, a worker among screens gone sepia, a couple under flickering street lamps, retired
// programmers walking back to work, a family with a trolley of water and a generator, an official climbing the
// airstairs, a New Year's crowd in party hats under fireworks, a video-store receipt that runs across the floor, a
// gambler as the slot machines go dark, programmers going home at dawn with coffee, a young programmer circling a date.
// Generic people: no likenesses.
import * as THREE from "three";
import { Pen, bodyFront, bodySide, Outfit, Expr, FrontOpts, SideOpts, fxContact, fxShadow } from "./toon";
import { fxCoffee } from "./fx_wtc";
import { fxPrintout, fxBoard99, fxCardTray, fxPunchCard, fxOdometer, fxGenerator, fxGroceryBag, fxLunchbox, fxBinders, fxTape, fxReceipt, fxCoins, fxFirework, fxTrail, fxConfetti, fxMarker, fxCircle } from "./fx_y2k";
import { FPS, SHOTS, V3, clamp01, Light, rel, smooth, MAIN, MARKET, MFRAME, OFFICE, VIDEO, SLOTS, SERVER, SUBURB, WALLST, AIRPORT, SF, STAIR_X,
  WALKS, walkAt, walkDir, walkPhase, walkSense, lopeAt, shotSpan, T_CARD, T_ROLL, T_SEPIA0, T_FLICK0, T_FLICK1, T_MIDNIGHT, T_RECEIPT, T_DARK, T_CIRCLE } from "./story";
import { SPOTS } from "./sets";
import { NOINK } from "./ink";
import { cardShade, blobMaterial, CARD_K } from "./cardshade";

// ---------------- canvas pool ----------------
type Entry = { cv: HTMLCanvasElement; tex: THREE.CanvasTexture; w: number; h: number };
export type Req = { key: string; w: number; h: number; k: number; draw: (p: Pen) => void; tex?: THREE.CanvasTexture };
const makeEntry = (w: number, h: number): Entry => {
  const cv = document.createElement("canvas"); cv.width = w; cv.height = h;
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  return { cv, tex, w, h };
};
export class Pool {
  private live = new Map<string, Entry>(); private free: Entry[] = []; private reqs: Req[] = [];
  req(key: string, w: number, h: number, k: number, draw: (p: Pen) => void) { const r: Req = { key: `${w}x${h}|${key}`, w, h, k, draw }; this.reqs.push(r); return r; }
  flush() {
    const want = new Map<string, Req[]>();
    for (const r of this.reqs) { const l = want.get(r.key); if (l) l.push(r); else want.set(r.key, [r]); }
    for (const [key, e] of this.live) if (!want.has(key)) { this.live.delete(key); this.free.push(e); }
    for (const [key, rs] of want) {
      let e = this.live.get(key);
      if (!e) {
        const r = rs[0], i = this.free.findIndex((x) => x.w === r.w && x.h === r.h);
        e = i >= 0 ? this.free.splice(i, 1)[0] : makeEntry(r.w, r.h);
        const g = e.cv.getContext("2d")!;
        g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, e.w, e.h); g.setTransform(r.k, 0, 0, r.k, 0, 0);
        r.draw(new Pen(g)); e.tex.needsUpdate = true; this.live.set(key, e);
      }
      for (const r of rs) r.tex = e.tex;
    }
    this.reqs = [];
  }
}
const blank = (() => { const c = document.createElement("canvas"); c.width = c.height = 2; return new THREE.CanvasTexture(c); })();
export const SU = 0.00216; // metres per design unit
const BODY = (() => { const g = new THREE.PlaneGeometry(600 * SU, 1000 * SU); g.translate(0, (975 - 500) * SU, 0); return g; })();
const CARD = new THREE.PlaneGeometry(1, 1);
export class Actor {
  mesh: THREE.Mesh; mat: THREE.MeshLambertMaterial; dmat: THREE.MeshDepthMaterial; r: Req | null = null;
  constructor(parent: THREE.Object3D) {
    this.mat = cardShade(new THREE.MeshLambertMaterial({ map: blank, alphaTest: 0.5, side: THREE.DoubleSide }));
    this.dmat = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: blank, alphaTest: 0.5, side: THREE.DoubleSide });
    this.mesh = new THREE.Mesh(BODY, this.mat); this.mesh.customDepthMaterial = this.dmat;
    this.mesh.onBeforeRender = (r) => { const rt = r.getRenderTarget(); CARD_K.uPx.value = (rt ? rt.height : r.domElement.height) / 1920; };
    this.mesh.castShadow = false; this.mesh.receiveShadow = true; this.mesh.visible = false;
    this.mesh.rotation.order = "YXZ"; this.mesh.renderOrder = 1; this.mesh.layers.set(NOINK);
    parent.add(this.mesh);
  }
  bind() { const t = this.r?.tex; if (t) { this.mat.map = t; this.dmat.map = t; } }
}
export class Fx {
  mesh: THREE.Mesh; mat: THREE.MeshBasicMaterial; soft: THREE.MeshBasicMaterial; blob: THREE.MeshBasicMaterial; r: Req | null = null;
  constructor(parent: THREE.Object3D) {
    this.mat = new THREE.MeshBasicMaterial({ map: blank, alphaTest: 0.5, side: THREE.DoubleSide });
    this.soft = new THREE.MeshBasicMaterial({ map: blank, transparent: true, depthWrite: false, alphaTest: 0.02, side: THREE.DoubleSide });
    this.blob = blobMaterial(blank);
    this.mesh = new THREE.Mesh(CARD, this.mat); this.mesh.visible = false; this.mesh.layers.set(NOINK);
    parent.add(this.mesh);
  }
  /** depth: a soft card that still writes depth (far smoke over the sky: otherwise the depth of field reads the sky's
   *  depth behind it and blurs it away to a faint ring) */
  use(soft: boolean, glow: number, opacity: number, fogged: boolean, depth = false) {
    const m = soft ? this.soft : this.mat;
    this.mesh.material = m; m.color.setScalar(glow); m.fog = fogged;
    if (soft) { this.soft.opacity = opacity; this.soft.depthWrite = depth; }
  }
  bind() {
    const t = this.r?.tex; if (!t) return;
    if (this.r!.key.includes("|blob|")) {
      if (t.generateMipmaps) { t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; t.needsUpdate = true; }
      this.blob.map = t; this.mesh.material = this.blob; this.mesh.renderOrder = 0.5;
    } else { this.mat.map = t; this.soft.map = t; this.mesh.renderOrder = this.mesh.material === this.soft ? 2 : 0; }
  }
}

// ---------------- placements ----------------
export type Place = { key: string; draw: (p: Pen) => void; x: number; y: number; z: number; scale?: number; mirror?: boolean; yaw?: number; size?: [number, number, number]; card?: [number, number] };
export type FxPlace = { key: string; cw: number; ch: number; draw: (p: Pen) => void; x: number; y: number; z: number; w: number; h: number;
  flat?: boolean; rot?: number; soft?: boolean; glow?: number; opacity?: number; nofog?: boolean; face?: number; depth?: boolean };
export type CamInfo = { pos: THREE.Vector3; right: THREE.Vector3; sun: THREE.Vector3 };
export type Stage = { places: Place[]; fx: FxPlace[] };
export type Seat = { pos: V3; plane: string; idx: number; scale: number };

const hh = (i: number, s = 0) => { const v = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v); };
const q = (v: number, n = 120) => Math.round(v * n) / n;
const tmp = new THREE.Vector3();
const tier = (d: number): [number, number, number] =>
  d < 3.2 ? [1800, 3000, 3.0] : d < 6.5 ? [1080, 1800, 1.8] : d < 16 ? [480, 800, 0.8] : d < 40 ? [240, 400, 0.4] : [120, 200, 0.2];
let SUN = new THREE.Vector3(0.5, 0.7, -0.4);
let LNAME: Light = "day";
const light2D = (cam: CamInfo, mirror: boolean) => {
  const sx = SUN.dot(cam.right) * (mirror ? -1 : 1), sy = -SUN.y;
  return Math.round(Math.atan2(sy, sx) / (Math.PI / 4)) * (Math.PI / 4);
};
/** facing for someone at (x, z) looking along (dx, dz): side view + mirror flag */
const viewOf = (cam: CamInfo, x: number, z: number, dx: number, dz: number) => {
  const tx = cam.pos.x - x, tz = cam.pos.z - z, tl = Math.hypot(tx, tz) || 1, c = (tx * dx + tz * dz) / tl;
  return { side: c < 0.57, mirror: dx * cam.right.x + dz * cam.right.z < 0 };
};
const LEAD = 2 / FPS, LID = [0.5, 1, 1, 0.5];
const lidAt = (t: number, i: number) => {
  const f = Math.round(t * FPS);
  let s = Math.round(-60 * hh(i, 9));
  for (let n = 0; s <= f && n < 400; n++) { const k = f - s; if (k >= 0 && k < 4) return LID[k]; s += Math.round(15 + 54 * hh(i * 31 + n, 13)); }
  return 0;
};
const fkey = (o: object) => JSON.stringify(o, (_k, v) => (typeof v === "number" ? q(v) : v));
type Who = { i: number; o: Outfit; okey: string };
const person = (cam: CamInfo, who: Who, x: number, y: number, z: number, view: { side: boolean; mirror: boolean }, fo: FrontOpts, so: SideOpts, scale = 1): Place => {
  const d = cam.pos.distanceTo(tmp.set(x, y + 1.2 * scale, z)) / scale;
  const [w, h, k] = tier(d);
  const mirror = view.side && view.mirror, light = light2D(cam, mirror), seed = (who.i % 7) + 1;
  const f2: FrontOpts = { ...fo, light, seed }, s2: SideOpts = { ...so, light, seed };
  const key = view.side ? `S|${who.okey}|${fkey(s2)}` : `F|${who.okey}|${fkey(f2)}`;
  return { key, x, y, z, scale, mirror, draw: (p) => (view.side ? bodySide(p, who.o, s2) : bodyFront(p, who.o, f2)), size: [w, h, k] };
};

const CONTACT: Record<Light, [number, number, number]> = { day: [0.2, 0.21, 0.33], map: [0.2, 0.21, 0.33], golden: [0.24, 0.2, 0.33], dawn: [0.24, 0.2, 0.33], night: [0.12, 0.12, 0.24],
  interior: [0.22, 0.2, 0.3], grey: [0.26, 0.27, 0.33], snow: [0.36, 0.4, 0.6], moon: [0.05, 0.05, 0.07] };
const toSrgb = (v: number) => { const c = clamp01(v); return c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055; };
const hexOf = (c: [number, number, number], k: number) => "#" + c.map((v) => Math.round(255 * toSrgb(1 - (1 - v) * k)).toString(16).padStart(2, "0")).join("");
/** contact blob (and, in daylight and on the airless Moon, a long cast shadow away from the sun) */
let NOBLOB = false, NOCAST = false;
const blob = (out: Stage, x: number, y: number, z: number, sc = 1) => {
  if (NOBLOB) return;
  const hl = Math.hypot(SUN.x, SUN.z) || 1, ox = -SUN.x / hl, oz = -SUN.z / hl, rot = Math.atan2(-ox, -oz);
  if ((LNAME === "day" || LNAME === "moon") && !NOCAST) {
    const el = Math.asin(Math.min(0.99, Math.max(0.1, SUN.y)));
    const len = Math.min(2.4, Math.max(0.5, 1.6 / Math.tan(el))) * sc, h = len + 0.55 * sc, c = 0.3 * h, tc = hexOf(LNAME === "moon" ? [0.16, 0.16, 0.2] : [0.5, 0.5, 0.6], 1);
    out.fx.push({ key: `blob|shadow|${tc}`, cw: 128, ch: 256, draw: (p) => fxShadow(p, tc), x: x + ox * c, y: y + 0.018, z: z + oz * c, w: 0.72 * sc, h, flat: true, rot });
  }
  const cc = hexOf(CONTACT[LNAME], 1);
  out.fx.push({ key: `blob|contact|${cc}`, cw: 128, ch: 128, draw: (p) => fxContact(p, cc), x, y: y + 0.022, z, w: 0.52 * sc, h: 0.4 * sc, flat: true, rot });
};

// ---------------- outfits (generic Americans of the 1960s, 1999 and today: no likenesses) ----------------
const SKW = ["#f2c9a8", "#e8bf98", "#f0caa0", "#e2b48c", "#f6d2b2"];
const SKB = ["#8a5a3c", "#6e4630", "#9a6a48", "#5e3c28", "#7a4e34"];
const SKA = ["#e8c49a", "#dcb48a"];
const HAIR = ["#2a201a", "#5a3b2a", "#8a5a3a", "#c9a46a", "#3a2a20", "#7a6a5a", "#1a1614"];
const GREY = ["#d8d8d4", "#c4c4c0", "#e8e6e0", "#b0aeaa"];
const skinOf = (v: number) => (v % 5 === 2 ? SKB[v % 5] : v % 7 === 4 ? SKA[v % 2] : SKW[v % 5]);
const TIES = ["#7a2a2a", "#2a4a7a", "#3a3a3a", "#6a5a2a", "#4a2a5a"];
const JEANS = ["#3a4a6a", "#4a5a7a", "#2e3a52"];
/** 1999: denim jackets, windbreakers, flannel, sweaters; jeans; sneakers */
const casual90 = (v: number): Outfit => ({ jacket: ["#4a6a9a", "#2a6a6a", "#8a3a3a", "#5a4a7a", "#c8a85a", "#3a5a3a"][v % 6], pants: JEANS[v % 3], boots: ["#f2f0ea", "#2a2420", "#e8e4dc"][v % 3],
  hat: v % 4 === 1 ? "cap" : "hair", cap: ["#1e2a4a", "#2a5a3a", "#2a2a30"][v % 3], hair: HAIR[(v + 1) % 7], skin: skinOf(v + 2), ...(v % 5 === 3 ? { glasses: true } : {}) });
/** 1999: blazers and sweaters in teal, plum, coral, slacks */
const woman90 = (v: number): Outfit => ({ jacket: ["#2a8a8a", "#7a3a6a", "#d8705a", "#3a5a9a", "#e8d8b8"][v % 5], pants: ["#2a2a34", "#3a4a6a", "#5a4a40"][v % 3], boots: "#2a2024",
  hat: "hair", hair: HAIR[(v + 3) % 7], skin: skinOf(v + 1) });
/** office suits */
const S90 = ["#2a3040", "#3a3c44", "#1e2028", "#4a4e58", "#2e3a52", "#5a5650"];
const suit90 = (v: number): Outfit => ({ jacket: S90[v % 6], pants: S90[v % 6], boots: "#171518", tie: TIES[v % 5], shirt: ["#f4f6f8", "#cfdcec", "#f2f0ea"][v % 3],
  hat: "hair", hair: HAIR[v % 7], skin: skinOf(v), ...(v % 5 === 3 ? { glasses: true } : {}), ...(v % 6 === 4 ? { build: "stout" as const } : {}) });
/** the 1960s computer room: white shirts, thin dark ties, dark slacks, short hair, heavy glasses */
const prog60 = (v: number): Outfit => ({ jacket: "#f4f4ee", shirt: "#f4f4ee", tie: ["#1e2230", "#3a2a2a", "#2a3a4a"][v % 3], pants: ["#3a3c44", "#4a4a50", "#2e3240"][v % 3], boots: "#171518",
  hat: "hair", hair: HAIR[(v * 2) % 7], skin: skinOf(v + 1), ...(v % 2 === 0 ? { glasses: true } : {}) });
/** a 1960s woman programmer: a shirtwaist dress, a cardigan */
const woman60 = (v: number): Outfit => ({ jacket: ["#e8d8a8", "#c8d8e8", "#e8c8c0"][v % 3], dress: ["#4a6a8a", "#8a4a4a", "#5a7a5a"][v % 3], pants: "#e8d8c8", boots: "#2a2024", hat: "hair", hair: HAIR[(v + 4) % 7], skin: skinOf(v + 3) });
/** retired programmers called back: grey hair, cardigans over shirts, slacks, glasses */
const retiree = (v: number): Outfit => ({ jacket: ["#7a5a3a", "#5a6a4a", "#8a3a3a", "#6a6a74"][v % 4], vest: ["#f2f0ea", "#cfdcec", "#e8e2d2"][v % 3], pants: ["#5a5650", "#3a3c44", "#8a7a62"][v % 3], boots: "#2a2024",
  hat: "hair", hair: GREY[v % 4], skin: skinOf(v + 2), glasses: v % 3 !== 1, ...(v % 3 === 2 ? { build: "stout" as const } : {}) });
/** hi-vis ground crew */
const crew = (v: number): Outfit => ({ jacket: "#f2902a", vest: "#3a4a6a", pants: "#2e3a52", boots: "#1e1a1c", hat: v % 2 ? "cap" : "hair", cap: "#2a2a30", hair: HAIR[v % 7], skin: skinOf(v + 1) });
/** a winter night out: coats and scarves, a party hat */
const party = (v: number): Outfit => ({ ...(v % 2 ? woman90(v) : casual90(v)), scarf: ["#c8302a", "#e8e2d2", "#2a4a7a", "#e8c23a"][v % 4], party: ["#e8302a", "#3a7ad8", "#f2c43a", "#3ac84a", "#c83ab8"][v % 5], hat: "hair" });
/** today: hoodies, puffer jackets, sneakers */
const today = (v: number): Outfit => ({ jacket: ["#2a2a30", "#6a7a8a", "#c8602a", "#3a5a4a", "#e8e4dc", "#5a4a7a"][v % 6], pants: ["#2a2a34", "#3a4a6a", "#6a6a70"][v % 3], boots: ["#f2f0ea", "#2a2420"][v % 2],
  hat: "hair", hair: HAIR[(v + 5) % 7], skin: skinOf(v + 5), ...(v % 5 === 2 ? { glasses: true } : {}) });
/** ground height above the set's base level under (x, z): pavements, kerbs, driveways */
const dyOf = (id: number) => {
  const set = SHOTS[id - 1].set;
  if (set === "main") return (x: number, _z: number) => (Math.abs(Math.abs(x - MAIN[0]) - 12) <= 3 ? 0.2 : 0.04);
  if (set === "sf") return (x: number, _z: number) => (Math.abs(Math.abs(x - SF[0]) - 10.5) <= 2.5 ? 0.2 : 0.04);
  if (set === "wallst") return (x: number, _z: number) => (Math.abs(Math.abs(x - WALLST[0]) - 6.5) <= 1.5 ? 0.2 : 0.04);
  if (set === "suburb") return (x: number, z: number) => { const dz = z - SUBURB[2]; if (Math.abs(dz - 4.1) <= 1 || Math.abs(dz + 6.1) <= 1) return 0.16; if (dz > 5.1 && dz < 14.1 && Math.abs(((x - SUBURB[0] + 109.8) % 20 + 30) % 20 - 10) < 1.6) return 0.12; return dz > 5.1 || dz < -7.1 ? 0.1 : 0.04; };
  if (set === "market") return (x: number, z: number) => (z - MARKET[2] > 25.9 && z - MARKET[2] < 30 ? 0.16 : 0.04);
  if (set === "airport") return (_x: number, _z: number) => 0.04;
  return (_x: number, _z: number) => 0;
};
let DY = (_x: number, _z: number) => 0;
// ---------------- helpers ----------------
const front = { side: false, mirror: false };
/** a character card with a contact blob */
const stand = (out: Stage, cam: CamInfo, who: Who, p: V3, fo: FrontOpts, sc = 1, so: SideOpts = {}, view = front, shadow = true) => {
  const y = p[1] + DY(p[0], p[2]);
  out.places.push(person(cam, who, p[0], y, p[2], view, fo, so, sc));
  if (shadow) blob(out, p[0], y, p[2], sc);
};
const W2 = (o: Outfit, i: number, key: string): Who => ({ i, o, okey: key });
/** no long coat-dress: for anyone seen both in profile and from the front in one shot (the profile card draws no dress) */
const slacks = (o: Outfit): Outfit => ({ ...o, dress: undefined });
const toCam = (cam: CamInfo, p: V3): [number, number] => { const dx = cam.pos.x - p[0], dz = cam.pos.z - p[2], L = Math.hypot(dx, dz) || 1; return [dx / L, dz / L]; };
/** a walker heading along dir at v m/s: side view (planted stride) or front view; lope = the lunar hop on every step */
const walker = (out: Stage, cam: CamInfo, t: number, who: Who, p: V3, dir: [number, number], v: number, moving: boolean, fo: FrontOpts = {}, sc = 1, phOff?: number, hold = false, lope = false, so2: Partial<SideOpts> = {}) => {
  const view = viewOf(cam, p[0], p[2], dir[0], dir[1]);
  const [cx, cz] = toCam(cam, p), c = cx * dir[0] + cz * dir[1], fsh = Math.sqrt(Math.max(0, 1 - c * c));
  const off = phOff ?? hh(who.i, 3), ph = q(walkPhase(t, off), 30), hop = lope && moving ? lopeAt(t, off) : 0, P: V3 = [p[0], p[1] + hop, p[2]];
  if (view.side) stand(out, cam, who, P, fo, sc, { mode: moving ? "march" : "stand", phase: ph, stride: Math.max(0.2, (v * fsh) / 1.6 / sc), expr: fo.expr, blink: fo.blink, prop: hold ? "tuck" : undefined, ...so2 }, view, false);
  else {
    const lat = dir[0] * cam.right.x + dir[1] * cam.right.z;
    stand(out, cam, who, P, { mode: moving ? "march" : "stand", lift: lope ? 30 : 38, phase: ph, facing: lat > 0.4 ? 1 : lat < -0.4 ? -1 : 0, ...fo, ...(hold ? { prop: "hands" as const } : {}) }, sc, {}, view, false);
  }
  blob(out, p[0], p[1] + DY(p[0], p[2]), p[2], sc * (1 - 1.5 * hop));
  return view;
};
/** a follower's spot: back metres behind the lead, side metres to the lead's left (+) */
const follow = (P: V3, d: [number, number], back: number, side: number, y = P[1]): V3 => [P[0] - d[0] * back + d[1] * side, y, P[2] - d[1] * back - d[0] * side];
/** an fx card riding with someone: near = toward the camera, lat = screen-right, up = height */
const carry = (out: Stage, cam: CamInfo, key: string, cw: number, ch: number, draw: (p: Pen) => void, p: V3, up: number, w: number, h: number, near = 0.18, lat = 0, extra: Partial<FxPlace> = {}) => {
  const [cx, cz] = toCam(cam, p);
  out.fx.push({ key, cw, ch, draw, x: p[0] + cx * near + cam.right.x * lat, y: p[1] + DY(p[0], p[2]) + up, z: p[2] + cz * near + cam.right.z * lat, w, h, ...extra });
};
const screenFwd = (cam: CamInfo, d: [number, number]) => Math.sign(d[0] * cam.right.x + d[1] * cam.right.z) || 1;
/** something carried in the tucking hand of a walker drawn with hold = true (mirrored to lead with the walker) */
const held = (out: Stage, cam: CamInfo, view: { side: boolean }, key: string, cw: number, ch: number, draw: (p: Pen) => void, P: V3, d: [number, number], w: number, h: number) => {
  const sf = screenFwd(cam, d), ww = view.side && sf < 0 ? -w : w;
  if (view.side) carry(out, cam, key, cw, ch, draw, P, 1.0, ww, h, 0.22, 0.22 * sf); else carry(out, cam, key, cw, ch, draw, P, 0.95, w, h, 0.24, 0);
};

// ---------------- the shots ----------------
type Item = { key: string; cw: number; ch: number; draw: (p: Pen) => void; up: number; w: number; h: number; near?: number; lat?: number };
/** two-armed carries (front: both hands; profile: tucked) */
const ARMFUL = {
  printout: (sk: string): Item => ({ key: "print" + sk, cw: 300, ch: 260, draw: (p) => fxPrintout(p, sk), up: 0.95, w: 0.56, h: 0.48, near: 0.3 }),
  tray: (sk: string): Item => ({ key: "tray" + sk, cw: 300, ch: 170, draw: (p) => fxCardTray(p, sk), up: 1.0, w: 0.56, h: 0.32, near: 0.3 }),
  generator: (sk: string): Item => ({ key: "gen" + sk, cw: 300, ch: 240, draw: (p) => fxGenerator(p, sk), up: 0.82, w: 0.6, h: 0.48, near: 0.3 }),
  bag: (sk: string): Item => ({ key: "bag" + sk, cw: 220, ch: 260, draw: (p) => fxGroceryBag(p, sk), up: 0.98, w: 0.42, h: 0.5, near: 0.3 }),
};
const lug = (out: Stage, cam: CamInfo, it: Item, P: V3) => carry(out, cam, it.key, it.cw, it.ch, it.draw, P, it.up, it.w, it.h, it.near ?? 0.26, it.lat ?? 0);
export const stage = (id: number, t: number, cam: CamInfo): Stage => {
  const out: Stage = { places: [], fx: [] };
  const s = SHOTS[id - 1];
  LNAME = s.light; SUN = cam.sun.clone().normalize(); NOBLOB = false; NOCAST = s.light === "interior" || s.light === "night"; DY = dyOf(id);
  const [fa] = shotSpan(id), T0 = fa / FPS;
  const B = (i: number) => lidAt(t, i);
  const facing = (k: number) => (k % 2 ? 1 : -1) as 1 | -1;
  const P = WALKS[id] ? walkAt(id, t) : ([0, 0, 0] as V3), d = WALKS[id] ? walkDir(id) : ([0, 1] as [number, number]), mv = WALKS[id] ? walkSense(id, t) !== 0 : false;
  const stopT = WALKS[id]?.stop !== undefined ? T0 + (WALKS[id].delay ?? 0) + WALKS[id].stop! / WALKS[id].v : 1e9;
  const line = (G: [number, number, Outfit, Expr][], base: number, v: number, seed: number, items: (Item | null)[] = [], hold: boolean[] = [], fo: Partial<FrontOpts> = {}) =>
    G.map(([b, sd, o, e], i) => {
      const Q = follow(P, d, b, sd), it = items[i] ?? null, hd = !!it || !!hold[i];
      const vw = walker(out, cam, t, W2(o, base + i, `L${id}_${i}`), Q, d, v, mv, { expr: e, blink: B(base + i), ...fo }, 1, hh(i, seed), hd);
      if (it) lug(out, cam, it, Q);
      return { vw, Q, o };
    });
  /** passers-by on the far side: n walkers along z at x, alternating directions */
  const passers = (n: number, x0: number, x1: number, z0: number, dz: number, v: number, base: number, outfit: (k: number) => Outfit, e: Expr = "neutral") => {
    for (let k = 0; k < n; k++) { const dir = k % 2 ? -1 : 1, Q: V3 = [k % 2 ? x1 : x0, 0, z0 - k * dz + v * (t - T0) * dir];
      walker(out, cam, t, W2(outfit(k), base + k, `p${id}_${k}`), Q, [0, dir], v, true, { expr: e, blink: B(base + k) }, 1, hh(k, base)); }
  };

  // ---- 1: December 1999: office workers hurry up the street with armfuls of printouts; the big board blinks 99 ----
  if (id === 1) {
    const G: [number, number, Outfit, Expr][] = [[0, 0, suit90(1), "nervous"], [0.9, 1.1, woman90(3), "nervous"], [1.7, -1.1, suit90(3), "shock"], [2.6, -1.8, suit90(5), "nervous"]];
    line(G, 10, 1.3, 8, G.map(([, , o]) => ARMFUL.printout(o.skin!)));
    passers(4, WALLST[0] - 7.0, WALLST[0] - 6.4, P[2] - 9, 6, 1.2, 16, (k) => suit90(k + 7));
    const on = Math.floor((t - T0) * 2.4) % 2 === 0;
    out.fx.push({ key: "b99" + (on ? 1 : 0), cw: 512, ch: 256, draw: (p) => fxBoard99(p, on), x: WALLST[0], y: 32, z: WALLST[2] - 94.76, w: 29, h: 13.4, face: 0, glow: on ? 1.4 : 1.0, nofog: true });
  }
  // ---- 2: the 1960s: two programmers walk past the tape drives (one with a tray of punch cards) ----
  if (id === 2) {
    const G: [number, number, Outfit, Expr][] = [[0, 0, prog60(0), "smile_closed"], [1.1, 0.6, prog60(1), "smile"]];
    line(G, 20, 1.0, 3, [ARMFUL.tray(G[0][2].skin!), ARMFUL.printout(G[1][2].skin!)]);
    walker(out, cam, t, W2(prog60(4), 23, "op"), rel(MFRAME, -4.85, 0, 0.2), [-1, 0], 0, false, { expr: "neutral", blink: B(23) }, 1, 0, false, false, { reach: true });
    walker(out, cam, t, W2(woman60(1), 24, "lp"), rel(MFRAME, -5.4, 0, 2.7), [0, 1], 0, false, { expr: "smile_closed", blink: B(24) }, 1, 0, false, false, { reach: true });
  }
  // ---- 3: she walks to the keypunch with a card, then holds it up: the year punched in two columns ----
  if (id === 3) {
    const o = woman60(0), up = t >= T_CARD, k = smooth((t - T_CARD) / 0.4);
    if (!up || mv) { const vw = walker(out, cam, t, W2(o, 30, "kp"), P, d, 0.95, mv, { expr: "smile_closed", blink: B(30) }, 1, hh(30, 3), true);
      held(out, cam, vw, "card" + o.skin, 420, 230, (p) => fxPunchCard(p, o.skin!), P, d, 0.2, 0.11); }
    else { stand(out, cam, W2(o, 30, "kp"), P, { mode: "stand", expr: "smile", blink: B(30), prop: "hold", facing: 1 });
      carry(out, cam, "cardUp" + o.skin, 420, 230, (p) => fxPunchCard(p, o.skin!), P, 1.0 + 0.2 * k, 0.24 + 0.12 * k, 0.13 + 0.066 * k, 0.2 + 0.15 * k, 0.28 - 0.1 * k); }
    walker(out, cam, t, W2(prog60(2), 31, "kp2"), rel(MFRAME, 3.0, 0, 1.6), [1, 0], 0, false, { expr: "neutral", blink: B(31) }, 1, 0, false, false, { reach: true });
    walker(out, cam, t, W2(prog60(3), 32, "td"), rel(MFRAME, 0.4, 0, 3.9), [0, 1], 0, false, { expr: "neutral", blink: B(32) }, 1, 0, false, false, { reach: true });
  }
  // ---- 4: from the driver's seat: the odometer reads 99999; he walks up the drive; it rolls over to 00000 ----
  if (id === 4) {
    const o: Outfit = { ...casual90(9), jacket: "#8a3a3a", hat: "hair", hair: HAIR[5], glasses: true }, rolled = t >= T_ROLL + 0.6;
    if (mv) walker(out, cam, t, W2(o, 40, "drv"), P, d, 1.0, true, { expr: "smile_closed", blink: B(40) }, 1, hh(40, 3));
    else stand(out, cam, W2(o, 40, "drv"), P, { mode: "stand", expr: rolled ? "laugh" : "smile", blink: B(40), ...(rolled ? { wave: Math.sin(t * 9) } : {}) });
    const u = smooth((t - T_ROLL) / 0.9), q = Math.round(u * 24) / 24, od = SPOTS.odometer;
    if (od) out.fx.push({ key: "odo" + q, cw: 420, ch: 150, draw: (p) => fxOdometer(p, q), x: od.x, y: od.y, z: od.z, w: 0.17, h: 0.0607, nofog: true });
    walker(out, cam, t, W2(woman90(6), 41, "jog"), rel(SUBURB, 18 + 1.5 * (t - T0), 0, -1.6), [1, 0], 1.5, true, { expr: "smile", blink: B(41) }, 1, hh(41, 3));
  }
  // ---- 5: 1999 office: a worker walks the aisle; every screen turns to a sepia picture of 1900 ----
  if (id === 5) {
    const o = suit90(2), e: Expr = t >= T_SEPIA0 + 0.3 ? "dazed" : "smile_closed";
    const vw = walker(out, cam, t, W2(o, 50, "off"), P, d, 0.95, true, { expr: e, blink: B(50) }, 1, hh(50, 3), true);
    held(out, cam, vw, "coffee" + o.skin, 140, 180, (p) => fxCoffee(p, o.skin!), P, d, 0.2, 0.26);
    stand(out, cam, W2(woman90(1), 51, "o2"), rel(OFFICE, -3.0, 0, 0.25), { mode: "stand", expr: t >= T_SEPIA0 + 0.6 ? "shock" : "neutral", blink: B(51), facing: 1 });
    stand(out, cam, W2(suit90(4), 52, "o3"), rel(OFFICE, -6.4, 0, -0.1), { mode: "stand", expr: t >= T_SEPIA0 + 1.0 ? "dazed" : "smile_closed", blink: B(52), facing: -1 });
  }
  // ---- 6: dusk: a couple walks home under the power lines; the lamps and windows flicker ----
  if (id === 6) {
    const scare = t > T_FLICK0 + 0.2 && t < T_FLICK1 + 0.6;
    line([[0, 0, casual90(12), scare ? "shock" : "smile_closed"], [0.95, 0.6, woman90(7), scare ? "dazed" : "smile"]], 60, 0.9, 16, [], [], scare ? { headTilt: -0.22 } : {});
  }
  // ---- 7: retired programmers walk back to work at the glass office, with lunch boxes and binders ----
  if (id === 7) {
    const G: [number, number, Outfit, Expr][] = [[0, 0, retiree(0), "smile"], [1.25, 0.55, retiree(1), "smile_closed"], [2.5, -0.35, retiree(2), "grin"]];
    line(G, 70, 0.85, 7, [], [true, true, true]).forEach(({ vw, Q, o }, i) => {
      if (i === 1) held(out, cam, vw, "bind" + o.skin, 220, 200, (p) => fxBinders(p, o.skin!), Q, d, 0.36, 0.33);
      else held(out, cam, vw, "lunch" + i + o.skin, 180, 170, (p) => fxLunchbox(p, o.skin!, i ? "#8a3a2a" : "#3a6a8a"), Q, d, 0.26, 0.25);
    });
  }
  // ---- 8: a family crosses the car park toward us: water jugs in the trolley, a generator, a bag of tins ----
  if (id === 8) {
    const mum = woman90(2), dad = casual90(3), kid: Outfit = { ...casual90(8), build: "kid", hat: "cap" };
    walker(out, cam, t, W2(mum, 80, "mum"), P, d, 0.95, true, { expr: "nervous", blink: B(80) }, 1, hh(80, 3), true);
    const Qd = follow(P, d, 0.3, -1.25); walker(out, cam, t, W2(dad, 81, "dad"), Qd, d, 0.95, true, { expr: "pained", blink: B(81) }, 1, hh(81, 3), true); lug(out, cam, ARMFUL.generator(dad.skin!), Qd);
    const Qk = follow(P, d, 0.9, 1.0); const vk = walker(out, cam, t, W2(kid, 82, "kid"), Qk, d, 0.95, true, { expr: "grin", blink: B(82) }, 0.72, hh(82, 3), true);
    held(out, cam, vk, "bag" + kid.skin, 220, 260, (p) => fxGroceryBag(p, kid.skin!), [Qk[0], Qk[1] - 0.25, Qk[2]], d, 0.34, 0.4);
    for (let k = 0; k < 3; k++) { const Q = rel(MARKET, -6 + k * 5.5, 0, 22 - 0.9 * (t - T0) - k * 6), o = k % 2 ? woman90(k + 4) : casual90(k + 5);
      walker(out, cam, t, W2(o, 85 + k, "sh" + k), Q, [0, -1], 0.9, true, { expr: "nervous", blink: B(85 + k) }, 1, hh(k, 85), true); lug(out, cam, k === 1 ? ARMFUL.generator(o.skin!) : ARMFUL.bag(o.skin!), Q); }
  }
  // ---- 9: New Year's Eve, dusk: the official walks across the apron to the airstairs and climbs ----
  if (id === 9) {
    const o: Outfit = { ...suit90(0), jacket: "#2a3040", tie: "#7a2a2a", hair: GREY[1], glasses: true };
    walker(out, cam, t, W2(o, 90, "boss"), P, d, 1.15, true, { expr: "smile_closed", blink: B(90) }, 1, hh(90, 3), true);
    carry(out, cam, "brief", 200, 170, (p) => fxBriefcaseLite(p), P, 0.62, 0.42, 0.36, 0.12, 0.25);
    stand(out, cam, W2(woman90(3), 91, "fa"), [STAIR_X + 7.1, 4.32, AIRPORT[2] - 0.3], { mode: "stand", expr: "smile", blink: B(91), facing: -1 });
    walker(out, cam, t, W2(crew(1), 92, "cr1"), rel(AIRPORT, -14.5, 0, 5.2), [1, 0], 0, false, { expr: "smile_closed", blink: B(92) }, 1, 0, false, false, { reach: true });
    stand(out, cam, W2(crew(2), 93, "cr2"), rel(AIRPORT, -6.5, 0, -4.4), { mode: "stand", expr: "smile", blink: B(93), facing: 1 });
  }
  // ---- 10: midnight on Main Street: the crowd counts down, the fireworks go up, the lights stay on ----
  if (id === 10) {
    const mid = t >= T_MIDNIGHT, cheer = (k: number) => (mid ? { wave: Math.sin(t * 8 + k) } : {});
    const G: [number, number, Outfit, Expr][] = [[0, 0, party(0), mid ? "laugh" : "nervous"], [0.3, 0.9, party(1), mid ? "laugh" : "nervous"]];
    G.forEach(([b, sd, o, e], i) => { const Q = follow(P, d, b, sd);
      if (mv) walker(out, cam, t, W2(o, 100 + i, "ny" + i), Q, d, 0.9, true, { expr: e, blink: B(100 + i) }, 1, hh(i, 10));
      else stand(out, cam, W2(o, 100 + i, "ny" + i), Q, { mode: "stand", expr: e, blink: B(100 + i), headTilt: mid ? -0.1 : -0.22, facing: facing(i), ...cheer(i) }); });
    for (let k = 0; k < 40; k++) { // the crowd filling the street around them
      const x = MAIN[0] + (hh(k, 1) - 0.5) * 17, z = P[2] - 1.5 - hh(k, 2) * 26 + (k % 5 === 0 ? 4 : 0);
      if (Math.abs(x - P[0]) < 1.6 && Math.abs(z - P[2]) < 2.5) continue;
      const o = party(k + 3), lookUp = hh(k, 4) < 0.7;
      stand(out, cam, W2(o, 110 + k, "cr" + k), [x, 0, z], { mode: "stand", expr: mid ? (hh(k, 5) < 0.6 ? "laugh" : "grin") : lookUp ? "nervous" : "smile", blink: B(110 + k), headTilt: lookUp ? -0.2 : 0, facing: facing(k), ...(mid && hh(k, 6) < 0.55 ? cheer(k) : {}) });
    }
    // the street clock's hands: the second hand sweeps up to midnight
    const ck = SPOTS.clock, sa = Math.min(0, (t - T_MIDNIGHT) * 6) * Math.PI / 180, q2 = Math.round(sa * 120) / 120;
    if (ck) out.fx.push({ key: "hands" + q2, cw: 128, ch: 128, draw: (p) => clockHands(p, q2), x: ck.x, y: ck.y, z: ck.z, w: 0.9, h: 0.9, face: 0, nofog: true });
    if (mid) {
      const COL = ["#ff5a4a", "#ffd04a", "#5ad8ff", "#ff6ad8", "#7aff7a", "#fff2c8"];
      for (let k = 0; k < 12; k++) {
        const tb = T_MIDNIGHT + 0.15 + k * 0.42, x = MAIN[0] + (hh(k, 7) - 0.5) * 34, y = 24 + 16 * hh(k, 8), z = P[2] - 34 - 22 * hh(k, 9);
        if (t >= tb - 0.55 && t < tb) { const u = (t - tb + 0.55) / 0.55; out.fx.push({ key: "trail", cw: 32, ch: 128, draw: fxTrail, x, y: 6 + (y - 6) * u - 2, z, w: 0.7, h: 2.8, soft: true, opacity: 1, glow: 1.6, nofog: true }); }
        if (t >= tb && t < tb + 1.5) { const u = Math.round(((t - tb) / 1.5) * 20) / 20, c = COL[k % 6];
          out.fx.push({ key: `fw${k % 6}|${u}`, cw: 256, ch: 256, draw: (p) => fxFirework(p, c, u, k % 6), x, y, z, w: 22, h: 22, soft: true, opacity: 1, glow: 1.7, nofog: true, depth: true }); }
      }
      for (let k = 0; k < 70; k++) { const fall = ((t - T_MIDNIGHT) * (0.7 + 0.3 * hh(k, 2)) + hh(k, 3) * 2) % 6, x = P[0] + (hh(k, 4) - 0.5) * 8 + 0.3 * Math.sin(t * 2 + k), z = P[2] + 2 - hh(k, 5) * 12;
        out.fx.push({ key: "conf" + (k % 5), cw: 32, ch: 20, draw: (p) => fxConfetti(p, ["#ff5a4a", "#ffd04a", "#5ad8ff", "#ff6ad8", "#f4f4ec"][k % 5]), x, y: 6 - fall, z, w: 0.06, h: 0.04, rot: t * 4 + k, glow: 1.1 }); }
    }
  }
  // ---- 11: the video store: he returns a tape; the receipt spools out and runs across the floor ----
  if (id === 11) {
    const o: Outfit = { ...casual90(4), jacket: "#3a5a8a", hat: "cap", cap: "#8a2a2a" }, shock = t >= T_RECEIPT + 1.0;
    if (mv) { const vw = walker(out, cam, t, W2(o, 110, "cust"), P, d, 0.95, true, { expr: "smile_closed", blink: B(110) }, 1, hh(110, 3), true); held(out, cam, vw, "tape" + o.skin, 180, 140, (p) => fxTape(p, o.skin!), P, d, 0.22, 0.17); }
    else stand(out, cam, W2(o, 110, "cust"), P, { mode: "stand", expr: shock ? "shock" : "smile", blink: B(110), facing: shock ? 0 : 1, headTilt: shock ? 0.15 : 0 });
    stand(out, cam, W2({ ...today(3), jacket: "#2a4a9a", hair: HAIR[3] }, 111, "clerk"), rel(VIDEO, -4.45, 0, -0.5), { mode: "stand", expr: t >= T_RECEIPT + 0.5 ? "nervous" : "smile", blink: B(111), facing: 1 });
    const pr = SPOTS.printer;
    if (pr && t >= T_RECEIPT) { // over the counter edge, down to the floor, then along it toward the room (tiles of 0.5 m)
      const L = Math.min(9, 1.3 * (t - T_RECEIPT)), drop = Math.min(L, 1.1);
      out.fx.push({ key: "rcptV" + Math.round(drop * 20), cw: 64, ch: 256, draw: fxReceipt, x: pr.x + 0.42, y: pr.y + 0.02 - drop / 2, z: pr.z, w: 0.12, h: drop, face: Math.PI / 2 });
      for (let k = 0; k * 0.5 < L - 1.1; k++) { const l = Math.min(0.5, L - 1.1 - k * 0.5); out.fx.push({ key: "rcpt", cw: 64, ch: 256, draw: fxReceipt, x: pr.x + 0.46 + k * 0.5 + l / 2, y: 0.012, z: pr.z - 0.06 * Math.sin(k * 0.9), w: 0.12, h: l, flat: true, rot: Math.PI / 2 }); }
    }
    passers(1, VIDEO[0] + 3.4, VIDEO[0] + 3.4, VIDEO[2] + 0.4, 0, 0.5, 115, (k) => woman90(k + 2), "smile_closed");
  }
  // ---- 12: Delaware: a gambler walks the aisle; the slot machines go dark ----
  if (id === 12) {
    const o: Outfit = { ...casual90(7), jacket: "#6a4a7a", hat: "cap", cap: "#2a2a30", hair: GREY[2] }, dark = t >= T_DARK + 0.3;
    const vw = walker(out, cam, t, W2(o, 120, "gam"), P, d, 0.9, true, { expr: dark ? "dazed" : "grin", blink: B(120) }, 1, hh(120, 3), true);
    held(out, cam, vw, "coins" + o.skin, 140, 180, (p) => fxCoins(p, o.skin!), P, d, 0.2, 0.26);
    for (let k = 0; k < 4; k++) { const x = SLOTS[0] - 7.6 + k * 2.3, s2 = k % 2 ? 1 : -1;
      walker(out, cam, t, W2(k % 2 ? woman90(k + 1) : { ...casual90(k + 2), hair: GREY[k] }, 121 + k, "pl" + k), [x, 0, SLOTS[2] + s2 * 0.62], [0, s2], 0, false, { expr: dark ? "shock" : "smile_closed", blink: B(121 + k) }, 1, 0, false, false, { reach: !dark }); }
  }
  // ---- 13: dawn, 1 January 2000: the programmers walk out of the office with coffee, tired, relieved ----
  if (id === 13) {
    const G: [number, number, Outfit, Expr][] = [[0, 0, { ...casual90(2), jacket: "#4a5a6a" }, "relief"], [1.2, 1.15, woman90(4), "dazed"], [2.3, -1.0, retiree(3), "relief"], [3.4, 0.5, suit90(4), "dazed"]];
    line(G, 130, 0.85, 15, [], [true, true, true, true]).forEach(({ vw, Q, o }) => held(out, cam, vw, "coffee" + o.skin, 140, 180, (p) => fxCoffee(p, o.skin!), Q, d, 0.2, 0.26));
  }
  // ---- 14: today: a young programmer walks the server aisle and circles January 19, 2038 on the wall calendar ----
  if (id === 14) {
    const o = today(4), u = clamp01((t - T_CIRCLE) / 0.7), turned = t >= T_CIRCLE + 1.1, cal = SPOTS.calendar;
    if (mv) walker(out, cam, t, W2(o, 140, "dev"), P, d, 0.9, true, { expr: "smile_closed", blink: B(140) }, 1, hh(140, 3));
    else if (!turned) walker(out, cam, t, W2(o, 140, "dev"), P, d, 0, false, { expr: "smile_closed", blink: B(140) }, 1, 0, false, false, { reach: true });
    else stand(out, cam, W2(o, 140, "dev"), P, { mode: "stand", expr: "smile_closed", blink: B(140), facing: -1 });
    if (cal) {
      const cx = cal.x + 0.076, cy = cal.y - 0.239, cz = cal.z - 0.012;
      if (u > 0) out.fx.push({ key: "circ" + Math.round(u * 30), cw: 200, ch: 150, draw: (p) => fxCircle(p, Math.round(u * 30) / 30), x: cx, y: cy, z: cz, w: 0.12, h: 0.09, face: Math.PI });
      if (!mv && !turned) { const a = u * Math.PI * 2; out.fx.push({ key: "marker" + o.skin, cw: 120, ch: 170, draw: (p) => fxMarker(p, o.skin!), x: cx + 0.04 * Math.cos(a), y: cy - 0.1 + 0.03 * Math.sin(a), z: cz - 0.05, w: 0.1, h: 0.14 }); }
    }
  }
  void lopeAt; void walkPhase; void slacks; void THREE; void T_FLICK1; void SERVER;
  return out;
};
/** a plain briefcase carried at the side (no hand drawn: the card hangs below the walker's own hand) */
const fxBriefcaseLite = (p: Pen) => { p.ol = 5; p.arc(100, 52, 26, 22, 180, 360, 9, "#4a2e1e"); p.poly([[24, 52], [176, 52], [176, 156], [24, 156]], "#6a4028", 5); p.stroke([[24, 82], [176, 82]], 4, "#4a2e1e"); p.poly([[92, 74], [108, 74], [108, 92], [92, 92]], "#c9a24a", 3); };
/** the street clock's hands on a clear card: hour and minute hands at twelve, the red second hand at angle a (rad), 128 x 128 */
const clockHands = (p: Pen, a: number) => {
  const g = p.g; g.lineCap = "round";
  g.strokeStyle = "#1e1d22"; g.lineWidth = 7; g.beginPath(); g.moveTo(64, 64); g.lineTo(64 + 26 * Math.sin(-0.02), 64 - 26 * Math.cos(-0.02)); g.stroke();
  g.lineWidth = 5; g.beginPath(); g.moveTo(64, 64); g.lineTo(64 + 40 * Math.sin(-0.01), 64 - 40 * Math.cos(-0.01)); g.stroke();
  g.strokeStyle = "#c8201e"; g.lineWidth = 2.5; g.beginPath(); g.moveTo(64 - 8 * Math.sin(a), 64 + 8 * Math.cos(a)); g.lineTo(64 + 46 * Math.sin(a), 64 - 46 * Math.cos(a)); g.stroke();
  g.fillStyle = "#1e1d22"; g.beginPath(); g.arc(64, 64, 4, 0, 7); g.fill();
};
