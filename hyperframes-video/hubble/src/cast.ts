// Our cast as lit flat cards in the 3D world (pool / actor / fx machinery from the bridge, Midway and Nusantara
// shorts) and who walks where in every shot of "The Telescope That Needed Glasses": a family on a Florida beach as the
// shuttle climbs, technicians in clean-room suits walking past the giant mirror, an astronomer walking up to a wall of
// blurry stars, an engineer pacing a corridor, a senator on the capitol plaza (a turkey with an antenna in his speech
// bubble), a man along a comedy bar's wall of famous disasters, technicians under the test tower and at the polishing
// turntable, a family carrying lawn chairs into the yard at night, a squinting kid getting glasses, seven astronauts
// walking out at dawn, astronauts in orbit fitting the box of "glasses", the senator holding up the new pictures, a kid
// and a parent at the museum case. Generic people: no likenesses.
import * as THREE from "three";
import { Pen, bodyFront, bodySide, bodyBack, Outfit, Expr, FrontOpts, SideOpts, fxContact, fxShadow } from "./toon";
import { fxCoffee } from "./fx_wtc";
import { fxPrintout } from "./fx_y2k";
import { fxFlame, fxSmoke, fxTurkey, fxMagnifier, fxFleck, fxLaser, fxGlint, fxSatellite, fxTrail, fxChair, fxSpecs, fxHelmet, fxPictures, fxFlash, fxCamera, fxMic } from "./fx_hubble";
import { FPS, SHOTS, V3, clamp01, Light, rel, smooth, BEACH, LAB, CONTROL, CORRIDOR, BAR, OPTICIAN, PRESS, MUSEUM, POLISH, CAPITOL, YARD, PAD,
  WALKS, walkAt, walkDir, walkPhase, walkSense, lopeAt, shotSpan, stackAt, T_HALO, T_HAIR, T_TURKEY, T_FLECK, T_SHINE, T_ORBIT, T_GLASSES, T_HOLD, T_OFF } from "./story";
import { SPOTS, boxAt } from "./sets";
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
  interior: [0.22, 0.2, 0.3], grey: [0.26, 0.27, 0.33], snow: [0.36, 0.4, 0.6], moon: [0.05, 0.05, 0.07], space: [0.05, 0.05, 0.07] };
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

// ---------------- outfits (generic Americans of 1990-1994 and today: no likenesses) ----------------
const SKW = ["#f2c9a8", "#e8bf98", "#f0caa0", "#e2b48c", "#f6d2b2"];
const SKB = ["#8a5a3c", "#6e4630", "#9a6a48", "#5e3c28", "#7a4e34"];
const SKA = ["#e8c49a", "#dcb48a"];
const HAIR = ["#2a201a", "#5a3b2a", "#8a5a3a", "#c9a46a", "#3a2a20", "#7a6a5a", "#1a1614"];
const GREY = ["#d8d8d4", "#c4c4c0", "#e8e6e0", "#b0aeaa"];
const skinOf = (v: number) => (v % 5 === 2 ? SKB[v % 5] : v % 7 === 4 ? SKA[v % 2] : SKW[v % 5]);
const TIES = ["#7a2a2a", "#2a4a7a", "#3a3a3a", "#6a5a2a", "#4a2a5a"];
const JEANS = ["#3a4a6a", "#4a5a7a", "#2e3a52"];
/** 1990: windbreakers, denim, sweaters; jeans; sneakers */
const casual90 = (v: number): Outfit => ({ jacket: ["#4a6a9a", "#2a8a8a", "#8a3a3a", "#6a4a8a", "#c8a85a", "#3a6a3a"][v % 6], pants: JEANS[v % 3], boots: ["#f2f0ea", "#2a2420", "#e8e4dc"][v % 3],
  hat: v % 4 === 1 ? "cap" : "hair", cap: ["#1e2a4a", "#2a5a3a", "#8a2a2a"][v % 3], hair: HAIR[(v + 1) % 7], skin: skinOf(v + 2), ...(v % 5 === 3 ? { glasses: true } : {}) });
/** 1990: blazers and sweaters in teal, plum, coral, slacks */
const woman90 = (v: number): Outfit => ({ jacket: ["#2a8a8a", "#7a3a6a", "#d8705a", "#3a5a9a", "#e8d8b8"][v % 5], pants: ["#2a2a34", "#3a4a6a", "#5a4a40"][v % 3], boots: "#2a2024",
  hat: "hair", hair: HAIR[(v + 3) % 7], skin: skinOf(v + 1) });
/** a Florida beach in April: bright T-shirts, light trousers, white sneakers, a cap or two */
const beach90 = (v: number): Outfit => ({ jacket: ["#2ab8b0", "#e86a9a", "#f2c43a", "#4a8ad8", "#f2f0ea", "#e8703a"][v % 6], pants: ["#d8c8a0", "#3a5a8a", "#e8e4dc"][v % 3], boots: "#f2f0ea",
  hat: v % 3 === 1 ? "cap" : "hair", cap: ["#e8483a", "#1e2a4a", "#f2f0ea"][v % 3], hair: HAIR[(v + 2) % 7], skin: skinOf(v + 1) });
/** suits (engineers, officials, reporters) */
const S90 = ["#2a3040", "#3a3c44", "#1e2028", "#4a4e58", "#2e3a52", "#5a5650"];
const suit90 = (v: number): Outfit => ({ jacket: S90[v % 6], pants: S90[v % 6], boots: "#171518", tie: TIES[v % 5], shirt: ["#f4f6f8", "#cfdcec", "#f2f0ea"][v % 3],
  hat: "hair", hair: HAIR[v % 7], skin: skinOf(v), ...(v % 5 === 3 ? { glasses: true } : {}), ...(v % 6 === 4 ? { build: "stout" as const } : {}) });
/** an engineer in shirt sleeves and tie, 1990 */
const engineer = (v: number): Outfit => ({ jacket: ["#f4f6f8", "#cfdcec", "#e8e2d2"][v % 3], shirt: ["#f4f6f8", "#cfdcec", "#e8e2d2"][v % 3], tie: TIES[(v + 2) % 5], pants: ["#3a3c44", "#5a5650", "#2e3a52"][v % 3], boots: "#171518",
  hat: "hair", hair: HAIR[(v + 4) % 7], skin: skinOf(v + 3), ...(v % 2 === 0 ? { glasses: true } : {}) });
/** clean-room "bunny suit": white coverall, white hood, a pale blue mask, white overshoes */
const bunny = (v: number): Outfit => ({ jacket: "#f2f4f6", pants: "#f2f4f6", boots: "#dfe4ea", hat: "hijab", cap: "#f8f9fa", mask: "#cfe0ee", skin: skinOf(v + 1), ...(v % 2 ? { glasses: true } : {}) });
/** the orange launch-and-entry suit, 1993 */
const launch = (v: number): Outfit => ({ jacket: "#ec7424", pants: "#ec7424", boots: "#2a2420", suit: true, hat: "hair", hair: [HAIR[0], HAIR[1], HAIR[4], HAIR[2], HAIR[6], HAIR[3], HAIR[5]][v % 7], skin: skinOf(v), ...(v === 3 ? { build: "stout" as const } : {}) });
/** the white spacewalk suit: bubble helmet over the comm cap, life-support pack, gold visor band raised */
const emu = (v: number): Outfit => ({ jacket: "#f0efea", pants: "#f0efea", boots: "#e2e0da", suit: true, hat: "helmet", cap: "#f2efe8", pack: "#e8e7e2", band: "#d9a83a", skin: skinOf(v), ...(v % 2 ? { scarf: "#c8352c" } : {}) });
/** today: hoodies, puffer jackets, sneakers */
const today = (v: number): Outfit => ({ jacket: ["#2a2a30", "#6a7a8a", "#c8602a", "#3a5a4a", "#e8e4dc", "#5a4a7a"][v % 6], pants: ["#2a2a34", "#3a4a6a", "#6a6a70"][v % 3], boots: ["#f2f0ea", "#2a2420"][v % 2],
  hat: "hair", hair: HAIR[(v + 5) % 7], skin: skinOf(v + 5), ...(v % 5 === 2 ? { glasses: true } : {}) });
/** the senator: a dark suit, grey hair, a red tie (generic) */
const SENATOR: Outfit = { jacket: "#2a3040", pants: "#2a3040", boots: "#171518", tie: "#8a2a2a", shirt: "#f4f6f8", hat: "hair", hair: GREY[1], skin: SKW[3], build: "stout" };
/** ground height above the set's base level under (x, z) */
const dyOf = (id: number) => {
  const set = SHOTS[id - 1].set;
  if (set === "beach") return (x: number, _z: number) => (x > BEACH[0] - 4 ? 0.05 : 0.02);
  if (set === "capitol") return (_x: number, _z: number) => 0.04;
  if (set === "pad") return (x: number, _z: number) => (Math.abs(Math.abs(x - PAD[0]) - 5.2) <= 1.2 ? 0.2 : Math.abs(x - PAD[0]) < 4 ? 0.04 : 0);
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
/** someone seen from behind (watching something beyond them); dy lowers the card for a seated person */
const backOf = (out: Stage, cam: CamInfo, who: Who, p: V3, sc = 1, dy = 0, shadow = true) => {
  const y = p[1] + DY(p[0], p[2]), d = cam.pos.distanceTo(tmp.set(p[0], y + 1.2 * sc, p[2])) / sc, [w, h, k] = tier(d);
  const light = light2D(cam, false), seed = (who.i % 7) + 1;
  out.places.push({ key: `B|${who.okey}|${q(light)}`, x: p[0], y: y + dy, z: p[2], scale: sc, draw: (pp) => bodyBack(pp, who.o, { light, seed }), size: [w, h, k] });
  if (shadow) blob(out, p[0], y, p[2], sc);
};
const W2 = (o: Outfit, i: number, key: string): Who => ({ i, o, okey: key });
const toCam = (cam: CamInfo, p: V3): [number, number] => { const dx = cam.pos.x - p[0], dz = cam.pos.z - p[2], L = Math.hypot(dx, dz) || 1; return [dx / L, dz / L]; };
/** a walker heading along dir at v m/s: side view (planted stride) or front view */
const walker = (out: Stage, cam: CamInfo, t: number, who: Who, p: V3, dir: [number, number], v: number, moving: boolean, fo: FrontOpts = {}, sc = 1, phOff?: number, hold = false, lope = false, so2: Partial<SideOpts> = {}) => {
  const view = viewOf(cam, p[0], p[2], dir[0], dir[1]);
  const [cx, cz] = toCam(cam, p), c = cx * dir[0] + cz * dir[1], fsh = Math.sqrt(Math.max(0, 1 - c * c));
  const off = phOff ?? hh(who.i, 3), ph = q(walkPhase(t, off), 30), hop = lope && moving ? lopeAt(t, off) : 0, P: V3 = [p[0], p[1] + hop, p[2]];
  if (view.side) stand(out, cam, who, P, fo, sc, { mode: moving ? "march" : "stand", phase: ph, stride: Math.max(0.2, (v * fsh) / 1.6 / sc), expr: fo.expr, blink: fo.blink, prop: hold ? "tuck" : undefined, ...so2 }, view, false);
  else {
    const lat = dir[0] * cam.right.x + dir[1] * cam.right.z;
    stand(out, cam, who, P, { mode: moving ? "march" : "stand", lift: lope ? 40 : 64, phase: ph, facing: lat > 0.4 ? 1 : lat < -0.4 ? -1 : 0, ...fo, ...(hold ? { prop: "hands" as const } : {}) }, sc, {}, view, false);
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
const held = (out: Stage, cam: CamInfo, view: { side: boolean }, key: string, cw: number, ch: number, draw: (p: Pen) => void, P: V3, d: [number, number], w: number, h: number, up = 1.0) => {
  const sf = screenFwd(cam, d), ww = view.side && sf < 0 ? -w : w;
  if (view.side) carry(out, cam, key, cw, ch, draw, P, up, ww, h, 0.22, 0.22 * sf); else carry(out, cam, key, cw, ch, draw, P, up - 0.05, w, h, 0.24, 0);
};
const v3 = (v: THREE.Vector3): V3 => [v.x, v.y, v.z];

// ---------------- the shots ----------------
export const stage = (id: number, t: number, cam: CamInfo): Stage => {
  const out: Stage = { places: [], fx: [] };
  const s = SHOTS[id - 1];
  LNAME = s.light; SUN = cam.sun.clone().normalize(); NOBLOB = s.light === "space"; NOCAST = s.light !== "day"; DY = dyOf(id);
  const [fa] = shotSpan(id), T0 = fa / FPS;
  const B = (i: number) => lidAt(t, i);
  const P = WALKS[id] ? walkAt(id, t) : ([0, 0, 0] as V3), d = WALKS[id] ? walkDir(id) : ([0, 1] as [number, number]), mv = WALKS[id] ? walkSense(id, t) !== 0 : false;
  const line = (G: [number, number, Outfit, Expr][], base: number, v: number, seed: number, hold: boolean[] = [], fo: Partial<FrontOpts> = {}, scale: number[] = []) =>
    G.map(([b, sd, o, e], i) => {
      const Q = follow(P, d, b, sd), hd = !!hold[i];
      const vw = walker(out, cam, t, W2(o, base + i, `L${id}_${i}`), Q, d, v, mv, { expr: e, blink: B(base + i), ...fo }, scale[i] ?? 1, hh(i, seed), hd);
      return { vw, Q, o };
    });
  /** passers-by: n walkers along x at z, alternating directions */
  const passersX = (n: number, z0: number, z1: number, x0: number, dx: number, v: number, base: number, outfit: (k: number) => Outfit, e: Expr = "smile_closed") => {
    for (let k = 0; k < n; k++) { const dir = k % 2 ? -1 : 1, Q: V3 = [x0 - k * dx + v * (t - T0) * dir, 0, k % 2 ? z1 : z0];
      walker(out, cam, t, W2(outfit(k), base + k, `p${id}_${k}`), Q, [dir, 0], v, true, { expr: e, blink: B(base + k) }, 1, hh(k, base)); }
  };

  // ---- 1: April 1990, a Florida beach: a family walks toward us; behind them the shuttle climbs up the coast ----
  if (id === 1) {
    const kid: Outfit = { ...beach90(4), build: "kid", hat: "cap", cap: "#e8483a" };
    line([[0, 0, beach90(0), "smile"], [0.25, 1.05, beach90(1), "laugh"]], 10, 0.9, 4);
    const Qk = follow(P, d, 0.5, -0.95);
    walker(out, cam, t, W2(kid, 12, "kid"), Qk, d, 0.9, true, { expr: "grin", blink: B(12), prop: "point", headTilt: -0.12 }, 0.72, hh(12, 3));
    // people along the beach with their backs to us, watching the launch
    const W: [number, number, number][] = [[-3.2, 15, 1], [-1.9, 15.6, 0.72], [2.4, 17.5, 1], [3.5, 17.0, 1], [-4.4, 21, 1], [5.6, 23, 1], [0.6, 26, 1]];
    W.forEach(([x, z, sc], k) => backOf(out, cam, W2(sc < 1 ? { ...beach90(k + 6), build: "kid" } : beach90(k + 6), 14 + k, "w" + k), rel(BEACH, x, 0, z), sc));
    // the launch: the flame under the stack, the smoke column along its path
    const { pos, tilt } = stackAt(t), up: V3 = [-Math.sin(tilt), Math.cos(tilt), 0], S = 2.4;
    const fk = 0.5 + 0.5 * Math.sin(t * 37), fl = Math.round(fk * 4) / 4;
    out.fx.push({ key: "flame" + fl, cw: 128, ch: 320, draw: (p) => fxFlame(p, fl), x: pos[0] - up[0] * 32 * S, y: pos[1] - up[1] * 32 * S, z: pos[2], w: 24 * S, h: 66 * S, rot: Math.atan2(-(up[0] * cam.right.x + up[2] * cam.right.z), up[1]), soft: true, opacity: 1, glow: 1.7, nofog: true, depth: true });
    for (let k = 0; k < 30; k++) {
      const age = 0.25 + k * 0.32, sp = stackAt(t - age), sz = (14 + 9 * age) * S * (0.85 + 0.3 * hh(k, 2));
      if (sp.pos[1] < 10) continue;
      out.fx.push({ key: "smoke" + (k % 6), cw: 256, ch: 256, draw: (p) => fxSmoke(p, k % 6), x: sp.pos[0] - Math.sin(sp.tilt) * -8 * S + (hh(k, 3) - 0.5) * 6 * S, y: sp.pos[1] - 8 * S, z: sp.pos[2] + (hh(k, 4) - 0.5) * 10 * S, w: sz, h: sz, soft: true, opacity: Math.max(0.35, 0.95 - age * 0.05), glow: 1.04, depth: true });
    }
  }
  // ---- 2: the clean room: two technicians in bunny suits walk past the mirror, almost eight feet wide ----
  if (id === 2) {
    line([[0, 0, bunny(0), "smile_closed"], [-1.25, 0.6, bunny(1), "smile"]], 20, 0.85, 2);
    walker(out, cam, t, W2(bunny(3), 22, "b3"), rel(LAB, 5.4, 0, 2.7), [0, 1], 0, false, { expr: "neutral", blink: B(22) }, 1, 0, false, false, { reach: true });
  }
  // ---- 3: the control room: an astronomer walks up to the wall screen with a coffee; every star has a halo ----
  if (id === 3) {
    const o = engineer(1), shock = t >= T_HALO + 0.4;
    const vw = walker(out, cam, t, W2(o, 30, "ast"), P, d, 0.85, mv, { expr: shock ? "dazed" : "smile_closed", blink: B(30) }, 1, hh(30, 3), true);
    held(out, cam, vw, "coffee" + o.skin, 140, 180, (p) => fxCoffee(p, o.skin!), P, d, 0.2, 0.26);
    const OPS: [number, number, Outfit][] = [[3.6, 1.5, engineer(2)], [-3.6, 1.5, woman90(3)], [3.6, -1.1, engineer(4)], [-3.6, -3.7, suit90(1)]];
    OPS.forEach(([x, z, oo], k) => walker(out, cam, t, W2(oo, 31 + k, "op" + k), rel(CONTROL, x, 0, z), [0, 1], 0, false, { expr: t >= T_HALO + 0.6 + 0.2 * k ? "shock" : "neutral", blink: B(31 + k) }, 1, 0, false, false, { reach: t < T_HALO + 0.6 + 0.2 * k }));
  }
  // ---- 4: the corridor: an engineer paces with a printout: checked, checked again ----
  if (id === 4) {
    const o = engineer(0), sense = walkSense(4, t), dd: [number, number] = [d[0] * sense, d[1] * sense];
    walker(out, cam, t, W2(o, 40, "eng"), P, dd, 1.15, true, { expr: "nervous", blink: B(40) }, 1, hh(40, 3), true);
    carry(out, cam, "print" + o.skin, 300, 260, (p) => fxPrintout(p, o.skin!), P, 0.95, 0.5, 0.43, 0.3);
    stand(out, cam, W2(engineer(3), 41, "e2"), rel(CORRIDOR, -6.0, 0, 1.1), { mode: "stand", expr: "nervous", blink: B(41), facing: 1 });
    passersX(1, CORRIDOR[2] + 0.9, CORRIDOR[2] + 0.9, CORRIDOR[0] - 9, 0, 0.9, 42, (k) => woman90(k + 2), "neutral");
  }
  // ---- 5: a technician walks to the mirror's edge; the magnifying glass: a hair, and the sliver at the very edge ----
  if (id === 5) {
    const o = bunny(2), stopT = T0 + WALKS[5].stop! / WALKS[5].v, up = smooth((t - stopT) / 0.5), rim = v3(SPOTS.rim);
    if (mv) walker(out, cam, t, W2(o, 50, "t5"), P, d, 0.85, true, { expr: "smile_closed", blink: B(50) }, 1, hh(50, 3), true);
    else stand(out, cam, W2(o, 50, "t5"), P, { mode: "stand", expr: t >= T_HAIR + 0.6 ? "shock" : "neutral", blink: B(50), prop: "hold", facing: 1 });
    const u = clamp01((t - T_HAIR) / 0.9), qu = Math.round(u * 20) / 20;
    const hx = P[0], hy = 1.15, hz = P[2], [cx, cz] = toCam(cam, rim);
    const x = hx + (rim[0] + cx * 0.3 - hx) * up, y = hy + (rim[1] + 0.05 - hy) * up, z = hz + (rim[2] + cz * 0.3 - hz) * up, w = 0.26 + 0.34 * up;
    out.fx.push({ key: "mag" + qu + o.skin, cw: 300, ch: 360, draw: (p) => fxMagnifier(p, qu, o.skin!), x, y, z, w, h: w * 1.2 });
    stand(out, cam, W2(bunny(5), 51, "t6"), rel(LAB, 2.5, 0, 0.1), { mode: "stand", expr: t >= T_HAIR + 0.9 ? "shock" : "smile_closed", blink: B(51), facing: -1 });
  }
  // ---- 6: the capitol plaza: the senator walks toward the reporters; a turkey with an antenna in his speech bubble ----
  if (id === 6) {
    walker(out, cam, t, W2(SENATOR, 60, "sen"), P, d, 0.9, true, { expr: t >= T_TURKEY ? "stern" : "smile_closed", blink: B(60) }, 1, hh(60, 3));
    line([[1.3, 1.0, suit90(2), "neutral"], [1.5, -1.1, woman90(1), "smile_closed"]], 61, 0.9, 6, [true, true]);
    const R: [number, number][] = [[-0.7, 4.0], [0.75, 3.8]];
    R.forEach(([x, z], k) => { const Q = rel(CAPITOL, x, 0, z); backOf(out, cam, W2(k === 1 ? woman90(k + 5) : suit90(k + 3), 63 + k, "rep" + k), Q);
      carry(out, cam, "mic" + k, 120, 200, (p) => fxMic(p, skinOf(k + 3)), Q, 1.25, 0.12, 0.2, 0.25, (x > 0 ? 0.3 : -0.3) * (cam.right.x < 0 ? -1 : 1)); });
    if (t >= T_TURKEY) { const k = backOut((t - T_TURKEY) / 0.35), w = 1.15 * k;
      carry(out, cam, "turkey", 360, 320, fxTurkey, P, 2.35 + 0.15 * k, w, w * 0.89, 0.3, 0.75); }
  }
  // ---- 7: the comedy bar: a man walks along the wall of famous disasters and stops at the telescope's picture ----
  if (id === 7) {
    const o = casual90(5);
    if (mv) walker(out, cam, t, W2(o, 70, "m7"), P, d, 0.8, true, { expr: "grin", blink: B(70) }, 1, hh(70, 3));
    else backOf(out, cam, W2(o, 70, "m7"), P, 1, 0.62, false);
    walker(out, cam, t, W2({ ...casual90(2), jacket: "#f2f0ea" }, 71, "bt"), rel(BAR, -5.7, 0, -0.4), [1, 0], 0, false, { expr: "smile", blink: B(71) }, 1, 0, false, false, { reach: true });
    walker(out, cam, t, W2(woman90(4), 72, "pt1"), rel(BAR, -4.0, 0, -1.6), [-1, 0], 0, false, { expr: "laugh", blink: B(72) }, 1, 0, false, false, { reach: true });
    walker(out, cam, t, W2(casual90(7), 73, "pt2"), rel(BAR, -4.0, 0, 0.6), [-1, 0], 0, false, { expr: "grin", blink: B(73) }, 1, 0, false, false, { reach: true });
  }
  // ---- 8: the test tower: a technician walks past and looks up; a fleck of paint drops off the cap, the laser glints ----
  if (id === 8) {
    const o = engineer(5);
    walker(out, cam, t, W2(o, 80, "t8"), P, d, 0.85, true, { expr: t >= T_FLECK + 0.3 ? "shock" : "neutral", blink: B(80), headTilt: -0.2 }, 1, hh(80, 3), true);
    const cap = SPOTS.cap;
    if (cap) {
      // the laser comes down at a slant from the corrector and hits the cap (offset from the rod so it reads as a beam)
      const L = 1.7, th = 0.32, rx = cam.right.x, rz = cam.right.z;
      out.fx.push({ key: "laser", cw: 16, ch: 256, draw: fxLaser, x: cap.x + rx * Math.sin(th) * L / 2, y: cap.y + Math.cos(th) * L / 2, z: cap.z - 0.06 + rz * Math.sin(th) * L / 2, w: 0.05, h: L, rot: -th, soft: true, opacity: 1, glow: 1.8, nofog: true });
      if (t < T_FLECK) out.fx.push({ key: "fleck", cw: 64, ch: 64, draw: fxFleck, x: cap.x, y: cap.y - 0.03, z: cap.z - 0.09, w: 0.085, h: 0.085 });
      else { const u = t - T_FLECK, y = cap.y - 0.06 - 0.12 * u - 0.04 * u * u; if (y > 0.05) out.fx.push({ key: "fleck", cw: 64, ch: 64, draw: fxFleck, x: cap.x + 0.04 * Math.sin(u * 5), y, z: cap.z - 0.09, w: 0.085, h: 0.085, rot: u * 4 });
        out.fx.push({ key: "chip", cw: 128, ch: 128, draw: (p) => fxGlint(p, "#f4f8ff"), x: cap.x + 0.02, y: cap.y + 0.035, z: cap.z - 0.1, w: 0.045, h: 0.045, soft: true, opacity: 0.9, glow: 1.3, nofog: true });   // the bare metal where the paint was
        const g = Math.max(0, 1 - Math.abs(u - 0.35) / 0.6) * 0.6 + 0.4; out.fx.push({ key: "glint", cw: 128, ch: 128, draw: (p) => fxGlint(p, "#ff8a7a"), x: cap.x, y: cap.y + 0.07, z: cap.z - 0.1, w: 0.12 * g, h: 0.12 * g, soft: true, opacity: 0.75, glow: 1.3, nofog: true }); }
    }
    walker(out, cam, t, W2(engineer(2), 81, "t8b"), rel(POLISH, 6.2, 0, 3.4), [0, 1], 0, false, { expr: "neutral", blink: B(81) }, 1, 0, false, false, { reach: true });
  }
  // ---- 9: the polisher walks past the turning mirror; it flashes on "perfectly" ----
  if (id === 9) {
    walker(out, cam, t, W2(engineer(1), 90, "pol"), P, d, 0.8, true, { expr: t >= T_SHINE ? "grin" : "smile_closed", blink: B(90) }, 1, hh(90, 3));
    const fl = Math.max(0, 1 - Math.abs(t - T_SHINE - 0.5) / 0.8);
    if (fl > 0) out.fx.push({ key: "shine", cw: 128, ch: 128, draw: (p) => fxGlint(p), x: POLISH[0] + 0.3, y: 1.75, z: POLISH[2] + 0.4, w: 2.6 * fl, h: 2.6 * fl, soft: true, opacity: 1, glow: 1.8, nofog: true });
    walker(out, cam, t, W2(engineer(4), 91, "p9b"), rel(POLISH, -6.2, 0, 4.6), [0, 1], 0, false, { expr: "smile", blink: B(91) }, 1, 0, false, false, { reach: true });
  }
  // ---- 10: night: a parent and a kid carry lawn chairs into the yard; a moving star crosses the sky ----
  if (id === 10) {
    const kid: Outfit = { ...casual90(10), build: "kid", hat: "hair" }, looking = !mv, pointing = t >= T_ORBIT - 0.3;
    const vw = walker(out, cam, t, W2(casual90(1), 100, "dad"), P, d, 0.8, mv, { expr: looking ? "smile" : "smile_closed", blink: B(100), ...(looking ? { headTilt: -0.24 } : {}) }, 1, hh(100, 3), true);
    const sk = casual90(1).skin!; if (vw.side) held(out, cam, vw, "chair" + sk, 200, 300, (p) => fxChair(p, sk), P, d, 0.38, 0.57, 0.85); else carry(out, cam, "chair" + sk, 200, 300, (p) => fxChair(p, sk), P, 0.72, 0.38, 0.57, 0.2, 0.36);
    const Qk = follow(P, d, 0.4, 0.72);
    const vk = walker(out, cam, t, W2(kid, 101, "kid"), Qk, d, 0.8, mv, { expr: pointing ? "grin" : "smile", blink: B(101), ...(looking ? { headTilt: -0.26 } : {}), ...(pointing && !mv ? { prop: "point" as const } : {}) }, 0.72, hh(101, 3), !pointing || mv);
    if (!pointing || mv) { if (vk.side) held(out, cam, vk, "chairK" + kid.skin, 200, 300, (p) => fxChair(p, kid.skin!), [Qk[0], Qk[1] - 0.22, Qk[2]], d, 0.3, 0.45, 0.85); else carry(out, cam, "chairK" + kid.skin, 200, 300, (p) => fxChair(p, kid.skin!), Qk, 0.5, 0.3, 0.45, 0.2, -0.27); }
    const u = (t - T0) / 9;
    const sx = YARD[0] + 170 - 340 * u, sy = 230 + 30 * Math.sin(u * 3);
    out.fx.push({ key: "trail", cw: 256, ch: 16, draw: fxTrail, x: sx + 14, y: sy + 1.2 * Math.cos(u * 3), z: YARD[2] + 320, w: 28, h: 1.6, soft: true, opacity: 0.8, glow: 1.4, nofog: true });
    out.fx.push({ key: "sat", cw: 64, ch: 64, draw: fxSatellite, x: sx, y: sy, z: YARD[2] + 320, w: 7, h: 7, soft: true, opacity: 1, glow: 2.0, nofog: true });
  }
  // ---- 11: the optician: a squinting kid walks up to the counter; on "glasses" they go on and the world is sharp ----
  if (id === 11) {
    const on = t >= T_GLASSES, kid: Outfit = { ...casual90(6), build: "kid", hat: "hair", hair: HAIR[3], glasses: on };
    if (mv) walker(out, cam, t, W2(kid, 110, "kid"), P, d, 0.75, true, { expr: "pained", blink: B(110) }, 0.72, hh(110, 3));
    else stand(out, cam, W2(kid, 110, "kid"), P, { mode: "stand", expr: on ? "grin" : "pained", blink: B(110), facing: on ? (Math.floor((t - T_GLASSES) * 1.5) % 2 ? 1 : -1) : 1, ...(on ? { headTilt: -0.06 } : {}) }, 0.72);
    const Qp = follow(P, d, 1.1, -0.5);
    if (mv) walker(out, cam, t, W2(woman90(2), 111, "par"), Qp, d, 0.75, true, { expr: "smile", blink: B(111) }, 1, hh(111, 3));
    else stand(out, cam, W2(woman90(2), 111, "par"), Qp, { mode: "stand", expr: on ? "laugh" : "smile", blink: B(111), facing: 1 });
    const opt: Outfit = { jacket: "#f4f6f8", shirt: "#cfdcec", tie: "#2a4a7a", pants: "#3a3c44", boots: "#171518", hat: "hair", hair: HAIR[4], skin: SKB[1], glasses: true };
    const Qo = rel(OPTICIAN, 1.5, 0, 1.75);
    stand(out, cam, W2(opt, 112, "opt"), Qo, { mode: "stand", expr: "smile", blink: B(112), facing: -1, ...(on ? {} : { prop: "hold" as const }) });
    if (!on) carry(out, cam, "specs" + opt.skin, 180, 110, (p) => fxSpecs(p, opt.skin!), Qo, 1.08, 0.2, 0.12, 0.35, 0.25 * (cam.right.x < 0 ? 1 : -1));
  }
  // ---- 12: December 1993, dawn: seven astronauts in orange suits walk out toward the van, helmets in hand ----
  if (id === 12) {
    const G: [number, number, Outfit, Expr][] = [[0, 0.75, launch(0), "smile"], [0, -0.75, launch(1), "grin"], [1.6, 0.75, launch(2), "smile_closed"], [1.6, -0.75, launch(3), "smile"],
      [3.2, 0.75, launch(4), "grin"], [3.2, -0.75, launch(5), "smile_closed"], [4.8, 0, launch(6), "smile"]];
    line(G, 120, 1.05, 12).forEach(({ vw, Q, o }, i) => { if (vw.side) held(out, cam, vw, "helm" + o.skin, 220, 220, (p) => fxHelmet(p, o.skin!), Q, d, 0.36, 0.36, 0.9);
      else carry(out, cam, "helm" + o.skin, 220, 220, (p) => fxHelmet(p, o.skin!), Q, 0.8, 0.36, 0.36, 0.2, i % 2 ? -0.34 : 0.34); });
    const tech: Outfit = { jacket: "#f2f4f6", pants: "#f2f4f6", boots: "#2a2420", hat: "cap", cap: "#f2f4f6", skin: skinOf(3) };
    stand(out, cam, W2(tech, 128, "tc1"), rel(PAD, -4.6, 0, -2.6), { mode: "stand", expr: "smile", blink: B(128), facing: 1, wave: Math.sin(t * 6) });
    stand(out, cam, W2({ ...tech, skin: skinOf(5) }, 129, "tc2"), rel(PAD, 1.4, 0, -6.0), { mode: "stand", expr: "smile_closed", blink: B(129), facing: -1 });
  }
  // ---- 13: orbit: an astronaut carries the box of glasses into the telescope; another waits at the open bay ----
  if (id === 13) {
    const bx = v3(boxAt(13, t)), bay = v3(SPOTS.bay);
    stand(out, cam, W2(emu(0), 130, "ev1"), [bx[0] - 0.3, bx[1] - 1.2, bx[2] - 0.7], { mode: "stand", expr: "smile_closed", blink: B(130), prop: "hands", facing: 1 }, 1, {}, front, false);
    stand(out, cam, W2(emu(1), 131, "ev2"), [bay[0] + 0.9, bay[1] - 1.0, bay[2] - 0.7], { mode: "stand", expr: "smile", blink: B(131), facing: -1, wave: t > T0 + 2 ? Math.sin(t * 3) * 0.5 : 0 }, 1, {}, front, false);
  }
  // ---- 14: January 1994: the senator walks to the podium and holds up the two pictures; the cameras flash ----
  if (id === 14) {
    const hold = t >= T_HOLD, k = smooth((t - T_HOLD) / 0.4);
    if (mv) walker(out, cam, t, W2(SENATOR, 140, "sen"), P, d, 0.8, true, { expr: "smile_closed", blink: B(140) }, 1, hh(140, 3));
    else stand(out, cam, W2(SENATOR, 140, "sen"), P, { mode: "stand", expr: hold ? "grin" : "smile", blink: B(140), ...(hold ? { prop: "hands" as const } : { facing: 1 }) });
    if (hold) carry(out, cam, "pics", 440, 280, (p) => fxPictures(p, SENATOR.skin!), P, 0.9 + 0.12 * k, 0.75, 0.48, 0.35);
    const seats: [number, number][] = [];
    for (let kx = 0; kx < 6; kx++) for (let j = 0; j < 2; j++) if (!((kx === 1 && j === 1) || (kx === 2 && j === 0))) seats.push([-4.2 + kx * 1.6 + (kx > 2 ? 0.8 : 0), 1.6 - j * 1.2]);
    seats.forEach(([x, z], i) => backOf(out, cam, W2(i % 3 === 1 ? woman90(i) : suit90(i + 1), 141 + i, "aud" + i), rel(PRESS, x, 0, z + 0.05), 1, 0.42, false));
    const PH2: [number, number][] = [[-5.6, 1.6], [5.4, 1.2], [-5.2, -1.6]];
    PH2.forEach(([x, z], i) => { const Q = rel(PRESS, x, 0, z), o = casual90(i + 3);
      stand(out, cam, W2(o, 150 + i, "ph" + i), Q, { mode: "stand", expr: "neutral", blink: 0, facing: x > 0 ? -1 : 1, prop: "hold" });
      carry(out, cam, "cam" + o.skin, 200, 160, (p) => fxCamera(p, o.skin!), Q, 1.42, 0.3, 0.24, 0.3);
      for (let n = 0; n < 6; n++) { const tf = T0 + 0.6 + hh(i * 7 + n, 3) * 2.5 + (hold ? 0 : 99), tf2 = T_HOLD + 0.1 + n * 0.32 + 0.15 * i;
        for (const tq of [tf, tf2]) if (t >= tq && t < tq + 0.12) carry(out, cam, "flash", 256, 256, fxFlash, Q, 1.55, 0.9, 0.9, 0.5, 0, { soft: true, opacity: 1, glow: 1.8, nofog: true }); } });
  }
  // ---- 15: 2009: an astronaut slides the box of glasses out of the bay; another rides the arm ----
  if (id === 15) {
    const bx = v3(boxAt(15, t)), foot = v3(SPOTS.foot), bay15 = v3(SPOTS.bay);   // ev3 walks only part of the way, so the sill never hides him
    stand(out, cam, W2(emu(2), 150, "ev3"), [bx[0] + 0.75, bx[1] - 1.2, bay15[2] - 0.45 - (bay15[2] + 0.28 - bx[2]) * 0.4], { mode: "stand", expr: t >= T_OFF + 1 ? "grin" : "smile_closed", blink: B(150), prop: "grab", facing: -1 }, 1, {}, front, false);
    stand(out, cam, W2(emu(3), 151, "ev4"), [foot[0], foot[1] + 0.1, foot[2]], { mode: "stand", expr: "smile", blink: B(151), facing: 1 }, 1, {}, front, false);
  }
  // ---- 16: today: a kid in glasses and a parent walk to the museum case with the glasses in it ----
  if (id === 16) {
    const kid: Outfit = { ...today(2), build: "kid", glasses: true, hair: HAIR[6] }, par = today(5);
    if (mv) { walker(out, cam, t, W2(kid, 160, "kid"), P, d, 0.75, true, { expr: "grin", blink: B(160) }, 0.72, hh(160, 3));
      walker(out, cam, t, W2(par, 161, "par"), follow(P, d, 0.0, 0.8), d, 0.75, true, { expr: "smile", blink: B(161) }, 1, hh(161, 3)); }
    else { backOf(out, cam, W2(kid, 160, "kid"), P, 0.72); stand(out, cam, W2(par, 161, "par"), follow(P, d, 0.0, 0.8), { mode: "stand", expr: "smile", blink: B(161), facing: -1, prop: "point" }); }
    passersX(3, MUSEUM[2] + 6.5, MUSEUM[2] + 8.5, MUSEUM[0] + 8, 6, 0.8, 162, (k) => today(k + 6));
  }
  void lopeAt; void THREE; void T_OFF; void LAB;
  return out;
};
const backOut = (u: number) => { const x = clamp01(u), c = 1.9; return 1 + (c + 1) * (x - 1) ** 3 + c * (x - 1) ** 2; };
