// Our cast as lit flat cards in the 3D world (pool / actor / fx machinery from the bridge, Midway and Nusantara
// shorts) and who walks where in every shot of "The Tower Built in 410 Days": two rival builders in fedoras, the men
// carrying the Chrysler's secret spire, a newsboy, surveyors, the Depression line at the gate, ironworkers (among them
// Mohawk ironworkers from Kahnawake) walking the high steel, a foreman, an accountant with a happy ledger, visitors on
// the deck, the mooring crew at the top, an office worker in an empty corridor, the night janitor switching on the
// lights, one passer-by across four decades, and eleven ironworkers sitting down to lunch on a beam. Generic people
// from period photographs: no likenesses. Walkers are drawn side-on or front-on from their heading against the camera,
// with the stride matched to the apparent ground speed so the feet stay planted.
import * as THREE from "three";
import { Pen, bodyFront, bodySide, Outfit, Expr, FrontOpts, SideOpts, fxContact, fxShadow, perchHip } from "./toon";
import { fxNewspaper, fxTripod, fxLedger, fxBriefcase, fxPail, fxSandwich, fxHatHand, fxBroom, fxBroomLean, fxSpireSection, fxLightPool, fxGlow } from "./fx_ny";
import { FPS, SHOTS, V3, clamp01, Light, rel, AVENUE, CROWN, LOT, FRAME, SITE, ROOF, BASE, DECK, CORR, NIGHTF, RCA,
  WALKS, walkAt, walkDir, walkPhase, walkSense, lopeAt, shotSpan, wt } from "./story";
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

// ---------------- outfits (generic 1930s New Yorkers from period photographs: no likenesses) ----------------
const SKW = ["#f2c9a8", "#e8bf98", "#f0caa0", "#e2b48c", "#f6d2b2"];
const SKB = ["#8a5a3c", "#6e4630", "#9a6a48", "#5e3c28", "#7a4e34"];
const HAIR = ["#2a201a", "#5a3b2a", "#8a5a3a", "#c9a46a", "#3a2a20", "#7a6a5a"];
const SUITC = ["#3a3f4c", "#4a4038", "#2f3a52", "#5a5048", "#34343c", "#62584a"];
const HATC = ["#4a4038", "#3a3a40", "#5a4a3a", "#2e2a2a", "#6a5a48", "#8a7a62"];
const TIES = ["#7a2a2a", "#2a4a7a", "#3a3a3a", "#6a5a2a"];
/** a 1930s suit and a felt fedora (or bare-headed) */
const suit30 = (v: number, hat = true): Outfit => ({ jacket: SUITC[v % 6], pants: SUITC[v % 6], boots: "#171518", tie: TIES[v % 4], shirt: "#f4f1e8",
  hat: hat ? "fedora" : "hair", cap: HATC[v % 6], band: "#1e1b1c", hair: HAIR[v % 6], glasses: v % 4 === 1, skin: v % 7 === 5 ? SKB[1] : SKW[(v + 2) % 5],
  ...(v % 5 === 3 ? { build: "stout" as const } : {}) });
/** the Depression line: worn jackets, caps and battered hats */
const WJ = ["#5a5a62", "#6a5a4a", "#4a5262", "#7a6a58", "#3e4048", "#5e5040"];
const labourer = (v: number): Outfit => ({ jacket: WJ[v % 6], pants: ["#3a3a42", "#4a4038", "#2e3440", "#5a5048"][v % 4], boots: "#2a2420",
  hat: (["newsboy", "flatcap", "fedora"] as const)[v % 3], cap: ["#4a4a50", "#5a4a3a", "#3a3a40", "#6a6050"][v % 4], band: "#2a2622",
  skin: v % 4 === 3 ? SKB[v % 5] : SKW[(v + 1) % 5] });
/** ironworkers in shirtsleeves and braces, caps on (brown = among the Mohawk ironworkers from Kahnawake) */
const SHIRTC = ["#d8d2c2", "#8a9ab0", "#c8b89a", "#e6e0d0", "#9aa08a"];
const iron = (v: number, brown = false): Outfit => ({ jacket: SHIRTC[v % 5], pants: ["#3a4252", "#4a4038", "#2e3036", "#545048"][v % 4], boots: "#2a2420",
  braces: "#2a2420", hat: brown || v % 2 === 0 ? "newsboy" : "flatcap", cap: ["#4a4a50", "#5a4a3a", "#3a3a40", "#6a6050", "#2e2c30"][v % 5],
  hair: "#1d1512", skin: brown ? SKB[(v + 1) % 5] : v % 4 === 3 ? SKB[(v + 2) % 5] : SKW[v % 5] });
const NEWSBOY: Outfit = { jacket: "#7a6248", pants: "#5a5a60", boots: "#2a2220", hat: "newsboy", cap: "#6a6a70", skin: SKW[1], build: "kid" };
const SURVEY: Outfit = { jacket: "#c8b48a", pants: "#6a5a44", boots: "#3a2a20", hat: "fedora", cap: "#8a7a5a", band: "#3a2a20", skin: SKW[3] };
const CHAIN: Outfit = { ...iron(3), hat: "flatcap", cap: "#5a4a3a", skin: SKW[1] };
const FOREMAN: Outfit = { jacket: "#e8e2d2", pants: "#4a4038", boots: "#2a2220", braces: "#3a2a20", tie: "#5a2a2a", shirt: "#e8e2d2", hat: "fedora", cap: "#5a4a3a",
  band: "#1e1b1c", skin: SKW[2], build: "stout" };
const ACCT: Outfit = { ...suit30(1), glasses: true, build: "stout", skin: SKW[4] };
const woman30 = (v: number): Outfit => ({ jacket: ["#8a4a5a", "#4a5a7a", "#6a7a5a"][v % 3], pants: "#3a2a22", boots: "#3a2a22", dress: ["#6a3a4a", "#3a4a6a", "#5a6a4a"][v % 3],
  hat: "sanggul", hair: HAIR[(v + 2) % 6], band: "#c8a46a", skin: SKW[(v + 1) % 5] });
const CREW: Outfit = { jacket: "#3a4252", pants: "#3a4252", boots: "#2a2220", hat: "flatcap", cap: "#3a3a40", skin: SKW[0] };
const CLERK: Outfit = { ...suit30(4), tie: "#7a2a2a" };
const JANITOR: Outfit = { jacket: "#c8c2b0", pants: "#4a5a7a", boots: "#2a2220", bib: "#4a5a7a", hat: "cap", cap: "#4a5a7a", moustache: "#d8d4cc", skin: SKW[0], build: "stout" };
const DOORMAN = (v: number): Outfit => ({ jacket: "#5a2a34", pants: "#2a2a30", boots: "#171518", hat: "cap", cap: "#5a2a34", buttons: "#e8c45a", shirt: "#f4f1e8", skin: v ? SKW[2] : SKB[3] });
const ROOFER: Outfit = { ...suit30(5), jacket: "#e6e0d0", braces: "#3a2a20", tie: "#3a4a6a", skin: SKW[2] };
/** shot 16: the same passer-by in 1931, 1944 (a sailor on leave), 1955 and 1965 (no hat at last) */
const ERA: Outfit[] = [
  { jacket: "#4a4038", pants: "#4a4038", boots: "#171518", tie: "#7a2a2a", shirt: "#f4f1e8", hat: "fedora", cap: "#5a4a3a", band: "#1e1b1c", skin: SKW[3], hair: "#3a2a20" },
  { jacket: "#f4f2ec", pants: "#f4f2ec", boots: "#1e1d22", hat: "dixie", cap: "#f4f2ec", skin: SKW[3], hair: "#3a2a20" },
  { jacket: "#6a6c72", pants: "#6a6c72", boots: "#171518", tie: "#2a3a5a", shirt: "#f4f3ee", hat: "fedora", cap: "#3a3a40", band: "#1e1b1c", skin: SKW[3], hair: "#3a2a20" },
  { jacket: "#b89a6a", pants: "#4a4a52", boots: "#3a2a20", shirt: "#f4f3ee", hat: "hair", hair: "#c8a060", skin: SKW[3], build: "stout" },
];
/** ground height above the set's base level under (x, z): kerbs and pavements are 0.2 m, asphalt 0.04 m */
const dyOf = (id: number) => {
  const set = SHOTS[id - 1].set;
  if (set === "avenue") return (x: number, _z: number) => (Math.abs(Math.abs(x - AVENUE[0]) - 12) <= 3 ? 0.2 : 0.04);
  if (set === "lot") return (_x: number, z: number) => (z - LOT[2] >= 1.5 ? 0.2 : 0.17);
  if (set === "site") return (_x: number, z: number) => { const r = z - SITE[2]; return r >= 8 && r <= 12 ? 0.2 : 0.04; };
  if (set === "base") return (_x: number, z: number) => { const r = z - BASE[2]; return r >= -14.5 && r <= -9.5 ? 0.2 : 0.04; };
  if (set === "deck") return (_x: number, _z: number) => 0.4; // the tower's top cap sits 0.4 m over the deck floor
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

export const stage = (id: number, t: number, cam: CamInfo): Stage => {
  const out: Stage = { places: [], fx: [] };
  const s = SHOTS[id - 1];
  LNAME = s.light; SUN = cam.sun.clone().normalize(); NOBLOB = id === 7 || id === 17; NOCAST = id === 11; DY = dyOf(id); // 11: long shadows would run into the doors
  const [fa, fb] = shotSpan(id), T0 = fa / FPS, T1 = fb / FPS, U = clamp01((t - T0) / Math.max(0.1, T1 - T0));
  const B = (i: number) => lidAt(t, i);
  const facing = (k: number) => (k % 2 ? 1 : -1) as 1 | -1;
  // ---- 1: 1929: two rival builders stride down the avenue toward us, each sizing up the other ----
  if (id === 1) {
    const P = walkAt(1, t), d = walkDir(1), Q = follow(P, d, 0.25, 1.0), up = U > 0.55;
    walker(out, cam, t, W2(suit30(0), 10, "b0"), P, d, 1.25, true, { expr: up ? "grin" : "stern", blink: B(10), look: 0.6, ...(up ? { prop: "point" as const } : {}) });
    walker(out, cam, t, W2(suit30(2), 11, "b1"), Q, d, 1.25, true, { expr: up ? "nervous" : "smile_closed", blink: B(11), look: -0.6 });
    for (let k = 0; k < 3; k++) stand(out, cam, W2(k === 1 ? woman30(k) : suit30(k + 3), 12 + k, "pd" + k), rel(AVENUE, 13.4 - k * 1.7, 0, 15 + k * 3.5), { mode: "stand", expr: "smile", blink: B(12 + k), facing: facing(k) });
  }
  // ---- 2: inside the Chrysler crown: two men carry a section of the secret spire toward the hoisting shaft ----
  if (id === 2) {
    const P = walkAt(2, t), d = walkDir(2), Q = follow(P, d, 2.3, 0);
    walker(out, cam, t, W2(iron(1), 20, "sp0"), P, d, 0.9, true, { expr: "nervous", blink: B(20) }, 1, 0, true);
    walker(out, cam, t, W2(iron(2), 21, "sp1"), Q, d, 0.9, true, { expr: "smile_closed", blink: B(21) }, 1, 0.5, true);
    carry(out, cam, "spire", 600, 160, (p) => fxSpireSection(p, SKW[1]), [(P[0] + Q[0]) / 2, P[1], (P[2] + Q[2]) / 2], 1.0, 3.0, 0.8, 0.3, 0);
    stand(out, cam, W2(suit30(0), 22, "boss"), rel(CROWN, 3.4, 0, 1.2), { mode: "stand", expr: "stern", blink: B(22), facing: -1, prop: "crossed" });
    stand(out, cam, W2(iron(4), 23, "crib"), rel(CROWN, -4.2, 0, 4.0), { mode: "stand", expr: "smile_closed", blink: B(23), facing: 1, prop: "hands" });
  }
  // ---- 4: its record lasted less than a year: a newsboy runs toward us with the paper, the Chrysler behind ----
  if (id === 4) {
    const P = walkAt(4, t), d = walkDir(4), Q = follow(P, d, 2.8, -0.9);
    walker(out, cam, t, W2(NEWSBOY, 40, "nb"), P, d, 1.3, true, { expr: "laugh", blink: B(40) }, 1, undefined, true);
    carry(out, cam, "paper" + NEWSBOY.skin, 240, 200, (p) => fxNewspaper(p, NEWSBOY.skin!), P, 0.7, 0.46, 0.38, 0.24, 0);
    walker(out, cam, t, W2(suit30(5), 41, "rd"), Q, d, 1.3, true, { expr: "neutral", blink: B(41) }, 1, undefined, true);
    carry(out, cam, "paper" + suit30(5).skin, 240, 200, (p) => fxNewspaper(p, suit30(5).skin!), Q, 1.4, 0.56, 0.47, 0.24, 0);
    for (let k = 0; k < 3; k++) stand(out, cam, W2(k === 2 ? woman30(2) : suit30(k + 1), 42 + k, "av" + k), rel(AVENUE, -12.8 + k * 1.5, 0, 158 + k * 3), { mode: "stand", expr: "smile", blink: B(42 + k), facing: facing(k + 1) });
  }
  // ---- 5: March 1930: surveyors walk the empty lot at Fifth and 34th ----
  if (id === 5) {
    const P = walkAt(5, t), d = walkDir(5), Q = follow(P, d, 1.7, 0.5), sf = screenFwd(cam, d);
    walker(out, cam, t, W2(SURVEY, 50, "sv"), P, d, 1.1, true, { expr: "smile_closed", blink: B(50) }, 1, undefined, true);
    carry(out, cam, "tripod", 160, 420, fxTripod, P, 0.8, 0.5, 1.3, 0.24, 0.24 * sf);
    const v5 = walker(out, cam, t, W2(CHAIN, 51, "ch"), Q, d, 1.1, true, { expr: "smile", blink: B(51) }, 1, undefined, true);
    held(out, cam, v5, "ledger" + CHAIN.skin, 200, 150, (p) => fxLedger(p, CHAIN.skin!), Q, d, 0.36, 0.27);
    stand(out, cam, W2(suit30(0), 52, "own"), rel(LOT, -2.5, 0, 34), { mode: "stand", expr: "grin", blink: B(52), facing: 1, prop: "point" });
    stand(out, cam, W2(suit30(2), 53, "own2"), rel(LOT, -0.6, 0, 35), { mode: "stand", expr: "smile_closed", blink: B(53), facing: -1, prop: "crossed" });
  }
  // ---- 6: the Depression: the line of men comes in through the gate toward us; a foreman counts them in ----
  if (id === 6) {
    const P = walkAt(6, t), d = walkDir(6);
    for (let i = 0; i < 16; i++) {
      const back = i * 1.25 + (i % 3) * 0.12, side = i % 2 ? 0.38 : -0.32;
      walker(out, cam, t, W2(labourer(i), 60 + i, "ln" + i), follow(P, d, back, side), d, 1.1, true, { expr: (["smile_closed", "neutral", "smile", "nervous"] as Expr[])[i % 4], blink: B(60 + i) }, 1, hh(i, 4));
    }
    stand(out, cam, W2(FOREMAN, 77, "fg"), rel(LOT, 1.25, 0, 7.6), { mode: "stand", expr: "stern", blink: B(77), facing: -1, prop: "point" });
  }
  // ---- 7: walking the high steel at 250 m, unbothered ----
  if (id === 7) {
    const P = walkAt(7, t), d = walkDir(7);
    walker(out, cam, t, W2(iron(0, true), 70, "mh0"), P, d, 0.9, true, { expr: "smile_closed", blink: B(70) });
    walker(out, cam, t, W2(iron(3, true), 71, "mh1"), follow(P, d, 2.2, 0), d, 0.9, true, { expr: "whistle", blink: B(71) }, 1, 0.37);
  }
  // ---- 8: the steel arrives just in time and goes straight up: the foreman walks the truck as the beam rises ----
  if (id === 8) {
    const P = walkAt(8, t), d = walkDir(8);
    const v8 = walker(out, cam, t, W2(FOREMAN, 80, "fm"), P, d, 1.1, true, { expr: U > 0.4 ? "grin" : "smile_closed", blink: B(80) }, 1, undefined, true);
    held(out, cam, v8, "ledger" + FOREMAN.skin, 200, 150, (p) => fxLedger(p, FOREMAN.skin!), P, d, 0.36, 0.27);
    stand(out, cam, W2(iron(4), 81, "tb"), rel(SITE, 3.6, 1.35, 1.7), { mode: "stand", expr: "smile", blink: B(81), facing: -1, prop: "point" });
    stand(out, cam, W2(iron(2), 82, "tb2"), rel(SITE, 9.5, 0, 10.6), { mode: "stand", expr: "smile_closed", blink: B(82), facing: 1 });
  }
  // ---- 9: across 34th Street the frame climbs floor by floor; a man crossing his roof does a double take ----
  if (id === 9) {
    const P = walkAt(9, t), d = walkDir(9);
    const v9 = walker(out, cam, t, W2(ROOFER, 90, "rf"), P, d, 1.0, true, { expr: U > 0.5 ? "shock" : "smile_closed", blink: B(90) }, 1, undefined, true);
    held(out, cam, v9, "paper" + ROOFER.skin, 240, 200, (p) => fxNewspaper(p, ROOFER.skin!), P, d, 0.42, 0.35);
    stand(out, cam, W2(woman30(1), 91, "lw"), rel(ROOF, 6.5, 0, 4.5), { mode: "stand", expr: U > 0.4 ? "shock" : "smile", blink: B(91), facing: 1 });
  }
  // ---- 10: 410 days: ironworkers walk down the avenue toward us, the finished tower over everything behind them ----
  if (id === 10) {
    const P = walkAt(10, t), d = walkDir(10);
    const V10: [number, number][] = [[0, 0], [1.0, 1.05], [1.1, -1.1], [2.3, 0.45]];
    for (let i = 0; i < 4; i++) walker(out, cam, t, W2(iron(i + 5, i === 0), 100 + i, "wk" + i), follow(P, d, V10[i][0], V10[i][1]), d, 1.1, true,
      { expr: (["grin", "laugh", "smile", "grin"] as Expr[])[i], blink: B(100 + i), ...(i === 2 && U > 0.45 ? { prop: "point" as const } : {}) }, 1, hh(i, 6));
  }
  // ---- 11: under budget: the accountant walks out of the lobby hugging a happy ledger ----
  if (id === 11) {
    const P = walkAt(11, t), d = walkDir(11);
    const v11 = walker(out, cam, t, W2(ACCT, 110, "acct"), P, d, 1.0, true, { expr: "grin", blink: B(110) }, 1, undefined, true);
    held(out, cam, v11, "ledger" + ACCT.skin, 200, 150, (p) => fxLedger(p, ACCT.skin!), P, d, 0.4, 0.3);
    stand(out, cam, W2(DOORMAN(0), 111, "dm0"), rel(BASE, -0.5, 0, -9.85), { mode: "stand", expr: "smile", blink: B(111), facing: 1 });
    stand(out, cam, W2(DOORMAN(1), 112, "dm1"), rel(BASE, 3.4, 0, -9.85), { mode: "stand", expr: "shock", blink: B(112), facing: -1, prop: "crossed" });
  }
  // ---- 12: the 86th-floor deck: a couple walks toward us; he points at an airship far out over the city ----
  if (id === 12) {
    const P = walkAt(12, t), d = walkDir(12), tp = wt(10, "airships") - 0.5, pt = t > tp;
    walker(out, cam, t, W2(suit30(3), 120, "vis"), P, d, 1.0, true, { expr: pt ? "grin" : "smile_closed", blink: B(120), ...(pt ? { prop: "point" as const } : {}) });
    walker(out, cam, t, W2(woman30(0), 121, "vis2"), follow(P, d, 0.5, -0.8), d, 1.0, true, { expr: pt ? "laugh" : "smile", blink: B(121) });
  }
  // ---- 13: one held on, for three minutes (insert): the airship at the mast, two tiny visitors at the parapet ----
  if (id === 13) {
    for (let k = 0; k < 2; k++) stand(out, cam, W2(k ? woman30(0) : suit30(3), 130 + k, "tiny" + k), rel(DECK, -6 + k * 0.7, 0, -11.2), { mode: "stand", expr: "shock", blink: B(130 + k), facing: facing(k) });
  }
  // ---- 14: the Empty State Building: one clerk whistles down an empty corridor ----
  if (id === 14) {
    const P = walkAt(14, t), d = walkDir(14);
    walker(out, cam, t, W2(CLERK, 140, "clerk"), P, d, 1.1, true, { expr: "whistle", blink: B(140) });
    carry(out, cam, "brief", 200, 170, (p) => fxBriefcase(p), P, 0.62, 0.42, 0.36, 0.12, 0.25); // handle under his own hand
  }
  // ---- 15: lights on in empty floors: the night janitor walks the window wall, switching on every lamp ----
  if (id === 15) {
    const P = walkAt(15, t), d = walkDir(15);
    const v15 = walker(out, cam, t, W2(JANITOR, 150, "jan"), P, d, 1.25, true, { expr: "whistle", blink: B(150) }, 1, undefined, true);
    { const sf = screenFwd(cam, d); carry(out, cam, "broomlean", 220, 380, fxBroomLean, P, 0.57, v15.side && sf < 0 ? -0.66 : 0.66, 1.14, 0.22, 0.26 * sf); } // handle at his hand
    for (let k = 0; k < 14; k++) {
      const lx = NIGHTF[0] - 11.1 + k * 1.4 + 0.6;
      if (P[0] <= lx - 0.3) continue;
      out.fx.push({ key: "pool", cw: 256, ch: 256, draw: fxLightPool, x: lx, y: 0.03, z: NIGHTF[2] + 6.6, w: 2.6, h: 2.6, flat: true, rot: 0, soft: true, opacity: 1, glow: 1 });
      out.fx.push({ key: "glow", cw: 128, ch: 128, draw: fxGlow, x: lx, y: 3.06, z: NIGHTF[2] + 6.6, w: 0.75, h: 0.75, soft: true, opacity: 1, glow: 1.2, nofog: true });
    }
  }
  // ---- 16: tallest for almost forty years: one passer-by, decade after decade (1931, 1944, 1955, 1965) ----
  if (id === 16) {
    const P = walkAt(16, t), d = walkDir(16), e = Math.min(3, Math.floor(U * 4));
    walker(out, cam, t, W2(ERA[e], 160, "era" + e), P, d, 1.15, true, { expr: (["smile_closed", "grin", "smile", "whistle"] as Expr[])[e], blink: B(160) });
  }
  // ---- 17: lunch on a beam: eleven ironworkers walk out along it, sit down one after another, unwrap lunch ----
  if (id === 17) {
    const P = walkAt(17, t), d = walkDir(17), w = WALKS[17], ts = T0 + w.stop! / w.v, mv = walkSense(17, t) !== 0;
    for (let i = 0; i < 11; i++) {
      const o = iron(i + 1, i === 3 || i === 7), who = W2(o, 170 + i, "lb" + i), Q = follow(P, d, i * 0.86, 0), sitAt = ts + 0.1 + i * 0.07;
      if (t < sitAt) {
        const vv = walker(out, cam, t, who, Q, d, 1.0, mv, { expr: "smile_closed", blink: B(170 + i) }, 1, hh(i, 8), true);
        held(out, cam, vv, "pail" + o.skin, 160, 160, (p) => fxPail(p, o.skin!), Q, d, 0.3, 0.3);
        continue;
      }
      const hip = perchHip(o, ((170 + i) % 7) + 1) * SU, eat = t > sitAt + 0.35, [cx, cz] = toCam(cam, Q);
      stand(out, cam, who, [Q[0] + cx * 0.2, Q[1] - hip, Q[2] + cz * 0.2],
        { mode: "perch", expr: (["grin", "laugh", "smile", "smile_closed"] as Expr[])[i % 4], blink: B(170 + i), ...(eat ? { prop: "hands" as const } : {}) }, 1, {}, front, false);
      if (eat) carry(out, cam, "sand" + o.skin, 200, 120, (p) => fxSandwich(p, o.skin!), Q, 0.3, 0.34, 0.2, 0.42, 0);
      out.fx.push({ key: "pailbeam", cw: 160, ch: 160, draw: (p) => fxPail(p), x: Q[0] + cam.right.x * 0.38 + cx * 0.1, y: Q[1] + 0.13, z: Q[2] + cam.right.z * 0.38 + cz * 0.1, w: 0.26, h: 0.26 });
    }
  }
  return out;
};
