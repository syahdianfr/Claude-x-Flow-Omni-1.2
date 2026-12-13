// Our cast as lit flat cards in the 3D world (pool / actor / fx machinery from the bridge, Midway and Nusantara
// shorts) and who walks where in every shot of "The Glue That Failed": a 1968 adhesives chemist and his lab colleagues,
// a colleague who sings in a church choir, the choir, shoppers and townsfolk of the 1970s, a worker with a ream of
// yellow paper, a kid and a dog in a kitchen and a playroom today. Generic people: no likenesses.
import * as THREE from "three";
import { Pen, bodyFront, bodySide, bodyBack, Outfit, Expr, FrontOpts, SideOpts, fxContact, fxShadow } from "./toon";
import { fxRope } from "./fx_electric";
import { fxDog } from "./fx_burr";
import { fxNote, fxPad, fxFlask, fxPeel, fxHymn, fxSlip, fxGlue, fxReam, fxBalls } from "./fx_note";
import { FPS, SHOTS, ST, V3, clamp01, Light, rel, smooth, LAB, SCOPE, TOWN, PLAY, CHURCH, FRIDGE, PIT, CHOIR,
  WALKS, walkAt, walkDir, walkPhase, walkSense, lopeAt, shotSpan, hop, T_PEEL, T_SLIDE, T_DAB, T_UNLUCK, T_SIT, T_PULL, T_FLOP, T_MORE, T_YEL, T_FAIL } from "./story";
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
/** the chemist, 1968: a white lab coat, glasses, a narrow tie, brown hair */
const SPENCER: Outfit = { jacket: "#f4f2ec", pants: "#4a4a52", boots: "#2a201a", hat: "hair", hair: HAIR[1], skin: SKW[0], tie: "#2a4a7a", shirt: "#dfe8f0", glasses: true };
/** his colleague who sings in the choir: a brown suit at work, a maroon choir robe at church */
const ART: Outfit = { jacket: "#6a5040", pants: "#5a4434", boots: "#2a201a", hat: "hair", hair: HAIR[3], skin: SKW[2], tie: "#c8602a", shirt: "#f2ece0" };
const ART_ROBE: Outfit = { ...ART, jacket: "#7a1e2a", pants: "#7a1e2a", tie: undefined, shirt: "#f6f4ee", lapel: "#f6f4ee" };
/** choir singers: the same robe */
const singer = (v: number): Outfit => ({ jacket: "#7a1e2a", pants: "#7a1e2a", boots: "#2a201a", hat: "hair", hair: HAIR[(v + 4) % 7], skin: skinOf(v + 1), shirt: "#f6f4ee", lapel: "#f6f4ee", ...(v % 2 ? { glasses: true } : {}) });
/** lab colleagues, 1968: lab coats over shirts and ties */
const coll = (v: number): Outfit => ({ jacket: "#f2f0ea", pants: ["#3a3a44", "#4a4038", "#5a5a60"][v % 3], boots: "#2a2018", hat: "hair", hair: HAIR[(v + 1) % 7], skin: skinOf(v + 3), tie: ["#7a2a2a", "#2a4a3a", "#4a3a6a"][v % 3], shirt: "#dfe6ee", glasses: v % 3 === 1 });
/** the 1970s: mustard, rust, teal, brown; wide collars */
const seventies = (v: number): Outfit => ({ jacket: ["#c8902a", "#a84a2a", "#2a7a7a", "#6a4a2e", "#d86a3a", "#4a6a3a"][v % 6], pants: ["#5a4434", "#2a3a5a", "#7a6a4a"][v % 3], boots: "#2a2018",
  hat: "hair", hair: HAIR[(v + 2) % 7], skin: skinOf(v + 4), shirt: ["#f2e6c8", "#e8d0a0", "#f6f4ee"][v % 3], ...(v % 4 === 1 ? { glasses: true } : {}) });
/** today: a kid in a bright top and white shoes */
const today = (v: number): Outfit => ({ jacket: ["#2a2a30", "#6a7a8a", "#c8602a", "#3a5a4a", "#e8e4dc", "#5a4a7a"][v % 6], pants: ["#2a2a34", "#3a4a6a", "#6a6a70"][v % 3], boots: ["#f2f0ea", "#2a2420"][v % 2],
  hat: "hair", hair: HAIR[(v + 5) % 7], skin: skinOf(v + 5) });
const kidT = (v: number): Outfit => ({ ...today(v + 2), jacket: ["#e8483a", "#3a8ad8", "#f2c43a", "#4ac87a", "#e86a9a", "#8a5ad8"][v % 6], boots: "#f6f4ee", build: "kid" });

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
// ---------------- the shots ----------------
export const stage = (id: number, t: number, cam: CamInfo): Stage => {
  const out: Stage = { places: [], fx: [] };
  const s = SHOTS[id - 1];
  LNAME = s.light; SUN = cam.sun.clone().normalize(); NOBLOB = s.light === "space"; NOCAST = s.light !== "day"; DY = dyOf(id);
  const [fa] = shotSpan(id), T0 = fa / FPS;
  const B = (i: number) => lidAt(t, i);
  const P = WALKS[id] ? walkAt(id, t) : ([0, 0, 0] as V3), d = WALKS[id] ? walkDir(id) : ([0, 1] as [number, number]), mv = WALKS[id] ? walkSense(id, t) !== 0 : false;
  const near = (p: V3) => cam.pos.distanceTo(tmp.set(p[0], p[1] + 1, p[2]));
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
  /** a falling paper (a bookmark or a slip) from p, starting at t0: flutters down to the floor y0 */
  const fall = (key: string, draw: (p: Pen) => void, cw: number, ch: number, p: V3, t0: number, w: number, h: number, y0: number, k = 0) => {
    const u = t - t0; if (u < 0) return;
    const y = Math.max(y0 + 0.01, p[1] - 0.6 * u - 0.5 * u * u), sway = 0.18 * Math.sin(u * 5 + k);
    out.fx.push({ key, cw, ch, draw, x: p[0] + sway * cam.right.x + 0.15 * u * (hh(k, 5) - 0.5), y, z: p[2] + sway * cam.right.z, w, h, rot: y > y0 + 0.02 ? 0.8 * Math.sin(u * 6 + k) : 1.5 });
  };
  /** colleagues standing at the benches (seen from behind) */
  const crew = (xs: number[]) => xs.forEach((x, k) => backOf(out, cam, W2(coll(k), 300 + k, "cb" + k), rel(LAB, x, 0, 3.0)));
  /** the choir files along the riser, books held out: Art is second in line; slips drop out of the books after their time */
  const choir = (artYellow: boolean, tDrop: number, artDrop: number) => {
    for (let k = 0; k < 3; k++) {
      const isArt = k === 1, who = isArt ? W2(ART_ROBE, 70, "ar") : W2(singer(k), 71 + k, "sg" + k), Q = follow(P, d, k * 1.05, 0);
      const drop = isArt ? artDrop : tDrop, gone = t >= drop + 0.1, sing = Math.sin(t * 5 + k) > -0.2;
      const v = walker(out, cam, t, who, Q, d, 0.55, true, { expr: isArt && artYellow && t > tDrop ? "grin" : isArt && gone ? "nervous" : sing ? "laugh" : "smile_closed", blink: B(70 + k) }, 1, hh(70 + k, 3), false, false, REACH);
      const yel = isArt && artYellow, tabs = yel ? 3 : gone ? 0 : 2;
      ahead(v, `hymn|${tabs}|${yel}`, 260, 180, (p) => fxHymn(p, tabs, yel), Q, d, 1.1, yel ? 0.5 : 0.4, yel ? 0.35 : 0.28);
      if (!yel) for (let j = 0; j < 3; j++) fall("slip", fxSlip, 60, 160, off3(cam, Q, 0.34 * screenFwd(cam, d) - 0.05 + 0.08 * j, 1.0, 0.2), drop + 0.12 * j, 0.09, 0.24, Q[1], k * 3 + j);
    }
  };

  // ---- 1: today: a kid walks to the fridge and sticks a yellow note on it ----
  const fridgeSpot = (dx: number, y: number): V3 => [FRIDGE[0] + dx, y, FRIDGE[2] - 0.03];
  if (id === 1) {
    const stuck = !mv;
    const v = walker(out, cam, t, W2(kidT(0), 10, "kid"), P, d, 0.75, mv, { expr: stuck ? "grin" : "smile", blink: B(10) }, 0.72, hh(10, 3), false, false, REACH);
    if (stuck) carry(out, cam, "note", 160, 160, (p) => fxNote(p, 0.15), fridgeSpot(-0.15, 1.02), 0, 0.17, 0.17, 0, 0);
    else ahead(v, "note", 160, 160, (p) => fxNote(p, 0.15), P, d, 0.78, 0.18, 0.18, 0.72);
    dog(follow(P, d, 1.0, -0.3), d, mv, !mv);
  }
  // ---- 2: 1968, the lab: Spencer walks along the benches with a flask of glue, colleagues at work ----
  if (id === 2) {
    const v = walker(out, cam, t, W2(SPENCER, 20, "sp"), P, d, 0.85, true, { expr: "smile_closed", blink: B(20) }, 1, hh(20, 3), false, false, REACH);
    ahead(v, "flask", 140, 200, fxFlask, P, d, 1.1, 0.34, 0.48);
    crew([-6.2, 5.2]);
  }
  // ---- 3: he walks with a test card; the slip peels right off and drops ----
  if (id === 3) {
    const pu = q(clamp01((t - T_PEEL) / 0.45), 10);
    const v = mv ? walker(out, cam, t, W2(SPENCER, 30, "sp"), P, d, 0.6, true, { expr: "smile", blink: B(30) }, 1, hh(30, 3), false, false, REACH)
      : (stand(out, cam, W2(SPENCER, 30, "sp"), P, {}, 1, { mode: "stand", expr: pu >= 1 ? "shock" : "smile", blink: B(30), reach: true }, { side: true, mirror: screenFwd(cam, d) < 0 }), { side: true });
    ahead(v, "peel" + pu, 220, 160, (p) => fxPeel(p, pu), P, d, 1.08, 0.42, 0.31);
    const sf = screenFwd(cam, d);
    if (t >= T_PEEL + 0.4) fall("slipY", (p) => fxNote(p, 0.3), 160, 160, off3(cam, P, 0.34 * sf, 1.1, 0.12), T_PEEL + 0.4, 0.2, 0.2, 0, 3);
    crew([-6.2, 5.2]);
  }
  // ---- 4: he walks past his colleagues holding the card up; they look, unimpressed ----
  if (id === 4) {
    const v = walker(out, cam, t, W2(SPENCER, 40, "sp"), P, d, 0.7, true, { expr: "grin", blink: B(40) }, 1, hh(40, 3), false, false, REACH);
    ahead(v, "peel0", 220, 160, (p) => fxPeel(p, 0), P, d, 1.12, 0.4, 0.29);
    [-2.2, 0.4, 3.0].forEach((x, k) => stand(out, cam, W2(coll(k), 300 + k, "c" + k), rel(LAB, x, 0, 3.4), { mode: "stand", expr: k === 1 ? "dazed" : "neutral", blink: B(300 + k), facing: (P[0] > LAB[0] + x ? -1 : 1) as -1 | 1 }));
  }
  // ---- 5: two colleagues shrug and walk off; Spencer stays in front with his card ----
  if (id === 5) {
    const C2 = follow(P, d, 0.9, 0.5);
    if (mv) { walker(out, cam, t, W2(coll(0), 300, "c0"), P, d, 0.65, true, { expr: "nervous", blink: B(300) }, 1, hh(300, 3));
      walker(out, cam, t, W2(coll(2), 302, "c2"), C2, d, 0.65, true, { expr: "dazed", blink: B(302) }, 1, hh(302, 3)); }
    else { stand(out, cam, W2(coll(0), 300, "c0"), P, { mode: "stand", expr: "nervous", blink: B(300), prop: "palm" });
      stand(out, cam, W2(coll(2), 302, "c2"), C2, { mode: "stand", expr: "dazed", blink: B(302), prop: "palm" }); }
    const S = rel(LAB, 1.1, 0, 0.7);
    stand(out, cam, W2(SPENCER, 50, "sp"), S, { mode: "stand", expr: "sad", blink: B(50), facing: -1, prop: "hands" });
    carry(out, cam, "peel0", 220, 160, (p) => fxPeel(p, 0), S, 1.05, 0.4, 0.29, 0.3, 0);
  }
  // ---- 6: the church: Art walks up the aisle toward us, hymn book in hand ----
  if (id === 6) {
    walker(out, cam, t, W2(ART_ROBE, 60, "ar"), P, d, 0.7, true, { expr: "smile", blink: B(60), prop: "hands" }, 1, hh(60, 3));
    carry(out, cam, "hymn|2|false", 260, 180, (p) => fxHymn(p, 2), P, 1.05, 0.42, 0.29, 0.3, 0);
    // a few people already sitting in the pews (seen from behind is wrong here: we look back at them, so from the front)
    ([[-2.6, 0.5, 0], [2.4, -0.6, 1], [-3.4, -1.7, 2]] as const).forEach(([x, z, k]) => stand(out, cam, W2(seventies(k + 1), 610 + k, "pw" + k), rel(CHURCH, x, 0, z + 0.2), { mode: "sit", expr: "smile_closed", blink: B(610 + k) }, 1, {}, front, false));
  }
  // ---- 7: the choir sings; Art's bookmarks slide out and flutter to the floor ----
  if (id === 7) choir(false, 1e9, T_SLIDE);
  // ---- 8: the lab: Art walks in with the hymn book and a glue pot, dabs the bookmarks ----
  if (id === 8) {
    const dabbed = t >= T_DAB + 0.4;
    const v = mv ? walker(out, cam, t, W2(ART, 80, "at"), P, d, 0.6, true, { expr: "smile_closed", blink: B(80) }, 1, hh(80, 3), false, false, REACH)
      : (stand(out, cam, W2(ART, 80, "at"), P, {}, 1, { mode: "stand", expr: dabbed ? "grin" : "smile_closed", blink: B(80), reach: true }, { side: true, mirror: screenFwd(cam, d) < 0 }), { side: true });
    ahead(v, `hymn|${dabbed ? 3 : 0}|${dabbed}`, 260, 180, (p) => fxHymn(p, dabbed ? 3 : 0, dabbed), P, d, 1.05, 0.46, 0.32);
    carry(out, cam, "glue", 140, 160, fxGlue, rel(LAB, 0.2, 0.93, 3.3), 0.08, 0.16, 0.18, 0, 0);
    crew([-5.4, 4.6]);
  }
  // ---- 9: the choir again: Art's yellow bookmarks stay put; the neighbours' fall out ----
  if (id === 9) choir(true, T_UNLUCK, 1e9);
  // ---- 10: the close-up: a note resting on the glue's tiny balls, only their tops touching ----
  if (id === 10) {
    const lift = q(clamp01((t - (ST[9].e - 0.3)) / 1.0) * 0.8, 10);
    out.fx.push({ key: `balls|${lift}`, cw: 1200, ch: 1200, draw: (p) => { p.g.scale(2, 2); fxBalls(p, lift); }, x: SCOPE[0], y: 1.6, z: SCOPE[2], w: 3.4, h: 3.4, nofog: true });
  }
  // ---- 11: the playroom: the dog trots up, hops onto the ball pit and sits on top; hops off on "pull" ----
  if (id === 11) {
    const on = t >= T_SIT && t < T_PULL, up = q(clamp01((t - T_SIT) / 0.35), 8) * (1 - q(clamp01((t - T_PULL) / 0.35), 8));
    const ox = t >= T_PULL ? 0.9 * (t - T_PULL) : 0, Q: V3 = t >= T_SIT ? [PIT[0] + ox, 0.36 * up + hop(t, T_SIT, 0.25), PIT[2]] : P;
    dog(Q, d, !on && (mv || t >= T_PULL), on && up >= 1);
    stand(out, cam, W2(kidT(1), 110, "k1"), rel(PLAY, 0.5, 0, 2.3), { mode: "stand", expr: on ? "laugh" : "smile", blink: B(110), facing: 1 }, 0.72);
  }
  // ---- 12: the test sale: a shopper walks up to the display of pads, shrugs; another walks past ----
  if (id === 12) {
    const flop = t >= T_FLOP;
    if (mv) walker(out, cam, t, W2(seventies(0), 120, "s0"), P, d, 0.8, true, { expr: "neutral", blink: B(120) }, 1, hh(120, 3));
    else stand(out, cam, W2(seventies(0), 120, "s0"), P, { mode: "stand", expr: flop ? "dazed" : "neutral", blink: B(120), facing: 0, ...(flop ? { prop: "palm" as const } : {}) });
    walker(out, cam, t, W2(seventies(3), 121, "s3"), follow(walkAt(12, ST[11].s), d, -1.6 + 0.85 * (t - ST[11].s), 0.9), [-d[0], -d[1]], 0.85, true, { expr: "nervous", blink: B(121) }, 1, hh(121, 3));
  }
  // ---- 13: the giveaway town: people walk off with free pads, delighted; all hop on "more" ----
  if (id === 13) {
    for (let k = 0; k < 3; k++) {
      const Q0 = follow(P, d, k * 1.3, (k % 2) * 0.6 - 0.3), Q: V3 = [Q0[0], Q0[1] + hop(t, T_MORE + 0.08 * k, 0.28), Q0[2]];
      const v = walker(out, cam, t, W2(seventies(k + 1), 130 + k, "t" + k), Q, d, 0.8, true, { expr: t >= T_MORE ? "laugh" : "grin", blink: B(130 + k) }, 1, hh(130 + k, 3), false, false, REACH);
      ahead(v, "pad", 200, 160, fxPad, Q, d, 1.12, 0.22, 0.18);
    }
    stand(out, cam, W2({ ...ART, jacket: "#2a3a5a", pants: "#2a3a5a", hair: HAIR[0], skin: SKB[1] }, 135, "rep"), rel(TOWN, -2.8, 0, 6.7), { mode: "stand", expr: "smile", blink: B(135), prop: "hands" });
    carry(out, cam, "pad", 200, 160, fxPad, rel(TOWN, -2.8, 0, 6.7), 1.05, 0.26, 0.21, 0.3, 0);
  }
  // ---- 14: the lab next door: a worker carries a ream of yellow scrap paper past the stacks ----
  if (id === 14) {
    const v = walker(out, cam, t, W2(coll(4), 140, "c4"), P, d, 0.65, true, { expr: t >= T_YEL ? "smile" : "smile_closed", blink: B(140) }, 1, hh(140, 3), false, false, REACH);
    ahead(v, "ream", 220, 150, fxReam, P, d, 1.08, 0.36, 0.25);
  }
  // ---- 15: 1980: notes on every shop front, people walking along with pads ----
  if (id === 15) {
    for (let k = 0; k < 3; k++) {
      const Q = follow(P, d, k * 1.4, k === 1 ? 0.7 : 0);
      const v = walker(out, cam, t, W2(seventies(k + 3), 150 + k, "u" + k), Q, d, 0.85, true, { expr: ["grin", "smile", "smile_closed"][k] as Expr, blink: B(150 + k) }, 1, hh(150 + k, 3), false, false, REACH);
      ahead(v, "pad", 200, 160, fxPad, Q, d, 1.12, 0.22, 0.18);
    }
  }
  // ---- 16: the kitchen today: the fridge covered in notes; the kid adds one, the dog wears one ----
  if (id === 16) {
    const v = walker(out, cam, t, W2(kidT(0), 160, "kid"), P, d, 0.6, mv, { expr: mv ? "smile" : "grin", blink: B(160) }, 0.72, hh(160, 3), false, false, REACH);
    if (t >= T_FAIL && !mv) carry(out, cam, "noteS", 160, 160, (p) => fxNote(p, 0.15, true), fridgeSpot(-0.2, 0.98), 0, 0.17, 0.17, 0.02, 0);
    else ahead(v, "noteS", 160, 160, (p) => fxNote(p, 0.15, true), P, d, 0.78, 0.18, 0.18, 0.72);
    const DQ = follow(P, d, 1.0, -0.3); dog(DQ, d, mv, !mv);
    carry(out, cam, "noteD", 160, 160, (p) => fxNote(p, 0.1), DQ, 0.66, 0.13, 0.13, 0.08, screenFwd(cam, d) * 0.22, { rot: 0.25 });
  }
  void lopeAt; void THREE; void smooth; void SKB; void GREY; void bodyFront; void bodySide; void fxContact; void fxShadow; void faceTo; void atDepth; void off3; void rope; void span; void dyOf;
  void backOf; void T0; void near; void held; void v3; void today; void LAB; void TOWN;
  return out;
};
