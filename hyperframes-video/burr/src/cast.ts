// Our cast as lit flat cards in the 3D world (pool / actor / fx machinery from the bridge, Midway and Nusantara
// shorts) and who walks where in every shot of "The Dog Who Invented Velcro": a Swiss engineer of 1941 and his scruffy
// dog (burrs in its fur), Lyon weavers laughing in a doorway, an old weaver at her loom, kids holding hands on a lawn,
// a fashion model and frowning critics, an astronaut drifting in a cabin, kids today in strap shoes. Generic people:
// no likenesses.
import * as THREE from "three";
import { Pen, bodyFront, bodySide, bodyBack, Outfit, Expr, FrontOpts, SideOpts, fxContact, fxShadow } from "./toon";
import { fxRope, fxRod } from "./fx_electric";
import { fxDog, fxBurrs, fxHooks, fxStrips, fxStrip, fxStrap, fxPouch, fxLink } from "./fx_burr";
import { FPS, SHOTS, V3, clamp01, Light, rel, smooth, ALPS, WORK, LOOM, RUNWAY, CAPS, SCOPE, LYON, STREET, PARK, DESK,
  WALKS, walkAt, walkDir, walkPhase, walkSense, lopeAt, shotSpan, T_BURR0, T_BURR1, T_SCOPE, T_HOOK, T_PRESS, T_LAUGH, T_TRY, T_FRAY, T_PULL, T_PEEL, T_CHEAP, T_STICK } from "./story";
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
/** the engineer out walking, 1941: a tweed jacket, breeches, walking boots, a flat cap */
const GEO: Outfit = { jacket: "#7a6448", pants: "#6a5a44", boots: "#3a2a1e", hat: "flatcap", cap: "#5a4a3a", hair: HAIR[1], skin: SKW[0], tie: "#6a2a2a", shirt: "#efe8d8" };
/** at home: a knitted cardigan over shirt and tie, swept dark hair */
const GEO_IN: Outfit = { jacket: "#8a7a52", pants: "#4a4440", boots: "#2a201a", hat: "hair", hair: HAIR[1], skin: SKW[0], tie: "#6a2a2a", shirt: "#efe8d8" };
/** Lyon weavers, 1940s: aprons over shirtsleeves and dresses */
const weaver = (v: number): Outfit => v % 2 ? { jacket: ["#5a6a8a", "#8a5a4a", "#6a7a5a"][v % 3], dress: ["#5a6a8a", "#8a5a4a", "#6a7a5a"][v % 3], pants: SKW[v % 5], boots: "#2a2420", hat: "bonnet", cap: "#e8e2d4", hair: HAIR[(v + 2) % 7], skin: skinOf(v + 1), scarf: "#e8e0cc" }
  : { jacket: "#e8e2d4", pants: ["#3a3a44", "#4a4038"][v % 2], boots: "#2a2018", hat: v % 4 ? "flatcap" : "newsboy", cap: ["#4a4038", "#2a2a2e"][v % 2], hair: HAIR[v % 7], skin: skinOf(v), braces: "#3a2a2a", moustache: v % 4 === 0 ? HAIR[5] : undefined };
/** the old weaver who said yes: grey hair in a bun, a dark dress, a white apron-scarf */
const OLDW: Outfit = { jacket: "#3a3442", dress: "#3a3442", pants: SKW[1], boots: "#1e1a18", hat: "sanggul", hair: GREY[0], skin: SKW[1], scarf: "#f2eee4", glasses: true };
/** fashion, 1950s: a model in a slim coat; critics in suits and hats */
const MODEL: Outfit = { jacket: "#2e6a8a", dress: "#2e6a8a", pants: SKW[4], boots: "#1e1a18", hat: "hair", hair: HAIR[6], skin: SKW[4] };
const critic = (v: number): Outfit => v % 2 ? { jacket: ["#5a3a6a", "#2a4a5a", "#7a2a3a"][v % 3], dress: ["#5a3a6a", "#2a4a5a", "#7a2a3a"][v % 3], pants: SKW[v % 5], boots: "#1e1a18", hat: "bonnet", cap: ["#1e1d22", "#f2ead8"][v % 2], hair: HAIR[(v + 2) % 7], skin: SKW[(v + 2) % 5] }
  : { jacket: "#2a2a30", pants: "#2a2a30", boots: "#141316", hat: "hair", hair: [GREY[1], HAIR[0], HAIR[5]][v % 3], skin: skinOf(v + 1), tie: "#7a2a2a", shirt: "#f8f6f0", glasses: v % 4 === 0 };
/** an astronaut in a cabin: a pale blue flight coverall, no helmet */
const astro = (v: number): Outfit => ({ jacket: "#8aaacc", pants: "#8aaacc", boots: "#e8e8ea", hat: "hair", hair: HAIR[(v + 4) % 7], skin: v % 2 ? SKB[2] : SKW[2], belt: "#5a6a7a" });
/** today: hoodies, sneakers; kids in bright tops and white strap shoes */
const today = (v: number): Outfit => ({ jacket: ["#2a2a30", "#6a7a8a", "#c8602a", "#3a5a4a", "#e8e4dc", "#5a4a7a"][v % 6], pants: ["#2a2a34", "#3a4a6a", "#6a6a70"][v % 3], boots: ["#f2f0ea", "#2a2420"][v % 2],
  hat: "hair", hair: HAIR[(v + 5) % 7], skin: skinOf(v + 5), ...(v % 5 === 2 ? { glasses: true } : {}) });
const kidT = (v: number): Outfit => ({ ...today(v + 2), jacket: ["#e8483a", "#3a8ad8", "#f2c43a", "#4ac87a", "#e86a9a", "#8a5ad8"][v % 6], boots: "#f6f4ee", build: "kid" });

/** ground height above the set's base level under (x, z) */
const dyOf = (id: number) => {
  const set = SHOTS[id - 1].set;
  if (set === "street") return (_x: number, z: number) => (Math.abs(z - STREET[2] - 1.0) < 1.1 ? 0.04 : 0);
  if (set === "lyon") return (_x: number, z: number) => (Math.abs(Math.abs(z - LYON[2]) - 6.0) <= 2.0 ? 0.12 : 0);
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
  /** the dog (a side-view card facing its way along d on screen): n burrs, trotting or sitting */
  const dog = (Q: V3, dd: [number, number], moving: boolean, n: number, sit = false, off = 0.3) => {
    const sf = screenFwd(cam, dd), ph = moving ? q(walkPhase(t * 1.5, off), 12) : 0, wag = q(walkPhase(t * 2.2, off), 8);
    carry(out, cam, `dog|${ph}|${n}|${wag}|${sit}`, 320, 240, (p) => fxDog(p, ph, n, wag, sit), Q, 0.335, sf > 0 ? 0.9 : -0.9, 0.675, 0.05, 0);
    blob(out, Q[0], Q[1] + DY(Q[0], Q[2]), Q[2], 0.9);
  };
  /** burrs caught on someone's trouser leg (up = height) */
  const legBurrs = (Q: V3, n: number, up = 0.42) => { if (n > 0) carry(out, cam, "burrs" + n, 160, 160, (p) => fxBurrs(p, n), Q, up, 0.3, 0.3, 0.2, 0); };
  const nB = (t0: number, t1: number, n: number) => Math.round(clamp01((t - t0) / Math.max(0.3, t1 - t0)) * n);

  // ---- 1: today: a kid walks along the pavement in strap shoes, the scruffy dog trotting ahead ----
  if (id === 1) {
    walker(out, cam, t, W2(kidT(0), 10, "kid"), P, d, 0.7, true, { expr: "grin", blink: B(10) }, 0.72, hh(10, 3));
    dog(follow(P, d, -1.1, 0.25), d, true, 0, false, 0.1);
    walker(out, cam, t, W2(today(3), 11, "par"), follow(P, d, 1.3, -0.4), d, 0.7, true, { expr: "smile", blink: B(11) }, 1, hh(11, 3));
  }
  // ---- 2: the Alps, 1941: George walks his dog along the meadow path ----
  if (id === 2) {
    dog(follow(P, d, -1.2, 0.3), d, true, 0);
    walker(out, cam, t, W2(GEO, 20, "geo"), P, d, 0.85, true, { expr: "whistle", blink: B(20) }, 1, hh(20, 3));
  }
  // ---- 3: through the burdock: burrs pile onto his trousers and the dog's fur ----
  if (id === 3) {
    const n = nB(T_BURR0, T_BURR1, 14);
    dog(follow(P, d, -1.1, 0.3), d, true, n);
    walker(out, cam, t, W2(GEO, 30, "geo"), P, d, 0.75, true, { expr: n > 8 ? "nervous" : "smile_closed", blink: B(30) }, 1, hh(30, 3));
    legBurrs(P, Math.round(n * 0.7));
  }
  // ---- 4: home: he walks to the desk with the burry dog and bends to the microscope ----
  if (id === 4) {
    if (mv) walker(out, cam, t, W2(GEO_IN, 40, "gi"), P, d, 0.8, true, { expr: "neutral", blink: B(40) }, 1, hh(40, 3), true);
    else stand(out, cam, W2(GEO_IN, 40, "gi"), P, {}, 1, { mode: "stand", expr: t >= T_SCOPE ? "shock" : "neutral", blink: B(40), reach: t >= T_SCOPE }, { side: true, mirror: (DESK[0] - P[0]) * cam.right.x + (DESK[2] - P[2]) * cam.right.z < 0 });
    const dp = walkAt(4, Math.min(t, T_SCOPE - 0.6));
    dog(follow(dp, d, 1.0, -0.5), d, mv, 16, !mv);
    if (mv) held(out, cam, { side: true }, "burr1", 160, 160, (p) => fxBurrs(p, 1), P, d, 0.12, 0.12, 1.0);
  }
  // ---- 5: down the microscope: blue wool loops come down onto the hooks and catch ----
  if (id === 5) {
    const u = Math.round(clamp01((t - T_HOOK + 1.0) / 1.0) * 20) / 20;
    out.fx.push({ key: "hooks" + u, cw: 1200, ch: 1200, draw: (p) => { p.g.scale(2, 2); fxHooks(p, u); }, x: SCOPE[0], y: 1.6, z: SCOPE[2], w: 3.4, h: 3.4, nofog: true });
  }
  // ---- 6: "fur, wool, socks": the burry dog trots across the room, George behind with burrs on his socks ----
  if (id === 6) {
    dog(P, d, true, 16);
    const G = follow(P, d, 1.4, -0.3);
    walker(out, cam, t, W2(GEO_IN, 60, "gi"), G, d, 0.8, true, { expr: "nervous", blink: B(60) }, 1, hh(60, 3));
    legBurrs(G, 5, 0.16);
  }
  // ---- 7: he walks along the workbench pressing two strips of cloth together: the idea ----
  if (id === 7) {
    const pr = Math.round(clamp01((t - T_PRESS) / 0.4) * 8) / 8;
    walker(out, cam, t, W2(GEO_IN, 70, "gi"), P, d, 0.6, true, { expr: pr > 0.5 ? "grin" : "smile_closed", blink: B(70), prop: "hands" }, 1, hh(70, 3));
    carry(out, cam, "strips" + pr, 260, 140, (p) => fxStrips(p, pr), P, 1.08, 0.62, 0.33, 0.3, 0);
    dog(rel(WORK, 5.0, 0.2, 2.6), [-1, 0], false, 16, true);
  }
  // ---- 8: Lyon: he walks along the shop fronts with his strips; weavers in a doorway laugh ----
  if (id === 8) {
    const lau = t >= T_LAUGH;
    const v = walker(out, cam, t, W2(GEO, 80, "geo"), P, d, 0.85, true, { expr: lau ? "nervous" : "smile_closed", blink: B(80) }, 1, hh(80, 3), true);
    held(out, cam, v, "strip", 240, 120, (p) => fxStrip(p, false), P, d, 0.36, 0.18, 1.0);
    [[-0.1, 7.3], [0.7, 7.5], [1.5, 7.2], [3.2, 7.4]].forEach(([x, z], k) => stand(out, cam, W2(weaver(k), 81 + k, "w" + k), rel(LYON, x, 0, z),
      { mode: "stand", expr: lau ? "laugh" : "smile", blink: B(81 + k), facing: k % 2 ? -1 : 1, headTilt: lau ? 0.1 * Math.sin(t * 10 + k) : 0, ...(lau && k === 1 ? { prop: "point" as const } : {}) }));
  }
  // ---- 9: the old weaver at her loom: she holds up a strip (luckily); it frays at once (unluckily) ----
  if (id === 9) {
    const fray = Math.round(clamp01((t - T_FRAY) / 0.7) * 8) / 8, up = t >= T_TRY;
    if (mv) walker(out, cam, t, W2(GEO, 90, "geo"), P, d, 0.7, true, { expr: "smile", blink: B(90) }, 1, hh(90, 3));
    else stand(out, cam, W2(GEO, 90, "geo"), P, { mode: "stand", expr: fray > 0.3 ? "shock" : up ? "grin" : "smile", blink: B(90), facing: 1 });
    const W0 = v3(SPOTS.loom);
    if (!up) stand(out, cam, W2(OLDW, 91, "ow"), [W0[0], 0.12, W0[2] - 0.05], { mode: "sit", expr: "smile_closed", blink: B(91), facing: 1 }, 1, {}, front, false);
    else { const Q: V3 = [W0[0] + 0.5, 0, W0[2] - 0.3];
      stand(out, cam, W2(OLDW, 91, "ow"), Q, { mode: "stand", expr: fray > 0.3 ? "sad" : "smile", blink: B(91), facing: 1, prop: "hands" });
      carry(out, cam, "cot" + fray, 240, 120, (p) => fxStrip(p, false, fray), Q, 1.08, 0.5, 0.25, 0.3, 0); }
  }
  // ---- 10: night in the workshop, a red heat lamp: he walks along with a nylon strip that holds ----
  if (id === 10) {
    const v = walker(out, cam, t, W2(GEO_IN, 100, "gi"), P, d, 0.5, true, { expr: "grin", blink: B(100) }, 1, hh(100, 3), true);
    held(out, cam, v, "nylon", 240, 120, (p) => fxStrip(p, true), P, d, 0.36, 0.18, 1.0);
    dog(rel(WORK, 5.0, 0.2, 2.6), [-1, 0], false, 0, true);
  }
  // ---- 11: a line of kids holding hands walks toward us; the end kid pulls: they hold; then they peel apart ----
  if (id === 11) {
    const N = 6, gap = 0.62, pull = t >= T_PULL && t < T_PEEL;
    for (let k = 0; k < N; k++) {
      const out0 = Math.max(0, (t - (T_PEEL + 0.3 * k)) / 0.4), sep = k === 0 ? 0 : Math.min(1, out0) * 0.35 * k;
      const side = (k - (N - 1) / 2) * gap + (k === N - 1 && pull ? -0.12 : 0), Q = follow(P, d, 0, side + sep * Math.sign(side || 1));
      const lean = k === N - 1 && pull ? 0.18 : k === 0 && pull ? -0.1 : 0;
      walker(out, cam, t, W2(kidT(k), 110 + k, "hk" + k), Q, d, 0.45, true, { expr: pull ? (k === N - 1 ? "nervous" : "grin") : out0 > 0 ? "laugh" : "smile", blink: B(110 + k), tilt: lean }, 0.72, hh(k, 11));
      if (k < N - 1) { const nextOut = Math.max(0, (t - (T_PEEL + 0.3 * (k + 1))) / 0.4); if (nextOut < 0.25) {
        const R = follow(P, d, 0, (k + 1 - (N - 1) / 2) * gap + (k + 1 === N - 1 && pull ? -0.12 : 0));
        span(out, cam, "link", 64, 256, (p) => fxLink(p, kidT(k).skin ?? "#f2c9a8"), off3(cam, Q, 0.0, 0.42, 0.05), off3(cam, R, 0.0, 0.42, 0.05), 0.05); } }
    }
  }
  // ---- 12: he walks down the street proudly holding the strip up high ----
  if (id === 12) {
    walker(out, cam, t, W2(GEO, 120, "geo"), P, d, 0.85, true, { expr: "laugh", blink: B(120), prop: "hands" }, 1, hh(120, 3));
    carry(out, cam, "nylonUp", 240, 120, (p) => fxStrip(p, true), P, 1.75, 0.5, 0.25, 0.3, 0);
    stand(out, cam, W2(weaver(5), 121, "w5"), rel(LYON, 14.0, 0, 7.4), { mode: "stand", expr: "smile", blink: B(121), facing: -1 });
  }
  // ---- 13: a fashion show: the model walks the runway in a coat with a strap; the critics turn up their noses ----
  if (id === 13) {
    const ch = t >= T_CHEAP;
    walker(out, cam, t, W2(MODEL, 130, "mod"), P, d, 0.8, true, { expr: "smile_closed", blink: B(130) }, 1, hh(130, 3));
    carry(out, cam, "strap", 120, 50, fxStrap, P, 1.12, 0.22, 0.09, 0.12, 0);
    for (let r = 0; r < 2; r++) for (let k = 0; k < 14; k++) { const Q: V3 = [RUNWAY[0] - 10 + k * 1.5, 0.12, RUNWAY[2] + 1.6 + r * 1.0], i = 131 + r * 14 + k;
      if (near(Q) > 14) continue;
      stand(out, cam, W2(critic(k + r), i, "cr" + i), Q, { mode: "sit", expr: ch ? (k % 3 ? "stern" : "sad") : "neutral", blink: B(i), facing: (P[0] - Q[0]) * cam.right.x > 0 ? 1 : -1, headTilt: ch ? -0.14 : 0 }, 1, {}, front, false); }
  }
  // ---- 14: the space cabin: an astronaut drifts along and sticks a food pouch to the wall, so it can't float away ----
  if (id === 14) {
    const fl = 0.35 + 0.06 * Math.sin(t * 1.7), Q: V3 = [P[0], P[1] + fl, P[2]], got = t >= T_STICK + 0.2;
    stand(out, cam, W2(astro(0), 140, "as0"), Q, { mode: "stand", expr: got ? "grin" : "smile", blink: B(140), facing: 1, tilt: 0.12 * Math.sin(t * 0.9), ...(got ? {} : { prop: "hands" as const }) }, 1, {}, front, false);
    if (!got) carry(out, cam, "pouch", 120, 160, (p) => fxPouch(p), Q, 1.05, 0.14, 0.19, 0.3, 0);
    const Q2: V3 = [CAPS[0] + 2.6, 0.7 + 0.08 * Math.sin(t * 1.3 + 1), CAPS[2] + 0.9];
    stand(out, cam, W2(astro(1), 141, "as1"), Q2, { mode: "stand", expr: "laugh", blink: B(141), facing: -1, tilt: -0.3 }, 1, {}, front, false);
    carry(out, cam, "pouchF", 120, 160, (p) => fxPouch(p, "#3a8ad8"), [CAPS[0] + 1.8, 1.4 + 0.1 * Math.sin(t * 2), CAPS[2] + 0.9], 0, 0.14, 0.19, 0, 0, { rot: t * 0.6 });
  }
  // ---- 15: today: kids run along the pavement in white strap shoes ----
  if (id === 15) {
    for (let k = 0; k < 3; k++) walker(out, cam, t, W2(kidT(k + 1), 150 + k, "rk" + k), follow(P, d, k * 1.1, (k % 2) * 0.5 - 0.25), d, 1.2, true, { expr: k % 2 ? "laugh" : "grin", blink: B(150 + k) }, 0.72, hh(k, 15), false, true);
    dog(follow(P, d, -1.0, 0.2), d, true, 0, false, 0.6);
  }
  // ---- 16: the Alps again: the dog trots home covered in burrs, George laughing behind ----
  if (id === 16) {
    dog(P, d, true, 18);
    const G = follow(P, d, 1.5, -0.3);
    walker(out, cam, t, W2(GEO, 160, "geo"), G, d, 0.85, true, { expr: "laugh", blink: B(160) }, 1, hh(160, 3));
    legBurrs(G, 8);
  }
  void lopeAt; void THREE; void smooth; void SKB; void GREY; void bodyFront; void bodySide; void fxContact; void fxShadow; void faceTo; void atDepth; void off3; void rope; void span; void dyOf;
  void fxRod; void ALPS; void LOOM; void PARK; void backOf; void T0; void near;
  return out;
};
