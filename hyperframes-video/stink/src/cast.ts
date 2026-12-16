// Our cast as lit flat cards in the 3D world (pool / actor / fx machinery from the bridge, Midway and Nusantara
// shorts) and who walks where in every shot of "The Smell That Saved London": gentlemen of the 1858 government in top
// hats, ladies in bonnets, navvies, a kid, a scientist with a white card, an engineer, families on the new embankment,
// tourists today. Generic people: no likenesses.
import * as THREE from "three";
import { Pen, bodyFront, bodySide, bodyBack, Outfit, Expr, FrontOpts, SideOpts, fxContact, fxShadow } from "./toon";
import { fxRope, fxRain } from "./fx_electric";
import { fxDog } from "./fx_burr";
import { fxSuitcase } from "./fx_mould";
import { fxStink, fxCard, fxStream, fxSplash, fxBubble, fxSheet, fxBricks, fxBucket, fxPipe } from "./fx_stink";
import { FPS, SHOTS, ST, V3, clamp01, Light, rel, smooth, RIVER, WORKS, STREET, CHAMBER, TUNNEL, QUAY, WATER_Y,
  WALKS, walkAt, walkDir, walkPhase, walkSense, lopeAt, shotSpan, hop, T_DROP, T_ONCE, T_COOK, T_UNLUCK, T_VOTED, T_TWICE, T_DIDNT, T_DIRTY, T_FLUSH } from "./story";
import { OUTFALLS, OUT_Y, OUT_Z, PUMP, DOWNPIPE } from "./sets";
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
/** 1858: gentlemen of the government: top hats, dark frock coats, light trousers, white cravats, whiskers */
const mp = (v: number): Outfit => ({ jacket: ["#2a2a34", "#3a3040", "#2e3a34", "#3a3428"][v % 4], pants: ["#8a8478", "#5a5a60", "#a8a090"][v % 3], boots: "#1a1614",
  hat: "tophat", hair: v % 3 === 2 ? GREY[v % 4] : HAIR[v % 7], skin: SKW[v % 5], tie: "#f2efe6", shirt: "#f2efe6",
  ...(v % 3 === 0 ? { moustache: HAIR[(v + 1) % 7] } : v % 3 === 1 ? { beard: GREY[(v + 1) % 4] } : {}) });
/** ladies in bonnets and long dresses */
const lady = (v: number): Outfit => ({ jacket: ["#6a3a5a", "#3a5a7a", "#7a5a3a", "#4a6a4a", "#8a4a3a"][v % 5], dress: ["#8a5a7a", "#5a7a9a", "#a8845a", "#6a8a6a", "#b86a4a"][v % 5], pants: "#3a3030", boots: "#2a1a14", hat: "bonnet", hair: HAIR[(v + 2) % 7], skin: SKW[(v + 2) % 5] });
/** navvies: flat caps, waistcoats over shirtsleeves (braces), rough trousers */
const navvy = (v: number): Outfit => ({ jacket: ["#d8ccb0", "#c8b898", "#e0d4bc"][v % 3], pants: ["#4a4034", "#3a3a40", "#5a4a3a"][v % 3], boots: "#2a2018", hat: v % 2 ? "newsboy" : "flatcap", cap: ["#4a4a50", "#6a5a4a"][v % 2], hair: HAIR[(v + 1) % 7], skin: skinOf(v + 2), braces: "#3a2a20" });
/** a Victorian kid */
const kidV = (v: number): Outfit => ({ jacket: ["#4a6a8a", "#8a4a3a", "#6a7a3a"][v % 3], pants: "#3a3a40", boots: "#2a1a14", hat: v % 2 ? "cap" : "hair", cap: "#5a4a3a", hair: HAIR[(v + 3) % 7], skin: skinOf(v + 3), build: "kid" });
/** the scientist (generic: grey hair, dark coat), the engineer (top hat, big dark moustache) */
const SCI: Outfit = { jacket: "#2e2a30", pants: "#4a4440", boots: "#1a1614", hat: "hair", hair: "#7a6a5a", skin: SKW[0], tie: "#f2efe6", shirt: "#f2efe6" };
const ENGINEER: Outfit = { jacket: "#3a3428", pants: "#6a6458", boots: "#1a1614", hat: "tophat", hair: HAIR[0], skin: SKW[1], moustache: HAIR[6], tie: "#f2efe6", shirt: "#f2efe6" };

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

  const PIN = { prop: "pinch" as const };
  /** a walker pinching the nose (front view: fo.prop, side view: so.prop) */
  const pinW = (who: Who, Q: V3, dd: [number, number], v: number, expr: Expr, sc = 1) =>
    walker(out, cam, t, who, Q, dd, v, true, { expr, blink: B(who.i), ...PIN }, sc, hh(who.i, 3), false, false, PIN);
  const pinS = (who: Who, Q: V3, dd: [number, number], expr: Expr, sc = 1) => sideStand(who, Q, expr, dd, B(who.i), sc, PIN);
  /** stink lines rising from (x, y, z): n cards spread over the width w, drifting up and fading in over `fade` */
  const stink = (x: number, y: number, z: number, n: number, w: number, a = 1, h = 1.1) => {
    for (let k = 0; k < n; k++) {
      const u = ((t * 0.35 + hh(k, 21)) % 1), ph = q((t * 0.8 + hh(k, 22)) % 1, 12);
      const op = a * Math.min(1, u * 4) * Math.min(1, (1 - u) * 3);
      if (op < 0.04) continue;
      out.fx.push({ key: `stink|${ph}`, cw: 256, ch: 512, draw: (p) => fxStink(p, ph), x: x + (hh(k, 23) - 0.5) * w, y: y + h * 0.5 + u * 1.2, z: z + (hh(k, 24) - 0.5) * 2, w: 0.5 * h, h, soft: true, opacity: 0.7 * op });
    }
  };
  /** an outfall's stream down to the river and its splash */
  const streams = (dirty = true) => {
    const ph = q((t * 1.6) % 1, 10);
    for (const x of OUTFALLS) {
      const X = RIVER[0] + x, a: V3 = [X, OUT_Y - 0.1, RIVER[2] + OUT_Z + 0.05], b: V3 = [X, WATER_Y, RIVER[2] + OUT_Z + 0.45];
      span(out, cam, `stream|${ph}`, 64, 512, (p) => fxStream(p, ph, dirty ? "#5a4a26" : "#8a9aa8"), a, b, 0.6);
      out.fx.push({ key: `splash|${ph}`, cw: 256, ch: 128, draw: (p) => fxSplash(p, ph), x: X, y: WATER_Y + 0.18, z: b[2], w: 1.3, h: 0.6 });
    }
  };
  /** bubbles popping on the river surface over a patch */
  const bubbles = (x0: number, x1: number, z0: number, z1: number, n: number, rate: number) => {
    for (let k = 0; k < n; k++) {
      const u = ((t * rate + hh(k, 31)) % 1), s = q(u, 10);
      out.fx.push({ key: `bub|${s}`, cw: 64, ch: 64, draw: (p) => fxBubble(p, s), x: x0 + (x1 - x0) * hh(k, 32), y: WATER_Y + 0.3, z: z0 + (z1 - z0) * hh(k, 33), w: 1.3, h: 1.3 });
    }
  };
  const RV = (x: number, y: number, z: number) => rel(RIVER, x, y, z);

  // ---- 1: hook: gentlemen of the government hurry away along the terrace, noses pinched; the hall behind ----
  if (id === 1) {
    pinW(W2(mp(0), 10, "m0"), P, d, 1.25, "pained");
    pinW(W2(mp(1), 11, "m1"), follow(P, d, 1.0, 0.6), d, 1.25, "shock");
    pinW(W2(mp(2), 12, "m2"), follow(P, d, 2.1, -0.2), d, 1.25, "pained");
    walker(out, cam, t, W2(mp(3), 13, "m3"), follow(P, d, 3.0, 0.7), d, 1.25, true, { expr: "nervous", blink: B(13) }, 1, hh(13, 3));
    stink(P[0] - 1.0, 0.2, P[2] - 3.0, 7, 9, 0.9);
  }
  // ---- 2: a man and a kid walk the quay past the pipes pouring into the river ----
  if (id === 2) {
    walker(out, cam, t, W2(navvy(0), 20, "n0"), P, d, 0.8, true, { expr: "neutral", blink: B(20) }, 1, hh(20, 3));
    pinW(W2(kidV(0), 21, "kv0"), follow(P, d, 0.7, -0.5), d, 0.8, "pained", 0.72);
    streams(); stink(RIVER[0] - 2, WATER_Y, RIVER[2] + 14, 6, 18, 0.7);
  }
  // ---- 3: the scientist walks the quay edge, stops, drops a white card: it vanishes almost at once ----
  if (id === 3) {
    const dropped = t > T_DROP;
    const v = lead(W2(SCI, 30, "sci"), P, 0.6, mv, "neutral", t > T_ONCE - 0.3 ? "shock" : "stern", 1, dropped ? {} : REACH);
    if (!dropped) ahead(v, "card", 120, 160, (p) => fxCard(p), P, d, 1.15, 0.26, 0.34);
    else {
      const u = t - T_DROP, x = P[0] + 0.4 * d[0], z0 = P[2] + 0.5, zW = RIVER[2] + QUAY + 1.0;
      const fall = Math.min(1, u / 0.55), y = 1.15 + (WATER_Y + 0.05 - 1.15) * fall * fall, z = z0 + (zW - z0) * fall;
      const sink = Math.max(0, u - 0.55), op = Math.max(0, 1 - sink / 0.7);
      if (op > 0.02) out.fx.push({ key: "card", cw: 120, ch: 160, draw: (p) => fxCard(p), x, y: y - sink * 0.15, z, w: 0.26, h: 0.34, rot: u * 4, soft: true, opacity: op, ...(fall >= 1 ? { flat: true } : {}) });
    }
    streams(); stink(RIVER[0] + 4, WATER_Y, RIVER[2] + 16, 4, 14, 0.5);
  }
  // ---- 4: the heatwave: walkers pinch their noses; the river bubbles (harder on "cook") and stinks ----
  if (id === 4) {
    pinW(W2(lady(0), 40, "l0"), P, d, 0.8, "pained");
    pinW(W2(mp(4), 41, "m4"), follow(P, d, 0.9, 0.5), d, 0.8, "dazed");
    const hot = t > T_COOK ? 1 : 0;
    bubbles(RIVER[0] - 12, RIVER[0] + 12, RIVER[2] + 15, RIVER[2] + 34, 14 + 16 * hot, 0.6 + 0.8 * hot);
    stink(RIVER[0], WATER_Y, RIVER[2] + 19, 10 + 6 * hot, 24, 1, 2.6);
    streams();
  }
  // ---- 5: "Luckily": the gentlemen stroll proudly along the terrace ----
  if (id === 5) {
    walker(out, cam, t, W2(mp(0), 50, "m0"), P, d, 0.75, true, { expr: "grin", blink: B(50) }, 1, hh(50, 3));
    walker(out, cam, t, W2(mp(5), 51, "m5"), follow(P, d, 0.9, 0.6), d, 0.75, true, { expr: "smile", blink: B(51) }, 1, hh(51, 3));
    walker(out, cam, t, W2(mp(2), 52, "m2"), follow(P, d, 1.9, -0.1), d, 0.75, true, { expr: "smile_closed", blink: B(52) }, 1, hh(52, 3));
  }
  // ---- 6: "Unluckily": the same stroll; the stink rolls in on "river"; they stop and pinch ----
  if (id === 6) {
    const hit = t > T_UNLUCK;
    const who = [W2(mp(0), 50, "m0"), W2(mp(5), 51, "m5"), W2(mp(2), 52, "m2")], off: [number, number][] = [[0, 0], [0.9, 0.6], [1.9, -0.1]];
    who.forEach((w, k) => { const Q = follow(P, d, off[k][0], off[k][1]);
      if (mv && !hit) walker(out, cam, t, w, Q, d, 0.75, true, { expr: "grin", blink: B(w.i) }, 1, hh(w.i, 3));
      else if (mv) pinW(w, Q, d, 0.75, "shock");
      else if (hit) pinS(w, Q, d, k === 1 ? "pained" : "shock");
      else sideStand(w, Q, "smile", d, B(w.i)); });
    if (hit) stink(P[0] - 0.5, 0.0, P[2] - 2.5, 9, 8, Math.min(1, (t - T_UNLUCK) * 2.5));
  }
  // ---- 7: the chamber: two workers carry a dripping sheet to the curtains; a member watches, pinching ----
  if (id === 7) {
    const A0 = P, A1 = follow(P, d, 2.4, 0);
    const v0 = lead(W2(navvy(1), 70, "n1"), A0, 0.7, mv, "nervous", "neutral", 1, REACH);
    lead(W2(navvy(2), 71, "n2"), A1, 0.7, mv, "pained", "pained", 1, REACH);
    const ph = q((t * 1.3) % 1, 10);
    out.fx.push({ key: `sheet|${ph}`, cw: 512, ch: 160, draw: (p) => fxSheet(p, ph), x: (A0[0] + A1[0]) / 2, y: 0.82, z: (A0[2] + A1[2]) / 2 - 0.1, w: Math.hypot(A0[0] - A1[0], A0[2] - A1[2]) - 0.5, h: 0.62 });
    void v0;
    pinS(W2(mp(1), 72, "m1"), rel(CHAMBER, 4.2, 0.59, 2.9), [-1, 0], "pained");
  }
  // ---- 8: gentlemen walk off with suitcases ----
  if (id === 8) {
    for (let k = 0; k < 3; k++) {
      const Q = follow(P, d, k * 1.1, (k % 2) * 0.6), w = W2(mp(k + 1), 80 + k, "m" + (k + 1));
      const v = walker(out, cam, t, w, Q, d, 1.0, true, { expr: k === 1 ? "pained" : "stern", blink: B(80 + k) }, 1, hh(80 + k, 3), true);
      held(out, cam, v, "case", 200, 200, (p) => fxSuitcase(p), Q, d, 0.42, 0.42, 0.62);
    }
    stink(P[0], 0.0, P[2] - 3, 6, 9, 0.7);
  }
  // ---- 9: the chamber: members walk in, stop and vote: hands up on "voted" ----
  if (id === 9) {
    const up = t > T_VOTED - 0.1;
    for (let k = 0; k < 3; k++) {
      const Q = follow(P, d, k * 1.2, 0), w = W2(mp(k + 2), 90 + k, "m" + (k + 2));
      if (mv) walker(out, cam, t, w, Q, d, 0.8, true, { expr: "stern", blink: B(w.i) }, 1, hh(w.i, 3));
      else stand(out, cam, w, Q, { mode: "stand", expr: up ? "grin" : "stern", blink: B(w.i), facing: 0, ...(up ? { prop: "raise" as const } : {}) });
    }
    [[-5.0, 1], [-2.2, 2], [1.4, 1], [3.8, 2], [6.0, 1]].forEach(([x, r], k) => {
      const y = r * 0.35 + 0.24, z = 2.0 + r * 0.9 + 0.55, w = W2(mp(k + 5), 93 + k, "m" + (k + 5));
      const late = t > T_VOTED + 0.08 * k;
      stand(out, cam, w, rel(CHAMBER, x, y, z), { mode: "stand", expr: late ? "smile" : "neutral", blink: B(w.i), facing: 0, ...(late ? { prop: "raise" as const } : {}) });
    });
  }
  // ---- 10: the sewer works: the engineer walks the bank; navvies carry bricks; the tube lies in the trench ----
  if (id === 10) {
    walker(out, cam, t, W2(ENGINEER, 100, "eng"), P, d, 0.8, true, { expr: "grin", blink: B(100) }, 1, hh(100, 3));
    for (let k = 0; k < 2; k++) {
      const Q = follow(P, d, 1.2 + k * 1.1, -0.6 + k * 0.3), v = walker(out, cam, t, W2(navvy(k + 3), 101 + k, "n" + (k + 3)), Q, d, 0.8, true, { expr: "smile_closed", blink: B(101 + k) }, 1, hh(101 + k, 3), false, false, REACH);
      ahead(v, "bricks", 200, 160, (p) => fxBricks(p), Q, d, 1.05, 0.42, 0.34);
    }
    stand(out, cam, W2(navvy(5), 103, "n5"), rel(WORKS, 6.0, -3.0, 5.4), { mode: "stand", expr: "smile", blink: B(103), facing: 0, prop: "raise" });
  }
  // ---- 11: rain: a kid walks along under the gutter; the downpipe pours into the drain ----
  if (id === 11) {
    walker(out, cam, t, W2(kidV(1), 110, "kv1"), P, d, 0.7, true, { expr: "smile", blink: B(110) }, 0.72, hh(110, 3));
    walker(out, cam, t, W2(lady(1), 111, "l1"), follow(P, d, 1.1, -0.4), d, 0.7, true, { expr: "smile_closed", blink: B(111) }, 1, hh(111, 3));
    const ph = q((t * 2) % 1, 10), X = STREET[0] + DOWNPIPE[0], Z = STREET[2] + DOWNPIPE[1];
    span(out, cam, `drain|${ph}`, 64, 512, (p) => fxStream(p, ph, "#9ab0c4"), [X, 0.32, Z - 0.55], [X, 0.02, Z - 0.85], 0.32);
    for (let k = 0; k < 4; k++) out.fx.push({ key: `rain|${k}|${q((t * 3) % 1, 6)}`, cw: 256, ch: 512, draw: (p) => fxRain(p, k + Math.round(((t * 3) % 1) * 6) * 7), x: P[0] + (k - 1.5) * 3.2, y: 2.6, z: P[2] + (k % 2 ? -1.2 : 2.0), w: 3.0, h: 6.0, soft: true, opacity: 0.8 });
  }
  // ---- 12: inside the sewer: the engineer and a navvy with a pipe walk the tunnel; it doubles on "twice" ----
  if (id === 12) {
    walker(out, cam, t, W2(ENGINEER, 120, "eng"), P, d, 0.8, true, { expr: t > T_TWICE ? "grin" : "smile_closed", blink: B(120) }, 1, hh(120, 3));
    const Q = follow(P, d, 1.3, -0.2), v = walker(out, cam, t, W2(navvy(4), 121, "n4"), Q, d, 0.8, true, { expr: t > T_TWICE ? "shock" : "smile", blink: B(121) }, 1, hh(121, 3), false, false, REACH);
    ahead(v, "pipe", 240, 120, (p) => fxPipe(p), Q, d, 1.05, 0.5, 0.25);
  }
  // ---- 13: the street: people pass pinching their noses; a woman walks to the pump: brown water on "dirty" ----
  if (id === 13) {
    const v = lead(W2(lady(2), 130, "l2"), P, 0.75, mv, "smile_closed", t > T_DIRTY ? "shock" : "neutral", 1, REACH);
    if (mv) ahead(v, "bucket", 160, 160, (p) => fxBucket(p, "#6a6a6a"), P, d, 0.95, 0.34, 0.34);
    else carry(out, cam, "bucketB", 160, 160, (p) => fxBucket(p), rel(STREET, PUMP[0], 0.14, PUMP[1] - 0.75), 0.17, 0.34, 0.34, 0, 0);
    if (t > T_DIRTY - 0.2) { const ph = q((t * 1.8) % 1, 10), X = STREET[0] + PUMP[0], Z = STREET[2] + PUMP[1] - 0.55;
      span(out, cam, `pumpw|${ph}`, 64, 512, (p) => fxStream(p, ph), [X, 1.0, Z], [X, 0.42, Z - 0.2], 0.12); }
    pinW(W2(mp(6), 131, "m6"), rel(STREET, 12.0 + 0.5 * (t - T0), 0, 2.0), [1, 0], 0.7, t > T_DIDNT ? "dazed" : "pained");
    pinW(W2(lady(3), 132, "l3"), rel(STREET, 10.9 + 0.5 * (t - T0), 0, 2.6), [1, 0], 0.7, "pained");
  }
  // ---- 14: the new embankment: a clean river; families stroll ----
  if (id === 14) {
    walker(out, cam, t, W2(mp(7), 140, "m7"), P, d, 0.75, true, { expr: "smile", blink: B(140) }, 1, hh(140, 3));
    walker(out, cam, t, W2(lady(4), 141, "l4"), follow(P, d, 1.0, 0.9), d, 0.75, true, { expr: "grin", blink: B(141) }, 1, hh(141, 3));
    walker(out, cam, t, W2(kidV(2), 142, "kv2"), follow(P, d, -1.0, -0.4), d, 0.75, true, { expr: "laugh", blink: B(142) }, 0.72, hh(142, 3));
    const ph = q(walkPhase(t * 1.3, 0.2), 12), Q = follow(P, d, -2.2, 0.4);
    carry(out, cam, `dog|${ph}`, 300, 220, (p) => fxDog(p, ph), Q, 0.32, screenFwd(cam, d) > 0 ? 0.8 : -0.8, 0.58, 0.05, 0);
  }
  // ---- 15: today: tourists stroll the embankment; a steamer passes ----
  if (id === 15) {
    walker(out, cam, t, W2(tour(0), 150, "t0"), P, d, 0.7, true, { expr: "smile", blink: B(150) }, 1, hh(150, 3));
    walker(out, cam, t, W2(tour(1), 151, "t1"), follow(P, d, 0.8, 0.6), d, 0.7, true, { expr: "grin", blink: B(151) }, 1, hh(151, 3));
    walker(out, cam, t, W2(kidT(2), 152, "k2"), follow(P, d, -0.8, 0.3), d, 0.7, true, { expr: t > T_FLUSH ? "laugh" : "smile", blink: B(152) }, 0.72, hh(152, 3));
  }
  void lopeAt; void THREE; void smooth; void SKB; void GREY; void bodyFront; void bodySide; void fxContact; void fxShadow; void faceTo; void atDepth; void off3; void rope; void dyOf;
  void T0; void held; void v3; void hop; void ST; void clamp01; void TUNNEL; void bubbles; void WORKS; void QUAY;
  return out;
};
