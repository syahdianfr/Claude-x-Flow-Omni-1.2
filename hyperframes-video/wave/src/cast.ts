// Our cast as lit flat cards in the 3D world (pool / actor / fx machinery from the bridge, Midway and Nusantara
// shorts) and who walks where in every shot of "The Chocolate Bar That Invented the Microwave": a self-taught radar
// engineer of 1945 and his lab colleagues, a popcorn bag, an egg that explodes, two workers wheeling the first giant
// microwave oven, a ship's cook, kids on a cold day, a family today, a kid and a dog in a kitchen. Generic people: no
// likenesses.
import * as THREE from "three";
import { Pen, bodyFront, bodySide, bodyBack, Outfit, Expr, FrontOpts, SideOpts, fxContact, fxShadow } from "./toon";
import { fxRope } from "./fx_electric";
import { fxDog } from "./fx_burr";
import { fxChoc, fxBag, fxPopcorn, fxPopStar, fxKettle, fxEgg, fxSplat, fxYolk, fxBook, fxWaves, fxWater, fxBowl, fxBreath, fxRub } from "./fx_wave";
import { FPS, SHOTS, ST, V3, clamp01, Light, rel, smooth, LAB, SCOPE, TOWN, STREET, RIG, MICRO,
  WALKS, walkAt, walkDir, walkPhase, walkSense, lopeAt, shotSpan, T_MELT, T_MELTED, T_POP, T_LEAN, T_EGG, T_HEAT, T_GOO } from "./story";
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
/** the engineer in the lab, 1945: shirtsleeves, a dark tie, braces, grey trousers, dark swept hair */
const PERCY: Outfit = { jacket: "#ece8dc", pants: "#5a5a60", boots: "#2a201a", hat: "hair", hair: HAIR[0], skin: SKW[0], tie: "#2a3a6a", shirt: "#ece8dc", braces: "#3a2a2a" };
/** out in town: a grey suit and a fedora */
const PERCY_OUT: Outfit = { jacket: "#5a5e66", pants: "#5a5e66", boots: "#2a201a", hat: "fedora", cap: "#3a3a40", hair: HAIR[0], skin: SKW[0], tie: "#2a3a6a", shirt: "#ece8dc" };
/** lab colleagues, 1940s: white lab coats over shirts and ties */
const coll = (v: number): Outfit => ({ jacket: "#f2f0ea", pants: ["#3a3a44", "#4a4038", "#5a5a60"][v % 3], boots: "#2a2018", hat: "hair", hair: HAIR[(v + 1) % 7], skin: skinOf(v + 3), tie: ["#7a2a2a", "#2a4a3a", "#4a3a6a"][v % 3], shirt: "#dfe6ee", glasses: v % 3 === 1 });
/** workers in bib overalls and caps */
const worker = (v: number): Outfit => ({ jacket: ["#c8b898", "#8a9aaa"][v % 2], pants: "#3a5a8a", boots: "#2a2018", bib: "#3a5a8a", braces: "#3a5a8a", hat: v % 2 ? "newsboy" : "flatcap", cap: ["#4a4038", "#2a2a2e"][v % 2], hair: HAIR[(v + 3) % 7], skin: skinOf(v + 2) });
/** a ship's cook: white jacket and trousers, a white cap */
const COOK: Outfit = { jacket: "#f6f4ee", pants: "#f0eee8", boots: "#2a2420", hat: "bonnet", cap: "#f6f4ee", hair: HAIR[2], skin: SKB[1], belt: "#2a2a2e" };
/** kids on a cold day: puffy coats, bobble hats, scarves */
const kidW = (v: number): Outfit => ({ jacket: ["#c8352c", "#2a6aa8", "#e8b83a", "#3a8a5a"][v % 4], pants: ["#2a2a34", "#3a4a6a"][v % 2], boots: "#4a3a2a", hat: "bonnet", cap: ["#f2ece0", "#e8483a", "#3a5a8a", "#f2c43a"][v % 4], hair: HAIR[(v + 2) % 7], skin: skinOf(v + 1), scarf: ["#f2c43a", "#e8e2d4", "#c8352c", "#e86a9a"][v % 4], build: "kid" });
/** today: hoodies, sneakers; kids in bright tops and white strap shoes */
const today = (v: number): Outfit => ({ jacket: ["#2a2a30", "#6a7a8a", "#c8602a", "#3a5a4a", "#e8e4dc", "#5a4a7a"][v % 6], pants: ["#2a2a34", "#3a4a6a", "#6a6a70"][v % 3], boots: ["#f2f0ea", "#2a2420"][v % 2],
  hat: "hair", hair: HAIR[(v + 5) % 7], skin: skinOf(v + 5), ...(v % 5 === 2 ? { glasses: true } : {}) });
const kidT = (v: number): Outfit => ({ ...today(v + 2), jacket: ["#e8483a", "#3a8ad8", "#f2c43a", "#4ac87a", "#e86a9a", "#8a5ad8"][v % 6], boots: "#f6f4ee", build: "kid" });

/** ground height above the set's base level under (x, z) */
const dyOf = (id: number) => {
  const set = SHOTS[id - 1].set;
  if (set === "street") return (_x: number, z: number) => (Math.abs(z - STREET[2] - 1.0) < 1.1 ? 0.04 : 0);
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
  /** lab colleagues standing at the radar consoles (seen from behind), never in the walker's lane */
  const crew = (skip: number[] = []) => [[-5.4, 0], [-3.6, 1], [4.6, 2]].forEach(([x, v], k) => { if (!skip.includes(k)) backOf(out, cam, W2(coll(v), 300 + v, "cb" + v), rel(LAB, x, 0, 3.0)); });
  const SH_UP = 0.95;

  // ---- 1: today: a kid carries a bowl to the microwave, the dog trotting behind ----
  if (id === 1) {
    const v = walker(out, cam, t, W2(kidT(0), 10, "kid"), P, d, 0.7, mv, { expr: "smile", blink: B(10) }, 0.72, hh(10, 3), false, false, REACH);
    ahead(v, "bowl0", 220, 220, (p) => fxBowl(p, 0, false), P, d, 0.98, 0.26, 0.26, 0.72);
    dog(follow(P, d, 1.0, -0.2), d, mv, !mv);
  }
  // ---- 2: 1945, the radar lab: Percy walks along the benches past colleagues at the radar consoles ----
  if (id === 2) {
    walker(out, cam, t, W2(PERCY, 20, "pc"), P, d, 0.85, true, { expr: "smile_closed", blink: B(20) }, 1, hh(20, 3));
    crew();
  }
  // ---- 3: self-taught: he walks along reading a book ----
  if (id === 3) {
    const v = walker(out, cam, t, W2(PERCY, 30, "pc"), P, d, 0.6, true, { expr: "neutral", blink: B(30) }, 1, hh(30, 3), false, false, REACH);
    ahead(v, "book", 240, 160, fxBook, P, d, 1.22, 0.36, 0.24);
    crew();
  }
  // ---- 4: up to the magnetron rig; the tube's invisible waves ripple out of the horn ----
  if (id === 4) {
    if (mv) walker(out, cam, t, W2(PERCY, 40, "pc"), P, d, 0.75, true, { expr: "neutral", blink: B(40) }, 1, hh(40, 3));
    else stand(out, cam, W2(PERCY, 40, "pc"), P, {}, 1, { mode: "stand", expr: "smile_closed", blink: B(40) }, faceTo(cam, P, RIG));
    const ph = q((t * 0.8) % 1, 24);
    carry(out, cam, "waves" + ph, 512, 512, (p) => fxWaves(p, ph), [RIG[0] - 0.48, RIG[1] + 0.2, RIG[2]], 0, 1.1, 1.1, 0.25, -0.55, { soft: true, opacity: 0.9 });
    crew([1]);
  }
  // ---- 5: warm and sticky: he pulls the chocolate bar out of his pocket and it has melted ----
  if (id === 5) {
    const Q = rel(LAB, 0.2, 0, 2.6), m = q(clamp01((t - T_MELT) / Math.max(0.4, T_MELTED - T_MELT)), 8), out1 = t >= T_MELT - 0.3;
    stand(out, cam, W2(PERCY, 50, "pc"), Q, { mode: "stand", expr: m > 0.6 ? "shock" : out1 ? "nervous" : "neutral", blink: B(50), look: out1 ? 0 : 0.3, ...(out1 ? { wave: 0.6 } : {}) });
    if (out1) carry(out, cam, "choc" + m, 220, 160, (p) => fxChoc(p, m), Q, 1.45, 0.52, 0.38, 0.3, 0.42);
    const ph = q((t * 0.8) % 1, 24);
    carry(out, cam, "waves" + ph, 512, 512, (p) => fxWaves(p, ph), [RIG[0] - 0.48, RIG[1] + 0.2, RIG[2]], 0, 1.1, 1.1, 0.25, -0.55, { soft: true, opacity: 0.9 });
  }
  // ---- 6: the town: he walks back with a striped bag of popcorn ----
  if (id === 6) {
    const v = walker(out, cam, t, W2(PERCY_OUT, 60, "po"), P, d, 0.85, true, { expr: "grin", blink: B(60) }, 1, hh(60, 3), false, false, REACH);
    ahead(v, "bag", 160, 200, fxBag, P, d, 1.12, 0.26, 0.32);
    walker(out, cam, t, W2(today(4), 61, "tp"), follow(P, d, -3.5, -0.8), [-d[0], -d[1]], 0.8, true, { expr: "smile", blink: B(61) }, 1, hh(61, 3));
  }
  // ---- 7: he holds the kernels to the tube: they burst all over the lab ----
  if (id === 7) {
    const popped = t >= T_POP;
    const v = mv ? walker(out, cam, t, W2(PERCY, 70, "pc"), P, d, 0.7, true, { expr: "smile_closed", blink: B(70) }, 1, hh(70, 3), false, false, REACH)
      : (stand(out, cam, W2(PERCY, 70, "pc"), P, {}, 1, { mode: "stand", expr: popped ? "laugh" : "smile_closed", blink: B(70), reach: true }, faceTo(cam, P, RIG)), { side: true });
    ahead(v, "bag", 160, 200, fxBag, P, mv ? d : [1, 0], 1.12, 0.26, 0.32);
    crew([1]);
    stand(out, cam, W2(coll(1), 301, "c1"), rel(LAB, -0.85, 0, 2.95), { mode: "stand", expr: popped ? "shock" : "neutral", blink: B(301), facing: -1, ...(popped ? { prop: "hands" as const } : {}) });
    if (popped) {
      const u = t - T_POP, O: V3 = [RIG[0] - 0.55, RIG[1] + 0.22, RIG[2] - 0.3];
      for (let k = 0; k < 70; k++) {
        const t0 = 0.03 * k * hh(k, 4), uu = u - t0; if (uu < 0 || uu > 2.2) continue;
        const vx = (hh(k, 1) - 0.65) * 3.0, vy = 1.6 + 2.4 * hh(k, 2), vz = -(0.6 + 1.6 * hh(k, 3)), y = O[1] + vy * uu - 4.9 * uu * uu;
        const Y = Math.max(0.03, y), X = O[0] + vx * Math.min(uu, 1.4), Z = O[2] + vz * Math.min(uu, 1.4);
        if (uu < 0.12) out.fx.push({ key: "pstar", cw: 96, ch: 96, draw: fxPopStar, x: X, y: Y, z: Z, w: 0.26, h: 0.26 });
        else out.fx.push({ key: "corn" + (k % 4), cw: 64, ch: 64, draw: (p) => fxPopcorn(p, k % 4), x: X, y: Y, z: Z, w: 0.15, h: 0.15, rot: uu * 6 * (k % 2 ? 1 : -1) });
      }
    }
  }
  // ---- 8: next morning: he walks in with a kettle; a colleague leans in for a closer look ----
  const KET: V3 = [RIG[0] - 0.62, RIG[1] + 0.1, RIG[2] - 0.05];
  if (id === 8) {
    const lean = t >= T_LEAN;
    if (mv) { const v = walker(out, cam, t, W2(PERCY, 80, "pc"), P, d, 0.6, true, { expr: "smile_closed", blink: B(80) }, 1, hh(80, 3), false, false, REACH);
      ahead(v, "ket", 200, 180, fxKettle, P, d, 1.05, 0.26, 0.24); }
    else { stand(out, cam, W2(PERCY, 80, "pc"), P, {}, 1, { mode: "stand", expr: "smile", blink: B(80) }, faceTo(cam, P, RIG));
      carry(out, cam, "ketS", 200, 180, fxKettle, KET, 0.11, 0.24, 0.22, 0.32, 0); }
    stand(out, cam, W2(coll(0), 300, "c0"), rel(LAB, -0.6, 0, 2.75), { mode: "stand", expr: lean ? "smile" : "neutral", blink: B(300) }, 1, {}, faceTo(cam, rel(LAB, -0.6, 0, 2.75), RIG));
    crew([0, 1]);
  }
  // ---- 9: luckily it works (the egg wobbles), unluckily it explodes in the colleague's face ----
  if (id === 9) {
    const boom = t >= T_EGG, u = q(clamp01((t - T_EGG) / 0.5), 10), wob = boom ? 0 : q(0.12 * Math.sin((t - ST[8].s) * 18) * clamp01((t - ST[8].s) / 1.5), 40);
    const CQ = rel(LAB, -0.35, 0, 2.95);
    stand(out, cam, W2(coll(0), 300, "c0"), CQ, { mode: "stand", expr: boom ? "shock" : "smile", blink: B(300), facing: 1, headTilt: boom ? 0 : -0.12 });
    if (boom) carry(out, cam, "yolk" + q(clamp01((t - T_EGG - 0.3) / 1.6), 8), 200, 240, (p) => fxYolk(p, clamp01((t - T_EGG - 0.3) / 1.6)), CQ, 1.36, 0.34, 0.41, 0.3, 0);
    carry(out, cam, "ketS", 200, 180, fxKettle, KET, 0.11, 0.24, 0.22, 0.32, 0);
    if (!boom) carry(out, cam, "egg" + wob, 100, 130, (p) => fxEgg(p, wob, clamp01((t - T_EGG + 0.6) / 0.6)), KET, 0.3, 0.12, 0.155, 0.4, 0);
    if (boom && u < 1) carry(out, cam, "splat" + u, 320, 320, (p) => fxSplat(p, u), KET, 0.3, 0.3 + 0.9 * u, 0.3 + 0.9 * u, 0.42, 0);
  }
  // ---- 10: the water molecules in food flip back and forth, and warm up ----
  if (id === 10) {
    const ph = q((t * 2.2) % 1, 16), heat = q(clamp01((t - ST[9].s) / Math.max(1, ST[9].e - ST[9].s)) * 0.6, 10);
    out.fx.push({ key: `water|${ph}|${heat}`, cw: 1200, ch: 1200, draw: (p) => { p.g.scale(2, 2); fxWater(p, ph, heat); }, x: SCOPE[0], y: 1.6, z: SCOPE[2], w: 3.4, h: 3.4, nofog: true });
  }
  // ---- 11: a cold day: kids walk along rubbing their hands, breath puffing ----
  if (id === 11) {
    const warm = t >= T_HEAT;
    for (let k = 0; k < 3; k++) {
      const Q = follow(P, d, k * 0.9, (k - 1) * 0.55), ph = q(walkPhase(t * 3, k * 0.3), 8);
      walker(out, cam, t, W2(kidW(k), 110 + k, "kw" + k), Q, d, 0.6, true, { expr: warm ? "grin" : k % 2 ? "nervous" : "smile_closed", blink: B(110 + k), prop: "hands" }, 0.72, hh(k, 11));
      carry(out, cam, "rub" + ph, 120, 80, (p) => fxRub(p, ph), Q, 0.7, 0.34, 0.22, 0.3, 0);
      const bu = q(((t + k * 0.4) % 1.6) / 1.6, 10); carry(out, cam, "br" + bu, 160, 120, (p) => fxBreath(p, bu), Q, 0.98, 0.3, 0.22, 0.3, 0.12, { soft: true });
    }
  }
  if (id === 11) for (let k = 0; k < 60; k++) {   // falling snow round the camera
    const ph = (t * 0.25 + hh(k, 71)) % 1, x = cam.pos.x + (hh(k, 72) - 0.5) * 6, z = cam.pos.z + 1.0 + 5 * hh(k, 73), y = 3.2 - 3.4 * ph + 0.1 * Math.sin(t * 2 + k);
    out.fx.push({ key: "flake", cw: 32, ch: 32, draw: (p) => p.ell(16, 16, 12, 12, "#ffffff", 0), x: x + 0.2 * Math.sin(t + k), y, z, w: 0.04, h: 0.04, nofog: true });
  }
  // ---- 12: two workers wheel in the first giant microwave oven on a dolly; Percy walks ahead ----
  if (id === 12) {
    walker(out, cam, t, W2(worker(0), 120, "wk0"), P, d, 0.55, true, { expr: "pained", blink: B(120) }, 1, hh(120, 3), false, false, { mode: "push", pose: 1 });
    walker(out, cam, t, W2(worker(1), 121, "wk1"), follow(P, d, 0.3, 0.75), d, 0.55, true, { expr: "nervous", blink: B(121) }, 1, hh(121, 3), false, false, { mode: "push", pose: 1 });
    walker(out, cam, t, W2(PERCY, 122, "pc"), follow(P, d, -2.2, 0.0), d, 0.55, true, { expr: "grin", blink: B(122) }, 1, hh(122, 3));
  }
  // ---- 13: a ship's galley: a cook walks past the giant oven with a steaming plate ----
  if (id === 13) {
    const v = walker(out, cam, t, W2(COOK, 130, "ck"), P, d, 0.6, true, { expr: "smile", blink: B(130) }, 1, hh(130, 3), false, false, REACH);
    ahead(v, "bowlS" + q((t * 0.7) % 1, 12), 220, 220, (p) => fxBowl(p, (t * 0.7) % 1), P, d, 1.05, 0.28, 0.28);
    walker(out, cam, t, W2({ ...worker(1), jacket: "#f6f4ee", pants: "#2a3a5a", bib: undefined, braces: undefined, hat: "navycap", cap: "#2a3a5a" }, 131, "sl"), follow(P, d, 2.4, -0.2), d, 0.6, true, { expr: "smile_closed", blink: B(131) }, 1, hh(131, 3));
  }
  // ---- 14: today: a family walks home along the houses ----
  if (id === 14) {
    walker(out, cam, t, W2(today(1), 140, "f0"), P, d, 0.8, true, { expr: "smile", blink: B(140) }, 1, hh(140, 3));
    walker(out, cam, t, W2(kidT(2), 141, "f1"), follow(P, d, 0.7, -0.45), d, 0.8, true, { expr: "grin", blink: B(141) }, 0.72, hh(141, 3));
    walker(out, cam, t, W2(today(3), 142, "f2"), follow(P, d, 1.5, 0.1), d, 0.8, true, { expr: "smile_closed", blink: B(142) }, 1, hh(142, 3));
  }
  // ---- 15: the kid walks off with the steaming leftovers, the dog following ----
  if (id === 15) {
    const v = walker(out, cam, t, W2(kidT(0), 150, "kid"), P, d, 0.6, true, { expr: "grin", blink: B(150) }, 0.72, hh(150, 3), false, false, REACH);
    const ph = q((t * 0.7) % 1, 12); ahead(v, "bowlS" + ph, 220, 220, (p) => fxBowl(p, ph), P, d, 0.98, 0.26, 0.26, 0.72);
    dog(follow(P, d, 1.0, -0.2), d, true);
  }
  // ---- 16: ...he stops, feels his pocket: the chocolate bar has melted ----
  if (id === 16) {
    const goo = t >= T_GOO;
    if (mv) { const v = walker(out, cam, t, W2(kidT(0), 160, "kid"), P, d, 0.55, true, { expr: "grin", blink: B(160) }, 0.72, hh(160, 3), false, false, REACH);
      const ph = q((t * 0.7) % 1, 12); ahead(v, "bowlS" + ph, 220, 220, (p) => fxBowl(p, ph), P, d, 0.98, 0.26, 0.26, 0.72); }
    else { stand(out, cam, W2(kidT(0), 160, "kid"), P, { mode: "stand", expr: goo ? "shock" : "smile", blink: B(160), prop: "hands" }, 0.72);
      if (goo) carry(out, cam, "chocK", 220, 160, (p) => fxChoc(p, 1), P, 0.6, 0.36, 0.26, 0.3, 0); else carry(out, cam, "bowlK", 220, 220, (p) => fxBowl(p, 0.3), P, 0.7, 0.24, 0.24, 0.25, 0); }
    dog(follow(walkAt(16, t), d, -0.9, -0.3), [-d[0], -d[1]], false, true);
  }
  void lopeAt; void THREE; void smooth; void SKB; void GREY; void bodyFront; void bodySide; void fxContact; void fxShadow; void faceTo; void atDepth; void off3; void rope; void span; void dyOf;
  void backOf; void T0; void near; void STREET; void MICRO; void held; void v3;
  return out;
};
