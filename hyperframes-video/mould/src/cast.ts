// Our cast as lit flat cards in the 3D world (pool / actor / fx machinery from the bridge, Midway and Nusantara
// shorts) and who walks where in every shot of "One Mouldy Melon": a 1920s bacteriologist with his dishes, suitcase,
// mouldy dish and flask, a cleaner in the dusty lab, the Oxford mould tenders, a constable in a hospital bed with a
// nurse and a doctor, a kid with a balloon, a 1940s shopper with a mouldy cantaloupe, lab workers, soldiers on a quay,
// laureates in tails before a seated hall, a worker and visiting kids today. Generic people: no likenesses.
import * as THREE from "three";
import { Pen, bodyFront, bodySide, bodyBack, Outfit, Expr, FrontOpts, SideOpts, fxContact, fxShadow } from "./toon";
import { fxRope, fxRod } from "./fx_electric";
import { fxDishes, fxDish, fxSuitcase, fxFlask, fxBottle, fxBalloonW, fxPop, fxMelon, fxBroom } from "./fx_mould";
import { FPS, SHOTS, V3, clamp01, Light, rel, smooth, LONDON, OXF, WARD, PLANT, HALLN, PEORIA, STREET, QUAY, BED,
  WALKS, walkAt, walkDir, walkPhase, walkSense, lopeAt, shotSpan, T_LIFT, T_GONE, T_JUICE, T_WORKS, T_OUT, T_BURST, T_PICK, T_CHEER, T_PRIZE } from "./story";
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
/** the 1928 bacteriologist: a white lab coat over a dark suit, a bow-tie-dark tie, swept grey-brown hair */
const FLEM: Outfit = { jacket: "#f2f0ea", pants: "#3a3a40", boots: "#1e1a18", hat: "hair", hair: "#7a6a5a", skin: SKW[0], tie: "#3a2a5a", shirt: "#f8f6f0" };
const FLEM_OUT: Outfit = { ...FLEM, jacket: "#5a5048", hat: "fedora", cap: "#3a3430" };   // off on holiday: a tweed jacket and a hat
/** a lab coat (Oxford team, the 1943 lab, the doctor) */
const coat = (v: number): Outfit => ({ jacket: "#f2f0ea", pants: ["#3a3a40", "#4a4038", "#2e3440"][v % 3], boots: "#1e1a18", hat: "hair", hair: HAIR[(v + 2) % 7], skin: skinOf(v + 1), tie: ["#7a2a2a", "#2a3a5a", "#3a4a2a"][v % 3], shirt: "#f8f6f0", ...(v % 4 === 3 ? { glasses: true } : {}) });
/** the women who tended the mould: white coats, white caps */
const tender = (v: number): Outfit => ({ jacket: "#f2f0ea", dress: "#f2f0ea", pants: SKW[v % 5], boots: "#2a2420", hat: "bonnet", cap: "#f8f6f0", hair: HAIR[(v + 1) % 7], skin: skinOf(v + 3) });
/** a nurse of the 1940s: a blue dress, white apron (scarf), a white cap */
const NURSE: Outfit = { jacket: "#5a7aa8", dress: "#5a7aa8", pants: SKW[2], boots: "#2a2420", hat: "bonnet", cap: "#f8f6f0", hair: HAIR[1], skin: SKW[2], scarf: "#f8f6f0" };
/** the constable in bed: striped pyjamas, short dark hair, a moustache */
const PC: Outfit = { jacket: "#c8d4e4", pants: "#c8d4e4", boots: "#c8d4e4", hat: "hair", hair: HAIR[0], skin: SKW[3], moustache: HAIR[0], buttons: "#3a4a6a" };
/** a cleaner of the 1930s: a flowered overall, a headscarf */
const CLEANER: Outfit = { jacket: "#8a6a9a", dress: "#8a6a9a", pants: SKW[1], boots: "#2a2420", hat: "hijab", cap: "#c8a050", skin: SKW[1], scarf: "#e8e2d4" };
/** London 1928: overcoats, flat caps, cloche hats */
const lon = (v: number): Outfit => v % 3 === 1 ? { jacket: ["#7a4a5a", "#4a5a6a", "#6a5a3a"][v % 3], dress: ["#7a4a5a", "#4a5a6a", "#6a5a3a"][v % 3], pants: SKW[v % 5], boots: "#1e1a18", hat: "bonnet", cap: ["#3a3a44", "#6a3a3a"][v % 2], hair: HAIR[(v + 2) % 7], skin: skinOf(v + 2) }
  : { jacket: ["#3a3a40", "#5a4a3a", "#2e3a44"][v % 3], pants: ["#3a3a40", "#4a4038"][v % 2], boots: "#1e1a18", hat: v % 2 ? "flatcap" : "fedora", cap: ["#4a4038", "#2a2a2e"][v % 2], hair: HAIR[v % 7], skin: skinOf(v) };
/** Illinois 1943: print dresses and hats, shirtsleeves and fedoras */
const ill = (v: number): Outfit => v % 2 ? { jacket: ["#c86a5a", "#5a8ac8", "#e8b85a", "#6aa87a"][v % 4], dress: ["#c86a5a", "#5a8ac8", "#e8b85a", "#6aa87a"][v % 4], pants: SKW[v % 5], boots: "#3a2a20", hat: "bonnet", cap: "#f2e8d4", hair: HAIR[(v + 3) % 7], skin: skinOf(v + 4) }
  : { jacket: ["#e8e2d4", "#c8d4e0", "#d8c8a8"][v % 3], pants: ["#4a4038", "#3a3a44"][v % 2], boots: "#2a2018", hat: "fedora", cap: ["#6a5a44", "#3a3430"][v % 2], hair: HAIR[v % 7], skin: skinOf(v), braces: "#5a3a2a" };
/** the mould hunter: a red print dress, a small hat */
const MARY: Outfit = { jacket: "#c8443a", dress: "#c8443a", pants: SKW[4], boots: "#3a2a20", hat: "bonnet", cap: "#2a3a5a", hair: HAIR[2], skin: SKW[4] };
const MARYLAB: Outfit = { ...MARY, jacket: "#f2f0ea" };
/** soldiers, 1944: olive battledress, steel helmets */
const soldier = (v: number): Outfit => ({ jacket: "#6a6a42", pants: "#6a6a42", boots: "#3a2a1e", hat: "uscap", cap: "#5a5a3a", skin: skinOf(v), belt: "#c8b890" });
/** a dock officer: khaki, a peaked cap */
const OFFICER: Outfit = { jacket: "#8a7a52", pants: "#8a7a52", boots: "#2a1e16", hat: "navycap", cap: "#5a5038", skin: SKW[3], belt: "#5a3a22" };
/** 1945 evening dress: white tie and tails; gowns */
const tails = (v: number): Outfit => ({ jacket: "#1e1d22", pants: "#1e1d22", boots: "#141316", hat: "hair", hair: [GREY[0], HAIR[5], GREY[3]][v % 3], skin: SKW[(v + 1) % 5], tie: "#f8f6f0", shirt: "#f8f6f0", ...(v === 1 ? { moustache: HAIR[5] } : {}) });
const gown = (v: number): Outfit => ({ jacket: ["#5a3a6a", "#2a4a5a", "#7a2a3a"][v % 3], dress: ["#5a3a6a", "#2a4a5a", "#7a2a3a"][v % 3], pants: SKW[v % 5], boots: "#1e1a18", hat: "hair", hair: HAIR[(v + 2) % 7], skin: SKW[(v + 2) % 5] });
/** today: hoodies, sneakers; a factory worker in a blue coverall with a hairnet-white cap */
const today = (v: number): Outfit => ({ jacket: ["#2a2a30", "#6a7a8a", "#c8602a", "#3a5a4a", "#e8e4dc", "#5a4a7a"][v % 6], pants: ["#2a2a34", "#3a4a6a", "#6a6a70"][v % 3], boots: ["#f2f0ea", "#2a2420"][v % 2],
  hat: "hair", hair: HAIR[(v + 5) % 7], skin: skinOf(v + 5), ...(v % 5 === 2 ? { glasses: true } : {}) });
const kidT = (v: number): Outfit => ({ ...today(v + 2), jacket: ["#e8483a", "#3a8ad8", "#f2c43a", "#4ac87a", "#e86a9a"][v % 5], build: "kid" });
const WORKER: Outfit = { jacket: "#3a6aa8", pants: "#3a6aa8", boots: "#f2f0ea", hat: "bonnet", cap: "#f2f2ee", skin: SKB[1], hair: HAIR[0] };

/** ground height above the set's base level under (x, z) */
const dyOf = (id: number) => {
  const set = SHOTS[id - 1].set;
  if (set === "london") return (_x: number, z: number) => (Math.abs(Math.abs(z - LONDON[2]) - 6.6) <= 1.4 ? 0.15 : 0);
  if (set === "street") return (_x: number, z: number) => (Math.abs(z - STREET[2] - 1.0) < 1.1 ? 0.04 : 0);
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
  /** passers-by: n walkers along x at z, alternating directions */
  const passersX = (n: number, z0: number, z1: number, x0: number, dx: number, v: number, base: number, outfit: (k: number) => Outfit, e: Expr = "smile_closed") => {
    for (let k = 0; k < n; k++) { const dir = k % 2 ? -1 : 1, Q: V3 = [x0 - k * dx + v * (t - T0) * dir, 0, k % 2 ? z1 : z0];
      walker(out, cam, t, W2(outfit(k), base + k, `p${id}_${k}`), Q, [dir, 0], v, true, { expr: e, blink: B(base + k) }, 1, hh(k, base)); }
  };

  // ---- 1: London, 1928: the scientist walks along the pavement with a wobbling stack of culture dishes ----
  if (id === 1) {
    walker(out, cam, t, W2(FLEM_OUT, 10, "fl"), P, d, 0.8, true, { expr: "whistle", blink: B(10), prop: "hands" }, 1, hh(10, 3));
    carry(out, cam, "dishes" + q(Math.sin(t * 5) * 0.12, 30), 200, 180, (p) => fxDishes(p, "", Math.sin(t * 5) * 0.12), P, 1.08, 0.42, 0.38, 0.24);
    // a couple of Londoners chatting on the steps, well ahead of him (nobody crosses behind his head)
    stand(out, cam, W2(lon(1), 11, "l1"), rel(LONDON, 3.6, 0, 7.4), { mode: "stand", expr: "smile", blink: B(11), facing: -1 });
    stand(out, cam, W2(lon(2), 12, "l2"), rel(LONDON, 4.4, 0, 7.6), { mode: "stand", expr: "laugh", blink: B(12), facing: 1 });
  }
  // ---- 2: his lab: hat on, suitcase in hand, he walks past the bench piled with dishes: off on holiday ----
  if (id === 2) {
    const v = walker(out, cam, t, W2(FLEM_OUT, 20, "fl"), P, d, 0.9, true, { expr: "whistle", blink: B(20) }, 1, hh(20, 3), true);
    held(out, cam, v, "case", 200, 160, fxSuitcase, P, d, 0.44, 0.35, 0.82);
  }
  // ---- 3: back again: he walks along the bench and lifts one dish: a fuzzy mould ----
  if (id === 3) {
    if (mv) walker(out, cam, t, W2(FLEM, 30, "fl"), P, d, 0.8, true, { expr: "smile_closed", blink: B(30) }, 1, hh(30, 3));
    else {
      const up = t >= T_LIFT;
      stand(out, cam, W2(FLEM, 30, "fl"), P, { mode: "stand", expr: up ? "shock" : "neutral", blink: B(30), facing: 1, ...(up ? { prop: "hands" as const } : {}) });
      if (up) { const g = Math.round(clamp01((t - T_LIFT) / 0.6) * 12) / 12; carry(out, cam, "dish" + g, 220, 230, (p) => fxDish(p, "", 0.4 + 0.6 * g, 0), P, 1.3, 0.3, 0.32, 0.26); }
    }
  }
  // ---- 4: from the window toward us, the dish held up: round the mould the bacteria are gone ----
  if (id === 4) {
    const r = Math.round(clamp01((t - T_GONE + 0.7) / 0.8) * 16) / 16;
    walker(out, cam, t, W2(FLEM, 40, "fl"), P, d, 0.45, true, { expr: r > 0.6 ? "grin" : "nervous", blink: B(40), prop: "hands" }, 1, hh(40, 3));
    carry(out, cam, "dishR" + r, 220, 230, (p) => fxDish(p, "", 1, r), P, 1.18, 0.3, 0.32, 0.28);
  }
  // ---- 5: he walks with a flask of yellow mould juice, beaming ----
  if (id === 5) {
    const v = walker(out, cam, t, W2(FLEM, 50, "fl"), P, d, 0.75, true, { expr: t >= T_JUICE ? "laugh" : "grin", blink: B(50), headTilt: t >= T_JUICE ? -0.12 : 0 }, 1, hh(50, 3), true);
    held(out, cam, v, "flask", 160, 230, (p) => fxFlask(p, ""), P, d, 0.24, 0.34, 1.05);
  }
  // ---- 6: ten years on: the lab gone dusty; a cleaner sweeps along ----
  if (id === 6) {
    const v = walker(out, cam, t, W2(CLEANER, 60, "cl"), P, d, 0.55, true, { expr: "sad", blink: B(60), prop: "rake" }, 1, hh(60, 3), false, false, { prop: "rake" });
    const sf = screenFwd(cam, d), sw = Math.sin(t * 6) * 0.08;
    const lat = (v.side ? 0.32 : 0.15) * sf + sw;
    carry(out, cam, "broom", 200, 100, fxBroom, P, 0.07, v.side && sf < 0 ? -0.36 : 0.36, 0.18, 0.2, lat);
    span(out, cam, "handle", 32, 512, fxRod, off3(cam, P, 0.12 * sf, 0.95, 0.15), off3(cam, P, lat, 0.12, 0.2), 0.035);
  }
  // ---- 7: Oxford: the team walks along racks of bedpans and biscuit tins growing mould ----
  if (id === 7) {
    walker(out, cam, t, W2(tender(0), 70, "t0"), P, d, 0.85, true, { expr: "smile", blink: B(70), prop: "tray" }, 1, hh(70, 3), false, false, { prop: "tray" });
    walker(out, cam, t, W2(coat(3), 71, "c1"), follow(P, d, 1.1, -0.35), d, 0.85, true, { expr: "smile_closed", blink: B(71) }, 1, hh(71, 3));
    walker(out, cam, t, W2(tender(2), 72, "t2"), follow(P, d, 2.2, 0.1), d, 0.85, true, { expr: "grin", blink: B(72), prop: "tray" }, 1, hh(72, 3), false, false, { prop: "tray" });
    stand(out, cam, W2(tender(4), 73, "t4"), rel(OXF, -4.2, 0, 2.6), { mode: "stand", expr: "smile_closed", blink: B(73), facing: 1, prop: "tray" });
  }
  // ---- 8-10: the ward: the constable in bed (helmet and a rose on the table), the nurse, the doctor ----
  if (id >= 8 && id <= 10) {
    const up = id === 8 ? 0 : id === 9 ? clamp01((t - T_WORKS + 0.2) / 0.35) : 1;
    const bedP: V3 = [BED[0], 0.12 + 0.33 * up, BED[2] + 0.62 - 0.12 * up];
    const ex: Expr = id === 8 ? "pained" : id === 9 ? (t >= T_WORKS ? "grin" : "dazed") : t >= T_OUT + 0.3 ? "shock" : "relief";
    stand(out, cam, W2(PC, 80, "pc"), bedP, { mode: "sit", expr: ex, blink: B(80), facing: id === 10 ? 1 : -1, ...(id === 9 && t >= T_WORKS ? { wave: 0.6 + 0.3 * Math.sin(t * 8) } : {}) }, 1, {}, front, false);
    if (id === 8) {
      if (mv) walker(out, cam, t, W2(NURSE, 81, "nu"), P, d, 0.8, true, { expr: "smile_closed", blink: B(81), prop: "tray" }, 1, hh(81, 3), false, false, { prop: "tray" });
      else stand(out, cam, W2(NURSE, 81, "nu"), P, { mode: "stand", expr: "smile", blink: B(81), facing: 1, prop: "tray" });
    } else {
      stand(out, cam, W2(NURSE, 81, "nu"), rel(WARD, 0.55, 0, 2.0), { mode: "stand", expr: id === 9 ? (t >= T_WORKS ? "laugh" : "nervous") : "smile", blink: B(81), facing: 1 });
      if (id === 9) stand(out, cam, W2(coat(0), 82, "dr"), rel(WARD, -0.6, 0, 2.1), { mode: "stand", expr: t >= T_WORKS ? "grin" : "nervous", blink: B(82), facing: -1 });
      else {
        if (mv) { const v = walker(out, cam, t, W2(coat(0), 82, "dr"), P, d, 0.85, true, { expr: "neutral", blink: B(82) }, 1, hh(82, 3), true); held(out, cam, v, "bottle", 120, 230, (p) => fxBottle(p, ""), P, d, 0.14, 0.27, 1.0); }
        else { const show = true; stand(out, cam, W2(coat(0), 82, "dr"), P, { mode: "stand", expr: show ? "nervous" : "neutral", blink: B(82), facing: -1, prop: "hands" });
          carry(out, cam, "bottle", 120, 230, (p) => fxBottle(p, ""), P, 1.22, 0.17, 0.32, 0.25, 0.18, show ? { rot: Math.PI } : {}); }
      }
    }
  }
  // ---- 11: today: a kid walks along blowing up a balloon with a weak spot: pop ----
  if (id === 11) {
    const popped = t >= T_BURST, u = clamp01((t - T0) / Math.max(0.5, T_BURST - T0)), s2 = Math.round((0.3 + 0.7 * u) * 20) / 20;
    walker(out, cam, t, W2(kidT(1), 110, "kid"), P, d, 0.55, true, { expr: popped ? "shock" : "whistle", blink: popped ? false : B(110), prop: "hands" }, 0.72, hh(110, 3));
    const h = 0.62 * s2, w = 0.45 * s2;
    if (!popped) carry(out, cam, "bal" + s2, 220, 300, (p) => fxBalloonW(p, "#e8483a", s2), P, 0.83 + h / 2, w, h, 0.3, 0.1 * screenFwd(cam, d));
    else if (t < T_BURST + 0.4) { const pu = Math.round(((t - T_BURST) / 0.4) * 10) / 10; carry(out, cam, "pop" + pu, 260, 260, (p) => fxPop(p, "#e8483a", pu), P, 1.15, 0.8, 0.8, 0.3, 0, { glow: 1.02 }); }
    walker(out, cam, t, W2(today(3), 111, "par"), follow(P, d, 1.4, -0.4), d, 0.55, true, { expr: popped ? "laugh" : "smile", blink: B(111) }, 1, hh(111, 3));
  }
  // ---- 12: Peoria, 1943: a woman walks the market stalls and picks up a mouldy cantaloupe ----
  if (id === 12) {
    if (mv) walker(out, cam, t, W2(MARY, 120, "mary"), P, d, 0.7, true, { expr: "smile_closed", blink: B(120) }, 1, hh(120, 3));
    else { const got = t >= T_PICK;
      stand(out, cam, W2(MARY, 120, "mary"), P, { mode: "stand", expr: got ? "grin" : "smile", blink: B(120), facing: got ? 0 : -1, ...(got ? { prop: "hands" as const } : {}) });
      if (got) carry(out, cam, "melon", 220, 200, (p) => fxMelon(p, ""), P, 1.02, 0.36, 0.33, 0.28); }
    stand(out, cam, W2(ill(2), 121, "seller"), rel(PEORIA, 0.6, 0, 3.3), { mode: "stand", expr: "smile", blink: B(121), facing: -1 });
    stand(out, cam, W2(ill(1), 122, "s2"), rel(PEORIA, -5.2, 0, 3.3), { mode: "stand", expr: "smile_closed", blink: B(122), facing: 1 });
    passersX(3, PEORIA[2] + 4.6, PEORIA[2] + 5.0, PEORIA[0] + 6, 4, 0.75, 123, (k) => ill(k + 3));
  }
  // ---- 13: the government lab, 1943: she walks in past the tanks with the melon; the team cheers ----
  if (id === 13) {
    const cheer = t >= T_CHEER;
    walker(out, cam, t, W2(MARY, 130, "mary"), P, d, 0.85, true, { expr: cheer ? "laugh" : "grin", blink: B(130), prop: "hands" }, 1, hh(130, 3));
    carry(out, cam, "melon", 220, 200, (p) => fxMelon(p, ""), P, 1.02, 0.36, 0.33, 0.28);
    walker(out, cam, t, W2(coat(1), 131, "c1"), follow(P, d, 1.2, 0.5), d, 0.85, true, { expr: cheer ? "grin" : "smile_closed", blink: B(131) }, 1, hh(131, 3));
    [[-24.0, 1.3], [-22.5, 1.7], [-21.0, 1.2]].forEach(([x, z], k) => stand(out, cam, W2(coat(k + 2), 132 + k, "w" + k), rel(PLANT, x, 0, z),
      { mode: "stand", expr: cheer ? "laugh" : "smile", blink: B(132 + k), facing: -1, ...(cheer ? { wave: 0.5 + 0.4 * Math.sin(t * 9 + k) } : {}) }));
  }
  // ---- 14: a quay before D-Day, golden light: soldiers walk past the crates going aboard ----
  if (id === 14) {
    for (let k = 0; k < 5; k++) walker(out, cam, t, W2(soldier(k), 140 + k, "so" + k), follow(P, d, k * 1.3, (k % 2) * 0.7 - 0.35), d, 1.0, true, { expr: k % 2 ? "smile_closed" : "grin", blink: B(140 + k) }, 1, hh(k, 14));
    stand(out, cam, W2(OFFICER, 146, "off"), rel(QUAY, 3.2, 0, 0.8), { mode: "stand", expr: "smile", blink: B(146), facing: 1, wave: 0.3 * Math.sin(t * 4) });
    stand(out, cam, W2(soldier(7), 147, "lo"), rel(QUAY, 6.4, 0, 1.6), { mode: "stand", expr: "smile_closed", blink: B(147), facing: -1, prop: "hands" });
  }
  // ---- 15: the prize hall, 1945: three laureates walk the carpet to the stage; the hall applauds ----
  if (id === 15) {
    const clap = t >= T_PRIZE;
    for (let k = 0; k < 3; k++) walker(out, cam, t, W2(tails(k), 150 + k, "lau" + k), follow(P, d, k === 1 ? 0 : 0.5, (k - 1) * 0.8), d, 0.8, true, { expr: clap ? "grin" : "smile_closed", blink: B(150 + k) }, 1, hh(k, 15));
    const stg = v3(SPOTS.stage);
    for (let r = 0; r < 2; r++) for (let k = 0; k < 7; k++) for (const s of [-1, 1]) {
      const cx = HALLN[0] - 8 + k * 1.6 + 0.05, cz = HALLN[2] - 0.5 + s * (2.0 + r * 1.1), i = 160 + r * 20 + k * 2 + (s > 0 ? 1 : 0), Q: V3 = [cx, 0.36, cz];
      if (near(Q) < 2.2) continue;
      const o = (k + r) % 2 ? gown(k + r) : tails(k + r + 3);
      stand(out, cam, W2(o, i, "au" + i), Q, { mode: "sit", expr: clap ? "laugh" : "smile", blink: B(i), facing: (stg[0] - cx) * cam.right.x > 0 ? 1 : -1, ...(clap ? { prop: "shake" as const } : {}) }, 1, {}, front, false);
    }
  }
  // ---- 16: today: a worker walks past the tanks; under glass, the one mouldy melon; kids on a visit look in ----
  if (id === 16) {
    walker(out, cam, t, W2(WORKER, 170, "wk"), P, d, 0.8, mv, { expr: "smile_closed", blink: B(170) }, 1, hh(170, 3));
    const c = v3(SPOTS.case);
    backOf(out, cam, W2(kidT(0), 171, "k0"), [c[0] + 0.62, 0, c[2] + 0.35], 0.72);
    backOf(out, cam, W2(kidT(3), 172, "k1"), [c[0] - 0.62, 0, c[2] + 0.4], 0.72);
  }
  void lopeAt; void THREE; void smooth; void SKB; void GREY; void bodyFront; void bodySide; void fxContact; void fxShadow; void faceTo; void atDepth; void off3; void rope; void span; void dyOf;
  return out;
};
