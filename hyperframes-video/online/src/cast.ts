// Our cast as lit flat cards in the 3D world (pool / actor / fx machinery from the bridge, Midway and Nusantara
// shorts) and who walks where in every shot of "The Decade America Logged On": townspeople on a 1990 Main Street, students
// carrying a new browser out on floppy disks, a teenager at the family computer and the mum who picks up the phone, a
// mail carrier and a street full of trial discs, traders under a big board, a man carrying book parcels out of his
// garage, a parcel from the mailbox and a wall case of broken laser pointers, two students carrying computers into a
// garage, workers under a rain of banknotes, a bubble that pops, boxes carried out of the offices, a couple walking
// home past glowing windows, and the same Main Street today with a phone in every hand. Generic people: no likenesses.
import * as THREE from "three";
import { Pen, bodyFront, bodySide, Outfit, Expr, FrontOpts, SideOpts, fxContact, fxShadow } from "./toon";
import { fxNewspaper } from "./fx_ny";
import { fxCoffee } from "./fx_wtc";
import { fxFloppies, fxCRT, fxTower, fxDisc, fxDiscStack, fxParcel, fxBooks, fxPointer, fxBill, fxBubble, fxPop, fxPhone, fxBrick, fxBox, fxReceiver, fxSatchel, fxChart, fxCord, fxFlake } from "./fx_online";
import { FPS, SHOTS, V3, clamp01, Light, rel, smooth, MAIN, CAMPUS, HOUSE, KITCHEN, COLLECT, SUBURB, WALLST, GARNW, GARCA, SF,
  WALKS, walkAt, walkDir, walkPhase, walkSense, lopeAt, shotSpan, T_SCREECH, T_SCREECH_END, T_CONNECT, T_PICKUP, T_BOARD0, T_BOARD1, T_POP } from "./story";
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

// ---------------- outfits (generic Americans of the 1990s and today: no likenesses) ----------------
const SKW = ["#f2c9a8", "#e8bf98", "#f0caa0", "#e2b48c", "#f6d2b2"];
const SKB = ["#8a5a3c", "#6e4630", "#9a6a48", "#5e3c28", "#7a4e34"];
const SKA = ["#e8c49a", "#dcb48a"];
const HAIR = ["#2a201a", "#5a3b2a", "#8a5a3a", "#c9a46a", "#3a2a20", "#7a6a5a", "#1a1614"];
const skinOf = (v: number) => (v % 5 === 2 ? SKB[v % 5] : v % 7 === 4 ? SKA[v % 2] : SKW[v % 5]);
const TIES = ["#7a2a2a", "#2a4a7a", "#3a3a3a", "#6a5a2a", "#4a2a5a"];
const JEANS = ["#3a4a6a", "#4a5a7a", "#2e3a52"];
/** 1990: denim jackets, windbreakers, flannel, sweaters; jeans; sneakers */
const casual90 = (v: number): Outfit => ({ jacket: ["#4a6a9a", "#2a6a6a", "#8a3a3a", "#5a4a7a", "#c8a85a", "#3a5a3a"][v % 6], pants: JEANS[v % 3], boots: ["#f2f0ea", "#2a2420", "#e8e4dc"][v % 3],
  hat: v % 4 === 1 ? "cap" : "hair", cap: ["#1e2a4a", "#2a5a3a", "#2a2a30"][v % 3], hair: HAIR[(v + 1) % 7], skin: skinOf(v + 2), ...(v % 5 === 3 ? { glasses: true } : {}) });
/** 1990: blazers and sweaters in teal, plum, coral, slacks */
const woman90 = (v: number): Outfit => ({ jacket: ["#2a8a8a", "#7a3a6a", "#d8705a", "#3a5a9a", "#e8d8b8"][v % 5], pants: ["#2a2a34", "#3a4a6a", "#5a4a40"][v % 3], boots: "#2a2024",
  hat: "hair", hair: HAIR[(v + 3) % 7], skin: skinOf(v + 1) });
/** office suits */
const S90 = ["#2a3040", "#3a3c44", "#1e2028", "#4a4e58", "#2e3a52", "#5a5650"];
const suit90 = (v: number): Outfit => ({ jacket: S90[v % 6], pants: S90[v % 6], boots: "#171518", tie: TIES[v % 5], shirt: ["#f4f6f8", "#cfdcec", "#f2f0ea"][v % 3],
  hat: "hair", hair: HAIR[v % 7], skin: skinOf(v), ...(v % 5 === 3 ? { glasses: true } : {}), ...(v % 6 === 4 ? { build: "stout" as const } : {}) });
/** winter on campus: puffy jackets, scarves, knitted caps */
const student93 = (v: number): Outfit => ({ jacket: ["#3a5aa8", "#c8602a", "#2a7a5a", "#7a2a4a", "#e8c23a"][v % 5], pants: JEANS[v % 3], boots: "#3a2a20", scarf: ["#c8302a", "#e8e2d2", "#2a4a7a", "#e8c23a"][v % 4],
  hat: v % 2 ? "cap" : "hair", cap: ["#2a2a30", "#5a2a4a", "#2a4a3a"][v % 3], hair: HAIR[(v + 2) % 7], skin: skinOf(v + 3), ...(v % 3 === 2 ? { glasses: true } : {}) });
/** the mail carrier: a blue-grey shirt, navy trousers, a navy cap */
const CARRIER: Outfit = { jacket: "#8aa0bc", pants: "#2e3a5a", boots: "#1e1a1c", hat: "cap", cap: "#2e3a5a", skin: SKB[1] };
/** 1999 San Francisco: fleece vests over shirts, khakis */
const fleece = (v: number): Outfit => ({ jacket: ["#3a4a6a", "#5a6a4a", "#2a2a30", "#7a3a2a", "#4a6a8a"][v % 5], vest: ["#cfdcec", "#f2f0ea", "#e8d8b8", "#c8d8c0"][v % 4], pants: ["#c8b48a", "#b8a47a", "#3a4a6a"][v % 3], boots: "#3a2a20",
  hat: "hair", hair: HAIR[(v + 4) % 7], skin: skinOf(v + 4), ...(v % 4 === 1 ? { glasses: true } : {}) });
/** today: hoodies, puffer jackets, sneakers */
const today = (v: number): Outfit => ({ jacket: ["#2a2a30", "#6a7a8a", "#c8602a", "#3a5a4a", "#e8e4dc", "#5a4a7a"][v % 6], pants: ["#2a2a34", "#3a4a6a", "#6a6a70"][v % 3], boots: ["#f2f0ea", "#2a2420"][v % 2],
  hat: "hair", hair: HAIR[(v + 5) % 7], skin: skinOf(v + 5), ...(v % 5 === 2 ? { glasses: true } : {}) });
/** ground height above the set's base level under (x, z): pavements 0.2 m, asphalt 0.04 m */
const dyOf = (id: number) => {
  const set = SHOTS[id - 1].set;
  if (set === "main") return (x: number, _z: number) => (Math.abs(Math.abs(x - MAIN[0]) - 12) <= 3 ? 0.2 : 0.04);
  if (set === "sf") return (x: number, _z: number) => (Math.abs(Math.abs(x - SF[0]) - 10.5) <= 2.5 ? 0.2 : 0.04);
  if (set === "wallst") return (x: number, _z: number) => (Math.abs(Math.abs(x - WALLST[0]) - 6.5) <= 1.5 ? 0.2 : 0.04);
  if (set === "suburb") return (x: number, z: number) => { const dz = z - SUBURB[2]; if (Math.abs(dz - 4.1) <= 1 || Math.abs(dz + 6.1) <= 1) return 0.16; if (dz > 5.1 && dz < 13 && Math.abs(((x - SUBURB[0] + 118) % 20 + 20) % 20) < 0.6) return 0.14; return dz > 5.1 || dz < -7.1 ? 0.1 : 0.04; };
  if (set === "campus") return (x: number, _z: number) => (Math.abs(x - CAMPUS[0]) < 1.7 ? 0.06 : 0.0);
  if (set === "garnw") return (x: number, z: number) => (Math.abs(x - GARNW[0]) < 3.3 && z < GARNW[2] ? 0.08 : z >= GARNW[2] ? 0.06 : 0);
  if (set === "garca") return (x: number, z: number) => (Math.abs(z - GARCA[2] + 5.2) <= 1 ? 0.12 : Math.abs(x - GARCA[0]) < 3.3 && z < GARCA[2] ? 0.08 : z >= GARCA[2] ? 0.06 : 0);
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
  crt: (sk: string): Item => ({ key: "crt" + sk, cw: 300, ch: 280, draw: (p) => fxCRT(p, sk), up: 1.0, w: 0.56, h: 0.52, near: 0.3 }),
  tower: (sk: string): Item => ({ key: "tower" + sk, cw: 200, ch: 300, draw: (p) => fxTower(p, sk), up: 0.98, w: 0.36, h: 0.54, near: 0.3 }),
  books: (sk: string): Item => ({ key: "books" + sk, cw: 280, ch: 300, draw: (p) => fxBooks(p, sk), up: 0.9, w: 0.5, h: 0.5, near: 0.3 }),
  box: (sk: string): Item => ({ key: "obox" + sk, cw: 280, ch: 260, draw: (p) => fxBox(p, sk), up: 1.0, w: 0.56, h: 0.52, near: 0.3 }),
  discs: (sk: string): Item => ({ key: "discs" + sk, cw: 300, ch: 220, draw: (p) => fxDiscStack(p, sk), up: 1.02, w: 0.58, h: 0.42, near: 0.3 }),
};
const lug = (out: Stage, cam: CamInfo, it: Item, P: V3) => carry(out, cam, it.key, it.cw, it.ch, it.draw, P, it.up, it.w, it.h, it.near ?? 0.26, it.lat ?? 0);
/** something held up at the ear (a phone receiver, a mobile): beside the head on the camera side */
const atEar = (out: Stage, cam: CamInfo, key: string, cw: number, ch: number, draw: (p: Pen) => void, P: V3, w: number, h: number, lat = 0.2, up = 1.55, rot = 0) => carry(out, cam, key, cw, ch, draw, P, up, w, h, 0.14, lat, rot ? { rot } : {});
/** where atEar puts its card (world) */
const earPos = (cam: CamInfo, P: V3, lat: number, up = 1.55, near = 0.14): V3 => { const [cx, cz] = toCam(cam, P); return [P[0] + cx * near + cam.right.x * lat, P[1] + DY(P[0], P[2]) + up, P[2] + cz * near + cam.right.z * lat]; };
/** a coiled phone cord sagging from a (the receiver) to b (the phone), drawn on one camera-facing card */
const cord = (out: Stage, cam: CamInfo, a: V3, b: V3, sag: number) => {
  const dx = (b[0] - a[0]) * cam.right.x + (b[2] - a[2]) * cam.right.z;
  const W = Math.abs(dx) + 0.12, top = Math.max(a[1], b[1]) + 0.04, bot = Math.min(a[1], b[1]) - sag, H = top - bot;
  const cw = 256, ch = Math.min(512, Math.max(32, Math.round((256 * H) / W))), k = cw / W, kh = ch / H;
  const ax = dx >= 0 ? 0.06 * k : (W - 0.06) * k, bx = dx >= 0 ? (W - 0.06) * k : 0.06 * k, ay = (top - a[1]) * kh, by = (top - b[1]) * kh;
  out.fx.push({ key: `cord|${q(W)}|${q(H)}|${q(ay)}|${q(by)}|${dx >= 0 ? 1 : 0}`, cw, ch, draw: (p) => { p.g.setTransform(1, 0, 0, kh / k, 0, 0); fxCord(p, cw, ch * k / kh, ax, ay * k / kh, bx, by * k / kh); },
    x: (a[0] + b[0]) / 2, y: (top + bot) / 2, z: (a[2] + b[2]) / 2, w: W, h: H });
};

export const stage = (id: number, t: number, cam: CamInfo): Stage => {
  const out: Stage = { places: [], fx: [] };
  const s = SHOTS[id - 1];
  LNAME = s.light; SUN = cam.sun.clone().normalize(); NOBLOB = false; NOCAST = s.light === "interior"; DY = dyOf(id);
  const [fa] = shotSpan(id), T0 = fa / FPS;
  const B = (i: number) => lidAt(t, i);
  const facing = (k: number) => (k % 2 ? 1 : -1) as 1 | -1;
  const P = WALKS[id] ? walkAt(id, t) : ([0, 0, 0] as V3), d = WALKS[id] ? walkDir(id) : ([0, 1] as [number, number]), mv = WALKS[id] ? walkSense(id, t) !== 0 : false;
  const line = (G: [number, number, Outfit, Expr][], base: number, v: number, seed: number, items: (Item | null)[] = [], hold: boolean[] = [], fo: Partial<FrontOpts> = {}) =>
    G.forEach(([b, sd, o, e], i) => {
      const Q = follow(P, d, b, sd), it = items[i] ?? null, hd = !!it || !!hold[i];
      const vw = walker(out, cam, t, W2(o, base + i, `L${id}_${i}`), Q, d, v, mv, { expr: e, blink: B(base + i), ...fo }, 1, hh(i, seed), hd);
      if (it) lug(out, cam, it, Q);
      return vw;
    });
  // ---- 1: 1990: townspeople walk up Main Street toward us; a man makes a call at the payphone ----
  if (id === 1) {
    line([[0, 0, casual90(0), "smile_closed"], [0.9, 0.85, woman90(1), "smile"], [2.1, -0.4, suit90(2), "neutral"]], 10, 1.2, 2);
    { const Q = follow(P, d, 2.1, -0.4); carry(out, cam, "brief", 200, 170, (p) => fxBriefcaseLite(p), Q, 0.62, 0.42, 0.36, 0.12, 0.25); }
    const pp: V3 = rel(MAIN, 10.75, 0, -6.1), o = casual90(4);
    stand(out, cam, W2(o, 14, "pay"), pp, { mode: "stand", expr: "smile", blink: B(14), prop: "phone" });
    out.places[out.places.length - 1].mirror = true; // the raised arm on the phone's side (screen-left)
    atEar(out, cam, "recvL" + o.skin, 140, 240, (p) => fxReceiver(p, o.skin!), pp, -0.17, 0.3, -0.23, 1.4, 0.38); // earpiece at the ear, mouthpiece toward the chin
    { const e = earPos(cam, pp, -0.19, 1.4); cord(out, cam, [e[0], e[1] - 0.1, e[2]], [MAIN[0] + 9.95, 1.52, MAIN[2] - 5.85], 0.3); }
    for (let k = 0; k < 4; k++) walker(out, cam, t, W2(k % 2 ? woman90(k + 2) : casual90(k + 5), 15 + k, "m90" + k), [MAIN[0] + (k % 2 ? -11.0 : -12.6), 0, P[2] - 8 - k * 7 + 1.1 * (t - T0) * (k % 2 ? -1 : 1)], [0, k % 2 ? -1 : 1], 1.1, true, { expr: "smile", blink: B(15 + k) }, 1, hh(k, 5));
  }
  // ---- 2: January 1993: students carry the new browser out of the lab on floppy disks, across the snowy quad ----
  if (id === 2) {
    const G: [number, number, Outfit, Expr][] = [[0, 0, student93(0), "grin"], [1.0, 0.8, student93(1), "smile"], [1.9, -0.6, student93(2), "smile_closed"], [3.0, 0.4, student93(3), "smile"]];
    G.forEach(([b, sd, o, e], i) => {
      const Q = follow(P, d, b, sd), crt = i === 1;
      const vw = walker(out, cam, t, W2(o, 20 + i, "st" + i), Q, d, 1.1, true, { expr: e, blink: B(20 + i) }, 1, hh(i, 3), true);
      if (crt) lug(out, cam, ARMFUL.crt(o.skin!), Q);
      else held(out, cam, vw, "flop" + o.skin, 200, 220, (p) => fxFloppies(p, o.skin!), Q, d, 0.27, 0.3);
    });
    for (let k = 0; k < 90; k++) { // snow falling
      const fall = (t * (0.55 + 0.3 * hh(k, 2)) + hh(k, 3) * 7) % 7, x = P[0] + (hh(k, 4) - 0.5) * 7 + 0.3 * Math.sin(t * 1.3 + k), z = P[2] + 7 - hh(k, 5) * 16;
      out.fx.push({ key: "flake", cw: 32, ch: 32, draw: fxFlake, x, y: 6.6 - fall, z, w: 0.045 + 0.03 * hh(k, 6), h: 0.045 + 0.03 * hh(k, 6), soft: true, opacity: 0.95, glow: 1.15 });
    }
    for (let k = 0; k < 3; k++) walker(out, cam, t, W2(student93(k + 5), 26 + k, "sq" + k), rel(CAMPUS, -14 + k * 3 + 1.0 * (t - T0), 0, P[2] - CAMPUS[2] - 14 - k * 5), [1, 0], 1.0, true, { expr: "neutral", blink: B(26 + k) }, 1, hh(k, 4));
  }
  // ---- 3: the den: a teenager walks to the family computer, the phone cord plugged in; the modem screeches ----
  if (id === 3) {
    const o: Outfit = { ...casual90(6), jacket: "#3a6a5a", hat: "hair", hair: HAIR[2] };
    const scr = t >= T_SCREECH && t < T_CONNECT, e: Expr = t >= T_CONNECT ? "grin" : scr ? "pained" : mv ? "smile_closed" : "smile";
    walker(out, cam, t, W2(o, 30, "teen"), P, d, 1.0, mv, { expr: e, blink: B(30) }, 1, hh(30, 3), false, false, mv ? {} : { reach: !scr });
  }
  // ---- 4: the kitchen: Mum walks to the wall phone and picks it up; all she hears is the modem ----
  if (id === 4) {
    const o: Outfit = { ...woman90(2), jacket: "#d8a050", hat: "hair", hair: HAIR[0] };
    const up = t >= T_PICKUP, e: Expr = up ? (t >= T_PICKUP + 0.25 ? "shock" : "neutral") : "smile_closed";
    if (!up) walker(out, cam, t, W2(o, 40, "mum"), P, d, 0.95, mv, { expr: e, blink: B(40) }, 1, hh(40, 3));
    else { // she turns to us with the receiver at her ear; its cord runs back to the wall phone
      stand(out, cam, W2(o, 40, "mum"), P, { mode: "stand", expr: e, blink: B(40), prop: "phone" });
      atEar(out, cam, "recvR" + o.skin, 140, 240, (p) => fxReceiver(p, o.skin!), P, 0.17, 0.3, 0.23, 1.4, -0.38);
      const ea = earPos(cam, P, 0.19, 1.4); cord(out, cam, [ea[0], ea[1] - 0.11, ea[2]], [KITCHEN[0] - 4.11, 1.4, KITCHEN[2] + 0.98], 0.4);
    }
  }
  // ---- 5: the mail carrier walks the street: a trial disc in every mailbox; a neighbour already has an armful ----
  if (id === 5) {
    const vw = walker(out, cam, t, W2(CARRIER, 50, "mail"), P, d, 1.0, true, { expr: "smile_closed", blink: B(50) }, 1, hh(50, 3), true);
    held(out, cam, vw, "disc1", 200, 200, fxDisc, P, d, 0.2, 0.2);
    carry(out, cam, "satchel", 220, 200, fxSatchel, P, 0.78, 0.5, 0.46, -0.1, 0);
    for (let k = 0; k < 56; k++) { const x = SUBURB[0] - 118 - 1.6 + k * 5; if (Math.abs(x - P[0]) < 30) out.fx.push({ key: "disc", cw: 200, ch: 200, draw: fxDisc, x, y: 1.2, z: SUBURB[2] + 2.3, w: 0.2, h: 0.2, face: Math.PI }); } // one sticking out of every mailbox
    const nz = Math.max(6.0, 9 - 0.6 * (t - T0)), nb = rel(SUBURB, -71, 0, nz), on = casual90(8);
    walker(out, cam, t, W2(on, 51, "nb"), nb, [0, -1], 0.6, nz > 6.0, { expr: "dazed", blink: B(51) }, 1, hh(51, 3), true);
    lug(out, cam, ARMFUL.discs(on.skin!), nb);
    for (let k = 0; k < 9; k++) out.fx.push({ key: "disc", cw: 200, ch: 200, draw: fxDisc, x: SUBURB[0] - 80 + k * 4.3 + hh(k, 1) * 2, y: 0.17, z: SUBURB[2] + 6 + hh(k, 2) * 5, w: 0.12, h: 0.12, flat: true, rot: hh(k, 3) * 6 }); // dropped on the lawns
  }
  // ---- 6: 1995: traders hurry up the street; on the big board a line shoots up through the first day ----
  if (id === 6) {
    const G: [number, number, Outfit, Expr][] = [[0, 0, suit90(1), "grin"], [0.9, 1.1, suit90(3), "shock"], [1.7, -1.1, woman90(3), "grin"], [2.6, -1.8, suit90(5), "laugh"]];
    G.forEach(([b, sd, o, e], i) => {
      const Q = follow(P, d, b, sd);
      walker(out, cam, t, W2(o, 60 + i, "tr" + i), Q, d, 1.3, true, { expr: e, blink: B(60 + i) }, 1, hh(i, 8), i === 1 || i === 2);
      if (i === 1) atEar(out, cam, "brick" + o.skin, 100, 200, (p) => fxBrick(p, o.skin!), Q, 0.13, 0.26, 0.18);
      if (i === 2) carry(out, cam, "news" + o.skin, 240, 200, (p) => fxNewspaper(p, o.skin!), Q, 1.1, 0.42, 0.35, 0.3, 0);
    });
    for (let k = 0; k < 4; k++) walker(out, cam, t, W2(suit90(k + 7), 66 + k, "tw" + k), [WALLST[0] + (k % 2 ? -6.4 : -7.0), 0, P[2] - 9 - k * 6 + 1.2 * (t - T0) * (k % 2 ? -1 : 1)], [0, k % 2 ? -1 : 1], 1.2, true, { expr: "neutral", blink: B(66 + k) }, 1, hh(k, 9));
    const u = clamp01((t - T_BOARD0) / Math.max(0.5, T_BOARD1 - T_BOARD0)), u0 = clamp01((t - T0) / Math.max(0.5, T_BOARD0 - T0)); // creeping up from the first frame, then the climb
    const k = Math.round((t < T_BOARD0 ? 0.3 + 0.2 * smooth(u0) : 0.5 + 0.5 * smooth(u)) * 40);
    out.fx.push({ key: "chart" + k, cw: 512, ch: 256, draw: (p) => fxChart(p, k / 40), x: WALLST[0], y: 32, z: WALLST[2] - 94.76, w: 29, h: 13.4, face: 0, glow: 1.35, nofog: true });
  }
  // ---- 7: summer 1995, near Seattle: a man carries book parcels out of his garage to the car ----
  if (id === 7) {
    const o: Outfit = { jacket: "#4a6a9a", shirt: "#e8e2d2", pants: "#b8a47a", boots: "#3a2a20", hat: "hair", hair: HAIR[1], skin: SKW[3] };
    walker(out, cam, t, W2(o, 70, "gar"), P, d, 0.9, true, { expr: "smile_closed", blink: B(70) }, 1, hh(70, 3), true);
    lug(out, cam, ARMFUL.books(o.skin!), P);
    const hp: V3 = rel(GARNW, 1.0, 0, 4.1), ho = woman90(4);
    walker(out, cam, t, W2(ho, 71, "pack"), hp, [1, 0], 0, false, { expr: "smile", blink: B(71) }, 1, 0, false, false, { reach: true });
  }
  // ---- 8: September 1995: a man walks back from his mailbox with a small parcel: the broken laser pointer ----
  if (id === 8) {
    const o: Outfit = { ...casual90(9), jacket: "#8a3a3a", hat: "hair", hair: HAIR[5], glasses: true };
    const vw = walker(out, cam, t, W2(o, 80, "buyer"), P, d, 0.95, true, { expr: "grin", blink: B(80) }, 1, hh(80, 3), true);
    held(out, cam, vw, "parcel" + o.skin, 180, 160, (p) => fxParcel(p, o.skin!), P, d, 0.26, 0.23);
    walker(out, cam, t, W2(woman90(6), 81, "jog"), rel(SUBURB, 14 + 1.4 * (t - T0), 0, -6.1), [1, 0], 1.4, true, { expr: "smile", blink: B(81) }, 1, hh(81, 3));
  }
  // ---- 9: he collects broken laser pointers: he walks along his wall case and adds the new one ----
  if (id === 9) {
    const o: Outfit = { ...casual90(9), jacket: "#8a3a3a", hat: "hair", hair: HAIR[5], glasses: true };
    const te = T0 + (WALKS[9].stop ?? 0) / WALKS[9].v, u = clamp01((t - te - 0.2) / 0.8);
    walker(out, cam, t, W2(o, 90, "coll"), P, d, 0.8, mv, { expr: mv ? "smile_closed" : "grin", blink: B(90) }, 1, hh(80, 3), false, false, mv ? {} : { reach: u < 1 });
    const slot: V3 = rel(COLLECT, 1.56, 1.6, 2.62), hand: V3 = [P[0] + 0.45, 1.2, P[2] + 0.15], k = smooth(u);
    if (t > te - 0.6) { const q: V3 = [hand[0] + (slot[0] - hand[0]) * k, hand[1] + (slot[1] - hand[1]) * k, hand[2] + (slot[2] - hand[2]) * k];
      out.fx.push({ key: "pointer" + o.skin + (u >= 1 ? "x" : ""), cw: 160, ch: 100, draw: u >= 1 ? (p) => { p.ol = 4; p.poly([[14, 40], [146, 40], [146, 60], [14, 60]], "#2a2a30", 4); p.poly([[130, 37], [150, 37], [150, 63], [130, 63]], "#9aa0a8", 3); p.ell(150, 50, 7, 7, "#e0302a", 2.5); } : (p) => fxPointer(p, o.skin!), x: q[0], y: q[1], z: q[2], w: 0.3, h: 0.19 }); }
  }
  // ---- 10: 1998, Menlo Park: two students carry their computers up the drive to a rented garage ----
  if (id === 10) {
    const A0: Outfit = { ...casual90(10), jacket: "#3a5a8a", hat: "hair", hair: HAIR[0] }, A1: Outfit = { ...casual90(11), jacket: "#6a7a5a", hat: "hair", hair: HAIR[4], glasses: true };
    line([[0, 0, A0, "grin"], [1.3, 0.35, A1, "smile"]], 100, 1.0, 10, [ARMFUL.tower(A0.skin!), ARMFUL.tower(A1.skin!)]);
  }
  // ---- 11: 1999: money pours in: young workers in fleece vests stroll under a rain of banknotes ----
  if (id === 11 || id === 12) {
    const stopped = id === 12 && !mv, popped = id === 12 && t >= T_POP;
    const G: [number, number, Outfit, Expr][] = [[0, 0, fleece(0), "grin"], [1.3, 1.3, fleece(1), "laugh"], [2.5, -1.1, { ...fleece(2), jacket: "#8a4a6a" }, "grin"], [3.8, -2.2, fleece(3), "smile"], [5.0, 1.5, fleece(4), "grin"]];
    G.forEach(([b, sd, o, e], i) => {
      const Q = follow(P, d, b, sd), ee: Expr = popped ? (i % 2 ? "shock" : "dazed") : e;
      if (stopped) stand(out, cam, W2(o, 110 + i, "sf" + i), Q, { mode: "stand", expr: ee, blink: B(110 + i), facing: facing(i), headTilt: popped ? -0.25 : 0 });
      else {
        const vw = walker(out, cam, t, W2(o, 110 + i, "sf" + i), Q, d, 1.1, true, { expr: ee, blink: B(110 + i) }, 1, hh(i, 13), i === 0 || i === 3);
        if (i === 0) held(out, cam, vw, "coffee" + o.skin, 140, 180, (p) => fxCoffee(p, o.skin!), Q, d, 0.2, 0.26);
        if (i === 3) atEar(out, cam, "brick" + o.skin, 100, 200, (p) => fxBrick(p, o.skin!), Q, 0.13, 0.26, 0.18);
      }
    });
    if (id === 11) for (let k = 0; k < 46; k++) { // banknotes drifting down around them
      const fall = (t * (0.9 + 0.4 * hh(k, 2)) + hh(k, 3) * 9) % 9, x = P[0] + (hh(k, 4) - 0.5) * 9 + 0.5 * Math.sin(t * 2 + k), z = P[2] + 3 - hh(k, 5) * 12, y = 9.2 - fall;
      out.fx.push({ key: "bill" + (k % 2), cw: 200, ch: 100, draw: (p) => fxBill(p, k), x, y: y + DY(x, z), z, w: 0.26, h: 0.13, rot: Math.sin(t * 3 + k * 1.7) * 1.2 });
    }
    if (id === 12) {
      const bp: V3 = [P[0] - 0.8, 7.2 + 0.25 * Math.sin(t * 1.3), P[2] - 6.5];
      if (!popped) out.fx.push({ key: "bubble", cw: 256, ch: 256, draw: fxBubble, x: bp[0], y: bp[1], z: bp[2], w: 6.2, h: 6.2, soft: true, opacity: 1, glow: 1.15, depth: true });
      else if (t < T_POP + 0.45) { const k = Math.round(((t - T_POP) / 0.45) * 12); out.fx.push({ key: "pop" + k, cw: 256, ch: 256, draw: (p) => fxPop(p, k / 12), x: bp[0], y: bp[1], z: bp[2], w: 7.5, h: 7.5, soft: true, opacity: 1, glow: 1.2 }); }
      if (popped) for (let k = 0; k < 10; k++) { const a = t - T_POP, x = bp[0] + (hh(k, 6) - 0.5) * 7 + 0.4 * Math.sin(t * 2 + k), y = bp[1] - 0.9 * a - hh(k, 7) * 0.5, z = bp[2] + (hh(k, 8) - 0.5) * 3;
        if (y > 0.3) out.fx.push({ key: "bill" + (k % 2), cw: 200, ch: 100, draw: (p) => fxBill(p, k), x, y, z, w: 0.26, h: 0.13, rot: Math.sin(t * 3 + k * 1.7) * 1.2 }); }
    }
  }
  // ---- 13: within two and a half years: office workers carry their boxes out past empty, to-let windows ----
  if (id === 13) {
    const G: [number, number, Outfit, Expr][] = [[0, 0, fleece(2), "sad"], [1.1, -1.3, woman90(0), "sad"], [2.2, 1.6, suit90(4), "dazed"], [3.3, 0.2, fleece(5), "sad"]];
    line(G, 130, 0.9, 15, G.map(([, , o]) => ARMFUL.box(o.skin!)));
  }
  // ---- 14: dusk: a couple walks home past houses where every window glows with a screen ----
  if (id === 14) {
    line([[0, 0, casual90(12), "smile_closed"], [0.95, 0.6, woman90(7), "smile"]], 140, 0.9, 16);
  }
  // ---- 15: today: the same Main Street, everyone walking with a phone ----
  if (id === 15) {
    const G: [number, number, Outfit][] = [[0, 0, today(0)], [1.2, 1.15, today(1)], [2.5, -1.0, today(2)], [3.8, -1.9, today(3)], [5.1, 1.3, today(4)]];
    G.forEach(([b, sd, o], i) => {
      const Q = follow(P, d, b, sd);
      const vw = walker(out, cam, t, W2(o, 150 + i, "td" + i), Q, d, 1.15, true, { expr: (["smile_closed", "smile", "neutral", "smile_closed", "smile"] as Expr[])[i], blink: B(150 + i), headTilt: 0.12 }, 1, hh(i, 19), true);
      held(out, cam, vw, "phone" + o.skin, 120, 200, (p) => fxPhone(p, o.skin!), Q, d, 0.15, 0.25);
    });
    for (let k = 0; k < 4; k++) { const o = today(k + 6), Q: V3 = [MAIN[0] + (k % 2 ? -11.0 : -12.6), 0, P[2] - 8 - k * 7 + 1.1 * (t - T0) * (k % 2 ? -1 : 1)];
      const vw = walker(out, cam, t, W2(o, 156 + k, "tq" + k), Q, [0, k % 2 ? -1 : 1], 1.1, true, { expr: "smile_closed", blink: B(156 + k), headTilt: 0.12 }, 1, hh(k, 5), true);
      held(out, cam, vw, "phone" + o.skin, 120, 200, (p) => fxPhone(p, o.skin!), Q, [0, k % 2 ? -1 : 1], 0.12, 0.2); }
  }
  void HOUSE; void KITCHEN; void GARCA; void lopeAt; void walkPhase; void T_SCREECH_END; void slacks; void THREE;
  return out;
};
/** a plain briefcase carried at the side (no hand drawn: the card hangs below the walker's own hand) */
const fxBriefcaseLite = (p: Pen) => { p.ol = 5; p.arc(100, 52, 26, 22, 180, 360, 9, "#4a2e1e"); p.poly([[24, 52], [176, 52], [176, 156], [24, 156]], "#6a4028", 5); p.stroke([[24, 82], [176, 82]], 4, "#4a2e1e"); p.poly([[92, 74], [108, 74], [108, 92], [92, 92]], "#c9a24a", 3); };
