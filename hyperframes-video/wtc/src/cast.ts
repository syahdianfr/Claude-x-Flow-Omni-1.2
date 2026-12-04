// Our cast as lit flat cards in the 3D world (pool / actor / fx machinery from the bridge, Midway and Nusantara
// shorts) and who walks where in every shot of "The Day New York Walked Home": office workers below the new towers in
// 1973, passers-by looking up at the wire-walker, a commuter on the morning of 11 September 2001, walkers who stop at
// each impact, a crowd at a store window of televisions, office workers walking down a stairwell while firefighters
// climb it, people walking out of the dust, a firefighter by a rack of empty helmets, the crowd on the bridge, the
// boatlift, passengers at Gander and the townspeople who took them home, two workers with the pear tree, and visitors
// at the Memorial. Generic people: no likenesses. The impacts, smoke and dust are effect cards placed from the story's
// timings (fire and smoke only: no people in windows, no falling or injured people, no debris of the planes).
import * as THREE from "three";
import { Pen, bodyFront, bodySide, Outfit, Expr, FrontOpts, SideOpts, fxContact, fxShadow, mix } from "./toon";
import { fxBriefcase, fxNewspaper } from "./fx_ny";
import { fxPuff, fxFire, fxWireWalker, fxCoffee, fxBlanket, fxTray, fxFlowers, fxCandle } from "./fx_wtc";
import { FPS, SHOTS, V3, clamp01, Light, rel, smooth, easeOut, PLAZA, STREET, HARBOR, TVSHOP, STAIR, FIREH, BRIDGE, PIER, AIRF, GANDER, YARD, MEM, WTC_AT, NT_OFF, ST_OFF, POOL_AT,
  WALKS, walkAt, walkDir, walkPhase, walkSense, lopeAt, shotSpan, wt, stairY, STAIR_N, STAIR_H, STAIR_D, flight1, flight2, T_IMPACT1, T_IMPACT2 } from "./story";
import { NORTH_H, SOUTH_H, TW, MEM_W } from "./props_wtc";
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

// ---------------- outfits (generic New Yorkers of 1973 and 2001, firefighters, Gander townspeople: no likenesses) ----------------
const SKW = ["#f2c9a8", "#e8bf98", "#f0caa0", "#e2b48c", "#f6d2b2"];
const SKB = ["#8a5a3c", "#6e4630", "#9a6a48", "#5e3c28", "#7a4e34"];
const SKA = ["#e8c49a", "#dcb48a"];
const HAIR = ["#2a201a", "#5a3b2a", "#8a5a3a", "#c9a46a", "#3a2a20", "#7a6a5a", "#1a1614"];
const skinOf = (v: number) => (v % 5 === 2 ? SKB[v % 5] : v % 7 === 4 ? SKA[v % 2] : SKW[v % 5]);
const TIES = ["#7a2a2a", "#2a4a7a", "#3a3a3a", "#6a5a2a", "#4a2a5a"];
/** 1973: wide lapels, browns and mustards, longer hair */
const S73 = ["#6a4a2e", "#8a7a3a", "#3a5a5a", "#5a3a2a", "#7a6a5a"];
const suit73 = (v: number): Outfit => ({ jacket: S73[v % 5], pants: S73[v % 5], boots: "#2a1e18", tie: ["#c8762a", "#8a2a2a", "#2a5a4a"][v % 3], shirt: ["#f2e6c8", "#e6eef4", "#f4f1e8"][v % 3],
  lapel: mix(S73[v % 5], "#000000", 0.25), hat: "hair", hair: HAIR[v % 7], skin: skinOf(v), ...(v % 4 === 1 ? { moustache: HAIR[v % 7] } : {}), ...(v % 5 === 3 ? { glasses: true } : {}) });
const woman73 = (v: number): Outfit => ({ jacket: ["#c8762a", "#2a7a6a", "#a83a3a"][v % 3], pants: "#3a2a22", boots: "#3a2a22", dress: ["#d8a040", "#3a8a7a", "#c84a3a"][v % 3],
  hat: "hair", hair: HAIR[(v + 3) % 7], skin: skinOf(v + 1) });
/** 2001: office suits (no hats), shirts and ties, office dresses, casual jackets */
const S01 = ["#2a3040", "#3a3c44", "#1e2028", "#4a4e58", "#2e3a52", "#5a5650"];
const suit01 = (v: number, jacket = true): Outfit => ({ jacket: jacket ? S01[v % 6] : ["#f4f6f8", "#cfdcec", "#f2f0ea"][v % 3], pants: S01[v % 6], boots: "#171518", tie: TIES[v % 5],
  shirt: ["#f4f6f8", "#cfdcec", "#f2f0ea"][v % 3], hat: "hair", hair: HAIR[v % 7], skin: skinOf(v), ...(v % 5 === 3 ? { glasses: true } : {}), ...(v % 6 === 4 ? { build: "stout" as const } : {}) });
const woman01 = (v: number): Outfit => ({ jacket: ["#2a3040", "#8a2a3a", "#4a5a6a", "#e8e2d6"][v % 4], pants: "#2a2a30", boots: "#1e1a1c", dress: ["#2a3040", "#4a3a3a", "#3a4a5a", "#6a6a70"][v % 4],
  hat: v % 2 ? "sanggul" : "hair", hair: HAIR[(v + 2) % 7], band: "#c8a46a", skin: skinOf(v + 3) });
const casual01 = (v: number): Outfit => ({ jacket: ["#3a5a7a", "#7a3a2a", "#4a6a3a", "#c8b48a", "#2a2a30"][v % 5], pants: ["#3a4a6a", "#4a4a50", "#5a5040"][v % 3], boots: "#2a2420",
  hat: v % 3 === 0 ? "cap" : "hair", cap: ["#1e2a4a", "#6a1e1e", "#2a2a30"][v % 3], hair: HAIR[(v + 1) % 7], skin: skinOf(v + 2) });
/** firefighters: a dark turnout coat with reflective bands, a black helmet with a blank shield, an air bottle on the back */
const FF = (v: number, pack = true): Outfit => ({ jacket: "#3a3226", pants: "#3a3226", boots: "#141214", stripes: "#d8e04a", hat: "firehelmet", cap: v % 4 === 3 ? "#e8e4d8" : "#1e1d22",
  skin: skinOf(v + 1), ...(pack ? { pack: "#a8aeb6" } : {}), ...(v % 3 === 1 ? { moustache: HAIR[v % 7] } : {}) });
/** covered in grey dust: every colour pushed toward the dust */
const DUST = "#c6c0b4";
const dusty = (o: Outfit, k = 0.62): Outfit => {
  const out: Outfit = { ...o };
  for (const key of ["jacket", "pants", "boots", "tie", "shirt", "hair", "cap", "dress", "lapel", "band"] as const) { const v = o[key]; if (typeof v === "string") (out as Record<string, unknown>)[key] = mix(v, DUST, k); }
  if (o.skin) out.skin = mix(o.skin, DUST, 0.4);
  return out;
};
/** recovery workers: orange high-visibility jacket with silver bands, a white hard hat */
const WORKER = (v: number): Outfit => ({ jacket: "#e07a2a", pants: "#3a4252", boots: "#2a2420", stripes: "#e8e8e0", hat: "hardhat", cap: "#f2ead8", skin: skinOf(v + 4) });
/** Gander: knitted sweaters, a cap, plain coats */
const townie = (v: number): Outfit => ({ jacket: ["#7a2a2a", "#2a4a6a", "#5a6a3a", "#8a6a3a", "#e8e2d2"][v % 5], pants: ["#3a3a42", "#4a4038", "#2e3440"][v % 3], boots: "#2a2420",
  hat: v % 3 === 0 ? "cap" : v % 3 === 1 ? "sanggul" : "hair", cap: "#2a3a5a", hair: HAIR[(v + 4) % 7], skin: SKW[(v + 1) % 5], ...(v % 3 === 1 ? { dress: ["#5a3a4a", "#3a4a5a"][v % 2] } : {}), ...(v % 4 === 2 ? { build: "stout" as const } : {}) });
/** ground height above the set's base level under (x, z): pavements are 0.2 m, asphalt 0.04 m */
const dyOf = (id: number) => {
  const set = SHOTS[id - 1].set;
  if (set === "plaza") return (x: number, z: number) => (x < WTC_AT.plaza[0] - 150 && Math.abs(z - WTC_AT.plaza[2]) < 30 ? 0.2 : Math.abs(Math.abs(x - PLAZA[0]) - 12) <= 3 ? 0.2 : 0.04);
  if (set === "street") return (x: number, _z: number) => (Math.abs(Math.abs(x - STREET[0]) - 14) <= 3 ? 0.2 : 0.04);
  if (set === "tvshop") return (_x: number, z: number) => (z - TVSHOP[2] >= -4.5 && z - TVSHOP[2] <= 0.5 ? 0.2 : 0.04);
  if (set === "gander") return (_x: number, z: number) => (Math.abs(z - GANDER[2] - 0.6) <= 1.5 ? 0.2 : 0.04);
  if (set === "yard") return (_x: number, _z: number) => 0.04;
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
/** standing height on the stairs: on the tread underfoot, dropping onto the next tread early in its depth (never sunk into a step) */
const stepY = (z: number) => {
  const s = Math.max(0, Math.min(STAIR_N, (z - STAIR[2]) / STAIR_D)), i = Math.floor(s), f = s - i;
  return STAIR[1] - STAIR_H * Math.max(0, i - 1 + smooth(f / 0.35));
};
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

// ---------------- smoke, dust and fire (soft billboard cards, placed from the story's timings) ----------------
type PlumeOpts = { n: number; dt: number; t0: number; wind: [number, number]; speed: number; rise: number; s0: number; grow: number; smax: number; lit: string; shade: string; op: number; jitter: number };
/** a plume: puffs emitted every dt from t0 at src, drifting with the wind, rising and growing; the last n are drawn */
const plume = (out: Stage, t: number, src: V3, o: PlumeOpts, seed: number) => {
  const j1 = Math.floor((t - o.t0) / o.dt), life = o.n * o.dt;
  for (let j = j1; j > j1 - o.n && j >= 0; j--) {
    const a = t - (o.t0 + j * o.dt), u = a / life;
    if (u >= 1 || a < 0) continue;
    const r1 = hh(j, seed) - 0.5, r2 = hh(j, seed + 1) - 0.5, r3 = hh(j, seed + 2) - 0.5, s = Math.min(o.smax, o.s0 + o.grow * a), v = ((j % 5) + 5) % 5;
    const x = src[0] + o.wind[0] * o.speed * a + r1 * o.jitter * (1 + 0.4 * a), y = src[1] + o.rise * a + r2 * o.jitter * 0.6, z = src[2] + o.wind[1] * o.speed * a + r3 * o.jitter * (1 + 0.4 * a);
    const op = o.op * smooth(Math.min(1, a / 0.35)) * (1 - smooth((u - 0.7) / 0.3));
    out.fx.push({ key: `puff|${o.lit}|${o.shade}|${v}`, cw: 256, ch: 256, draw: (p) => fxPuff(p, o.lit, o.shade, v), x, y, z, w: s, h: s, soft: true, depth: true, opacity: op, glow: 1, rot: r1 * 1.4 });
  }
};
/** the fireball of an impact at hit, bursting out along nrm: flame lobes swelling for ~1 s, then turning to dark smoke */
const fireball = (out: Stage, t: number, tI: number, hit: V3, nrm: [number, number, number], scale: number, seed: number) => {
  const a = t - tI;
  if (a < 0 || a > 4) return;
  const lat: [number, number] = [-nrm[2], nrm[0]];
  for (let k = 0; k < 12; k++) {
    const r1 = hh(k, seed) - 0.5, r2 = hh(k, seed + 1) - 0.5, r3 = hh(k, seed + 2), e = easeOut(Math.min(1, a / 1.0));
    const spread = scale * (6 + 40 * e * (0.6 + 0.6 * r3));
    const x = hit[0] + nrm[0] * spread * 0.7 + lat[0] * r1 * spread * 1.5, y = hit[1] + r2 * spread * 0.8 + a * 5 * scale, z = hit[2] + nrm[2] * spread * 0.7 + lat[1] * r1 * spread * 1.5;
    const s = scale * (7 + 36 * e * (0.7 + 0.5 * r3)), burn = 1.1 + 0.6 * r3;
    if (a < burn) out.fx.push({ key: `fire|${k % 4}`, cw: 256, ch: 256, draw: (p) => fxFire(p, k % 4), x, y, z, w: s, h: s, soft: true, depth: true, opacity: 1, glow: 1.5, rot: r1 * 2 });
    else { const b = a - burn; out.fx.push({ key: `puff|#6a625c|#2a2624|${k % 5}`, cw: 256, ch: 256, draw: (p) => fxPuff(p, "#6a625c", "#2a2624", k % 5), x, y: y + b * 6 * scale, z, w: s * (1 + 0.25 * b), h: s * (1 + 0.25 * b), soft: true, depth: true, opacity: 0.95 * (1 - smooth((a - 3) / 1)), glow: 1, rot: r1 }); }
  }
  if (a < 0.15) out.fx.push({ key: "fire|0", cw: 256, ch: 256, draw: (p) => fxFire(p, 0), x: hit[0] + nrm[0] * 4, y: hit[1], z: hit[2] + nrm[2] * 4, w: 30 * scale, h: 30 * scale, soft: true, opacity: 1, glow: 3.2 });
};
const SMOKE: Omit<PlumeOpts, "t0" | "wind"> = { n: 34, dt: 0.14, speed: 10, rise: 5, s0: 16, grow: 9, smax: 80, lit: "#5e5752", shade: "#24201e", op: 0.95, jitter: 8 };
const DUSTP = { lit: "#ddd7cb", shade: "#8e877c" };

export const stage = (id: number, t: number, cam: CamInfo): Stage => {
  const out: Stage = { places: [], fx: [] };
  const s = SHOTS[id - 1];
  LNAME = s.light; SUN = cam.sun.clone().normalize(); NOBLOB = false; NOCAST = s.set === "stair"; DY = dyOf(id);
  const [fa, fb] = shotSpan(id), T0 = fa / FPS, T1 = fb / FPS, U = clamp01((t - T0) / Math.max(0.1, T1 - T0));
  const B = (i: number) => lidAt(t, i);
  const facing = (k: number) => (k % 2 ? 1 : -1) as 1 | -1;
  const P = WALKS[id] ? walkAt(id, t) : ([0, 0, 0] as V3), d = WALKS[id] ? walkDir(id) : ([0, 1] as [number, number]), mv = WALKS[id] ? walkSense(id, t) !== 0 : false;
  // ---- 1: 1973: office workers walk up the street, the new towers behind them ----
  if (id === 1) {
    const G: [number, number][] = [[0, 0], [0.9, 0.95], [1.9, -0.95]];
    G.forEach(([b, sd], i) => walker(out, cam, t, W2(i === 1 ? woman73(i) : suit73(i), 10 + i, "w73" + i), follow(P, d, b, sd), d, 1.2, true, { expr: (["smile_closed", "smile", "neutral"] as Expr[])[i], blink: B(10 + i) }, 1, hh(i, 2)));
    { const Q = follow(P, d, 0, 0); carry(out, cam, "brief", 200, 170, (p) => fxBriefcase(p), Q, 0.62, 0.42, 0.36, 0.12, 0.25); }
    for (let k = 0; k < 4; k++) walker(out, cam, t, W2(k % 2 ? woman73(k + 2) : suit73(k + 4), 14 + k, "p73" + k), [PLAZA[0] + (k % 2 ? 12.5 : -11.2), 0, P[2] - 9 - k * 7 + (k % 2 ? 4 * t % 1 : 0)], [0, k % 2 ? -1 : 1], 1.1, true, { expr: "smile", blink: B(14 + k) }, 1, hh(k, 5));
  }
  // ---- 2: 1974: passers-by stop and look up at a man walking a wire between the roofs ----
  if (id === 2) {
    const G: [number, number][] = [[0, 0], [1.0, 0.8], [2.0, -0.5], [2.95, 0.6]];
    G.forEach(([b, sd], i) => {
      const Q = follow(P, d, b, sd), up = !mv, o = i % 2 ? slacks(woman73(i + 1)) : suit73(i + 2);
      if (mv) walker(out, cam, t, W2(o, 20 + i, "w74" + i), Q, d, 1.0, true, { expr: "smile_closed", blink: B(20 + i) }, 1, hh(i, 3));
      else stand(out, cam, W2(o, 20 + i, "w74" + i), Q, { mode: "stand", expr: up ? (i % 2 ? "shock" : "grin") : "smile", blink: B(20 + i), facing: facing(i), headTilt: -0.25, ...(i === 0 ? { prop: "point" as const } : {}) });
    });
    const W = WTC_AT.plaza, a = [W[0] + NT_OFF[0] - TW / 2 + 2, NORTH_H + 1.2, W[2] + NT_OFF[2] - TW / 2 + 2], b = [W[0] + ST_OFF[0] + TW / 2 - 2, SOUTH_H + 1.2, W[2] + ST_OFF[2] + TW / 2 - 2];
    const u = 0.42 + 0.08 * Math.sin(t * 0.35);
    out.fx.push({ key: "wirewalker", cw: 512, ch: 256, draw: fxWireWalker, x: a[0] + (b[0] - a[0]) * u, y: a[1] + (b[1] - a[1]) * u + 5.0, z: a[2] + (b[2] - a[2]) * u, w: 30, h: 15, nofog: true }); // drawn ~5x life size so he reads from the street
  }
  // ---- 3: a clear morning: a commuter walks to work with a coffee; a jet passes over, low ----
  if (id === 3) {
    const v3 = walker(out, cam, t, W2(suit01(0), 30, "com"), P, d, 1.25, true, { expr: "smile_closed", blink: B(30) }, 1, undefined, true);
    held(out, cam, v3, "coffee" + suit01(0).skin, 140, 180, (p) => fxCoffee(p, suit01(0).skin!), P, d, 0.2, 0.26);
    walker(out, cam, t, W2(woman01(1), 31, "c1"), follow(P, d, 2.6, 1.0), d, 1.25, true, { expr: "smile", blink: B(31) }, 1, 0.4);
    carry(out, cam, "brief", 200, 170, (p) => fxBriefcase(p), follow(P, d, 2.6, 1.0), 0.62, 0.42, 0.36, 0.12, 0.25);
    for (let k = 0; k < 4; k++) walker(out, cam, t, W2(k % 2 ? casual01(k) : suit01(k + 2), 32 + k, "c3" + k), [STREET[0] + (k % 2 ? 13.6 : -15.2), 0, P[2] - 7 - k * 6], [0, k % 2 ? -1 : 1], 1.2, true, { expr: "neutral", blink: B(32 + k) }, 1, hh(k, 7));
  }
  // ---- 4: 8:46: three walkers on the crosswalk; the jet hits the North Tower; they stop ----
  if (id === 4) {
    const hitT = t >= T_IMPACT1 + 0.25;
    const G: [number, number, Outfit][] = [[0, 0, suit01(1)], [1.0, 0.8, slacks(woman01(2))], [2.0, -0.3, casual01(1)]];
    G.forEach(([b, sd, o], i) => {
      const Q = follow(P, d, b, sd);
      if (mv) walker(out, cam, t, W2(o, 40 + i, "x" + i), Q, d, 1.15, true, { expr: hitT ? "shock" : "neutral", blink: B(40 + i) }, 1, hh(i, 4));
      else stand(out, cam, W2(o, 40 + i, "x" + i), Q, { mode: "stand", expr: "shock", blink: B(40 + i), facing: facing(i), ...(i === 1 ? { prop: "point" as const } : {}) });
    });
    for (let k = 0; k < 3; k++) stand(out, cam, W2(k === 1 ? woman01(k + 4) : suit01(k + 5), 44 + k, "x4" + k), rel(STREET, 14.6 - k * 1.3, 0, 374 + k * 2.4), { mode: "stand", expr: hitT ? "shock" : "neutral", blink: B(44 + k), facing: facing(k) });
    const fl = flight1(WTC_AT.street);
    fireball(out, t, T_IMPACT1, fl.hit, [0, 0, 1], 1.8, 41);
    if (t > T_IMPACT1 + 0.5) plume(out, t, [fl.hit[0] - 15, fl.hit[1] + 6, fl.hit[2] + 7], { ...SMOKE, speed: 18, t0: T_IMPACT1 + 0.5, wind: [-0.9, -0.25] }, 4);
  }
  // ---- 5: 9:03, from Brooklyn: the North Tower burning; the second jet comes in over the harbour ----
  if (id === 5) {
    const hitT = t >= T_IMPACT2 + 0.25;
    for (let i = 0; i < 2; i++) {
      const Q = follow(P, d, i * 1.0, i ? -0.7 : 0), o = i ? slacks(woman01(5)) : casual01(3);
      if (mv) walker(out, cam, t, W2(o, 50 + i, "h" + i), Q, d, 1.0, true, { expr: "nervous", blink: B(50 + i), lift: 18 }, 1, hh(i, 6));
      else stand(out, cam, W2(o, 50 + i, "h" + i), Q, { mode: "stand", expr: hitT ? "shock" : "nervous", blink: B(50 + i), facing: 1, ...(hitT && i === 1 ? { prop: "hands" as const } : {}) });
    }
    for (let k = 0; k < 4; k++) stand(out, cam, W2(k % 2 ? woman01(k + 6) : suit01(k + 8), 52 + k, "h4" + k), rel(HARBOR, 2.6, 0, 4 - k * 1.4), { mode: "stand", expr: hitT ? "shock" : "nervous", blink: B(52 + k), facing: 1 });
    const W = WTC_AT.harbor, nh: V3 = [W[0] + NT_OFF[0] - TW / 2 - 6, 358, W[2] + NT_OFF[2] + TW / 2 - 6];
    plume(out, t, nh, { ...SMOKE, n: 60, dt: 0.5, speed: 14, rise: 1.5, s0: 28, grow: 6, smax: 170, t0: -1000, wind: [-0.6, -0.8], jitter: 14 }, 5);
    plume(out, t, [W[0] + NT_OFF[0] - TW / 2 - 6, 364, W[2] + NT_OFF[2] + 4], { ...SMOKE, n: 40, dt: 0.4, speed: 12, rise: 2, s0: 20, grow: 6, smax: 120, t0: -1000, wind: [-0.6, -0.8], jitter: 10 }, 6);
    const fl = flight2(W);
    fireball(out, t, T_IMPACT2, [W[0] + ST_OFF[0] - TW / 2, 302, W[2] + ST_OFF[2] - TW / 4], [-1, 0, 0], 2.0, 51);
    if (t > T_IMPACT2 + 0.6) plume(out, t, [W[0] + ST_OFF[0] - TW / 2 - 6, 306, W[2] + ST_OFF[2] - 10], { ...SMOKE, n: 26, speed: 18, s0: 24, smax: 110, t0: T_IMPACT2 + 0.6, wind: [-0.6, -0.8], jitter: 12 }, 7);
    void fl;
  }
  // ---- 6: the Pentagon, Flight 93: people walk past a store window of televisions and stop to watch ----
  if (id === 6) {
    // they walk toward us along the window, stop and turn to the screens (seen from a 3/4 angle: in profile, facing the sets)
    const G: [number, number, Outfit][] = [[0, 0, suit01(3)], [1.1, 0.9, slacks(woman01(0))], [2.0, -0.5, casual01(2)]];
    G.forEach(([b, sd, o], i) => {
      const Q = follow(P, d, b, sd);
      if (mv) walker(out, cam, t, W2(o, 60 + i, "tv" + i), Q, d, 1.05, true, { expr: "nervous", blink: B(60 + i), look: -0.6 }, 1, hh(i, 8));
      else walker(out, cam, t, W2(o, 60 + i, "tv" + i), Q, [0, 1], 0, false, { expr: (["shock", "sad", "shock"] as Expr[])[i], blink: B(60 + i) }, 1, hh(i, 8));
    });
    for (let k = 0; k < 3; k++) walker(out, cam, t, W2(k === 1 ? slacks(woman01(k + 2)) : suit01(k + 6), 64 + k, "tvw" + k), rel(TVSHOP, ([-3.9, -4.9, -6.0] as number[])[k], 0, -1.0 - (k % 2) * 0.5), [0, 1], 0, false, { expr: "sad", blink: B(64 + k) }, 1, hh(k, 21));
  }
  // ---- 7: below the fires: office workers walk down the stairs, floor after floor, hands on the rail ----
  if (id === 7) {
    for (let i = 0; i < 7; i++) {
      const Q0 = follow(P, d, i * 1.25, ([0, 0.35, -0.2, 0.3, -0.1, 0.35, 0] as number[])[i]), Q: V3 = [Q0[0], stepY(Q0[2]), Q0[2]], o = i % 3 === 1 ? woman01(i) : suit01(i + 1, i % 2 === 0);
      walker(out, cam, t, W2(o, 70 + i, "dn" + i), Q, d, 0.62, true, { expr: (["nervous", "neutral", "sad", "nervous"] as Expr[])[i % 4], blink: B(70 + i) }, 1, hh(i, 9));
    }
  }
  // ---- 8: firefighters walk up the same stairs, the office workers coming down beside them ----
  if (id === 8) {
    for (let i = 0; i < 5; i++) {
      const Q0 = follow(P, d, i * 1.35, ([0, 0.42, -0.05, 0.42, 0] as number[])[i]), Q: V3 = [Q0[0], stepY(Q0[2]), Q0[2]];
      walker(out, cam, t, W2(FF(i), 80 + i, "ff" + i), Q, d, 0.55, true, { expr: "stern", blink: B(80 + i) }, 1, hh(i, 10));
    }
    const dn: [number, number] = [0, 1];
    for (let i = 0; i < 4; i++) {
      const z = STAIR[2] + 5.6 + i * 1.6 + 0.62 * (t - T0), Q: V3 = [STAIR[0] + 0.5, stepY(z), z];
      walker(out, cam, t, W2(i % 2 ? woman01(i + 3) : suit01(i + 4, false), 85 + i, "dn8" + i), Q, dn, 0.62, true, { expr: "nervous", blink: B(85 + i) }, 1, hh(i, 11));
    }
  }
  // ---- 9: 10:28: people walk out of downtown, grey with dust, the cloud filling the avenue behind them ----
  if (id === 9) {
    const G: [number, number][] = [[0, 0], [1.0, 0.9], [1.6, -0.4], [2.8, 0.4], [3.5, -0.8], [4.6, 0.2]];
    G.forEach(([b, sd], i) => {
      const o = dusty(i % 3 === 1 ? woman01(i) : i % 3 === 2 ? casual01(i) : suit01(i + 2), i === 0 ? 0.7 : 0.55);
      walker(out, cam, t, W2(o, 90 + i, "ds" + i), follow(P, d, b, sd), d, 1.2, true, { expr: (["sad", "dazed", "nervous", "sad"] as Expr[])[i % 4], blink: B(90 + i), ...(i === 2 ? { prop: "hands" as const } : {}) }, 1, hh(i, 12));
    });
    const W = WTC_AT.street;
    for (let k = 0; k < 46; k++) { // the cloud: a wall of dust rolling up the avenue
      const x = STREET[0] + (hh(k, 1) - 0.5) * 150, y = 6 + hh(k, 2) ** 1.4 * 260, z = STREET[2] - 340 + hh(k, 3) * 260 + 7 * (t - T0), sz = 50 + 80 * hh(k, 4), v = k % 5;
      out.fx.push({ key: `puff|${DUSTP.lit}|${DUSTP.shade}|${v}`, cw: 256, ch: 256, draw: (p) => fxPuff(p, DUSTP.lit, DUSTP.shade, v), x, y, z, w: sz, h: sz, soft: true, depth: true, opacity: 0.96, glow: 1, rot: hh(k, 5) * 3 });
    }
    for (let k = 0; k < 10; k++) { const v = k % 5; out.fx.push({ key: `puff|${DUSTP.lit}|${DUSTP.shade}|${v}`, cw: 256, ch: 256, draw: (p) => fxPuff(p, DUSTP.lit, DUSTP.shade, v), x: STREET[0] + (hh(k, 7) - 0.5) * 30, y: 4 + 6 * hh(k, 8), z: P[2] - 60 - k * 18, w: 16 + 10 * hh(k, 9), h: 12, soft: true, opacity: 0.55, glow: 1 }); }
    void W;
  }
  // ---- 10: 2,977 killed, 343 firefighters: a firefighter walks slowly past the row of empty helmets ----
  if (id === 10) {
    walker(out, cam, t, W2(FF(2, false), 100, "ffh"), P, d, 0.6, true, { expr: "sad", blink: B(100) });
    // flowers and candles laid on the floor under the rack of helmets
    for (let k = 0; k < 10; k++) out.fx.push({ key: "flowers" + (k % 3), cw: 200, ch: 200, draw: (p) => fxFlowers(p, k % 3), x: FIREH[0] - 5.85 + hh(k, 1) * 0.25, y: 0.27, z: FIREH[2] + 3.0 + k * 1.25 + hh(k, 2) * 0.3, w: 0.55, h: 0.55 });
    for (let k = 0; k < 9; k++) out.fx.push({ key: "candle", cw: 100, ch: 160, draw: fxCandle, x: FIREH[0] - 5.55, y: 0.1, z: FIREH[2] + 3.6 + k * 1.3, w: 0.12, h: 0.2, glow: 1.4 });
  }
  // ---- 11: with the subways stopped, the crowd walks home across the bridge, grey with dust ----
  if (id === 11) {
    for (let i = 0; i < 22; i++) {
      const b = Math.floor(i / 3) * 1.5 + (i % 3) * 0.35, sd = ((i % 3) - 1) * 1.15 + (hh(i, 2) - 0.5) * 0.3;
      const o = i % 4 === 0 ? dusty(suit01(i), 0.55) : i % 4 === 1 ? woman01(i) : i % 4 === 2 ? casual01(i) : dusty(woman01(i + 1), 0.4);
      walker(out, cam, t, W2(o, 110 + i, "br" + i), follow(P, d, b, sd), d, 1.15, true, { expr: (["sad", "neutral", "nervous", "sad"] as Expr[])[i % 4], blink: B(110 + i) }, 1, hh(i, 13));
    }
    const W = WTC_AT.bridge;
    plume(out, t, [W[0], 60, W[2]], { n: 40, dt: 0.35, t0: -1000, wind: [0.55, 0.3], speed: 15, rise: 9, s0: 60, grow: 7, smax: 150, lit: "#bdb5a8", shade: "#6c645a", op: 0.97, jitter: 30 }, 11);
  }
  // ---- 12: at the water: people walk out along the pier to the ferry; tugs and fishing boats crowd in ----
  if (id === 12) {
    for (let i = 0; i < 12; i++) {
      const b = (Math.floor(i / 2) - 3.5) * 1.15 + (i % 2) * 0.5, sd = (i % 2 ? 0.9 : -0.6) + (hh(i, 3) - 0.5) * 0.4;
      const o = i % 3 === 0 ? dusty(suit01(i + 1), 0.45) : i % 3 === 1 ? woman01(i + 2) : casual01(i);
      walker(out, cam, t, W2(o, 120 + i, "pr" + i), follow(P, d, b, sd), d, 1.15, true, { expr: (["nervous", "sad", "neutral"] as Expr[])[i % 3], blink: B(120 + i) }, 1, hh(i, 14));
    }
    stand(out, cam, W2({ ...casual01(4), jacket: "#e07a2a", hat: "cap", cap: "#1e2a4a" }, 132, "deck"), rel(PIER, 30, 0, -5.0), { mode: "stand", expr: "stern", blink: B(132), facing: -1, prop: "point" });
    const W = WTC_AT.pier;
    plume(out, t, [W[0], 60, W[2]], { n: 40, dt: 0.35, t0: -1000, wind: [0.3, 0.55], speed: 15, rise: 9, s0: 60, grow: 7, smax: 150, lit: "#bdb5a8", shade: "#6c645a", op: 0.97, jitter: 30 }, 12);
  }
  // ---- 13: every plane had to land: passengers walk across the apron from their airliner ----
  if (id === 13) {
    for (let i = 0; i < 8; i++) {
      const b = Math.floor(i / 2) * 1.5 + (i % 2) * 0.4, sd = ([-0.5, 0.8, 0.25, 1.45, -1.1, 0.6, -0.2, 1.2] as number[])[i], o = i % 3 === 0 ? casual01(i + 3) : i % 3 === 1 ? woman01(i + 1) : suit01(i + 2);
      walker(out, cam, t, W2(o, 130 + i, "ps" + i), follow(P, d, b, sd), d, 1.1, true, { expr: (["dazed", "neutral", "nervous", "smile_closed"] as Expr[])[i % 4], blink: B(130 + i) }, 1, hh(i, 15));
    }
  }
  // ---- 14: Gander: townspeople walk the stranded passengers home, carrying blankets and trays of food ----
  if (id === 14) {
    const G: [number, number, Outfit, string][] = [[0, 0, townie(0), "blanket"], [1.05, -0.3, casual01(2), ""], [2.1, 0.1, townie(1), "tray"], [3.15, -0.3, woman01(3), ""], [4.2, 0.1, townie(3), "blanket2"]];
    G.forEach(([b, sd, o, item], i) => {
      const Q = follow(P, d, b, sd), hold = item !== "";
      walker(out, cam, t, W2(o, 140 + i, "gd" + i), Q, d, 1.0, true, { expr: (["smile_closed", "smile", "grin", "relief", "smile_closed", "smile"] as Expr[])[i], blink: B(140 + i) }, 1, hh(i, 16), hold);
      if (item === "blanket" || item === "blanket2") carry(out, cam, item, 260, 150, (p) => fxBlanket(p, item === "blanket" ? "#8a3a3a" : "#3a5a7a"), Q, 1.0, 0.62, 0.36, 0.26, 0.08);
      if (item === "tray") carry(out, cam, "tray", 280, 140, fxTray, Q, 1.05, 0.66, 0.33, 0.28, 0.08);
    });
  }
  // ---- 15: in the rubble, a pear tree, burned and broken but alive: two workers push it out on a cart ----
  if (id === 15) {
    // one pushes on the cart's handle, the other walks alongside on the near side, steadying the tree
    walker(out, cam, t, W2(WORKER(0), 150, "wk0"), P, d, 0.75, true, { expr: "smile_closed", blink: B(150) }, 1, hh(0, 17), false, false, { reach: true });
    walker(out, cam, t, W2(WORKER(1), 151, "wk1"), follow(P, d, -1.0, 0.85), d, 0.75, true, { expr: "sad", blink: B(151) }, 1, hh(1, 17), false, false, { reach: true });
    stand(out, cam, W2(WORKER(3), 152, "wk3"), rel(YARD, -10, 0, 2.4), { mode: "stand", expr: "smile_closed", blink: B(152), facing: 1 });
  }
  // ---- 16: today: visitors walk the parapet of a pool, the water falling into the footprint ----
  if (id === 16) {
    const G: [number, number, Outfit][] = [[0, 0, casual01(5)], [0.8, 0.7, woman01(7)], [3.2, 0.2, suit01(9)], [4.0, 0.9, casual01(7)]];
    G.forEach(([b, sd, o], i) => walker(out, cam, t, W2(o, 160 + i, "mm" + i), follow(P, d, b, sd), d, 0.9, true, { expr: i % 2 ? "sad" : "neutral", blink: B(160 + i) }, 1, hh(i, 18)));
    for (let k = 0; k < 3; k++) out.fx.push({ key: "flowers" + k, cw: 200, ch: 200, draw: (p) => fxFlowers(p, k), x: POOL_AT[0] - 8 + k * 9, y: 1.05, z: POOL_AT[2] + MEM_W / 2 + 0.75, w: 0.4, h: 0.4, rot: 0.3 });
  }
  // ---- 17: visitors walk off the plaza; behind them, One World Trade Center ----
  if (id === 17) {
    const G: [number, number, Outfit][] = [[0, 0, woman01(8)], [0.6, -0.8, casual01(8)], [1.8, 0.6, suit01(10)], [2.8, -0.3, casual01(9)], [3.4, 1.1, woman01(9)]];
    G.forEach(([b, sd, o], i) => walker(out, cam, t, W2(o, 170 + i, "en" + i), follow(P, d, b, sd), d, 0.95, true, { expr: (["smile_closed", "neutral", "smile", "neutral", "smile_closed"] as Expr[])[i], blink: B(170 + i) }, 1, hh(i, 19)));
  }
  void MEM; void PIER; void AIRF; void GANDER; void BRIDGE; void wt; void lopeAt; void walkPhase;
  return out;
};
