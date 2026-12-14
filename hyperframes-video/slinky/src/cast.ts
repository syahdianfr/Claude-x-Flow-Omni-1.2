// Our cast as lit flat cards in the 3D world (pool / actor / fx machinery from the bridge, Midway and Nusantara
// shorts) and who walks where in every shot of "The Spring That Walked": a 1943 navy engineer and his wife, workshop
// colleagues, a toy-shop owner, 1945 shoppers, kids passing a bucket, a radio man in a jungle clearing, families at
// Christmas, a kid and a dog today. Generic people: no likenesses.
import * as THREE from "three";
import { Pen, bodyFront, bodySide, bodyBack, Outfit, Expr, FrontOpts, SideOpts, fxContact, fxShadow } from "./toon";
import { fxRope } from "./fx_electric";
import { fxDog } from "./fx_burr";
import { fxCoil, fxTray, fxDict, fxBox, fxBucket, fxRadio, fxGift } from "./fx_slinky";
import { FPS, SHOTS, ST, V3, clamp01, Light, rel, smooth, WORK, HOME, STORE, TOYS, PARLOR, TOWN, FIELD,
  WALKS, walkAt, walkDir, walkPhase, walkSense, lopeAt, shotSpan, hop, T_KNOCK, T_STANDS, T_SLINKY, T_UNLUCK, T_WALKING, T_NINETY, T_TREES, T_END } from "./story";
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
export type CamInfo = { pos: THREE.Vector3; right: THREE.Vector3; up: THREE.Vector3; sun: THREE.Vector3 };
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
/** a profile view turned toward a target point (for someone working at a bench or a table) */
const faceTo = (cam: CamInfo, P: V3, at: V3) => ({ side: true, mirror: (at[0] - P[0]) * cam.right.x + (at[2] - P[2]) * cam.right.z < 0 });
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
  interior: [0.22, 0.2, 0.3], grey: [0.26, 0.27, 0.33], snow: [0.36, 0.4, 0.6], moon: [0.05, 0.05, 0.07], space: [0.05, 0.05, 0.07], storm: [0.2, 0.22, 0.26] };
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


// ---------------- outfits (generic people of each age: no likenesses) ----------------
const SKW = ["#f2c9a8", "#e8bf98", "#f0caa0", "#e2b48c", "#f6d2b2"];
const SKB = ["#8a5a3c", "#6e4630", "#9a6a48", "#5e3c28", "#7a4e34"];
const HAIR = ["#2a201a", "#5a3b2a", "#8a5a3a", "#c9a46a", "#3a2a20", "#7a6a5a", "#1a1614"];
const GREY = ["#d8d8d4", "#c4c4c0", "#e8e6e0", "#b0aeaa"];
const skinOf = (v: number) => (v % 5 === 2 ? SKB[v % 5] : SKW[v % 5]);
/** the engineer, 1943: a khaki work shirt and tie, dark trousers */
const RICH: Outfit = { jacket: "#c8b48a", pants: "#4a4a44", boots: "#2a201a", hat: "hair", hair: HAIR[0], skin: SKW[0], tie: "#4a3a2a", shirt: "#c8b48a" };
/** his wife, 1943: a blue dress */
const BETTY: Outfit = { jacket: "#3a78b8", dress: "#3a78b8", pants: SKW[2], boots: "#5a2a2a", hat: "hair", hair: HAIR[2], skin: SKW[2], lapel: "#f2eee4" };
/** workshop colleagues: grey work coats */
const coll = (v: number): Outfit => ({ jacket: ["#7a8a92", "#8a7a62", "#6a7a6a"][v % 3], pants: ["#3a3a44", "#4a4038", "#5a5a60"][v % 3], boots: "#2a2018", hat: "hair", hair: HAIR[(v + 1) % 7], skin: skinOf(v + 3), glasses: v % 3 === 1 });
/** the toy-shop owner: a brown waistcoat, a moustache, glasses */
const OWNER: Outfit = { jacket: "#6a4a2e", pants: "#4a3a2a", boots: "#2a201a", hat: "hair", hair: GREY[1], skin: SKW[3], shirt: "#f2ece0", tie: "#7a2a2a", glasses: true, moustache: GREY[1] };
/** the 1940s: coats and hats (men in fedoras, women in dresses) */
const forties = (v: number): Outfit => v % 2
  ? { jacket: ["#8a3a3a", "#3a6a5a", "#7a5a8a", "#c88a3a"][v % 4], dress: ["#8a3a3a", "#3a6a5a", "#7a5a8a", "#c88a3a"][v % 4], pants: skinOf(v), boots: "#3a2420", hat: "hair", hair: HAIR[(v + 2) % 7], skin: skinOf(v) }
  : { jacket: ["#4a4a52", "#6a5040", "#3a4a5a", "#5a5a48"][v % 4], pants: ["#3a3a40", "#4a4034"][v % 2], boots: "#2a2018", hat: "fedora", cap: ["#3a3430", "#5a4a3a"][v % 2], hair: HAIR[(v + 1) % 7], skin: skinOf(v + 1), tie: ["#7a2a2a", "#2a4a6a"][v % 2], shirt: "#f2ece0" };
/** 1940s kids */
const kid40 = (v: number): Outfit => ({ jacket: ["#c8602a", "#3a6aa8", "#8a3a3a", "#4a7a4a", "#c8a03a", "#6a5a8a"][v % 6], pants: ["#4a4038", "#3a3a48"][v % 2], boots: "#2a2018", hat: v % 3 === 0 ? "newsboy" : "hair", cap: "#5a5048", hair: HAIR[(v + 3) % 7], skin: skinOf(v + 2), build: "kid" });
/** the radio man: olive fatigues, a helmet */
const RADIO: Outfit = { jacket: "#5a6a42", pants: "#5a6a42", boots: "#2a2420", hat: "hardhat", cap: "#4a5a36", hair: HAIR[0], skin: SKB[1] };
/** today: a kid in a bright top and white shoes */
const kidT = (v: number): Outfit => ({ jacket: ["#e8483a", "#3a8ad8", "#f2c43a", "#4ac87a"][v % 4], pants: ["#2a2a34", "#3a4a6a"][v % 2], boots: "#f6f4ee", hat: "hair", hair: HAIR[(v + 5) % 7], skin: skinOf(v + 5), build: "kid" });

/** ground height above the set's base level under (x, z) */
const dyOf = (id: number) => {
  const set = SHOTS[id - 1].set;
  if (set === "town") return (_x: number, z: number) => (Math.abs(Math.abs(z - TOWN[2]) - 6.0) <= 2.0 ? 0.12 : 0);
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
  const off = phOff ?? hh(who.i, 3), ph = q(walkPhase(t, off), 30), hop2 = lope && moving ? lopeAt(t, off) : 0, P: V3 = [p[0], p[1] + hop2, p[2]];
  if (view.side) stand(out, cam, who, P, fo, sc, { mode: moving ? "march" : "stand", phase: ph, stride: Math.max(0.2, (v * fsh) / 1.6 / sc), expr: fo.expr, blink: fo.blink, prop: hold ? "tuck" : undefined, ...so2 }, view, false);
  else {
    const lat = dir[0] * cam.right.x + dir[1] * cam.right.z;
    stand(out, cam, who, P, { mode: moving ? "march" : "stand", lift: lope ? 40 : 64, phase: ph, facing: lat > 0.4 ? 1 : lat < -0.4 ? -1 : 0, ...fo, ...(hold ? { prop: "hands" as const } : {}) }, sc, {}, view, false);
  }
  blob(out, p[0], p[1] + DY(p[0], p[2]), p[2], sc * (1 - 1.5 * hop2));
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
/** a card stretched from a to b (a string, a spark, a bolt): the card's top is at b; width w */
/** a long line (a kite string) as n short cards, shortest at a: each card takes its depth from its own middle, so a
 *  single long card's depth (its far middle) no longer lets the scenery in between hide its near end */
const rope = (out: Stage, cam: CamInfo, a: V3, b: V3, w: number, n = 12, key = "rope", draw: (p: Pen) => void = fxRope) => {
  const at = (u: number): V3 => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u];
  const c = cam.pos;
  for (let k = 0; k < n; k++) { const p0 = at((k / n) ** 2), p1 = at(((k + 1) / n) ** 2), dd = Math.hypot((p0[0] + p1[0]) / 2 - c.x, (p0[1] + p1[1]) / 2 - c.y, (p0[2] + p1[2]) / 2 - c.z);
    span(out, cam, key, 32, 512, draw, p0, p1, key === "rope" ? Math.max(w, dd * 0.0011) : w); }   // never thinner than ~1.5 px, or it breaks into dashes
};
const span = (out: Stage, cam: CamInfo, key: string, cw: number, ch: number, draw: (p: Pen) => void, a0: V3, b0: V3, w: number, extra: Partial<FxPlace> = {}) => {
  // slide both ends along their view rays to the depth of the middle: the camera-facing card then covers exactly the
  // segment's on-screen span (chained cards meet on screen; a receding line keeps its perspective)
  const c = cam.pos, R = cam.right, U = cam.up, F: V3 = [U.y * R.z - U.z * R.y, U.z * R.x - U.x * R.z, U.x * R.y - U.y * R.x];
  const dep = (p: V3) => (p[0] - c.x) * F[0] + (p[1] - c.y) * F[1] + (p[2] - c.z) * F[2];
  const da = Math.max(0.05, dep(a0)), db = Math.max(0.05, dep(b0)), dm = (da + db) / 2;
  const toM = (p: V3, dp: number): V3 => [c.x + (p[0] - c.x) * dm / dp, c.y + (p[1] - c.y) * dm / dp, c.z + (p[2] - c.z) * dm / dp];
  const a = da > 0.06 && db > 0.06 ? toM(a0, da) : a0, b = da > 0.06 && db > 0.06 ? toM(b0, db) : b0;
  const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], dr = d[0] * cam.right.x + d[1] * cam.right.y + d[2] * cam.right.z, du = d[0] * cam.up.x + d[1] * cam.up.y + d[2] * cam.up.z;
  out.fx.push({ key, cw, ch, draw, x: (a[0] + b[0]) / 2, y: (a[1] + b[1]) / 2, z: (a[2] + b[2]) / 2, w, h: Math.hypot(dr, du), rot: Math.atan2(-dr, du), ...extra });
};
const v3 = (v: THREE.Vector3): V3 => [v.x, v.y, v.z];
/** p slid along its view ray to the camera depth of ref: same spot on screen, drawn in front of what lies between */
const atDepth = (cam: CamInfo, p: V3, ref: V3): V3 => {
  const c = cam.pos, R = cam.right, U = cam.up, F: V3 = [U.y * R.z - U.z * R.y, U.z * R.x - U.x * R.z, U.x * R.y - U.y * R.x];
  const dep = (q: V3) => (q[0] - c.x) * F[0] + (q[1] - c.y) * F[1] + (q[2] - c.z) * F[2], k = dep(ref) / Math.max(0.05, dep(p));
  return [c.x + (p[0] - c.x) * k, c.y + (p[1] - c.y) * k, c.z + (p[2] - c.z) * k];
};
/** a point lat metres screen-right and up metres above p, near metres toward the camera */
const off3 = (cam: CamInfo, p: V3, lat: number, up: number, near = 0): V3 => { const [cx, cz] = toCam(cam, p); return [p[0] + cam.right.x * lat + cx * near, p[1] + up, p[2] + cam.right.z * lat + cz * near]; };
const RUN_V = 0.28 / 0.55;

// ---------------- the shots ----------------
export const stage = (id: number, t: number, cam: CamInfo): Stage => {
  const out: Stage = { places: [], fx: [] };
  const s = SHOTS[id - 1];
  LNAME = s.light; SUN = cam.sun.clone().normalize(); NOBLOB = s.light === "space"; NOCAST = s.light !== "day"; DY = dyOf(id);
  const [fa] = shotSpan(id), T0 = fa / FPS;
  const B = (i: number) => lidAt(t, i);
  const P = WALKS[id] ? walkAt(id, t) : ([0, 0, 0] as V3), d = WALKS[id] ? walkDir(id) : ([0, 1] as [number, number]), mv = WALKS[id] ? walkSense(id, t) !== 0 : false;
  /** the dog (a side-view card facing its way along d on screen), trotting or sitting */
  const dog = (Q: V3, dd: [number, number], moving: boolean, sit = false, off = 0.3) => {
    const sf = screenFwd(cam, dd), ph = moving ? q(walkPhase(t * 1.5, off), 12) : 0, wag = q(walkPhase(t * 2.2, off), 8);
    carry(out, cam, `dog|${ph}|${wag}|${sit}`, 320, 240, (p) => fxDog(p, ph, 0, wag, sit), Q, 0.335, sf > 0 ? 0.9 : -0.9, 0.675, 0.05, 0);
    blob(out, Q[0], Q[1] + DY(Q[0], Q[2]), Q[2], 0.9);
  };
  /** something carried out in front by a walker (side view: reaching arms, card ahead of the chest; front view: centred) */
  const ahead = (view: { side: boolean }, key: string, cw: number, ch: number, draw: (p: Pen) => void, Q: V3, dd: [number, number], up: number, w: number, h: number, sc = 1) => {
    const sf = screenFwd(cam, dd);
    if (view.side) carry(out, cam, key, cw, ch, draw, Q, up * sc, w, h, 0.12, 0.34 * sc * sf); else carry(out, cam, key, cw, ch, draw, Q, (up - 0.08) * sc, w, h, 0.28 * sc, 0);
  };
  const REACH = { reach: true } as const;
  const sideStand = (who: Who, Q: V3, expr: Expr, dd: [number, number], blink: number, sc = 1) =>
    (stand(out, cam, who, Q, {}, sc, { mode: "stand", expr, blink, reach: true }, { side: true, mirror: screenFwd(cam, dd) < 0 }), { side: true });

  // ---- 1: today: a kid walks beside a spring walking down the stairs; the dog behind ----
  if (id === 1) {
    walker(out, cam, t, W2(kidT(0), 10, "kid"), P, d, RUN_V, true, { expr: "grin", blink: B(10) }, 0.72, hh(10, 3));
    dog(follow(P, d, 1.0, -0.25), d, true);
  }
  // ---- 2: 1943, the workshop: Richard walks along the benches with a tray of springs; colleagues at work ----
  if (id === 2) {
    const v = walker(out, cam, t, W2(RICH, 20, "ri"), P, d, 0.85, true, { expr: "smile_closed", blink: B(20) }, 1, hh(20, 3), false, false, REACH);
    ahead(v, "tray", 260, 160, fxTray, P, d, 1.05, 0.46, 0.28);
    [-5.6, 3.4].forEach((x, k) => backOf(out, cam, W2(coll(k), 300 + k, "cb" + k), rel(WORK, x, 0, 3.75)));
  }
  // ---- 3: he walks past the wall shelf; his elbow knocks a spring off it ----
  if (id === 3) {
    const v = walker(out, cam, t, W2(RICH, 30, "ri"), P, d, WALKS[3].v, true, { expr: t > T_KNOCK + 0.25 ? "shock" : "smile_closed", blink: B(30) }, 1, hh(30, 3), false, false, REACH);
    ahead(v, "tray", 260, 160, fxTray, P, d, 1.05, 0.46, 0.28);
  }
  // ---- 4: low on the spring stepping down crate, books, floor (no one: the spring is the walker) ----
  // ---- 5: he hurries home along the street with the spring; Betty waits at the door ----
  if (id === 5) {
    const v = mv ? walker(out, cam, t, W2(RICH, 50, "ri"), P, d, 1.0, true, { expr: "grin", blink: B(50) }, 1, hh(50, 3), false, false, REACH)
      : sideStand(W2(RICH, 50, "ri"), P, "laugh", d, B(50));
    ahead(v, "coil", 160, 160, fxCoil, P, d, 1.1, 0.2, 0.2);
    stand(out, cam, W2(BETTY, 51, "be"), rel(TOWN, 1.1, 0, 7.4), { mode: "stand", expr: mv ? "smile" : "laugh", blink: B(51), facing: 1 });
  }
  // ---- 6: the parlour: Betty walks with the dictionary, turning pages; on "Slinky" she has it ----
  if (id === 6) {
    const found = t >= T_SLINKY, fl = found ? -1 : q((t * 1.6) % 1, 12);
    const v = walker(out, cam, t, W2(BETTY, 60, "be"), P, d, 0.6, true, { expr: found ? "laugh" : "smile_closed", blink: B(60) }, 1, hh(60, 3), false, false, REACH);
    ahead(v, "dict" + fl, 280, 200, (p) => fxDict(p, fl), P, d, 1.08, 0.5, 0.36);
    stand(out, cam, W2(RICH, 61, "ri"), rel(PARLOR, -1.0, 0, 2.05), { mode: "sit", expr: found ? "grin" : "smile", blink: B(61), prop: "hands" }, 1, {}, front, false);
    carry(out, cam, "coil", 160, 160, fxCoil, rel(PARLOR, -1.0, 0, 2.05), 0.78, 0.18, 0.18, 0.3, 0);
  }
  // ---- 7: the workshop: the couple walks past the rows of new springs, carrying a box and a spring ----
  if (id === 7) {
    const v = walker(out, cam, t, W2(RICH, 70, "ri"), P, d, 0.75, true, { expr: "grin", blink: B(70) }, 1, hh(70, 3), false, false, REACH);
    ahead(v, "box|b", 200, 160, (p) => fxBox(p, "#3a6aa8"), P, d, 1.05, 0.34, 0.27);
    const Q = follow(P, d, 1.1, 0.35), v2 = walker(out, cam, t, W2(BETTY, 71, "be"), Q, d, 0.75, true, { expr: "smile", blink: B(71) }, 1, hh(71, 3), false, false, REACH);
    ahead(v2, "coil", 160, 160, fxCoil, Q, d, 1.1, 0.2, 0.2);
    backOf(out, cam, W2(coll(1), 301, "cb1"), rel(WORK, -2.4, 0, 3.75));
  }
  // ---- 8: the toy shop: the couple walks in with a box; on "Unluckily" the owner shakes his head ----
  if (id === 8) {
    const no = t >= T_UNLUCK, shake = no && t < T_UNLUCK + 1.4 ? q(Math.sin((t - T_UNLUCK) * 14) * 7, 2) : 0;
    const v = mv ? walker(out, cam, t, W2(RICH, 80, "ri"), P, d, WALKS[8].v, true, { expr: "grin", blink: B(80) }, 1, hh(80, 3), false, false, REACH)
      : sideStand(W2(RICH, 80, "ri"), P, no ? "sad" : "grin", d, B(80));
    ahead(v, "box|b", 200, 160, (p) => fxBox(p, "#3a6aa8"), P, d, 1.05, 0.34, 0.27);
    const Q = follow(P, d, 0.9, 0.4);
    if (mv) walker(out, cam, t, W2(BETTY, 81, "be"), Q, d, WALKS[8].v, true, { expr: "smile", blink: B(81) }, 1, hh(81, 3));
    else stand(out, cam, W2(BETTY, 81, "be"), Q, { mode: "stand", expr: no ? "nervous" : "smile", blink: B(81), facing: -1 });
    stand(out, cam, W2(OWNER, 82, "ow"), rel(TOYS, 1.7, 0, 2.4), { mode: "stand", expr: no ? "stern" : "neutral", blink: B(82), headTilt: shake, ...(no && t > T_UNLUCK + 1.4 ? { prop: "palm" as const } : {}) });
  }
  // ---- 10: kids pass a bucket of water down a line; the camera rides with the bucket ----
  if (id === 10) {
    for (let k = 0; k < 7; k++) {
      const x = -3.0 + k * 0.95, Kx = rel(TOWN, x, 0, 5.9), has = Math.abs(P[0] - Kx[0]) < 0.48;
      stand(out, cam, W2(kid40(k), 100 + k, "kb" + k), Kx, { mode: "stand", expr: has ? "grin" : k % 2 ? "smile" : "smile_closed", blink: B(100 + k), ...(has ? { prop: "hands" as const } : {}) }, 0.72);
    }
    carry(out, cam, "bucket", 160, 160, fxBucket, [P[0], 0, 5.9 + TOWN[2]], 0.62 + 0.05 * Math.abs(Math.sin(t * 6)), 0.3, 0.3, 0.32, 0);
  }
  // ---- 11: the department store: the couple walks to the ramp; the spring walks down it; a crowd watches ----
  if (id === 11) {
    const on = t >= T_WALKING;
    const v = mv ? walker(out, cam, t, W2(RICH, 110, "ri"), P, d, 0.8, true, { expr: "smile", blink: B(110) }, 1, hh(110, 3)) : sideStand(W2(RICH, 110, "ri"), P, on ? "grin" : "smile", d, B(110));
    void v;
    const Q = follow(P, d, 0.9, 0.4);
    if (mv) walker(out, cam, t, W2(BETTY, 111, "be"), Q, d, 0.8, true, { expr: "smile", blink: B(111) }, 1, hh(111, 3));
    else stand(out, cam, W2(BETTY, 111, "be"), Q, { mode: "stand", expr: on ? "laugh" : "smile", blink: B(111), facing: -1 });
    ([[-0.9, 3.35, 0], [0.0, 3.45, 1], [0.8, 3.35, 2], [1.7, 3.4, 3], [2.5, 2.4, 4]] as const).forEach(([x, z, k]) =>
      stand(out, cam, W2(forties(k), 112 + k, "f" + k), rel(STORE, x, 0, z), { mode: "stand", expr: on ? (k % 2 ? "laugh" : "grin") : "neutral", blink: B(112 + k), facing: 0 }));
    stand(out, cam, W2(kid40(1), 118, "kx"), rel(STORE, 2.0, 0, 1.9), { mode: "stand", expr: on ? "laugh" : "smile", blink: B(118), facing: -1 }, 0.72);
  }
  // ---- 12: shoppers walk off with boxes; the table empties by "ninety"; the couple grins ----
  if (id === 12) {
    const C = ["#3a6aa8", "#e8c040", "#c8352c"];
    for (let k = 0; k < 3; k++) {
      const Q = follow(P, d, k * 1.3, (k % 2) * 0.5);
      const v = walker(out, cam, t, W2(forties(k + 1), 120 + k, "g" + k), Q, d, 0.85, true, { expr: ["grin", "laugh", "smile"][k] as Expr, blink: B(120 + k) }, 1, hh(120 + k, 3), false, false, REACH);
      ahead(v, "box|" + k, 200, 160, (p) => fxBox(p, C[k]), Q, d, 1.05, 0.34, 0.27);
    }
    const left = Math.round(6 * (1 - clamp01((t - T0) / Math.max(0.5, T_NINETY - T0))));
    for (let k = 0; k < left; k++) carry(out, cam, "box|" + (k % 3), 200, 160, (p) => fxBox(p, C[k % 3]), rel(STORE, 2.0 + (k % 3) * 0.38, 0, 1.9 + Math.floor(k / 3) * 0.2), 0.95, 0.3, 0.24, 0, 0);
    stand(out, cam, W2(RICH, 125, "ri"), rel(STORE, 3.6, 0, 2.2), { mode: "stand", expr: t >= T_NINETY ? "laugh" : "grin", blink: B(125), facing: 1 });
    stand(out, cam, W2(BETTY, 126, "be"), rel(STORE, 4.3, 0, 2.3), { mode: "stand", expr: t >= T_NINETY ? "laugh" : "smile", blink: B(126), facing: 1 });
  }
  // ---- 13: the clearing: a radio man walks under a tree; on "trees" the spring flies up to a branch as his antenna ----
  if (id === 13) {
    const up = t < T_TREES;
    walker(out, cam, t, W2(RADIO, 130, "rm"), P, d, 0.7, true, { expr: up ? "smile" : "grin", blink: B(130) }, 1, hh(130, 3), false, false, up ? { prop: "raise" as never } : {});
    const sf = screenFwd(cam, d); carry(out, cam, "radio", 140, 200, fxRadio, P, 1.05, 0.3, 0.42, -0.06, -0.2 * sf);
  }
  // ---- 14: Christmas 1945: families walk home with presents (one is a toy-spring box) ----
  if (id === 14) {
    const G: [string, string][] = [["#c8352c", "#f2d64a"], ["#2e6a36", "#f2e6c8"], ["#3a6aa8", "#f2d64a"]];
    for (let k = 0; k < 3; k++) {
      const Q = follow(P, d, k * 1.2, k === 2 ? 0.5 : 0), kid = k === 2, sc = kid ? 0.72 : 1;
      const v = walker(out, cam, t, W2(kid ? kid40(4) : forties(k + 2), 140 + k, "x" + k), Q, d, 0.85, true, { expr: ["grin", "smile", "laugh"][k] as Expr, blink: B(140 + k) }, sc, hh(140 + k, 3), false, false, REACH);
      if (kid) ahead(v, "box|b", 200, 160, (p) => fxBox(p, "#3a6aa8"), Q, d, 1.05, 0.3, 0.24, sc);
      else ahead(v, "gift" + k, 160, 160, (p) => fxGift(p, G[k][0], G[k][1]), Q, d, 1.05, 0.3, 0.3);
    }
    walker(out, cam, t, W2(forties(5), 145, "x5"), rel(TOWN, -2.0 + 0.8 * (t - T0), 0, 4.6), [1, 0], 0.8, true, { expr: "smile", blink: B(145) }, 1, hh(145, 3));
  }
  // ---- 15: today: the spring reaches the bottom step and stands up; the kid cheers, the dog sits ----
  if (id === 15) {
    const done = t >= T_END + 0.1;
    if (mv) walker(out, cam, t, W2(kidT(0), 150, "kid"), P, d, RUN_V, true, { expr: "grin", blink: B(150) }, 0.72, hh(150, 3));
    else stand(out, cam, W2(kidT(0), 150, "kid"), P, { mode: "stand", expr: done ? "laugh" : "grin", blink: B(150), facing: 0, ...(done ? { prop: "raise" as never } : {}) }, 0.72);
    dog(follow(P, d, 1.0, -0.25), d, mv, !mv);
  }
  void lopeAt; void THREE; void smooth; void SKB; void GREY; void bodyFront; void bodySide; void fxContact; void fxShadow; void faceTo; void atDepth; void off3; void rope; void span; void dyOf;
  void T0; void held; void v3; void HOME; void FIELD; void hop; void ST; void STORE; void T_KNOCK;
  return out;
};
