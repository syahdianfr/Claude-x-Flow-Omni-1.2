// Our cast as lit flat cards in the 3D world (pool / actor / fx machinery from the bridge, Midway and Nusantara
// shorts) and who walks where in every shot of "The Tower That Leaned Too Soon": tourists today, a city official and
// the master builder of 1173, medieval builders, soldiers marching to war, a kid stacking books, a shepherd with sheep,
// 1934 workers with a grout hose, a 1990 guard, engineers with lead weights. Generic people: no likenesses.
import * as THREE from "three";
import { Pen, bodyFront, bodySide, bodyBack, Outfit, Expr, FrontOpts, SideOpts, fxContact, fxShadow } from "./toon";
import { fxRope } from "./fx_electric";
import { fxDog } from "./fx_burr";
import { fxHoseLine, fxCrook, fxStone, fxSheep, fxShield, fxLead, fxCamera } from "./fx_pisa";
import { FPS, SHOTS, ST, V3, clamp01, Light, rel, smooth, PIAZZA, STREET, BEDROOM, TOWER, STACK,
  WALKS, walkAt, walkDir, walkPhase, walkSense, lopeAt, shotSpan, hop, T_ONE, T_SECOND, T_THIRD, T_TIP, T_MORE1, T_WEIGHT, T_SINKS, T_CEMENT, T_MORE2, T_CLOSES, T_LEAD, T_OPENS, T_STOP, T_PURPOSE } from "./story";
import { GATE, TR } from "./sets";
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
/** today: tourists in bright casual clothes */
const tour = (v: number): Outfit => v % 2
  ? { jacket: ["#e8483a", "#3a8ad8", "#f2c43a", "#4ac87a", "#e87ab8"][v % 5], dress: ["#e8483a", "#3a8ad8", "#f2c43a", "#4ac87a", "#e87ab8"][v % 5], pants: skinOf(v), boots: "#f6f4ee", hat: "hair", hair: HAIR[(v + 2) % 7], skin: skinOf(v) }
  : { jacket: ["#3a8ad8", "#f2f0ea", "#4ac87a", "#e8483a"][v % 4], pants: ["#2a3a5a", "#c8b48a", "#3a3a40"][v % 3], boots: "#f6f4ee", hat: v % 4 === 0 ? "cap" : "hair", cap: "#c8352c", hair: HAIR[(v + 1) % 7], skin: skinOf(v + 1) };
const kidT = (v: number): Outfit => ({ jacket: ["#e8483a", "#3a8ad8", "#f2c43a", "#4ac87a"][v % 4], pants: ["#2a2a34", "#3a4a6a"][v % 2], boots: "#f6f4ee", hat: "hair", hair: HAIR[(v + 5) % 7], skin: skinOf(v + 5), build: "kid" });
/** 1173: the city official (a rich red gown and cap), the master builder (a leather apron look), builders */
const OFFICIAL: Outfit = { jacket: "#a8322c", pants: "#5a2a2a", boots: "#2a1a14", hat: "flatcap", cap: "#2a2430", hair: HAIR[1], skin: SKW[0], sash: "#c8a04a", beard: HAIR[1] };
const MASTER: Outfit = { jacket: "#8a6a4a", pants: "#4a3a2a", boots: "#2a1a14", hat: "flatcap", cap: "#5a4a3a", hair: GREY[0], skin: SKW[3], beard: GREY[1] };
const builder = (v: number): Outfit => ({ jacket: ["#a88a5a", "#7a8a6a", "#9a6a4a", "#b8a078"][v % 4], pants: ["#5a4a3a", "#4a4a40"][v % 2], boots: "#3a2a1e", hat: v % 2 ? "flatcap" : "hair", cap: ["#6a4a3a", "#4a5a4a"][v % 2], hair: HAIR[(v + 2) % 7], skin: skinOf(v + 1) });
/** soldiers: a steel helmet, a red or blue tunic, a sword */
const soldier = (v: number): Outfit => ({ jacket: v % 2 ? "#a8322c" : "#3a5a8a", pants: "#4a4040", boots: "#2a1a14", hat: "morion", hair: HAIR[v % 7], skin: skinOf(v), sword: true, belt: "#4a3424" });
const SHEPHERD: Outfit = { jacket: "#8a7a5a", pants: "#5a4a3a", boots: "#3a2a1e", hat: "widebrim", cap: "#6a5a3a", band: "#4a3a2a", hair: GREY[2], skin: SKW[3], beard: GREY[0] };
/** 1934: workers in flat caps, braces; an engineer in a suit and fedora */
const w34 = (v: number): Outfit => ({ jacket: "#e8e0cc", pants: ["#3a3a48", "#4a4034"][v % 2], boots: "#2a2018", hat: "newsboy", cap: ["#4a4a50", "#6a5a4a"][v % 2], hair: HAIR[(v + 1) % 7], skin: skinOf(v + 2), braces: "#3a2a20" });
/** 1990: a guard in a dark uniform; engineers in hard hats and orange vests */
const GUARD: Outfit = { jacket: "#2a3a5a", pants: "#2a3a5a", boots: "#1a1a1e", hat: "navycap", cap: "#2a3a5a", hair: HAIR[0], skin: SKW[1], tie: "#1a1a2a", shirt: "#d8e0ea" };
const eng = (v: number): Outfit => ({ jacket: "#e8783a", pants: ["#2a3a5a", "#3a3a40"][v % 2], boots: "#2a2018", hat: "hardhat", cap: ["#f2f0ea", "#e8c040"][v % 2], hair: HAIR[(v + 3) % 7], skin: skinOf(v + 4), stripes: "#e8e8d8", glasses: v % 3 === 0 });

/** ground height above the set's base level under (x, z) */
const dyOf = (id: number) => {
  const set = SHOTS[id - 1].set;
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
const RUN_V = 0.28 / 0.55; void RUN_V;

// ---------------- the shots ----------------
export const stage = (id: number, t: number, cam: CamInfo): Stage => {
  const out: Stage = { places: [], fx: [] };
  const s = SHOTS[id - 1];
  LNAME = s.light; SUN = cam.sun.clone().normalize(); NOBLOB = s.light === "space"; NOCAST = s.light !== "day"; DY = dyOf(id);
  const [fa] = shotSpan(id), T0 = fa / FPS;
  const B = (i: number) => lidAt(t, i);
  const P = WALKS[id] ? walkAt(id, t) : ([0, 0, 0] as V3), d = WALKS[id] ? walkDir(id) : ([0, 1] as [number, number]), mv = WALKS[id] ? walkSense(id, t) !== 0 : false;
  /** something carried out in front by a walker (side view: reaching arms, card ahead of the chest; front view: centred) */
  const ahead = (view: { side: boolean }, key: string, cw: number, ch: number, draw: (p: Pen) => void, Q: V3, dd: [number, number], up: number, w: number, h: number, sc = 1) => {
    const sf = screenFwd(cam, dd);
    if (view.side) carry(out, cam, key, cw, ch, draw, Q, up * sc, w, h, 0.12, 0.34 * sc * sf); else carry(out, cam, key, cw, ch, draw, Q, (up - 0.08) * sc, w, h, 0.28 * sc, 0);
  };
  const REACH = { reach: true } as const;
  const sideStand = (who: Who, Q: V3, expr: Expr, dd: [number, number], blink: number, sc = 1, so: Partial<SideOpts> = {}) =>
    (stand(out, cam, who, Q, {}, sc, { mode: "stand", expr, blink, ...so }, { side: true, mirror: screenFwd(cam, dd) < 0 }), { side: true });
  /** a lead walker or, once stopped, a side-on stander */
  const lead = (who: Who, Q: V3, v: number, moving: boolean, expr: Expr, exprStop: Expr, sc = 1, so: Partial<SideOpts> = {}) =>
    moving ? walker(out, cam, t, who, Q, d, v, true, { expr, blink: B(who.i) }, sc, hh(who.i, 3), false, false, so) : sideStand(who, Q, exprStop, d, B(who.i), sc, so);
  /** a sheep trotting along dd */
  const sheep = (Q: V3, dd: [number, number], k: number) => {
    const sf = screenFwd(cam, dd), ph = q(walkPhase(t * 1.4, hh(k, 5)), 12);
    carry(out, cam, `sheep|${ph}`, 300, 220, (p) => fxSheep(p, ph), Q, 0.42, sf > 0 ? 1.0 : -1.0, 0.74, 0.05, 0);
    blob(out, Q[0], Q[1], Q[2], 1.0);
  };

  // ---- 1: today: a family of tourists crosses the square; the tower leans behind them ----
  if (id === 1) {
    walker(out, cam, t, W2(tour(0), 10, "t0"), P, d, 0.85, true, { expr: "smile", blink: B(10) }, 1, hh(10, 3));
    const Q = follow(P, d, 0.9, 0.45); walker(out, cam, t, W2(kidT(1), 11, "k1"), Q, d, 0.85, true, { expr: "grin", blink: B(11) }, 0.72, hh(11, 3));
    const R2 = follow(P, d, 1.6, -0.3); const v = walker(out, cam, t, W2(tour(1), 12, "t1"), R2, d, 0.85, true, { expr: "smile_closed", blink: B(12) }, 1, hh(12, 3), false, false, REACH);
    ahead(v, "cam", 120, 100, (p) => fxCamera(p), R2, d, 1.45, 0.16, 0.13);
    walker(out, cam, t, W2(tour(3), 13, "t3"), rel(PIAZZA, 6 - 0.8 * (t - T0), 0, 11), [-1, 0], 0.8, true, { expr: "smile", blink: B(13) }, 1, hh(13, 3));
  }
  // ---- 2: 1173: the official and the master builder walk across the new site; builders at work ----
  if (id === 2) {
    walker(out, cam, t, W2(OFFICIAL, 20, "of"), P, d, 0.75, true, { expr: "grin", blink: B(20) }, 1, hh(20, 3));
    walker(out, cam, t, W2(MASTER, 21, "ma"), follow(P, d, 0.8, 0.5), d, 0.75, true, { expr: "smile", blink: B(21) }, 1, hh(21, 3));
    [[-5.0, 14.5], [5.5, 15.5]].forEach(([x, z], k) => { const Q = rel(PIAZZA, x + (k ? -0.6 : 0.6) * (t - T0), 0, z), dd: [number, number] = [k ? -1 : 1, 0];
      const v = walker(out, cam, t, W2(builder(k), 22 + k, "b" + k), Q, dd, 0.6, true, { expr: "smile_closed", blink: B(22 + k) }, 1, hh(22 + k, 3), false, false, REACH);
      ahead(v, "stone", 200, 160, (p) => fxStone(p), Q, dd, 1.05, 0.42, 0.34); });
  }
  // ---- 3: builders carry blocks; floor one, two, three rise behind them ----
  if (id === 3) {
    const v = walker(out, cam, t, W2(builder(0), 30, "b0"), P, d, 0.8, true, { expr: t > T_THIRD ? "grin" : "smile_closed", blink: B(30) }, 1, hh(30, 3), false, false, REACH);
    ahead(v, "stone", 200, 160, (p) => fxStone(p), P, d, 1.05, 0.42, 0.34);
    const Q = follow(P, d, 1.4, 0.5), v2 = walker(out, cam, t, W2(builder(1), 31, "b1"), Q, d, 0.8, true, { expr: "smile", blink: B(31) }, 1, hh(31, 3), false, false, REACH);
    ahead(v2, "stone", 200, 160, (p) => fxStone(p), Q, d, 1.05, 0.42, 0.34);
    stand(out, cam, W2(MASTER, 32, "ma"), rel(PIAZZA, -2.6, 0, 13.5), { mode: "stand", expr: t > T_SECOND ? "grin" : "smile", blink: B(32), facing: 0, ...(t > T_ONE ? { prop: "point" as const } : {}) });
  }
  // ---- 4: golden: the builders walk, stop and stare as the tower tips ----
  if (id === 4) {
    const tipped = t > T_TIP;
    lead(W2(builder(2), 40, "b2"), P, 0.8, mv, tipped ? "shock" : "smile_closed", tipped ? "shock" : "nervous");
    const Q = follow(P, d, 0.9, 0.5);
    if (mv) walker(out, cam, t, W2(builder(3), 41, "b3"), Q, d, 0.8, true, { expr: tipped ? "shock" : "smile", blink: B(41) }, 1, hh(41, 3));
    else stand(out, cam, W2(builder(3), 41, "b3"), Q, { mode: "stand", expr: tipped ? "shock" : "dazed", blink: B(41), facing: 0 });
    stand(out, cam, W2(MASTER, 42, "ma"), rel(PIAZZA, 1.4, 0, 11.0), { mode: "stand", expr: tipped ? "pained" : "nervous", blink: B(42), facing: 0, ...(tipped ? { prop: "palm" as const } : {}) });
  }
  // ---- 5: Pisa goes to war: soldiers march down the street with shields ----
  if (id === 5) {
    for (let k = 0; k < 6; k++) {
      const Q = follow(P, d, k * 1.05, (k % 2) * 0.7 - 0.3), v = walker(out, cam, t, W2(soldier(k), 50 + k, "s" + k), Q, d, 1.1, true, { expr: k % 3 ? "stern" : "smile_closed", blink: B(50 + k) }, 1, hh(50, 3) + (k % 2) * 0.5);
      if (!v.side) continue;
      carry(out, cam, "shield" + (k % 2), 160, 160, (p) => fxShield(p, k % 2 ? "#a8322c" : "#3a5a8a"), Q, 1.0, 0.46, 0.48, 0.3, -0.05 * screenFwd(cam, d));
    }
    stand(out, cam, W2(builder(1), 56, "b1"), rel(STREET, 4.2, 0, 7.4), { mode: "stand", expr: "sad", blink: B(56), facing: 1 });
  }
  // ---- 6: work starts again: builders carry blocks; new floors; it leans even more ----
  if (id === 6) {
    const more = t > T_MORE1;
    const v = walker(out, cam, t, W2(builder(4), 60, "b4"), P, d, 0.8, true, { expr: more ? "shock" : "smile_closed", blink: B(60) }, 1, hh(60, 3), false, false, REACH);
    ahead(v, "stone", 200, 160, (p) => fxStone(p), P, d, 1.05, 0.42, 0.34);
    const Q = follow(P, d, 1.3, 0.5), v2 = walker(out, cam, t, W2(builder(5), 61, "b5"), Q, d, 0.8, true, { expr: more ? "nervous" : "smile", blink: B(61) }, 1, hh(61, 3), false, false, REACH);
    ahead(v2, "stone", 200, 160, (p) => fxStone(p), Q, d, 1.05, 0.42, 0.34);
  }
  // ---- 8: the bedroom: a kid walks to the bed with a book and adds it to the stack ----
  if (id === 8) {
    const v = lead(W2(kidT(2), 80, "k2"), P, 0.6, mv, "smile_closed", t > T_SINKS ? "shock" : "grin", 0.72, mv ? REACH : {});
    void v;
    if (mv) ahead({ side: true }, "book", 200, 160, (p) => fxBookCard(p), P, d, 0.75, 0.26, 0.2, 0.72);
    void STACK; void T_WEIGHT;
  }
  // ---- 9: the long pause: a shepherd and his sheep pass the half-built tower ----
  if (id === 9) {
    const v = walker(out, cam, t, W2(SHEPHERD, 90, "sh"), P, d, 0.7, true, { expr: "smile_closed", blink: B(90) }, 1, hh(90, 3), false, false, REACH);
    ahead(v, "crook", 120, 600, fxCrook, P, d, 1.05, 0.36, 1.8);
    [[1.0, 0.6], [1.8, -0.2], [2.5, 0.7], [-1.3, 0.4]].forEach(([b2, sd], k) => sheep(follow(P, d, -b2, sd), d, k));
  }
  // ---- 10: 1934: workers drag a hose to the base; cement goes in; it leans more ----
  if (id === 10) {
    const more = t > T_MORE2;
    lead(W2(w34(0), 100, "w0"), P, 0.8, mv, "stern", more ? "shock" : "smile_closed", 1, REACH);
    // the hose: from the mixer to the worker's hands, and from the mixer into the tower's base
    const MX = rel(TOWER, 4.0, 0.9, -7.5), sf = screenFwd(cam, d), HAND = off3(cam, P, 0.34 * sf, 1.0, 0.1);
    rope(out, cam, MX, [MX[0] - 0.6, 0.08, MX[2] - 0.6], 0.09, 3, "hose", fxHoseLine);
    rope(out, cam, [MX[0] - 0.6, 0.08, MX[2] - 0.6], [HAND[0], 0.08, HAND[2] - 0.3], 0.09, 8, "hose", fxHoseLine);
    rope(out, cam, [HAND[0], 0.08, HAND[2] - 0.3], HAND, 0.09, 3, "hose", fxHoseLine);
    rope(out, cam, MX, rel(TOWER, 0.9, 0.4, -TR - 0.1), 0.09, 10, "hose", fxHoseLine);
    const Q = follow(P, d, 1.1, 0.5);
    if (mv) walker(out, cam, t, W2(w34(1), 101, "w1"), Q, d, 0.8, true, { expr: "smile_closed", blink: B(101) }, 1, hh(101, 3));
    else stand(out, cam, W2(w34(1), 101, "w1"), Q, { mode: "stand", expr: more ? "shock" : t > T_CEMENT ? "grin" : "neutral", blink: B(101), facing: -1 });
    stand(out, cam, W2({ ...w34(2), hat: "fedora", cap: "#3a3430", jacket: "#4a4a52", tie: "#7a2a2a", shirt: "#f2ece0", braces: undefined }, 102, "w2"), rel(PIAZZA, 2.4, 0, 12.0), { mode: "stand", expr: more ? "pained" : "smile", blink: B(102), facing: 1 });
    void T_CEMENT;
  }
  // ---- 11: 1990: the guard walks to the gate and closes it; visitors walk away ----
  if (id === 11) {
    lead(W2(GUARD, 110, "gd"), P, 0.8, mv, "stern", t > T_CLOSES ? "stern" : "neutral");
    for (let k = 0; k < 3; k++) { const Q = rel(PIAZZA, 2.6 + k * 1.0, 0, 15.6 - 0.7 * Math.max(0, t - T_CLOSES - 0.1) - k * 0.3), dd: [number, number] = [0, -1];
      if (t > T_CLOSES + 0.1) walker(out, cam, t, W2(tour(k + 4), 111 + k, "t" + (k + 4)), Q, dd, 0.7, true, { expr: "sad", blink: B(111 + k) }, k === 1 ? 0.72 : 1, hh(111 + k, 3));
      else stand(out, cam, W2(tour(k + 4), 111 + k, "t" + (k + 4)), Q, { mode: "stand", expr: "smile", blink: B(111 + k), facing: 0 }, k === 1 ? 0.72 : 1); }
    void GATE;
  }
  // ---- 12: engineers carry lead weights to the north side; the drill hums ----
  if (id === 12) {
    for (let k = 0; k < 2; k++) {
      const Q = follow(P, d, k * 2.2, -k * 0.9), mvk = mv || k === 1;
      const v = mvk ? walker(out, cam, t, W2(eng(k), 120 + k, "e" + k), Q, d, 0.75, true, { expr: "smile_closed", blink: B(120 + k) }, 1, hh(120 + k, 3), false, false, REACH)
        : sideStand(W2(eng(k), 120 + k, "e" + k), Q, "smile", d, B(120 + k), 1, REACH);
      if (mvk || t < T_LEAD + 2.5) ahead(v, "lead", 200, 120, fxLead, Q, d, 1.0, 0.42, 0.25);
    }
    stand(out, cam, W2(eng(2), 122, "e2"), rel(TOWER, 6.6, 0, -5.2), { mode: "stand", expr: "neutral", blink: B(122), facing: 1 });
  }
  // ---- 13: it straightens; on "opens" the gate opens and visitors walk in ----
  if (id === 13) {
    const op = t > T_OPENS;
    walker(out, cam, t, W2(tour(6), 130, "t6"), P, d, 0.75, true, { expr: op ? "grin" : "smile", blink: B(130) }, 1, hh(130, 3));
    walker(out, cam, t, W2(kidT(3), 131, "k3"), follow(P, d, 0.8, 0.45), d, 0.75, true, { expr: op ? "laugh" : "smile", blink: B(131) }, 0.72, hh(131, 3));
    walker(out, cam, t, W2(tour(7), 132, "t7"), follow(P, d, 1.7, -0.2), d, 0.75, true, { expr: "smile", blink: B(132) }, 1, hh(132, 3));
    stand(out, cam, W2(eng(0), 133, "e0"), rel(TOWER, 2.6, 0, -8.0), { mode: "stand", expr: op ? "grin" : "smile", blink: B(133), facing: 1, ...(op ? { prop: "point" as const } : {}) });
  }
  // ---- 14: the engineer walks along the railing; on "stop" he holds up a palm: no straighter ----
  if (id === 14) {
    const st = t > T_STOP - 0.1;
    lead(W2(eng(1), 140, "e1"), P, 0.75, mv, "smile_closed", t > T_PURPOSE ? "grin" : "stern", 1, st && !mv ? { prop: "palm" as never } : {});
    const Q = follow(P, d, 1.2, 0.5);
    if (mv) walker(out, cam, t, W2(eng(0), 141, "e0"), Q, d, 0.75, true, { expr: "smile", blink: B(141) }, 1, hh(141, 3));
    else stand(out, cam, W2(eng(0), 141, "e0"), Q, { mode: "stand", expr: t > T_PURPOSE ? "laugh" : "nervous", blink: B(141), facing: -1 });
  }
  // ---- 15: today: visitors pose "holding up" the tower; a kid pushes with both hands ----
  if (id === 15) {
    const posed = !mv;
    if (mv) walker(out, cam, t, W2(kidT(0), 150, "k0"), P, d, 0.6, true, { expr: "grin", blink: B(150) }, 0.72, hh(150, 3));
    else stand(out, cam, W2(kidT(0), 150, "k0"), P, { mode: "stand", expr: "grin", blink: B(150), facing: -1, prop: "pushup" as never }, 0.72);
    stand(out, cam, W2(tour(1), 151, "t1"), rel(PIAZZA, -3.0, 0, 7.0), { mode: "stand", expr: posed ? "laugh" : "smile", blink: B(151), facing: 1 });
    carry(out, cam, "cam", 120, 100, (p) => fxCamera(p), rel(PIAZZA, -3.0, 0, 7.0), 1.45, 0.16, 0.13, 0.25, 0);
    walker(out, cam, t, W2(tour(2), 152, "t2"), rel(PIAZZA, 7.0 - 0.7 * (t - T0), 0, 16.5), [-1, 0], 0.7, true, { expr: "smile", blink: B(152) }, 1, hh(152, 3));
  }
  void lopeAt; void THREE; void smooth; void SKB; void GREY; void bodyFront; void bodySide; void fxContact; void fxShadow; void faceTo; void atDepth; void off3; void rope; void span; void dyOf;
  void T0; void held; void v3; void hop; void ST; void BEDROOM; void STREET; void T_LEAD; void T_TIP; void clamp01; void fxDog;
  return out;
};
/** a closed book seen from the side (in the kid's hands), 200 x 160 */
const fxBookCard = (p: Pen) => { p.poly([[20, 60], [180, 60], [180, 104], [20, 104]], "#4a8a5a", 5); p.poly([[30, 66], [176, 66], [176, 96], [30, 96]], "#f6f0e0", 3); };
