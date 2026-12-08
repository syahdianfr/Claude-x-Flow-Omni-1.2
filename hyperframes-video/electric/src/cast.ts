// Our cast as lit flat cards in the 3D world (pool / actor / fx machinery from the bridge, Midway and Nusantara
// shorts) and who walks where in every shot of "Like Amber": a Greek man with a lump of amber on a headland and at a
// threshing floor (the straw leaps up), a man in a ruff passing a market stall's amber trick, a clergyman walking a
// line of 180 royal guards with a Leyden jar (they all jump), a ring of 200 monks, a man and his grown son flying a
// kite in a thunderstorm, a passer-by in a night street when lightning hits a roof rod, a scholar stacking discs into a
// battery, an experimenter with a magnet and a coil, a kid stirring a paddling pool, New Yorkers as the lamps come on
// in 1882, a family on a country road, an engineer in a turbine hall, a kid rubbing a balloon on their hair at a party.
// Generic people: no likenesses.
import * as THREE from "three";
import { Pen, bodyFront, bodySide, bodyBack, Outfit, Expr, FrontOpts, SideOpts, fxContact, fxShadow } from "./toon";
import { fxSmoke, fxGlint, fxFlash } from "./fx_hubble";
import { fxRope, fxRod, fxAmber, fxLeap, fxJar, fxSpark, fxBolt, fxKite, fxString, fxKey, fxRain, fxDiscs, fxMagnet, fxStick, fxBalloon, fxGoat } from "./fx_electric";
import { FPS, SHOTS, V3, clamp01, Light, rel, smooth, GREECE, FLOOR, TOWN, RUSSIA, PALACE, STUDY, LAB, HALL, PARTY, MEADOW, STORM, GARDEN, COUNTRY, NY,
  RING, RING_N, RING_R, GUARD_N, GUARD_DX, GUARD_X0, GUARD_ROWS, KING, hop,
  WALKS, walkAt, walkDir, walkPhase, walkSense, lopeAt, shotSpan, T_PULL, T_SHOCK, T_JUMP, T_MONKS, T_SPARK, T_BOLT, T_WAS, T_BATT, T_PUSH, T_NEEDLE, T_LAMPS, T_LIKE } from "./story";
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
const SKM = ["#e2b088", "#d8a47a", "#e8ba90", "#cc9a70"];   // Mediterranean
const HAIR = ["#2a201a", "#5a3b2a", "#8a5a3a", "#c9a46a", "#3a2a20", "#7a6a5a", "#1a1614"];
const GREY = ["#d8d8d4", "#c4c4c0", "#e8e6e0", "#b0aeaa"];
const POWDER = "#f2efe6";
const skinOf = (v: number) => (v % 5 === 2 ? SKB[v % 5] : SKW[v % 5]);
/** ancient Greece: a knee-length wool chiton, a cloak over one shoulder (scarf), sandals; beards */
const greek = (v: number): Outfit => ({ jacket: ["#efe6d2", "#e2d4b4", "#d8c8a8", "#c8b494"][v % 4], dress: ["#efe6d2", "#e2d4b4", "#d8c8a8", "#c8b494"][v % 4], pants: SKM[v % 4], boots: "#8a6a4a",
  hat: "hair", hair: HAIR[(v + 4) % 7], skin: SKM[v % 4], ...(v % 3 !== 2 ? { beard: HAIR[(v + 4) % 7] } : {}), scarf: ["#a8442e", "#3a5a8a", "#6a7a3a"][v % 3] });
/** the amber man: grey hair, clean-shaven (a beard the colour of the hair closes the face into a balaclava) */
const AMBERMAN = (): Outfit => ({ ...greek(0), hair: GREY[3], beard: undefined });
const greekWoman = (v: number): Outfit => ({ jacket: ["#e8d8b8", "#c8a8a0", "#a8b8c8"][v % 3], dress: ["#e8d8b8", "#c8a8a0", "#a8b8c8"][v % 3], pants: SKM[v % 4], boots: "#8a6a4a", hat: "hijab", cap: ["#f2ead8", "#d8c8a8"][v % 2], skin: SKM[(v + 1) % 4] });
/** the 1600s: doublets, breeches, wide-brimmed felt hats; a white ruff (scarf) */
const c17 = (v: number): Outfit => ({ jacket: ["#6a2a2a", "#2a3a5a", "#3a4a2a", "#5a4a3a"][v % 4], pants: ["#2a2a30", "#4a3a2a", "#3a3a44"][v % 3], boots: "#2a2018", hat: v % 2 ? "widebrim" : "flatcap", cap: ["#2a2a2e", "#4a3a2a", "#2a2a3a"][v % 3], band: "#c8a24a",
  hair: HAIR[(v + 1) % 7], skin: skinOf(v + 1), scarf: "#f8f4ea", ...(v % 3 === 0 ? { beard: HAIR[(v + 1) % 7] } : {}) });
const c17w = (v: number): Outfit => ({ jacket: ["#7a3a3a", "#3a4a6a", "#5a5a3a"][v % 3], dress: ["#7a3a3a", "#3a4a6a", "#5a5a3a"][v % 3], pants: "#2a2a30", boots: "#2a2018", hat: "bonnet", hair: HAIR[(v + 2) % 7], skin: skinOf(v + 3), scarf: "#f8f4ea" });
/** the French Guards of 1746: blue coats, red facings, white breeches, black gaiters, a black tricorne over a powdered wig */
const guard = (v: number): Outfit => ({ jacket: "#2a3a7a", lapel: "#c8352c", pants: "#efeadc", boots: "#1e1d22", hat: "tricorne", cap: "#1e1d22", hair: POWDER, rolls: POWDER, skin: skinOf(v), buttons: "#e8c860" });
/** the clergyman: a black cassock, white bands at the throat, a powdered wig */
const ABBE: Outfit = { jacket: "#1e1d22", dress: "#1e1d22", pants: "#1e1d22", boots: "#141316", hat: "wig", hair: POWDER, rolls: POWDER, skin: SKW[1], scarf: "#f8f4ea" };
/** the king: a royal-blue coat with gold facings, a white sash, a powdered wig and a small gold crown */
const KINGO: Outfit = { jacket: "#2a4ab8", lapel: "#e8c860", pants: "#efeadc", boots: "#1e1d22", hat: "wig", hair: POWDER, rolls: POWDER, skin: SKW[4], crown: "#e8b84a", sash: "#efeadc", build: "stout" };
const courtier = (v: number): Outfit => v % 2 ? { jacket: ["#c8a0b8", "#a8c0a0", "#e8d0a0"][v % 3], dress: ["#c8a0b8", "#a8c0a0", "#e8d0a0"][v % 3], pants: "#efeadc", boots: "#3a2a2a", hat: "wig", hair: POWDER, skin: SKW[v % 5] }
  : { jacket: ["#8a3a5a", "#3a6a5a", "#6a4a8a"][v % 3], lapel: "#e8c860", pants: "#efeadc", boots: "#1e1d22", hat: "wig", hair: POWDER, rolls: POWDER, skin: SKW[(v + 2) % 5] };
/** a Carthusian monk: a white habit and hood */
const monk = (v: number): Outfit => ({ jacket: "#f2efe6", dress: "#f2efe6", pants: "#f2efe6", boots: "#2a2420", hat: "hijab", cap: "#ece8dc", skin: skinOf(v), ...(v % 4 === 1 ? { beard: "#5a4a3a" } : {}) });
/** colonial Pennsylvania, 1752: an older man in a brown coat (long grey hair), his grown son in blue with a tricorne */
const ELDER: Outfit = { jacket: "#6a4a32", pants: "#5a3a2a", boots: "#2a2018", hat: "hair", hair: GREY[1], skin: SKW[3], scarf: "#f2efe6", build: "stout" };
const SON: Outfit = { jacket: "#3a4a6a", pants: "#efeadc", boots: "#2a2018", hat: "tricorne", cap: "#2a2420", hair: HAIR[1], rolls: HAIR[1], skin: SKW[0], scarf: "#f2efe6" };
/** a greatcoat and tricorne, 1753 (St Petersburg, night) */
const c18 = (v: number): Outfit => ({ jacket: ["#3a3a44", "#4a3a2e", "#2e3a3a"][v % 3], pants: "#2a2a30", boots: "#1e1a18", hat: "tricorne", cap: "#1e1d22", hair: HAIR[v % 7], rolls: HAIR[v % 7], skin: skinOf(v), scarf: "#e8e2d4" });
/** 1800 / 1831: a dark tailcoat, a white cravat */
const scholar = (v: number): Outfit => ({ jacket: ["#2a2a34", "#2a2420", "#3a2e2a"][v % 3], pants: ["#4a4038", "#2a2a30", "#5a4a3a"][v % 3], boots: "#1e1a18", hat: "hair", hair: HAIR[(v + 4) % 7], skin: skinOf(v + 1), scarf: "#f8f4ea", ...(v === 1 ? { moustache: undefined } : {}) });
/** New York, 1882: frock coats, bowlers and top hats; long skirts and bonnets */
const ny82 = (v: number): Outfit => v % 3 === 1 ? { jacket: ["#5a3a4a", "#3a4a5a", "#6a5a3a"][v % 3], dress: ["#5a3a4a", "#3a4a5a", "#6a5a3a"][v % 3], pants: "#2a2a30", boots: "#1e1a18", hat: "bonnet", hair: HAIR[(v + 2) % 7], skin: skinOf(v + 2) }
  : { jacket: ["#2a2a30", "#3a3430", "#2e3440"][v % 3], pants: ["#3a3a40", "#4a4038"][v % 2], boots: "#1e1a18", hat: v % 2 ? "tophat" : "fedora", cap: "#1e1d22", hair: HAIR[v % 7], skin: skinOf(v), ...(v % 4 === 0 ? { moustache: HAIR[v % 7] } : {}) };
/** today: hoodies, puffer jackets, sneakers */
const today = (v: number): Outfit => ({ jacket: ["#2a2a30", "#6a7a8a", "#c8602a", "#3a5a4a", "#e8e4dc", "#5a4a7a"][v % 6], pants: ["#2a2a34", "#3a4a6a", "#6a6a70"][v % 3], boots: ["#f2f0ea", "#2a2420"][v % 2],
  hat: "hair", hair: HAIR[(v + 5) % 7], skin: skinOf(v + 5), ...(v % 5 === 2 ? { glasses: true } : {}) });
const kidT = (v: number): Outfit => ({ ...today(v + 2), jacket: ["#e8483a", "#3a8ad8", "#f2c43a", "#4ac87a", "#e86a9a"][v % 5], build: "kid" });
/** a power-station engineer: an orange coverall with reflective bands, a white hard hat */
const ENG = (v: number): Outfit => ({ jacket: "#e8742a", pants: "#2e3a52", boots: "#2a2420", stripes: "#e8e8e0", hat: "hardhat", cap: "#f2f2ee", skin: skinOf(v + 2), hair: HAIR[v % 7] });

/** ground height above the set's base level under (x, z) */
const dyOf = (id: number) => {
  const set = SHOTS[id - 1].set;
  if (set === "greece") return (x: number, z: number) => (Math.hypot(x - FLOOR[0], z - FLOOR[2]) < 5.2 ? 0.1 : 0.0);
  if (set === "ny") return (_x: number, z: number) => (Math.abs(Math.abs(z - NY[2]) - 6.6) <= 1.4 ? 0.15 : 0);
  if (set === "country") return (x: number, _z: number) => (Math.abs(x - COUNTRY[0]) < 3 ? 0.04 : 0);
  if (set === "inside") return (x: number, z: number) => (Math.abs(z - PALACE[2] + 0.5) < 1.0 && Math.abs(x - PALACE[0] + 1) < 20 ? 0.022 : 0);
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
/** sheets of rain around the camera, falling */
const rain = (out: Stage, cam: CamInfo, t: number, n = 7) => {
  const f = cam.pos;
  for (let k = 0; k < n; k++) { const a = hh(k, 41) * 2.4 - 1.2, d = 3 + k * 1.6, fx = Math.sin(a) * d, fz = Math.cos(a) * d, fall = ((t * 9 + hh(k, 42) * 12) % 12);
    const [cx, cz] = [cam.right.z, -cam.right.x]; // the camera's horizontal forward
    out.fx.push({ key: "rain" + (k % 4), cw: 256, ch: 512, draw: (p) => fxRain(p, k % 4), x: f.x + cam.right.x * fx + cx * fz, y: f.y + 3 - fall + 6, z: f.z + cam.right.z * fx + cz * fz, w: 3 + d * 0.5, h: 6 + d, soft: true, opacity: 0.3, glow: 1.05, nofog: true });
    out.fx.push({ key: "rain" + ((k + 2) % 4), cw: 256, ch: 512, draw: (p) => fxRain(p, (k + 2) % 4), x: f.x + cam.right.x * fx + cx * fz, y: f.y + 3 - fall - 6, z: f.z + cam.right.z * fx + cz * fz, w: 3 + d * 0.5, h: 6 + d, soft: true, opacity: 0.3, glow: 1.05, nofog: true }); }
};
/** where the kite flies (storm shots) */
const kiteAt = (t: number, id = 7): V3 => rel(STORM, (id === 8 ? 3 : -4) + 1.0 * Math.sin(t * 0.7), 13 + 1.0 * Math.sin(t * 1.2), 22 + 0.8 * Math.cos(t * 0.5));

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

  // ---- 1: a Greek headland: a man walks down the path toward us holding up a lump of amber to the sun ----
  if (id === 1) {
    const o = AMBERMAN();
    walker(out, cam, t, W2(o, 10, "gr"), P, d, 0.8, true, { expr: "smile", blink: B(10), prop: "hands", headTilt: 0.12 }, 1, hh(10, 3));
    carry(out, cam, "amber" + o.skin, 160, 180, (p) => fxAmber(p, o.skin!, 1), P, 0.92, 0.26, 0.29, 0.3, 0);
    walker(out, cam, t, W2(greekWoman(1), 11, "gw"), follow(P, d, 2.2, -0.9), d, 0.8, true, { expr: "smile_closed", blink: B(11) }, 1, hh(11, 3));
    const gq = rel(GREECE, 3.4, 0, 11.5);
    out.fx.push({ key: "goat" + (Math.floor(t * 3) % 2), cw: 260, ch: 200, draw: (p) => fxGoat(p, Math.floor(t * 3) % 2), x: gq[0], y: 0.45, z: gq[2], w: 0.95, h: 0.73 });
    blob(out, gq[0], 0, gq[2], 1.2);
    backOf(out, cam, W2(greek(3), 12, "g3"), rel(GREECE, 17, 0, 19.5)); stand(out, cam, W2(greekWoman(2), 13, "g4"), rel(GREECE, 21, 0, 19.0), { mode: "stand", expr: "smile", blink: B(13), facing: -1 });
  }
  // ---- 2: the threshing floor: rubbing the amber on his cloak; held to the straw, the straw leaps up to it ----
  if (id === 2) {
    const o = AMBERMAN(), low = t >= T_PULL - 0.7;
    if (mv && !low) { const vw = walker(out, cam, t, W2(o, 20, "gr"), P, d, WALKS[2].v, true, { expr: "smile_closed", blink: B(20) }, 1, hh(20, 3), true);
      const rub = Math.sin(t * 14) * 0.07; held(out, cam, vw, "amberR" + o.skin, 160, 180, (p) => fxAmber(p, o.skin!), [P[0] + d[0] * rub, P[1] + 0.5 * rub, P[2]], d, 0.24, 0.27, 1.02); }
    else if (mv) {
      walker(out, cam, t, W2(o, 20, "gr"), P, d, WALKS[2].v, true, { expr: t >= T_PULL + 0.25 ? "shock" : "smile", blink: B(20), prop: "hands", headTilt: 0.15 }, 1, hh(20, 3));
      const am = off3(cam, P, 0.12 * screenFwd(cam, d), 0, 0.34); carry(out, cam, "amberD" + o.skin, 160, 180, (p) => fxAmber(p, o.skin!, 0.5), am, 0.92, 0.24, 0.27, 0);
      if (t >= T_PULL) { const u = clamp01((t - T_PULL) / 0.9), qu = Math.round(u * 24) / 24, sp = off3(cam, P, 0.12 * screenFwd(cam, d), 0, 0.42);
        out.fx.push({ key: "straw" + qu, cw: 128, ch: 512, draw: (p) => fxLeap(p, qu, "straw", 3), x: sp[0], y: 0.45 + DY(sp[0], sp[2]), z: sp[2], w: 0.36, h: 0.9 }); }
    }
    else {
      stand(out, cam, W2(o, 20, "gr"), P, { mode: "stand", expr: t >= T_PULL + 0.25 ? "shock" : "smile", blink: B(20), prop: "hands", facing: screenFwd(cam, d) > 0 ? 1 : -1, headTilt: 0.18 });
      const am = off3(cam, P, 0, 0, 0.32);
      carry(out, cam, "amberD" + o.skin, 160, 180, (p) => fxAmber(p, o.skin!, 0.4), am, 1.0, 0.24, 0.27, 0);
      const u = clamp01((t - T_PULL) / 0.9), qu = Math.round(u * 24) / 24, sp = off3(cam, P, 0, 0, 0.4);
      out.fx.push({ key: "straw" + qu, cw: 128, ch: 512, draw: (p) => fxLeap(p, qu, "straw", 3), x: sp[0], y: 0.5 + DY(sp[0], sp[2]), z: sp[2], w: 0.36, h: 0.98 });
    }
    const gq = rel(FLOOR, -2.6, 0, 1.6);
    out.fx.push({ key: "goatF" + (Math.floor(t * 3) % 2), cw: 260, ch: 200, draw: (p) => fxGoat(p, Math.floor(t * 3) % 2), x: gq[0], y: 0.55, z: gq[2], w: 0.95, h: 0.73 }); blob(out, gq[0], 0.1, gq[2], 1.2);
    stand(out, cam, W2(greekWoman(0), 21, "gw2"), rel(FLOOR, -3.8, 0, 3.2), { mode: "stand", expr: t >= T_PULL + 0.4 ? "laugh" : "smile", blink: B(21), facing: -1 });
    stand(out, cam, W2({ ...greek(4), build: "kid" }, 22, "gk"), rel(FLOOR, -1.6, 0, 3.6), { mode: "stand", expr: t >= T_PULL + 0.3 ? "shock" : "smile", blink: B(22), facing: 1 }, 0.72);
  }
  // ---- 3: a market square, two thousand years on: the same trick at a stall; a man in a ruff walks past ----
  if (id === 3) {
    walker(out, cam, t, W2(c17(1), 30, "ruff"), P, d, 0.85, true, { expr: "smile_closed", blink: B(30) }, 1, hh(30, 3));
    const st = v3(SPOTS.stall), pf = c17(0);
    const tp: V3 = [st[0] + 0.1, 0, st[2] + 0.75], am = off3(cam, tp, 0.42, 0, 0.15);
    stand(out, cam, W2(pf, 31, "perf"), tp, { mode: "stand", expr: "grin", blink: B(31), prop: "point", facing: 1 });
    const u = ((t - T0) * 0.55) % 1, qu = Math.round(Math.min(1, u * 1.6) * 20) / 20;
    carry(out, cam, "amberS" + pf.skin, 160, 180, (p) => fxAmber(p, pf.skin!, 0.3), am, 1.4, 0.36, 0.4, 0);
    out.fx.push({ key: "feath" + qu, cw: 128, ch: 512, draw: (p) => fxLeap(p, qu, "straw", 5), x: am[0], y: 1.04, z: am[2], w: 0.5, h: 0.8 });
    const KIDS: [number, number, number][] = [[-0.7, 1.7, 0.72], [0.4, 1.6, 0.72], [1.2, 1.8, 0.75]];
    KIDS.forEach(([x, z, sc], k) => backOf(out, cam, W2({ ...c17(k + 3), build: "kid", hat: "hair" }, 32 + k, "k" + k), rel(TOWN, x + 0.3, 0, z), sc));
    stand(out, cam, W2(c17w(1), 36, "w1"), rel(TOWN, -4.4, 0, 2.4),   // left of his path: he never walks across her
      { mode: "stand", expr: "laugh", blink: B(36), facing: 1, wave: Math.sin(t * 9) * 0.5 });
    passersX(3, TZ(7.6), TZ(8.6), TOWN[0] + 9, 7, 0.8, 37, (k) => (k % 2 ? c17w(k) : c17(k + 5)));
  }
  // ---- 4: the palace gallery: the clergyman walks the line of 180 guards with his jar, toward the king ----
  // ---- 5: they all jump at the same moment ----
  if (id === 4 || id === 5) {
    const jump = id === 5 ? hop(t, T_JUMP - 0.06, 0.8) + hop(t, T_JUMP + 0.46, 0.22) : 0, after = id === 5 && t >= T_JUMP;
    for (let r = 0; r < 3; r++) for (let i = 0; i < GUARD_N; i++) {
      const g: V3 = [PALACE[0] + GUARD_X0 + i * GUARD_DX + (r === 1 ? GUARD_DX / 2 : 0), 0, PALACE[2] + GUARD_ROWS[r]], dd = near(g), k = r * GUARD_N + i;
      const first = id === 4 && r === 0 && i < 4 && t >= T_SHOCK + 0.06 * i;
      stand(out, cam, W2(guard(k % 5), 400 + (k % 5), "gd" + (k % 5)), [g[0], jump, g[2]], { mode: "stand", expr: jump > 0.02 || first ? "shock" : after ? "dazed" : "neutral", blink: dd < 7 ? B(400 + k) : 0 }, 1, {}, front, dd < 30);
    }
    const o = ABBE;
    if (id === 4) {
      if (mv) { const vw = walker(out, cam, t, W2(o, 40, "abbe"), P, d, 0.9, true, { expr: "smile_closed", blink: B(40) }, 1, hh(40, 3), true); held(out, cam, vw, "jar" + o.skin, 140, 240, (p) => fxJar(p, o.skin!), P, d, 0.24, 0.41, 1.02); }
      else { stand(out, cam, W2(o, 40, "abbe"), P, { mode: "stand", expr: t >= T_SHOCK ? "grin" : "smile", blink: B(40), prop: "point", facing: screenFwd(cam, d) > 0 ? 1 : -1 });
        const jar = off3(cam, P, 0.38 * screenFwd(cam, d), 1.05, 0.2); carry(out, cam, "jar" + o.skin, 140, 240, (p) => fxJar(p, o.skin!), jar, 0, 0.24, 0.41, 0);
        if (t >= T_SHOCK && t < T_SHOCK + 0.3) { const g0: V3 = [PALACE[0] + GUARD_X0, 0.95, PALACE[2] + GUARD_ROWS[0] - 0.2]; span(out, cam, "spark" + (Math.floor(t * 20) % 3), 96, 256, (p) => fxSpark(p, Math.floor(t * 20) % 3), [jar[0], jar[1] + 0.2, jar[2]], g0, 0.16, { soft: true, opacity: 1, glow: 2.2, nofog: true }); } }
    } else {
      const ab = WALKS[4], end: V3 = [ab.p0[0] - ab.stop!, 0, ab.p0[2]];
      stand(out, cam, W2(o, 40, "abbe"), end, { mode: "stand", expr: after ? "grin" : "smile", blink: B(40), facing: 1 });
      if (jump > 0.02) for (let k = 0; k < 9; k++) { const i = Math.floor(hh(k, 7) * GUARD_N), r = k % 3, g: V3 = [PALACE[0] + GUARD_X0 + i * GUARD_DX, 1.0 + jump, PALACE[2] + GUARD_ROWS[r] - 0.15];
        out.fx.push({ key: "glint", cw: 128, ch: 128, draw: (p) => fxGlint(p, "#cfe0ff"), x: g[0], y: g[1], z: g[2], w: 0.5, h: 0.5, soft: true, opacity: 0.9, glow: 2.0, nofog: true }); }
    }
    stand(out, cam, W2(KINGO, 41, "king"), [KING[0] + 0.1, 0.1, KING[2]], { mode: "sit", expr: id === 5 && after ? "laugh" : "smile_closed", blink: B(41), facing: 1 });
    const CT: [number, number][] = [[-19.2, -0.6], [-18.6, 3.2], [-20.2, 3.6], [-18.8, -1.6]];
    CT.forEach(([x, z], k) => stand(out, cam, W2(courtier(k), 42 + k, "ct" + k), rel(PALACE, x, 0, z), { mode: "stand", expr: id === 5 && after ? "laugh" : "smile_closed", blink: B(42 + k), facing: 1 }));
  }
  // ---- 6: the meadow: two hundred monks hold the iron wire in a ring a mile round; the clergyman walks along it ----
  if (id === 6) {
    const j = hop(t, T_MONKS, 0.36);
    for (let k = 0; k < RING_N; k++) { const a = -Math.PI / 2 + (k / RING_N) * Math.PI * 2, m: V3 = [RING[0] + Math.cos(a) * RING_R, j, RING[2] + Math.sin(a) * RING_R], dd = near(m);
      stand(out, cam, W2(monk(k % 4), 500 + (k % 4), "mk" + (k % 4)), m, { mode: "stand", expr: j > 0.02 ? "shock" : t >= T_MONKS ? "dazed" : "smile_closed", blink: dd < 12 ? B(500 + k) : 0, prop: "hands" }, 1, {}, front, dd < 60); }
    const vw = walker(out, cam, t, W2(ABBE, 60, "abbe"), P, d, 0.85, true, { expr: t >= T_MONKS ? "grin" : "smile_closed", blink: B(60) }, 1, hh(60, 3), true);
    held(out, cam, vw, "jar" + ABBE.skin, 140, 240, (p) => fxJar(p, ABBE.skin!), P, d, 0.24, 0.41, 1.02);
  }
  // ---- 7: the thunderstorm: a man and his grown son walk out with the kite; the spark from the key to his knuckle ----
  // ---- 8: luckily: the kite in the rain, lightning far off ----
  if (id === 7 || id === 8) {
    const spark = id === 7 && t >= T_SPARK && t < T_SPARK + 0.35, after = id === 7 && t >= T_SPARK;
    const sf = screenFwd(cam, d);
    const v0 = viewOf(cam, P[0], P[2], d[0], d[1]);   // in profile the raised arm hides behind the head: hold the string at the chest instead
    const vw = mv ? walker(out, cam, t, W2(ELDER, 70, "eld"), P, d, WALKS[id].v, true, { expr: "smile_closed", blink: B(70), headTilt: -0.15, ...(v0.side ? {} : { prop: "point" as const }) }, 1, hh(70, 3), v0.side)
      : (stand(out, cam, W2(ELDER, 70, "eld"), P, { mode: "stand", expr: spark ? "shock" : after ? "grin" : "smile", blink: B(70), prop: "point", facing: 1, headTilt: -0.12 }), front);
    // in profile: a short winding stick in the tucked hand, the string tied at its tip, clear of the face
    const hand = vw.side ? off3(cam, P, 0.44 * sf, 1.24, 0.22) : off3(cam, P, 0.465, 1.27, 0.12);
    if (vw.side) span(out, cam, "rod", 32, 512, fxRod, off3(cam, P, 0.2 * sf, 0.98, 0.22), hand, 0.04);
    const K = kiteAt(t, id);
    rope(out, cam, hand, [K[0], K[1] - 0.5, K[2]], 0.022, 14);
    out.fx.push({ key: "kite", cw: 200, ch: 300, draw: fxKite, x: K[0], y: K[1] - 0.6, z: K[2], w: 1.3, h: 1.95, rot: 0.15 * Math.sin(t * 1.7) });
    const kd = [K[0] - hand[0], K[1] - hand[1], K[2] - hand[2]], kl = Math.hypot(...kd), key: V3 = [hand[0] + kd[0] / kl * 0.55, hand[1] + kd[1] / kl * 0.55 - 0.08, hand[2] + kd[2] / kl * 0.55];
    out.fx.push({ key: "key", cw: 64, ch: 110, draw: fxKey, x: key[0], y: key[1], z: key[2], w: 0.07, h: 0.12, rot: 0.2 * Math.sin(t * 2.3) });
    if (spark) span(out, cam, "kspark" + (Math.floor(t * 20) % 3), 96, 256, (p) => fxSpark(p, Math.floor(t * 20) % 3), [key[0], key[1] - 0.05, key[2]], [hand[0] - 0.05, hand[1] - 0.12, hand[2]], 0.11, { soft: true, opacity: 1, glow: 2.4, nofog: true });
    const Qs = follow(P, d, id === 7 ? 0.3 : 1.1, id === 7 ? 0.95 : -0.5);
    if (mv) walker(out, cam, t, W2(SON, 71, "son"), Qs, d, WALKS[id].v, true, { expr: "smile_closed", blink: B(71), headTilt: -0.15 }, 1, hh(71, 3));
    else stand(out, cam, W2(SON, 71, "son"), Qs, { mode: "stand", expr: spark ? "shock" : after ? "laugh" : "smile", blink: B(71), facing: -1, headTilt: -0.12 });
    if (id === 8 && t >= T_BOLT && t < T_BOLT + 0.32) { const bx = rel(STORM, 26, 0, 320); out.fx.push({ key: "bolt1", cw: 128, ch: 512, draw: (p) => fxBolt(p, 1), x: bx[0], y: 26, z: bx[2], w: 11, h: 52, soft: true, opacity: 1, glow: 2.6, nofog: true }); }
    rain(out, cam, t);
  }
  // ---- 9: unluckily: St Petersburg at night: lightning strikes the rod on the roof; a flash in the upstairs window ----
  if (id === 9) {
    const hit = t >= T_WAS;
    walker(out, cam, t, W2(c18(0), 90, "pb"), P, d, 0.85, true, { expr: hit && t < T_WAS + 1.6 ? "shock" : "smile_closed", blink: B(90) }, 1, hh(90, 3));
    walker(out, cam, t, W2(c18(2), 91, "pb2"), [RUSSIA[0] + 2.6, 0, RUSSIA[2] + 4 + 0.7 * (t - T0)], [0, 1], 0.7, true, { expr: "neutral", blink: B(91) }, 1, hh(91, 3));
    if (t >= T_WAS && t < T_WAS + 0.28) { const r = v3(SPOTS.rod); span(out, cam, "bolt2", 128, 512, (p) => fxBolt(p, 2), r, [r[0] - 6, r[1] + 70, r[2] + 12], 6, { soft: true, opacity: 1, glow: 2.6, nofog: true });
      const w = v3(SPOTS.window); out.fx.push({ key: "wflash", cw: 256, ch: 256, draw: fxFlash, x: w[0] - 0.3, y: w[1], z: w[2], w: 1.7, h: 1.7, soft: true, opacity: 0.85, glow: 1.4, nofog: true }); }
  }
  // ---- 10: the study, 1800: the scholar walks to his table with discs and stacks the pile; it sparks on "battery" ----
  if (id === 10) {
    const o = scholar(0);
    if (mv) { const vw = walker(out, cam, t, W2(o, 100, "volta"), P, d, 0.8, true, { expr: "smile_closed", blink: B(100) }, 1, hh(100, 3), true); held(out, cam, vw, "discs" + o.skin, 180, 130, (p) => fxDiscs(p, o.skin!), P, d, 0.3, 0.22, 0.95); }
    else { const pl = v3(SPOTS.pile), stack = t < T_BATT - 0.3, pose = stack ? 0.55 + 0.45 * Math.sin(t * 8) : 0.2;
      stand(out, cam, W2(o, 100, "volta"), P, { mode: "stand" }, 1, { mode: "push", easy: true, pose: Math.round(pose * 8) / 8, expr: t >= T_BATT ? "grin" : "smile", blink: B(100) }, faceTo(cam, P, pl)); }
    if (t >= T_BATT && t < T_BATT + 0.5) { const pl = v3(SPOTS.pile), sp = v3(SPOTS.spark); span(out, cam, "vspark" + (Math.floor(t * 20) % 3), 96, 256, (p) => fxSpark(p, Math.floor(t * 20) % 3), sp, [pl[0], pl[1] + 0.42, pl[2]], 0.11, { soft: true, opacity: 1, glow: 2.4, nofog: true });
      out.fx.push({ key: "glint", cw: 128, ch: 128, draw: (p) => fxGlint(p, "#cfe0ff"), x: sp[0], y: sp[1], z: sp[2] - 0.05, w: 0.3, h: 0.3, soft: true, opacity: 1, glow: 2.2, nofog: true }); }
  }
  // ---- 11: the basement lab, 1831: the experimenter walks to the coil and pushes a magnet into it ----
  if (id === 11) {
    const o = scholar(1), cl = v3(SPOTS.coil);
    if (mv) { const vw = walker(out, cam, t, W2(o, 110, "far"), P, d, 0.8, true, { expr: "smile_closed", blink: B(110) }, 1, hh(110, 3), true); held(out, cam, vw, "magnet" + o.skin, 230, 90, (p) => fxMagnet(p, o.skin!), P, d, 0.3, 0.12, 0.98); }
    else {
      const k = smooth((t - T_PUSH) / 0.45), y = cl[1] + 0.24 - 0.24 * k;
      stand(out, cam, W2(o, 110, "far"), P, { mode: "stand" }, 1, { mode: "push", easy: true, pose: Math.round((0.35 + 0.4 * k) * 8) / 8, expr: t >= T_NEEDLE + 0.1 ? "shock" : "smile", blink: B(110) }, faceTo(cam, P, cl));
      out.fx.push({ key: "magnetV" + o.skin, cw: 230, ch: 90, draw: (p) => fxMagnet(p, o.skin!), x: cl[0], y, z: cl[2] - 0.2, w: 0.42, h: 0.164, rot: Math.PI / 2 });
    }
  }
  // ---- 12: a garden, today: a kid walks round the paddling pool stirring it with a stick; the water swirls ----
  if (id === 12) {
    const kid = kidT(0), sf = screenFwd(cam, d);
    walker(out, cam, t, W2(kid, 120, "kid"), P, d, 0.55, true, { expr: "grin", blink: B(120) }, 0.72, hh(120, 3), true);
    // the stick goes from the tucked hand over the rim (top 0.70) to the middle of the water (0.44): its tip sits on the surface and the
    // whole stick is drawn at the hand's depth, so the rim in front of the water cannot cut it to a stub; the drawn tucked hand is at the waist
    const hand = off3(cam, P, 0.2 * sf, 0.5, 0.2), pc = v3(SPOTS.pool); let tx = P[0] + d[0] * 1.3 - pc[0], tz = P[2] + d[1] * 1.3 - pc[2]; const tl = Math.max(1e-6, Math.hypot(tx, tz)); tx *= 0.6 / tl; tz *= 0.6 / tl;   // ahead along the walk, so it leans forward on screen
    // close to the rim the pool is straight behind the kid and the stick stood upright: swing the tip 40 deg round
    // the pool toward the walk, so it still leans forward into the water
    const ox = P[0] - pc[0], oz = P[2] - pc[2], ol = Math.max(1e-6, Math.hypot(ox, oz)), ux = ox / ol, uz = oz / ol, du = d[0] * ux + d[1] * uz;
    let qx = d[0] - du * ux, qz = d[1] - du * uz; const ql = Math.max(1e-6, Math.hypot(qx, qz)); qx /= ql; qz /= ql;
    const wB = clamp01((2.6 - ol) / 0.6), bx = (ux * 0.766 + qx * 0.643) * 1.0, bz = (uz * 0.766 + qz * 0.643) * 1.0;
    const tip: V3 = [pc[0] + tx + (bx - tx) * wB, 0.47, pc[2] + tz + (bz - tz) * wB];
    span(out, cam, "rod", 32, 512, fxRod, hand, atDepth(cam, tip, hand), 0.05);
    stand(out, cam, W2(today(1), 121, "par"), rel(GARDEN, -3.4, 0, 4.4), { mode: "stand", expr: "smile", blink: B(121), facing: 1 });
    stand(out, cam, W2({ ...kidT(3), build: "kid" }, 122, "k2"), rel(GARDEN, 1.2, 0, 5.2), { mode: "stand", expr: "laugh", blink: B(122), facing: -1, wave: Math.sin(t * 7) * 0.6 }, 0.72);
  }
  // ---- 13: the lab: he walks to the copper disc and turns the crank: keep it spinning ----
  if (id === 13) {
    const o = scholar(1);
    if (mv) walker(out, cam, t, W2(o, 130, "far"), P, d, 0.8, true, { expr: "smile_closed", blink: B(130) }, 1, hh(130, 3));
    else stand(out, cam, W2(o, 130, "far"), P, { mode: "stand", expr: "grin", blink: B(130), prop: "hold", facing: 1, tilt: 0.04 * Math.sin(t * 5) });
  }
  // ---- 14: New York, 1882: people walk along the sidewalk at dusk; the lamps come on in the windows ----
  if (id === 14) {
    const lit = t >= T_LAMPS;
    walker(out, cam, t, W2(ny82(0), 140, "ny0"), P, d, 0.85, true, { expr: lit ? "grin" : "smile_closed", blink: B(140), ...(lit ? { headTilt: -0.15 } : {}) }, 1, hh(140, 3));
    walker(out, cam, t, W2(ny82(1), 141, "ny1"), follow(P, d, 0.2, 0.75), d, 0.85, true, { expr: lit ? "laugh" : "smile", blink: B(141) }, 1, hh(141, 3));
    walker(out, cam, t, W2({ ...ny82(2), build: "kid", hat: "newsboy", cap: "#4a4a50" }, 142, "nyk"), follow(P, d, -0.9, 0.3), d, 0.85, true, { expr: "grin", blink: B(142), ...(lit ? { prop: "point" as const } : {}) }, 0.72, hh(142, 3));
    passersX(4, NY[2] + 6.9, NY[2] + 6.4, NY[0] + 5, -3, 0.8, 143, (k) => ny82(k + 3));   // never cross the family on screen
    for (let k = 0; k < 8; k++) { const a = (t - T0) * 0.8 + k * 0.42, sp = v3(SPOTS.stack);
      out.fx.push({ key: "smoke" + (k % 6), cw: 256, ch: 256, draw: (p) => fxSmoke(p, k % 6, "#e8dccc", "#a89c90"), x: sp[0] - 2 - (a % 3.4) * 4, y: sp[1] + 2 + (a % 3.4) * 4, z: sp[2], w: 5 + (a % 3.4) * 3, h: 5 + (a % 3.4) * 3, soft: true, opacity: Math.max(0.2, 0.85 - (a % 3.4) * 0.2), glow: 1.0 }); }
  }
  // ---- 15: today: a family walks down the country road; turbines turn, the cooling towers steam, pylons ----
  if (id === 15) {
    line4(out, cam, t, P, d, mv, B);
    const tw: V3[] = [rel(COUNTRY, -130, 80, 760), rel(COUNTRY, -60, 80, 790)];
    tw.forEach((c, i) => { for (let k = 0; k < 6; k++) { const a = ((t - T0) * 0.25 + k / 6) % 1, sz = 30 + 50 * a;
      out.fx.push({ key: "steam" + ((k + i) % 6), cw: 256, ch: 256, draw: (p) => fxSmoke(p, (k + i) % 6), x: c[0] + 20 * a, y: c[1] + 10 + 70 * a, z: c[2], w: sz, h: sz, soft: true, opacity: 0.9 - 0.6 * a, glow: 1.04, depth: true }); } });
  }
  // ---- 16: the turbine hall: an engineer walks past the open generator, its magnet spinning inside the coils ----
  if (id === 16) {
    walker(out, cam, t, W2(ENG(0), 160, "eng"), P, d, 0.85, true, { expr: "smile_closed", blink: B(160) }, 1, hh(160, 3));
    stand(out, cam, W2(ENG(3), 161, "eng2"), rel(HALL, 9.6, 0, -11.1), { mode: "stand", expr: "neutral", blink: B(161), facing: 1 });
  }
  // ---- 17: a party: a kid walks in rubbing a balloon on their hair (it stands on end) ----
  // ---- 18: the balloon held over the table: the confetti leaps up to it, like the straw to the amber ----
  if (id === 17 || id === 18) {
    const kid: Outfit = { ...kidT(1), fuzz: true, hair: HAIR[3] };
    if (id === 17 && mv) { walker(out, cam, t, W2(kid, 170, "kid"), P, d, 0.7, true, { expr: "grin", blink: B(170), prop: "point" }, 0.72, hh(170, 3));
      carry(out, cam, "balloon", 160, 240, (p) => fxBalloon(p, "#e8483a"), P, 1.2, 0.3, 0.45, 0.15, 0.1 * Math.sin(t * 12)); }
    else {
      const Pk = id === 17 ? P : walkAt(17, 1e4);
      stand(out, cam, W2(kid, 170, "kid"), Pk, { mode: "stand", expr: id === 18 && t >= T_LIKE + 0.2 ? "laugh" : "grin", blink: B(170), prop: "point", facing: -1 }, 0.72);
      const cf = v3(SPOTS.confetti), bt: V3 = [cf[0], cf[1] + 0.4, cf[2] - 0.1];
      carry(out, cam, "balloon", 160, 240, (p) => fxBalloon(p, "#e8483a"), bt, 0.06, 0.3, 0.45, 0);
      rope(out, cam, off3(cam, Pk, -0.13, 0.3, 0.12), [bt[0], bt[1] + 0.06 - 0.2, bt[2]], 0.008, 5);
      if (id === 18) { const u = clamp01((t - T_LIKE) / 0.8), qu = Math.round(u * 24) / 24; out.fx.push({ key: "conf" + qu, cw: 128, ch: 512, draw: (p) => fxLeap(p, qu, "confetti", 7), x: bt[0], y: cf[1] + 0.2, z: bt[2] - 0.02, w: 0.26, h: 0.42 }); }
    }
    stand(out, cam, W2({ ...kidT(2), party: "#3a8ad8" }, 171, "k2"), rel(PARTY, 2.4, 0, 3.0), { mode: "stand", expr: id === 18 && t >= T_LIKE ? "shock" : "laugh", blink: B(171), facing: -1 }, 0.72);
    stand(out, cam, W2({ ...kidT(4), party: "#f2c43a" }, 172, "k3"), id === 17 ? rel(PARTY, 1.5, 0, 3.6) : rel(PARTY, -0.6, 0, 3.4), { mode: "stand", expr: "smile", blink: B(172), facing: id === 17 ? -1 : 1 }, 0.72);
    stand(out, cam, W2(today(3), 173, "mom"), rel(PARTY, 3.4, 0, 2.2), { mode: "stand", expr: "laugh", blink: B(173), facing: -1 });
  }
  void lopeAt; void THREE; void smooth; void LAB; void STUDY; void MEADOW; void T_BOLT; void SKB;
  return out;
};
/** the town square's z (TOWN + dz) */
const TZ = (dz: number) => TOWN[2] + dz;
/** a family of four walking toward us (shot 15) */
const line4 = (out: Stage, cam: CamInfo, t: number, P: V3, d: [number, number], mv: boolean, B: (i: number) => number) => {
  const G: [number, number, Outfit, Expr, number][] = [[0, 0.42, today(0), "smile", 1], [0, -0.42, today(4), "laugh", 1], [0.7, 0.95, kidT(2), "grin", 0.72], [-0.6, -0.95, kidT(4), "smile", 0.72]];
  G.forEach(([b, sd, o, e, sc], i) => walker(out, cam, t, W2(o, 150 + i, "f" + i), follow(P, d, b, sd), d, 0.85, mv, { expr: e, blink: B(150 + i) }, sc, hh(i, 15)));
};
