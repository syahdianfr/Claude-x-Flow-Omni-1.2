// Our cast as lit flat cards in the 3D world (pool / actor / fx machinery from the bridge, Midway and Nusantara
// shorts) and who walks where in every shot of "How America Walked to the Moon": a Mercury astronaut and his suit
// technicians, a president and his aides, engineers, seamstresses and plant workers, a man with the budget's slice of
// pie, pad technicians, a tourist family, programmers and rope-memory weavers, a crew walking out to the van, a father
// and son at a TV shop window, and Apollo moonwalkers (bubble helmets, backpacks, gold visor bands) loping in the low
// gravity and leaving boot prints. Walkers are drawn side-on or front-on from their heading against the camera, with
// the stride matched to the apparent ground speed so the feet stay planted.
import * as THREE from "three";
import { Pen, bodyFront, bodySide, Outfit, Expr, FrontOpts, SideOpts, fxContact, fxShadow } from "./toon";
import { fxMoonBig, fxUSFlag, fxPrint, fxVent, fxAGC, fxSpool, fxSuitHang, fxBra, fxPieSlice, fxHelmetRest, fxTVScreen, fxPanel, fxPenHand, fxDust,
  fxClipboard } from "./fx_moon";
import { FPS, SHOTS, V3, clamp01, smooth, Light, rel, CAPE5, CAPITOL, ROAD, PLANT, PAD, INSIDE, NIGHTPAD, OPS, STREET, CABIN, MOON, SITE2, LM_AT, ROOM,
  WALKS, walkAt, walkDir, walkDist, walkPhase, walkSense, lopeAt, shotSpan, wt, eagleY } from "./story";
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
    this.soft = new THREE.MeshBasicMaterial({ map: blank, transparent: true, depthWrite: false, side: THREE.DoubleSide });
    this.blob = blobMaterial(blank);
    this.mesh = new THREE.Mesh(CARD, this.mat); this.mesh.visible = false; this.mesh.layers.set(NOINK);
    parent.add(this.mesh);
  }
  use(soft: boolean, glow: number, opacity: number, fogged: boolean) {
    const m = soft ? this.soft : this.mat;
    this.mesh.material = m; m.color.setScalar(glow); m.fog = fogged;
    if (soft) this.soft.opacity = opacity;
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
  flat?: boolean; rot?: number; soft?: boolean; glow?: number; opacity?: number; nofog?: boolean; face?: number };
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
const blob = (out: Stage, x: number, y: number, z: number, sc = 1) => {
  const hl = Math.hypot(SUN.x, SUN.z) || 1, ox = -SUN.x / hl, oz = -SUN.z / hl, rot = Math.atan2(-ox, -oz);
  if (LNAME === "day" || LNAME === "moon") {
    const el = Math.asin(Math.min(0.99, Math.max(0.1, SUN.y)));
    const len = Math.min(2.4, Math.max(0.5, 1.6 / Math.tan(el))) * sc, h = len + 0.55 * sc, c = 0.3 * h, tc = hexOf(LNAME === "moon" ? [0.16, 0.16, 0.2] : [0.5, 0.5, 0.6], 1);
    out.fx.push({ key: `blob|shadow|${tc}`, cw: 128, ch: 256, draw: (p) => fxShadow(p, tc), x: x + ox * c, y: y + 0.018, z: z + oz * c, w: 0.72 * sc, h, flat: true, rot });
  }
  const cc = hexOf(CONTACT[LNAME], 1);
  out.fx.push({ key: `blob|contact|${cc}`, cw: 128, ch: 128, draw: (p) => fxContact(p, cc), x, y: y + 0.022, z, w: 0.52 * sc, h: 0.4 * sc, flat: true, rot });
};

// ---------------- outfits (our own characters, from period photographs: no likenesses) ----------------
const SKW = ["#f2c9a8", "#e8bf98", "#f0caa0", "#e2b48c", "#f6d2b2"];
const SKB = ["#8a5a3c", "#6e4630", "#9a6a48", "#5e3c28", "#7a4e34"];
const HAIR = ["#2a201a", "#5a3b2a", "#8a5a3a", "#c9a46a", "#3a2a20", "#7a6a5a"];
/** 1961: the silver Mercury pressure suit, white helmet with the visor up */
const MERCURY: Outfit = { jacket: "#c3c8cf", pants: "#c3c8cf", boots: "#e4e6ea", suit: true, hat: "helmet", cap: "#ecebe6", skin: SKW[0] };
/** Apollo: white suit, bubble helmet over the comm cap, life-support pack, gold visor band (raised) */
const APOLLO = (v: number): Outfit => ({ jacket: "#efeee9", pants: "#efeee9", boots: "#e2e0da", suit: true, hat: "helmet", cap: "#f2efe8", pack: "#e8e7e2", band: "#d9a83a", skin: v % 6 === 5 ? SKB[0] : SKW[v % 5] });
/** walking out to the van: suit and helmet, no backpack yet (the ventilator is carried) */
const CREW = (v: number): Outfit => ({ ...APOLLO(v), pack: undefined, band: undefined });
const PRESIDENT: Outfit = { jacket: "#272b38", pants: "#272b38", boots: "#151317", tie: "#2b3552", shirt: "#f4f3ee", hat: "hair", hair: "#7a4a2c", skin: "#f1c9a6" };
const SUITC = ["#3a3f4c", "#4a4a52", "#2f3a52", "#5a5048", "#34343c"];
const suitM = (v: number): Outfit => ({ jacket: SUITC[v % 5], pants: SUITC[v % 5], boots: "#171518", tie: ["#7a2a2a", "#2a4a7a", "#3a3a3a", "#6a5a2a"][v % 4], shirt: "#f4f3ee",
  hat: "hair", hair: HAIR[v % 6], glasses: v % 3 === 1, skin: SKW[(v + 2) % 5], ...(v % 4 === 3 ? { build: "stout" as const } : {}) });
const engineer = (v: number): Outfit => ({ jacket: ["#f6f5f0", "#eef2f6", "#f6f3ea"][v % 3], pants: ["#3a3c44", "#4a4a50", "#2f3440", "#5a5248"][v % 4], boots: "#171518",
  tie: ["#2a2c34", "#3a4a6a", "#6a2a2a"][v % 3], hat: "hair", hair: HAIR[(v + 1) % 6], glasses: v % 2 === 0, skin: v % 5 === 4 ? SKB[1] : SKW[v % 5] });
const woman = (v: number): Outfit => ({ jacket: ["#e9a0a8", "#9ac0d8", "#f2d68a", "#b8d0a0", "#d8b8e0"][v % 5], pants: "#3a2a22", boots: "#3a2a22",
  dress: ["#3a5a8a", "#8a3a4a", "#4a6a4a", "#6a4a7a", "#c87a3a"][v % 5], hat: "sanggul", hair: HAIR[(v + 2) % 6], band: ["#c8486a", "#3a6aa8", "#e8c45a"][v % 3],
  glasses: v % 3 === 2, skin: v % 4 === 3 ? SKB[2] : SKW[(v + 1) % 5] });
const WCOL = ["#4a6a8a", "#5a6a4a", "#6a5a4a", "#3a4a6a"];
const worker = (v: number): Outfit => ({ jacket: WCOL[v % 4], pants: WCOL[v % 4], boots: "#2a2420", belt: "#2a2420", hat: "cap", cap: ["#f2f0e8", "#e8c45a", "#c8352c"][v % 3],
  skin: v % 3 === 2 ? SKB[v % 5] : SKW[(v + 3) % 5] });
const tech = (v: number): Outfit => ({ jacket: "#f3f2ee", pants: "#f3f2ee", boots: "#2a2a2e", hat: "cap", cap: "#f6f5f0", glasses: v % 2 === 1, skin: v % 4 === 3 ? SKB[3] : SKW[(v + 1) % 5] });
const DAD: Outfit = { jacket: "#e07a3a", pants: "#c9b48a", boots: "#5a4030", hat: "widebrim", cap: "#e8dcb8", band: "#3a2a20", glasses: true, skin: SKW[3], build: "stout" };
const MOM: Outfit = { jacket: "#f4f0e6", pants: "#3a2a22", boots: "#f4f0e6", dress: "#3aa0a8", hat: "sanggul", hair: "#c9a46a", band: "#f4f0e6", skin: SKW[4] };
const KID: Outfit = { jacket: "#f2c33a", pants: "#3b5b9a", boots: "#c8352c", hat: "cap", cap: "#c8352c", skin: SKW[1], build: "kid" };
const DAD69: Outfit = { jacket: "#8a6a4a", pants: "#4a4a52", boots: "#2a2220", tie: "#3a3a3a", shirt: "#f0eee6", hat: "hair", hair: "#2a201a", skin: SKB[0] };
const KID69: Outfit = { jacket: "#7ab0e0", pants: "#7ab0e0", boots: "#f4f0e6", hat: "hair", hair: "#1d1512", skin: SKB[2], build: "kid" };

// ---------------- helpers ----------------
const front = { side: false, mirror: false };
/** a character card with a contact blob */
const stand = (out: Stage, cam: CamInfo, who: Who, p: V3, fo: FrontOpts, sc = 1, so: SideOpts = {}, view = front, shadow = true) => {
  out.places.push(person(cam, who, p[0], p[1], p[2], view, fo, so, sc));
  if (shadow) blob(out, p[0], p[1], p[2], sc);
};
const W2 = (o: Outfit, i: number, key: string): Who => ({ i, o, okey: key });
const toCam = (cam: CamInfo, p: V3): [number, number] => { const dx = cam.pos.x - p[0], dz = cam.pos.z - p[2], L = Math.hypot(dx, dz) || 1; return [dx / L, dz / L]; };
/** a walker heading along dir at v m/s: side view (planted stride) or front view; lope = the lunar hop on every step */
const walker = (out: Stage, cam: CamInfo, t: number, who: Who, p: V3, dir: [number, number], v: number, moving: boolean, fo: FrontOpts = {}, sc = 1, phOff?: number, hold = false, lope = false) => {
  const view = viewOf(cam, p[0], p[2], dir[0], dir[1]);
  const [cx, cz] = toCam(cam, p), c = cx * dir[0] + cz * dir[1], fsh = Math.sqrt(Math.max(0, 1 - c * c));
  const off = phOff ?? hh(who.i, 3), ph = q(walkPhase(t, off), 30), hop = lope && moving ? lopeAt(t, off) : 0, P: V3 = [p[0], p[1] + hop, p[2]];
  if (view.side) stand(out, cam, who, P, fo, sc, { mode: moving ? "march" : "stand", phase: ph, stride: Math.max(0.2, (v * fsh) / 1.6 / sc), expr: fo.expr, blink: fo.blink, prop: hold ? "tuck" : undefined }, view, false);
  else {
    const lat = dir[0] * cam.right.x + dir[1] * cam.right.z;
    stand(out, cam, who, P, { mode: moving ? "march" : "stand", lift: lope ? 30 : 38, phase: ph, facing: lat > 0.4 ? 1 : lat < -0.4 ? -1 : 0, ...fo, ...(hold ? { prop: "hands" as const } : {}) }, sc, {}, view, false);
  }
  blob(out, p[0], p[1], p[2], sc * (1 - 1.5 * hop));
  return view;
};
/** a follower's spot: back metres behind the lead, side metres to the lead's left (+) */
const follow = (P: V3, d: [number, number], back: number, side: number, y = P[1]): V3 => [P[0] - d[0] * back + d[1] * side, y, P[2] - d[1] * back - d[0] * side];
/** an fx card riding with someone: near = toward the camera, lat = screen-right, up = height */
const carry = (out: Stage, cam: CamInfo, key: string, cw: number, ch: number, draw: (p: Pen) => void, p: V3, up: number, w: number, h: number, near = 0.18, lat = 0, extra: Partial<FxPlace> = {}) => {
  const [cx, cz] = toCam(cam, p);
  out.fx.push({ key, cw, ch, draw, x: p[0] + cx * near + cam.right.x * lat, y: p[1] + up, z: p[2] + cz * near + cam.right.z * lat, w, h, ...extra });
};
const screenFwd = (cam: CamInfo, d: [number, number]) => Math.sign(d[0] * cam.right.x + d[1] * cam.right.z) || 1;
/** something carried in the tucking hand of a walker drawn with hold = true (mirrored to lead with the walker) */
const held = (out: Stage, cam: CamInfo, view: { side: boolean }, key: string, cw: number, ch: number, draw: (p: Pen) => void, P: V3, d: [number, number], w: number, h: number) => {
  const sf = screenFwd(cam, d), ww = view.side && sf < 0 ? -w : w;
  if (view.side) carry(out, cam, key, cw, ch, draw, P, 1.0, ww, h, 0.22, 0.22 * sf); else carry(out, cam, key, cw, ch, draw, P, 0.95, w, h, 0.24, 0);
};
/** boot prints: flat cards (toe forward) */
const printAt = (out: Stage, x: number, z: number, dx: number, dz: number) =>
  out.fx.push({ key: "print", cw: 128, ch: 256, draw: fxPrint, x, y: 0.045, z, w: 0.24, h: 0.48, flat: true, rot: Math.atan2(-dx, -dz) });
/** the trail of a walker's boot prints, from where the shot began up to just behind its heels (2 per second) */
const trail = (out: Stage, id: number, t: number, max = 60) => {
  const w = WALKS[id], [dx, dz] = walkDir(id), D = walkDist(id, t), step = w.v * 0.5, n = Math.floor((D - 0.35) / step);
  for (let k = Math.max(0, n - max); k <= n; k++) { const s = k * step, sd = k % 2 ? 0.12 : -0.12; printAt(out, w.p0[0] + dx * s + dz * sd, w.p0[2] + dz * s - dx * sd, dx, dz); }
};
/** a flag card on a pole top (hoist at the pole; the cloth stands out on its crossbar, no wind needed) */
const flag = (out: Stage, cam: CamInfo, x: number, z: number, top: number, w: number) => {
  out.fx.push({ key: "usflag", cw: 420, ch: 270, draw: fxUSFlag, x: x + cam.right.x * w * 0.5, y: top - w * 0.32, z: z + cam.right.z * w * 0.5, w, h: w * 0.64 });
};

export const stage = (id: number, t: number, cam: CamInfo): Stage => {
  const out: Stage = { places: [], fx: [] };
  const s = SHOTS[id - 1];
  LNAME = s.light; SUN = cam.sun.clone().normalize();
  const T0 = shotSpan(id)[0] / FPS, T1 = shotSpan(id)[1] / FPS;
  const B = (i: number) => lidAt(t, i);
  const facing = (k: number) => (k % 2 ? 1 : -1) as 1 | -1;
  // ---- 1: 1961: the one astronaut walks out to the little Redstone, a suit technician beside him ----
  if (id === 1) {
    const P = walkAt(1, t), d = walkDir(1);
    const v1 = walker(out, cam, t, W2(MERCURY, 10, "shep"), P, d, 1.15, true, { expr: "smile_closed", blink: B(10) }, 1, undefined, true);
    held(out, cam, v1, "vent", 200, 160, fxVent, P, d, 0.36, 0.29);
    walker(out, cam, t, W2(tech(0), 11, "t0"), follow(P, d, 0.9, -1.0), d, 1.15, true, { expr: "smile", blink: B(11) });
    walker(out, cam, t, W2(tech(1), 12, "t1"), follow(P, d, -1.5, -0.7), d, 1.15, true, { expr: "neutral", blink: B(12) });
    for (let k = 0; k < 3; k++) stand(out, cam, W2(tech(k + 2), 13 + k, "ts" + k), rel(CAPE5, 7 + k * 2.4, 0, 22 + (k % 2) * 1.5), { mode: "stand", expr: "smile", blink: B(13 + k), facing: facing(k) });
  }
  // ---- 2: the president walks toward us and promises the Moon (a pale daytime Moon over the Capitol) ----
  if (id === 2) {
    const P = walkAt(2, t), d = walkDir(2), tm = wt(1, "moon");
    walker(out, cam, t, W2(PRESIDENT, 20, "jfk"), P, d, 1.05, true, { expr: t > tm - 0.3 ? "grin" : "smile_closed", blink: B(20), ...(t > tm - 0.25 ? { prop: "point" as const } : {}) });
    for (let i = 0; i < 4; i++) walker(out, cam, t, W2(suitM(i), 21 + i, "aide" + i), follow(P, d, 1.4 + (i >> 1) * 1.3, i % 2 ? 0.95 : -0.95), d, 1.05, true, { expr: i % 2 ? "nervous" : "neutral", blink: B(21 + i) });
    out.fx.push({ key: "moonpale", cw: 512, ch: 512, draw: (p) => fxMoonBig(p, true), x: CAPITOL[0] - 38, y: 120, z: CAPITOL[2] + 420, w: 26, h: 26, soft: true, opacity: 0.8, nofog: true });
  }
  // ---- 3: how do you walk to the Moon? An astronaut on a country road, a huge Moon rising ahead ----
  if (id === 3) {
    const P = walkAt(3, t), d = walkDir(3);
    walker(out, cam, t, W2(APOLLO(1), 30, "road"), P, d, 1.1, true, { expr: "smile_closed", blink: B(30) });
    out.fx.push({ key: "moonbig", cw: 512, ch: 512, draw: (p) => fxMoonBig(p, false), x: ROAD[0] + 260, y: 250, z: ROAD[2] + 2600, w: 820, h: 820, glow: 1.1, nofog: true });
  }
  // ---- 4: hire everyone: the shift walks out of the plant toward us ----
  if (id === 4) {
    const P = walkAt(4, t), d = walkDir(4);
    const mk = (i: number) => (i % 3 === 0 ? engineer(i) : i % 3 === 1 ? woman(i) : worker(i));
    for (let i = 0; i < 14; i++) {
      const back = i === 0 ? 0 : 0.9 + Math.floor((i - 1) / 4) * 1.5 + (i % 2) * 0.35, side = i === 0 ? 0 : (((i - 1) % 4) - 1.5) * 1.15 + (i % 3 - 1) * 0.15;
      walker(out, cam, t, W2(mk(i), 40 + i, "sh" + i), follow(P, d, back, side), d, 1.2, true, { expr: (["smile", "grin", "smile_closed", "neutral"] as Expr[])[i % 4], blink: B(40 + i) });
    }
  }
  // ---- 5: from engineers to seamstresses: side by side past the first stage on its dolly ----
  if (id === 5) {
    const P = walkAt(5, t), d = walkDir(5), Q = follow(P, d, -0.8, -0.5);
    const v5 = walker(out, cam, t, W2(engineer(2), 60, "eng"), P, d, 1.2, true, { expr: "grin", blink: B(60) }, 1, undefined, true);
    held(out, cam, v5, "clip", 160, 210, (p) => fxClipboard(p, engineer(2).skin!), P, d, 0.22, 0.29);
    const v5b = walker(out, cam, t, W2(woman(3), 61, "sew"), Q, d, 1.2, true, { expr: "smile", blink: B(61) }, 1, undefined, true);
    held(out, cam, v5b, "spool", 160, 200, (p) => fxSpool(p, SKB[2]), Q, d, 0.2, 0.25);
    for (let k = 0; k < 4; k++) stand(out, cam, W2(k % 2 ? worker(k + 4) : engineer(k + 5), 62 + k, "dl" + k), rel(PLANT, -9 + k * 3.6, 0, 7.5 + (k % 2) * 0.8), { mode: "stand", expr: "smile", blink: B(62 + k), facing: facing(k) });
  }
  // ---- 6: four percent of the budget: a NASA man walks off with his slice of the pie ----
  if (id === 6) {
    const P = walkAt(6, t), d = walkDir(6);
    const v6 = walker(out, cam, t, W2(suitM(2), 70, "nasa"), P, d, 1.1, true, { expr: "grin", blink: B(70) }, 1, undefined, true);
    held(out, cam, v6, "slice", 220, 160, (p) => fxPieSlice(p, suitM(2).skin!), P, d, 0.36, 0.26);
    stand(out, cam, W2(suitM(3), 71, "cong0"), rel(CAPITOL, 0.4, 0, -3.0), { mode: "stand", expr: "shock", blink: B(71), facing: -1 });
    stand(out, cam, W2(suitM(4), 72, "cong1"), rel(CAPITOL, 2.3, 0, -3.1), { mode: "stand", expr: "stern", blink: B(72), facing: -1, prop: "crossed" });
  }
  // ---- 7: the biggest rocket ever: a technician at the foot of the launcher ----
  if (id === 7) {
    const P = walkAt(7, t), d = walkDir(7);
    const v7 = walker(out, cam, t, W2(tech(4), 80, "pt"), P, d, 1.1, true, { expr: "smile_closed", blink: B(80) }, 1, undefined, true);
    held(out, cam, v7, "clip", 160, 210, (p) => fxClipboard(p, tech(4).skin!), P, d, 0.22, 0.29);
    for (let k = 0; k < 3; k++) stand(out, cam, W2(tech(k + 5), 81 + k, "pts" + k), rel(PAD, 5 + k * 3.5, 0, -8 + (k % 2) * 2), { mode: "stand", expr: "smile", blink: B(81 + k), facing: facing(k + 1) });
  }
  // ---- 8: taller than the Statue of Liberty: a tourist family on the viewing road ----
  if (id === 8) {
    const P = walkAt(8, t), d = walkDir(8);
    walker(out, cam, t, W2(DAD, 90, "dad"), P, d, 1.05, true, { expr: "grin", blink: B(90) });
    walker(out, cam, t, W2(MOM, 91, "mom"), follow(P, d, 0.6, -0.75), d, 1.05, true, { expr: "smile", blink: B(91) });
    walker(out, cam, t, W2(KID, 92, "kid"), follow(P, d, -0.9, 0.45), d, 1.05, true, { expr: "laugh", blink: B(92) });
    for (let k = 0; k < 2; k++) stand(out, cam, W2(k ? woman(6) : engineer(7), 93 + k, "tour" + k), rel(PAD, -48 + k * 70, 0, -137.6), { mode: "stand", expr: "smile", blink: B(93 + k), facing: facing(k) });
  }
  // ---- 9: a computer with four kilobytes, carried past the mainframes ----
  if (id === 9) {
    const P = walkAt(9, t), d = walkDir(9);
    const v9 = walker(out, cam, t, W2(engineer(3), 100, "agc"), P, d, 1.0, true, { expr: "smile_closed", blink: B(100) }, 1, undefined, true);
    held(out, cam, v9, "agc", 300, 220, (p) => fxAGC(p, engineer(3).skin!), P, d, 0.5, 0.37);
    stand(out, cam, W2(woman(4), 101, "op0"), rel(INSIDE, ROOM.comp + 6, 0, 2.45), { mode: "stand", expr: "smile", blink: B(101), prop: "hands", facing: -1 });
    stand(out, cam, W2(engineer(6), 102, "op1"), rel(INSIDE, ROOM.comp - 6.5, 0, 2.5), { mode: "stand", expr: "neutral", blink: B(102), facing: 1 });
  }
  // ---- 10: programs woven by hand, wire by wire: the rope-memory looms ----
  if (id === 10) {
    const P = walkAt(10, t), d = walkDir(10);
    const v10 = walker(out, cam, t, W2(woman(0), 110, "sup"), P, d, 0.95, true, { expr: "smile_closed", blink: B(110) }, 1, undefined, true);
    held(out, cam, v10, "spool", 160, 200, (p) => fxSpool(p, woman(0).skin!), P, d, 0.2, 0.25);
    for (let k = 0; k < 6; k++) stand(out, cam, W2(woman(k + 1), 111 + k, "wv" + k), rel(INSIDE, ROOM.rope - 8 + k * 3.2, 0, 2.65), { mode: "stand", expr: k % 2 ? "smile_closed" : "neutral", blink: B(111 + k), prop: "hands" });
  }
  // ---- 11: the suits, sewn by the company that made Playtex bras ----
  if (id === 11) {
    const P = walkAt(11, t), d = walkDir(11), sf = screenFwd(cam, d);
    const v11 = walker(out, cam, t, W2(woman(2), 120, "suit"), P, d, 1.0, true, { expr: "smile", blink: B(120) }, 1, undefined, true);
    if (v11.side) carry(out, cam, "suithang", 220, 440, fxSuitHang, P, 1.05, 0.62, 1.24, 0.3, 0.38 * sf); else carry(out, cam, "suithang", 220, 440, fxSuitHang, P, 1.05, 0.62, 1.24, 0.3, 0);
    const R = rel(INSIDE, ROOM.sew + 1.6, 0, 1.1);
    for (let k = 0; k < 5; k++) {
      const x = R[0] - 1.35 + k * 0.68;
      if (k === 2) out.fx.push({ key: "suithang", cw: 220, ch: 440, draw: fxSuitHang, x, y: 1.3, z: R[2], w: 0.6, h: 1.2 });
      else out.fx.push({ key: "bra" + (k % 2), cw: 200, ch: 170, draw: (p) => fxBra(p, k % 2 ? "#f2b8c6" : "#f4efe6"), x, y: 1.66, z: R[2], w: 0.44, h: 0.37 });
    }
    for (let k = 0; k < 5; k++) stand(out, cam, W2(woman(k + 5), 121 + k, "sm" + k), rel(INSIDE, ROOM.sew - 8 + k * 3.2 + (k > 2 ? 3.2 : 0), 0, 3.0), { mode: "stand", expr: "smile_closed", blink: B(121 + k), prop: "hands" });
  }
  // ---- 12: 1967: three empty helmets on a bench at the pad; a technician walks slowly past ----
  if (id === 12) {
    const P = walkAt(12, t), d = walkDir(12);
    if (walkSense(12, t) !== 0) walker(out, cam, t, W2(tech(6), 130, "night"), P, d, 0.7, true, { expr: "pained", blink: B(130) });
    else stand(out, cam, W2(tech(6), 130, "night"), P, { mode: "stand", expr: "pained", blink: B(130), facing: 1, headTilt: 0.12 });
    for (let k = 0; k < 3; k++) out.fx.push({ key: "helmrest", cw: 200, ch: 180, draw: fxHelmetRest, x: NIGHTPAD[0] - 0.95 + k * 0.62, y: 0.71, z: NIGHTPAD[2] + 2.15, w: 0.5, h: 0.45 });
  }
  // ---- 13: and kept walking: the crew walks out to the van ----
  if (id === 13) {
    const P = walkAt(13, t), d = walkDir(13);
    for (let i = 0; i < 3; i++) {
      const Q = follow(P, d, i * 1.45, i === 1 ? 0.35 : -0.2), vi = walker(out, cam, t, W2(CREW(i + 1), 140 + i, "crew" + i), Q, d, 1.15, true, { expr: i === 0 ? "grin" : "smile_closed", blink: B(140 + i) }, 1, undefined, true);
      held(out, cam, vi, "vent", 200, 160, fxVent, Q, d, 0.36, 0.29);
    }
    for (let k = 0; k < 8; k++) stand(out, cam, W2(k % 3 === 0 ? woman(k) : k % 3 === 1 ? engineer(k) : tech(k), 144 + k, "fan" + k), rel(OPS, (k % 2 ? 4.5 : -4.5) + (k % 4 > 1 ? 0.7 : 0), 0, -1 + (k >> 1) * 2.4),
      { mode: "stand", expr: k % 2 ? "grin" : "laugh", blink: B(144 + k), facing: (k % 2 ? -1 : 1) as 1 | -1, prop: k % 3 === 0 ? "point" : null });
  }
  // ---- 14: the Eagle lands, with less than a minute of fuel: dust blows out as it settles ----
  if (id === 14) {
    const y = eagleY(t), k = clamp01(1 - (y - 0.3) / 5) * (y > 0.01 ? 1 : clamp01(1 - (t - (T1 - 0.9 - 0.33)) / 0.9));
    if (k > 0.02) out.fx.push({ key: `dust${q(k, 10)}`, cw: 512, ch: 256, draw: (p) => fxDust(p, q(k, 10)), x: LM_AT[0], y: 1.2, z: LM_AT[2] - 0.5, w: 15, h: 7.5, soft: true, opacity: 1 });
  }
  // ---- 15: six hundred million watched: a father and son stop at a TV shop window ----
  if (id === 15) {
    const P = walkAt(15, t), d = walkDir(15), mv = walkSense(15, t) !== 0, K = follow(P, d, -0.7, 0.55);
    if (mv) { walker(out, cam, t, W2(DAD69, 150, "d69"), P, d, 1.0, true, { expr: "smile_closed", blink: B(150) }); walker(out, cam, t, W2(KID69, 151, "k69"), K, d, 1.0, true, { expr: "smile", blink: B(151) }); }
    else { stand(out, cam, W2(DAD69, 150, "d69"), P, { mode: "stand", expr: "shock", blink: B(150), facing: 1 }); stand(out, cam, W2(KID69, 151, "k69"), K, { mode: "stand", expr: "laugh", blink: B(151), facing: -1, prop: "point" }); }
    const fl = Math.round(t * 12) % 3;
    for (let k = 0; k < 4; k++) { const big = k % 2 === 1, w = big ? 0.67 : 0.48; // tv1 (front 0.21 m) / tv2 (front 0.12 m) at 1.6x on the shelf at z+3.15
      out.fx.push({ key: `tv${fl}`, cw: 320, ch: 240, draw: (p) => fxTVScreen(p, fl), x: STREET[0] - 2.7 + k * 1.8, y: 1.29 + (big ? 0.4 : 0.35), z: STREET[2] + 3.15 - (big ? 0.36 : 0.215), w, h: w * 0.75, face: Math.PI, glow: 1.25, nofog: true }); }
    stand(out, cam, W2(suitM(1), 152, "old"), rel(STREET, 3.4, 0, 1.6), { mode: "stand", expr: "shock", blink: B(152), facing: -1 });
  }
  // ---- 16: Armstrong steps down: last rung, footpad, surface ----
  if (id === 16) {
    const P = walkAt(16, t), d = walkDir(16), mv = walkSense(16, t) !== 0, dz = LM_AT[2] - P[2];
    walker(out, cam, t, W2(APOLLO(0), 160, "neil"), P, d, 0.55, mv, { expr: dz > 4.6 ? "grin" : "smile_closed", blink: B(160) });
    if (dz > 4.8) printAt(out, LM_AT[0] - 0.12, LM_AT[2] - 4.85, 0, -1);
  }
  // ---- 17: Aldrin lopes back toward the Eagle past the flag, leaving prints ----
  if (id === 17) {
    const P = walkAt(17, t), d = walkDir(17);
    trail(out, 17, t);
    walker(out, cam, t, W2(APOLLO(2), 170, "buzz"), P, d, 1.0, true, { expr: "grin", blink: B(170) }, 1, undefined, false, true);
    const F = rel(LM_AT, -11.6, 0, -6.4);
    out.fx.push({ key: "pole", cw: 16, ch: 400, draw: (p) => { p.g.fillStyle = "#d9dce0"; p.g.fillRect(4, 0, 8, 400); }, x: F[0], y: 1.2, z: F[2], w: 0.04, h: 2.4 });
    flag(out, cam, F[0], F[2], 2.38, 1.05);
  }
  // ---- 18: the broken switch and the felt-tip pen (insert) ----
  if (id === 18) {
    const C = CABIN, tp = wt(12, "pushed"), hole: V3 = [C[0] - 0.04, 1.477, C[2] + 1.06];
    out.fx.push({ key: "panel", cw: 1024, ch: 640, draw: fxPanel, x: C[0], y: 1.5, z: C[2] + 1.14, w: 2.6, h: 1.625, face: Math.PI });
    const u = smooth((t - T0) / Math.max(0.4, tp - T0)), push = t > tp ? 0.035 * smooth((t - tp) / 0.25) : 0, lat = -0.43 - 1.2 * (1 - u) + push;
    out.fx.push({ key: "penhand", cw: 420, ch: 260, draw: fxPenHand, x: hole[0] + cam.right.x * lat, y: hole[1] - 0.02 - 0.25 * (1 - u), z: hole[2] + cam.right.z * lat, w: 0.9, h: 0.557 });
  }
  // ---- 19: twelve men walked on the Moon: a column of twelve lopes toward us ----
  if (id === 19) {
    const P = walkAt(19, t), d = walkDir(19);
    for (let i = 0; i < 12; i++) walker(out, cam, t, W2(APOLLO(i), 190 + i, "mw" + i), follow(P, d, i * 1.7, -0.45 * i + (i % 2 ? 0.25 : 0)), d, 1.0, true, { expr: i < 2 ? "grin" : "smile_closed", blink: B(190 + i) }, 1, hh(i, 5), false, true);
  }
  // ---- 20: nobody has been back: an empty site, its flag, rover and prints ----
  if (id === 20) {
    flag(out, cam, SITE2[0] - 0.9, SITE2[2] - 9.5, 2.4, 1.05);
    for (let k = 0; k < 70; k++) { const a = hh(k, 61) * Math.PI * 2, r = 2 + 9 * hh(k, 62), ax = Math.cos(a + 1.7), az = Math.sin(a + 1.7); printAt(out, SITE2[0] + 0.5 + Math.cos(a) * r * 0.7 + (k % 2) * 0.24 * az, SITE2[2] - 6.5 + Math.sin(a) * r * 0.5 - (k % 2) * 0.24 * ax, ax, az); }
  }
  // ---- 21: no wind: the last walker leaves a trail of prints that could last millions of years ----
  if (id === 21) {
    const P = walkAt(21, t), d = walkDir(21);
    trail(out, 21, t, 80);
    walker(out, cam, t, W2(APOLLO(4), 210, "last"), P, d, 0.95, true, { expr: "smile_closed", blink: B(210) }, 1, undefined, false, true);
  }
  void MOON; void OPS; void PAD; void PLANT; void INSIDE; void CAPE5;
  return out;
};
