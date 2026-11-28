// Our cast as lit flat cards in the 3D world (pool / actor / fx machinery from the bridge and Midway shorts) and who
// stands where in every shot: merchants from Arabia, Gujarat and China, local Malay and Javanese people, the king of
// Malacca and the princess of Pasai, the Wali Songo, Sunan Kalijaga as the dalang, Sunan Kudus, a Hindu neighbour, the
// sacred cow and a buffalo, and modern Indonesians. Saints are drawn calm and dignified (no gags on them); no prayer
// postures are drawn; no Arabic script appears anywhere.
import * as THREE from "three";
import { Pen, bodyFront, bodySide, bodyBack, Outfit, Expr, FrontOpts, SideOpts, fxContact, fxShadow, fxNote, fxBurst } from "./toon";
import { fxCattle, fxWayang, fxCoin, fxWind, fxGlow, fxTorch, Moo } from "./fx2";
import { FPS, SHOTS, V3, smooth, clamp01, backOut, Light, A, rel, PIER_Y, GROUND, SAWAH, DESA, KUDUS, TODAY, MALACCA, PORT } from "./story";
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
const CONTACT: Record<Light, [number, number, number]> = { day: [0.2, 0.21, 0.33], map: [0.2, 0.21, 0.33], golden: [0.24, 0.2, 0.33], dawn: [0.24, 0.2, 0.33], night: [0.12, 0.12, 0.24] };
const toSrgb = (v: number) => { const c = clamp01(v); return c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055; };
const hexOf = (c: [number, number, number], k: number) => "#" + c.map((v) => Math.round(255 * toSrgb(1 - (1 - v) * k)).toString(16).padStart(2, "0")).join("");
const blob = (out: Stage, x: number, y: number, z: number, sc = 1) => {
  const hl = Math.hypot(SUN.x, SUN.z) || 1, ox = -SUN.x / hl, oz = -SUN.z / hl, rot = Math.atan2(-ox, -oz);
  if (LNAME === "day") {
    const el = Math.asin(Math.min(0.99, Math.max(0.1, SUN.y)));
    const len = Math.min(2.4, Math.max(0.5, 1.6 / Math.tan(el))) * sc, h = len + 0.55 * sc, c = 0.3 * h, tc = hexOf([0.42, 0.44, 0.62], 1);
    out.fx.push({ key: `blob|shadow|${tc}`, cw: 128, ch: 256, draw: (p) => fxShadow(p, tc), x: x + ox * c, y: y + 0.018, z: z + oz * c, w: 0.72 * sc, h, flat: true, rot });
  }
  const cc = hexOf(CONTACT[LNAME], 1);
  out.fx.push({ key: `blob|contact|${cc}`, cw: 128, ch: 128, draw: (p) => fxContact(p, cc), x, y: y + 0.022, z, w: 0.52 * sc, h: 0.4 * sc, flat: true, rot });
};


// ---------------- outfits (our own characters; dress = long robe / kain / sarong) ----------------
const SK = ["#d9a679", "#c99067", "#b37a52", "#e3b38a", "#a86e48"]; // Malay / Javanese skin tones
const ARAB: Outfit = { jacket: "#f4f1e8", pants: "#e9e4d6", boots: "#7a5a3a", dress: "#efeadf", hat: "turban", cap: "#f8f6ef", beard: "#3a2a20", skin: "#e8bf98" };
const GUJ: Outfit = { jacket: "#f2ead8", pants: "#efe6d2", boots: "#8a5a34", hat: "pagri", cap: "#7a2e2a", beard: "#2a201a", skin: "#b9805a" };
const HUI: Outfit = { jacket: "#3b5c8c", pants: "#2e3a52", boots: "#2a2420", dress: "#35547f", hat: "kufi", cap: "#f6f4ee", beard: "#2a2420", skin: "#f0caa0" };
// local men: a short lurik / plain shirt over a kain worn to the shin, iket headcloth (no long robe, no hood)
const localMan = (v: number): Outfit => ({ jacket: ["#e6d8b8", "#3e5a7a", "#a8583a", "#d9c49a", "#5a6a4a"][v % 5], pants: ["#6a3a2a", "#3a3a4a", "#5a3a22", "#4a4a3a", "#7a4a2a"][(v + 2) % 5],
  boots: "#5a3b2a", hat: "iket", cap: ["#4a2e1e", "#2a2a3a", "#6a4020", "#2e3a2a"][v % 4], skin: SK[v % 5] });
const localWoman = (v: number): Outfit => ({ jacket: ["#e9c3a0", "#c25a5a", "#d8a65a", "#9a6a8a", "#5a8a7a"][v % 5], pants: "#4a3a2a", boots: "#5a3b2a",
  dress: ["#6a3a2a", "#7a2a3a", "#4a3a5a", "#5a4a2a"][v % 4], hat: "sanggul", hair: "#1d1512", band: v % 2 ? "#f6f1e4" : "#f29a2e", skin: SK[(v + 1) % 5] });
const BRIDE: Outfit = { jacket: "#9a2f2a", pants: "#4a3a2a", boots: "#7a4a2a", dress: "#7a2420", hat: "selendang", cap: "#d4a23c", hair: "#1d1512", band: "#e2b84a", skin: SK[3] };
const GROOM: Outfit = { ...ARAB, jacket: "#f6f2e4", dress: "#e9dfc6" };
const KING: Outfit = { jacket: "#e3b23c", pants: "#c7902a", boots: "#6a4a2a", dress: "#c28a2a", hat: "tengkolok", cap: "#e8b83c", moustache: "#1d1512", skin: SK[1], build: "stout" };
const PRINCESS: Outfit = { jacket: "#d98fa0", pants: "#4a3a2a", boots: "#7a4a2a", dress: "#cf8496", hat: "selendang", cap: "#6f9e7e", hair: "#1d1512", band: "#e2b84a", skin: SK[3] };
const SYAH: Outfit = { jacket: "#7a2e2a", pants: "#3a2a2a", boots: "#4a2a1a", dress: "#3a2a4a", hat: "iket", cap: "#3a2a4a", moustache: "#1d1512", skin: SK[2] };
const COURT: Outfit = { jacket: "#e8c45a", pants: "#4a3a2a", boots: "#5a3b2a", dress: "#7a2e2a", hat: "iket", cap: "#7a2e2a", skin: SK[0] };
const wali = (v: number): Outfit => ({ jacket: "#f2efe6", pants: "#e9e4d6", boots: "#7a5a3a", dress: ["#efeadf", "#e9e2d0", "#f1ece0"][v % 3], hat: "turban",
  cap: ["#f8f6ef", "#5f8f5a", "#f8f6ef", "#e9e2d0"][v % 4], beard: ["#2a201a", "#4a3a30", "#8a8580", "#2a201a"][v % 4], skin: SK[v % 5] });
const KALIJAGA: Outfit = { jacket: "#26262c", pants: "#3a3028", boots: "#3a2a20", hat: "iket", cap: "#2b211b", moustache: "#1d1512", skin: SK[1] };
const SUNAN_KUDUS: Outfit = { jacket: "#f4f1e8", pants: "#e9e4d6", boots: "#7a5a3a", dress: "#f0ebe0", hat: "turban", cap: "#f8f6ef", beard: "#241a14", skin: SK[0] };
const santri = (v: number): Outfit => ({ jacket: "#f2efe6", pants: ["#3a5a7a", "#5a3a3a", "#3a5a4a"][v % 3], boots: "#5a3b2a", hat: "kufi", cap: "#f6f4ee", skin: SK[(v + 2) % 5] });
const HINDU: Outfit = { jacket: "#f2efe6", pants: "#7a5a3a", boots: "#5a3b2a", hat: "udeng", cap: "#f6f3ea", moustache: "#1d1512", skin: SK[2], sash: "#d9a441" };
const villager = (v: number): Outfit => ({ ...localMan(v + 3), jacket: ["#6a5a4a", "#5a4a3a", "#7a6a52", "#4a4a3a"][v % 4] });
const OFFICIAL: Outfit = { jacket: "#c8352c", pants: "#5a2a2a", boots: "#2a2424", hat: "hair", hair: "#1d1512", skin: SK[3], build: "stout", buttons: "#e8c45a" };
const boyKid = (v: number): Outfit => ({ jacket: "#f2efe6", pants: "#2a2a32", boots: "#5a3b2a", dress: ["#2f6a5a", "#5a3a6a"][v % 2], hat: "peci", skin: SK[(v + 1) % 5], build: "kid" });
const oldBoy = (v: number): Outfit => ({ jacket: "#f2efe6", pants: ["#2f6a5a", "#5a3a6a"][v % 2], boots: "#5a3b2a", hat: "kufi", cap: "#f6f4ee", skin: SK[(v + 1) % 5], build: "kid" });
const oldGirl = (v: number): Outfit => ({ jacket: ["#f4c2c2", "#f2e2b0"][v % 2], pants: "#2a2a32", boots: "#5a3b2a", dress: ["#c25a7a", "#3f8a6a"][v % 2], hat: "selendang", cap: ["#e9a0b0", "#e8c46a"][v % 2], hair: "#1d1512", skin: SK[(v + 3) % 5], build: "kid" });
const girlKid = (v: number): Outfit => ({ jacket: ["#f4c2c2", "#c2d8f4"][v % 2], pants: "#2a2a32", boots: "#5a3b2a", dress: ["#c25a7a", "#5a7ac2"][v % 2], hat: "hijab", cap: "#f6f1e4", skin: SK[(v + 3) % 5], build: "kid" });
const HIJAB_C = ["#3f6f8a", "#c25a7a", "#d8a03a", "#5a8a5a", "#7b5ac9", "#f2efe6", "#2f4a6a", "#a8483a", "#e9c7c0", "#3a7a7a"];
const modern = (v: number): Outfit => {
  const k = v % 5;
  if (k === 1 || k === 3) return { jacket: ["#e9d9c0", "#c8e0d8", "#f2e4e8", "#d9e2f2", "#f1e6c8"][v % 5], pants: "#2a2a32", boots: "#3a2a22", dress: ["#3a4a6a", "#5a3a4a", "#2f5a5a", "#6a5a3a"][v % 4], hat: "hijab", cap: HIJAB_C[v % 10], skin: SK[v % 5] };
  if (k === 4) return v % 2 ? boyKid(v) : girlKid(v);
  return { jacket: ["#2f5a8a", "#8a3a2a", "#3a6a4a", "#f2efe6", "#6a3a6a", "#c88a2a"][v % 6], pants: ["#2a2a32", "#3b4a6a", "#3a3a3a"][v % 3], boots: "#2a2424", hat: v % 3 ? "peci" : "hair", hair: "#1d1512", skin: SK[(v + 2) % 5] };
};
const SELLER: Outfit = { jacket: "#e9e2d0", pants: "#3a3a3a", boots: "#3a2a22", dress: "#5a3a4a", hat: "hijab", cap: "#c25a5a", skin: SK[2] };
const EATER: Outfit = { jacket: "#e9e4da", pants: "#3b4a6a", boots: "#3a2a22", hat: "hair", hair: "#1d1512", skin: SK[1] };

const front = { side: false, mirror: false };
/** a character card with a contact blob */
const stand = (out: Stage, cam: CamInfo, who: Who, p: V3, fo: FrontOpts, sc = 1, so: SideOpts = {}, view = front, shadow = true) => {
  out.places.push(person(cam, who, p[0], p[1], p[2], view, fo, so, sc));
  if (shadow) blob(out, p[0], p[1], p[2], sc);
};
const W2 = (o: Outfit, i: number, key: string): Who => ({ i, o, okey: key });
/** a seated audience member seen from behind */
const back = (out: Stage, cam: CamInfo, o: Outfit, i: number, p: V3, sc = 1) => {
  const d = cam.pos.distanceTo(tmp.set(p[0], p[1] + 1, p[2])) / sc, [w, h, k] = tier(d);
  out.places.push({ key: `B|${i}|${JSON.stringify(o)}`, x: p[0], y: p[1], z: p[2], scale: sc, draw: (pp) => bodyBack(pp, o, { seed: (i % 7) + 1, light: -2.1 }), size: [w, h, k] });
};
const cattle = (out: Stage, kind: "sapi" | "kerbau", p: V3, mood: Moo, garland: boolean, mirror: boolean, chew = 0, sc = 1) => {
  const c = Math.round(chew * 8) / 8;
  out.places.push({ key: `cattle|${kind}|${mood}|${garland}|${c}`, x: p[0], y: p[1], z: p[2], scale: sc, mirror, draw: (pp) => fxCattle(pp, kind, mood, garland, c), size: [700, 500, 1] , card: [2.9, 2.07] });
  blob(out, p[0], p[1], p[2], 2.2 * sc);
};
const hh2 = (i: number, s = 0) => { const v = Math.sin(i * 91.7 + s * 47.3) * 9631.17; return v - Math.floor(v); };
/** a crowd scattered over a rectangle (deterministic), front views, walking or standing */
const crowd = (out: Stage, cam: CamInfo, t: number, n: number, x0: number, x1: number, z0: number, z1: number, y: number, make: (v: number) => Outfit, seed: number, walk = 0.4) => {
  for (let i = 0; i < n; i++) {
    const x = x0 + hh2(i, seed) * (x1 - x0), z = z0 + hh2(i, seed + 1) * (z1 - z0), o = make(i + seed);
    const walking = hh2(i, seed + 2) < walk, ph = Math.round(((t * 1.6 + hh2(i, seed + 3)) % 1) * 30) / 30;
    const dz = walking ? -0.8 * (t % 100) * 0 : 0;
    const expr: Expr = (["smile", "smile_closed", "neutral", "grin", "smile"] as Expr[])[i % 5];
    stand(out, cam, W2(o, 500 + seed * 50 + i, `cr${seed}_${i}`), [x, y, z + dz], { mode: walking ? "stroll" : "stand", phase: ph, expr, blink: lidAt(t, 500 + i), facing: (([-1, 0, 1] as const)[i % 3]) });
  }
};

// ---------------- per-shot staging ----------------
export type ShipPose = { kind: "dhow" | "junk" | "indian"; pos: V3; yaw: number; sail: "full" | "limp"; scale?: number };
/** where the moving / moored ships are in each shot (world.ts poses the 3D ships from this) */
export const shipsFor = (id: number, t: number): ShipPose[] => {
  const s = SHOTS[id - 1], set = s.set;
  const moored: ShipPose[] = [
    { kind: "dhow", pos: rel(PORT, -6.5, 0, -27), yaw: 0.04, sail: "limp" },
    { kind: "indian", pos: rel(PORT, 8.5, 0, -31), yaw: -0.05, sail: "limp" },
    { kind: "junk", pos: rel(PORT, 24, 0, -48), yaw: 0.3, sail: "limp" },
  ];
  if (id === 2) return [{ kind: "dhow", pos: [A.dhowIn[0], 0, A.dhowIn[2] + 4.5 * (t - 1.87)], yaw: Math.PI + 0.25, sail: "full" }];
  if (id === 4) { const u = t - 8.8; return [
    { kind: "dhow", pos: rel(PORT, -14, 0, -62 + 2.2 * u), yaw: Math.PI + 0.15, sail: "full" },
    { kind: "indian", pos: rel(PORT, 4, 0, -74 + 2.0 * u), yaw: Math.PI + 0.05, sail: "full" },
    { kind: "junk", pos: rel(PORT, 22, 0, -92 + 1.8 * u), yaw: Math.PI - 0.1, sail: "full" }]; }
  if (id === 13) return [{ kind: "dhow", pos: rel(PORT, -262, 0, -20), yaw: 0.1, sail: "limp" }, { kind: "junk", pos: rel(PORT, 300, 0, -24), yaw: -0.2, sail: "limp" },
    { kind: "indian", pos: rel(PORT, 552, 0, -20), yaw: 0.15, sail: "limp" }, { kind: "dhow", pos: rel(PORT, 282, 0, -18), yaw: 0.3, sail: "limp" }];
  if (id === 5 || id === 7) return moored;
  if (id === 6) { const u = t - 14.6; return [
    { kind: "dhow", pos: [-22, 0, -318 + 7 * u], yaw: Math.PI + 0.06, sail: "full" },
    { kind: "indian", pos: [-40, 0, -336 + 7 * u], yaw: Math.PI + 0.1, sail: "full" },
    { kind: "junk", pos: [-6, 0, -344 + 7 * u], yaw: Math.PI + 0.03, sail: "full" }]; }
  if (set === "port") return moored;
  if (set === "malacca") {
    const M = MALACCA, L: ShipPose[] = [];
    const spots: [number, number, number, "dhow" | "junk" | "indian"][] = [[-8, -28, 0.05, "dhow"], [9, -32, -0.06, "indian"], [-58, -24, 0.1, "junk"], [64, -26, -0.1, "dhow"],
      [-30, -70, 0.4, "junk"], [32, -78, -0.3, "indian"], [-90, -60, 0.2, "dhow"], [96, -66, -0.2, "junk"], [0, -120, 0.1, "dhow"], [-140, -100, 0.5, "indian"], [150, -110, -0.4, "dhow"]];
    for (const [x, z, yaw, kind] of spots) L.push({ kind, pos: rel(M, x, 0, z), yaw, sail: "limp" });
    if (id === 12) L.push({ kind: "junk", pos: rel(M, 40, 0, -160 + 6 * (t - 31.2)), yaw: Math.PI, sail: "full" });
    return L;
  }
  return [];
};

export const stage = (id: number, t: number, cam: CamInfo): Stage => {
  const out: Stage = { places: [], fx: [] };
  const s = SHOTS[id - 1];
  LNAME = s.light; SUN = cam.sun.clone().normalize();
  const L = LEAD;
  if (id === 1 || id === 24) {
    // modern Indonesians on the plaza of a grand mosque; front row close to the lens
    const [X, Y, Z] = A.masjid;
    crowd(out, cam, t, id === 1 ? 70 : 130, X - 30, X + 30, Z + (id === 1 ? 30 : 14), Z + 72, Y + 0.03, modern, id === 1 ? 3 : 7, 0.5);
    const fr: [number, number, Outfit][] = [[-1.5, 77.0, modern(1)], [1.6, 77.4, modern(0)], [-0.5, 73.6, modern(4)], [1.4, 71.6, modern(13)]];
    if (id === 1) fr.forEach(([x, z, o], i) => stand(out, cam, W2(o, 40 + i, `fr${i}`), [X + x, Y + 0.03, Z + z], { mode: "stand", expr: i % 2 ? "smile" : "grin", blink: lidAt(t, 40 + i), facing: i % 2 ? -1 : 1, wave: i === 2 && t > 0.6 ? Math.round(Math.sin(t * 7) * 20) / 20 : undefined }));
  }
  if (id === 2) {
    // the trader on the deck of the arriving dhow (world.ts gives the deck seat)
    const sp = SHIP_SEATS.dhow0;
    if (sp) stand(out, cam, W2(ARAB, 1, "arab"), sp, { mode: "stand", expr: t > 3.4 - L ? "grin" : "smile", blink: lidAt(t, 1), wave: Math.round(Math.sin(t * 6) * 20) / 20, facing: -1 }, 1, {}, front, false);
    if (SHIP_SEATS.dhow1) stand(out, cam, W2(localMan(9), 2, "crew0"), SHIP_SEATS.dhow1, { mode: "stand", expr: "smile_closed", blink: lidAt(t, 2), prop: "sack" }, 1, {}, front, false);
  }
  if (id === 3) {
    const [X, Y, Z] = A.market;
    stand(out, cam, W2(localMan(0), 3, "seller"), [X - 4.5, Y, Z - 5.2], { mode: "stand", expr: t > 7.5 - L ? "grin" : "smile", blink: lidAt(t, 3), prop: t > 7.5 - L ? "sack" : null, facing: 0 });
    stand(out, cam, W2(localWoman(1), 4, "w1"), [X - 7.2, Y, Z - 7.8], { mode: "stand", expr: "smile", blink: lidAt(t, 4), facing: 1 });
    stand(out, cam, W2(localMan(2), 5, "m2"), [X - 1.6, Y, Z - 8.4], { mode: "stand", expr: "smile_closed", blink: lidAt(t, 5), facing: -1, prop: "crossed" });
    crowd(out, cam, t, 18, X - 30, X + 20, Z - 4, Z + 22, Y, (v) => (v % 2 ? localMan(v) : localWoman(v)), 11, 0.5);
  }
  if (id === 4) {
    // sailors on the moored decks
    for (const [k, o] of [["dhow0", ARAB], ["indian0", GUJ], ["junk0", HUI]] as const) if (SHIP_SEATS[k]) stand(out, cam, W2(o, 6 + k.length, k), SHIP_SEATS[k], { mode: "stand", expr: "smile", blink: lidAt(t, 6 + k.length), wave: Math.round(Math.sin(t * 5 + k.length) * 20) / 20 }, 1, {}, front, false);
  }
  if (id === 5) {
    // on the pier, ships behind: porters set down the three spices, then the three merchants step forward
    const [X, Y, Z] = A.pier, step = smooth((t - 13.0) / 0.5);
    const mer: [Outfit, number, string][] = [[ARAB, -1.05, "arab"], [GUJ, 0, "guj"], [HUI, 1.05, "hui"]];
    mer.forEach(([o, x, key], i) => stand(out, cam, W2(o, 10 + i, key), [X + x, Y, Z - 0.6 + 0.9 * step], {
      mode: "stand", expr: t > 13.6 - L ? (i === 1 ? "grin" : "smile") : "smile_closed", blink: lidAt(t, 10 + i), facing: (([1, 0, -1] as const)[i]), prop: t > 13.6 - L && i === 0 ? "heart" : null,
    }));
    const carry = [[11.25, -2.4], [11.78, 2.3], [12.44, -2.9]] as const;
    carry.forEach(([tw, x], i) => {
      const down = t > tw - L;
      stand(out, cam, W2(localMan(i + 4), 14 + i, "por" + i), [X + x, Y, Z + 2.2 - i * 0.3], { mode: "stand", expr: down ? "relief" : "stern", prop: down ? null : "sack", blink: lidAt(t, 14 + i), facing: x > 0 ? -1 : 1 });
    });
  }
  if (id === 6) {
    if (SHIP_SEATS.dhow0) stand(out, cam, W2(ARAB, 1, "arab"), SHIP_SEATS.dhow0, { mode: "stand", expr: "laugh", blink: lidAt(t, 1), prop: "crossed" }, 1, {}, front, false);
    for (let k = 0; k < 3; k++) {
      const u = Math.round(((t * 0.9 + k * 0.33) % 1) * 20) / 20;
      out.fx.push({ key: `wind${u}`, cw: 800, ch: 300, draw: (p) => fxWind(p, u), x: cam.pos.x + (k - 1) * 9, y: cam.pos.y + 3 + k * 2.5, z: cam.pos.z - 26 - k * 6, w: 8, h: 3, soft: false });
    }
  }
  if (id === 7) {
    const [X, Y, Z] = A.pier;
    stand(out, cam, W2(ARAB, 1, "arab"), [X - 0.55, Y + 0.45, Z + 1.0], { mode: "sit", expr: t > 18.7 ? "pained" : "neutral", blink: t > 18.7 ? lidAt(t, 1) : 0.5, facing: 1 });
    stand(out, cam, W2(GUJ, 11, "guj"), [X + 0.75, Y + 0.45, Z + 0.4], { mode: "sit", expr: "neutral", blink: 0.5, facing: -1 });
    stand(out, cam, W2(HUI, 12, "hui"), [X + 0.15, Y, Z - 1.6], { mode: "stand", expr: "pained", blink: 0.5, prop: "crossed" });
  }
  if (id === 8) {
    // the wedding in front of the bride's family house; janur and guests
    const [X, Y, Z] = A.yard;
    stand(out, cam, W2(GROOM, 30, "groom"), [X - 0.48, Y + 0.42, Z + 1.45], { mode: "sit", expr: "smile", blink: lidAt(t, 30), facing: 1 }, 1, {}, front, false);
    stand(out, cam, W2(BRIDE, 31, "bride"), [X + 0.48, Y + 0.42, Z + 1.45], { mode: "sit", expr: "smile_closed", blink: lidAt(t, 31), facing: -1 }, 1, {}, front, false);
    const g: [number, number, Outfit][] = [[-1.55, -0.2, localWoman(1)], [1.6, -0.4, localMan(0)], [-2.9, -0.8, localWoman(2)], [-3.6, -2.0, localMan(3)], [2.9, -0.6, localMan(5)], [3.7, -1.8, localWoman(6)], [-1.9, -3.0, localWoman(7)], [2.0, -3.2, localMan(8)], [4.6, -0.2, localWoman(4)], [-4.6, -0.4, GUJ]];
    g.forEach(([x, z, o], i) => stand(out, cam, W2(o, 32 + i, "gu" + i), [X + x, Y, Z + z], { mode: "stand", expr: i % 3 ? "smile" : "grin", blink: lidAt(t, 32 + i), facing: x < 0 ? 1 : -1 }));
    for (let k = 0; k < 6; k++) { const a = (t * 0.7 + k / 6) % 1; out.fx.push({ key: `petal${k % 3}`, cw: 128, ch: 128, draw: (p) => p.ell(64, 64, 26, 18, ["#f6f1e4", "#f29a2e", "#f3a9bb"][k % 3], 4), x: X - 2 + k * 0.8, y: Y + 3.4 - a * 3.2, z: Z + 0.6, w: 0.14, h: 0.12, rot: a * 6 }); }
  }
  if (id === 9) {
    const [X, Y, Z] = A.surau, walk = smooth((t - 22.4) / 2.0);
    stand(out, cam, W2(oldBoy(0), 40, "boy"), [X - 3 + 1.8 * walk, Y, Z - 9 + 3.2 * walk], { mode: walk > 0 && walk < 1 ? "stroll" : "stand", phase: Math.round((t * 2) % 1 * 30) / 30, expr: "laugh", blink: lidAt(t, 40), facing: 1 });
    stand(out, cam, W2(oldGirl(1), 41, "girl"), [X - 1.8 + 1.8 * walk, Y, Z - 9.6 + 3.2 * walk], { mode: walk > 0 && walk < 1 ? "stroll" : "stand", phase: Math.round((t * 2 + 0.5) % 1 * 30) / 30, expr: "grin", blink: lidAt(t, 41), facing: -1 });
    stand(out, cam, W2({ ...localMan(1), build: "kid" }, 42, "lkid"), [X - 4.6, Y, Z - 8.4], { mode: "stand", expr: "laugh", blink: lidAt(t, 42), wave: t < 23.6 ? Math.round(Math.sin(t * 7) * 20) / 20 : undefined });
    stand(out, cam, W2(wali(0), 43, "imam"), [X - 0.2, Y + 0.43, Z - 1.6], { mode: "stand", expr: "smile_closed", blink: lidAt(t, 43), facing: 0, prop: t > 23.9 - L ? "palm" : null });
    stand(out, cam, W2(GROOM, 30, "groom"), [X - 7, Y, Z - 10.5], { mode: "stand", expr: "smile", blink: lidAt(t, 30), facing: 1, wave: Math.round(Math.sin(t * 6) * 20) / 20 });
  }
  if (id === 10) {
    const [X, Y, Z] = MALACCA;
    crowd(out, cam, t, 34, X - 30, X + 30, Z + 4, Z + 26, Y + GROUND, (v) => [ARAB, GUJ, HUI, localMan(v), localWoman(v), localMan(v + 1)][v % 6], 21, 0.5);
    crowd(out, cam, t, 10, X - 1.2, X + 1.2, Z - 30, Z + 6, PIER_Y, (v) => [GUJ, localMan(v), HUI, ARAB][v % 4], 23, 0.6);
  }
  if (id === 11) {
    // the king and the princess of Pasai on the dais under the royal canopy; courtiers kneel to the sides
    const [X, Y, Z] = A.balai, py = Y + 1.4 + 0.4;
    stand(out, cam, W2(KING, 50, "king"), [X - 0.6, py, Z + 1.2], { mode: "stand", expr: t > 28.8 - L ? "smile" : "smile_closed", blink: lidAt(t, 50), facing: 1 }, 1, {}, front, true);
    if (t > 29.35 - L) { const k = smooth((t - 29.2) / 0.35); stand(out, cam, W2(PRINCESS, 51, "princess"), [X + 0.6 + 0.6 * (1 - k), py, Z + 1.2], { mode: "stand", expr: "smile_closed", blink: lidAt(t, 51), facing: -1 }); }
    for (const [x, z, i] of [[-3.4, 2.8, 0], [3.4, 2.8, 1], [-4.6, 1.6, 2], [4.6, 1.6, 3]] as const) stand(out, cam, W2(COURT, 52 + i, "court"), [X + x, Y + 1.4, Z + z], { mode: "sit", expr: "smile_closed", blink: lidAt(t, 52 + i), facing: x < 0 ? 1 : -1 });
  }
  if (id === 12) {
    const [X, Y, Z] = A.mPier;
    stand(out, cam, W2(SYAH, 60, "syah"), [X + 0.5, Y, Z + 1.0], { mode: "stand", expr: "grin", blink: lidAt(t, 60), facing: -1, prop: "shake" });
    stand(out, cam, W2(GUJ, 61, "guj"), [X - 0.5, Y, Z + 0.95], { mode: "stand", expr: "grin", blink: lidAt(t, 61), facing: 1, prop: "shake" });
    crowd(out, cam, t, 12, X - 1.4, X + 1.4, Z - 14, Z - 2, Y, (v) => [ARAB, HUI, localMan(v), GUJ][v % 4], 31, 0.8);
    for (let k = 0; k < 7; k++) {
      const u = (t - 32.0 - k * 0.12) / 1.1;
      if (u > 0 && u < 1) { const sp = Math.round(Math.cos(u * 12 + k) * 10) / 10; out.fx.push({ key: `coin${sp}`, cw: 200, ch: 200, draw: (p) => fxCoin(p, sp), x: X + (k - 3) * 0.32, y: Y + 1.3 + 1.6 * Math.sin(u * Math.PI), z: Z + 1.2, w: 0.3, h: 0.3, glow: 1.15 }); }
    }
  }
  if (id === 14) {
    // the Wali Songo walking toward the lens along a terrace dike at dawn (Kalijaga in black, fourth in line)
    for (let i = 0; i < 9; i++) {
      const z = 15 + i * 2.4 - 0.9 * (t - 37.8), yy = ((z + 30) / 7) * 1.3 + 0.27;
      const o = i === 3 ? KALIJAGA : wali(i);
      stand(out, cam, W2(o, 70 + i, "wali" + i), [SAWAH[0] + (i % 2 ? 0.25 : -0.25), yy, SAWAH[2] + z], { mode: "stroll", phase: Math.round(((t * 1.2 + i * 0.37) % 1) * 30) / 30, expr: i % 3 === 0 ? "smile" : "smile_closed", blink: lidAt(t, 70 + i), facing: 0 });
    }
  }
  if (id === 15) {
    // audience in front of the screen, seen from behind; the shadows: the gunungan, then two figures
    const [X, Y, Z] = A.kelir;
    for (let i = 0; i < 14; i++) back(out, cam, i % 3 === 1 ? localWoman(i) : villager(i), 80 + i, [X - 4.2 + (i % 7) * 1.4 + 0.3 * hh2(i), Y - 0.5, Z + 3.4 + Math.floor(i / 7) * 1.5 + 0.3 * hh2(i, 2)]);
    const fig = t > 43.6 - L, ph = Math.round(((t * 0.6) % 1) * 24) / 24;
    out.fx.push({ key: `way${fig ? 1 : 0}${ph}`, cw: 1200, ch: 600, draw: (p) => fxWayang(p, ph, fig ? 1 : 0), x: X, y: Y + 0.7 + 1.3, z: Z + 0.05, w: 5.6, h: 2.6, soft: true, opacity: 1, face: 0 });
  }
  if (id === 16) {
    // behind the screen: Sunan Kalijaga as the dalang under the blencong lamp, gamelan players around him
    const [X, Y, Z] = A.kelir;
    stand(out, cam, W2(KALIJAGA, 90, "kali"), [X, Y + 0.02, Z - 1.3], { mode: "cross", expr: t > 44.7 - L ? "smile" : "smile_closed", blink: lidAt(t, 90), prop: "puppet", facing: 0 });
    for (const [x, z, i] of [[-2.6, -2.6, 0], [-1.7, -3.7, 1], [-3.3, -4.2, 2], [-0.4, -5.4, 3]] as const) {
      const hit = Math.round(((t * 2.2 + i * 0.27) % 1) * 4) / 4;
      stand(out, cam, W2(villager(i), 91 + i, "gam" + i), [X + x, Y, Z + z], { mode: "sit", expr: "smile_closed", blink: lidAt(t, 91 + i), prop: ["play", hit] });
    }
    const ph = Math.round(((t * 3) % 1) * 12) / 12;
    out.fx.push({ key: `torch${ph}`, cw: 200, ch: 300, draw: (p) => fxTorch(p, ph), x: X + 0.25, y: Y + 1.95, z: Z - 0.6, w: 0.16, h: 0.24, glow: 2.2 });
    out.fx.push({ key: "glowL", cw: 256, ch: 256, draw: (p) => fxGlow(p, "#ffb45a"), x: X + 0.25, y: Y + 1.9, z: Z - 0.58, w: 1.4, h: 1.4, soft: true, opacity: 0.6, glow: 1.4 });
  }
  if (id === 17) {
    // the gate: a guest lays his hand on his heart and says the words; the gatekeeper welcomes him in
    const [X, Y, Z] = A.gate;
    stand(out, cam, W2(villager(2), 100, "guest"), [X + 0.5, Y, Z + 3.0], { mode: "stand", expr: t > 48.3 - L && t < 49.5 ? (Math.floor(t * 6) % 2 ? "whistle" : "smile_closed") : t >= 49.5 ? "smile" : "neutral", blink: t > 48.3 && t < 49.5 ? 1 : lidAt(t, 100), prop: "heart", facing: -1 });
    stand(out, cam, W2(santri(1), 101, "keeper"), [X - 1.1, Y, Z + 1.0], { mode: "stand", expr: t > 49.2 - L ? "grin" : "smile", blink: lidAt(t, 101), facing: 1, prop: t > 49.2 - L ? "palm" : null });
    for (let i = 0; i < 3; i++) stand(out, cam, W2(i % 2 ? localWoman(i + 3) : villager(i + 4), 102 + i, "q" + i), [X + 2.2 + 0.3 * hh2(i), Y, Z + 4.2 + i * 1.2], { mode: "stand", expr: i % 2 ? "smile" : "smile_closed", blink: lidAt(t, 102 + i), facing: -1 });
    for (const sx of [-1, 1]) {
      const ph = Math.round(((t * 3 + (sx > 0 ? 0.5 : 0)) % 1) * 12) / 12;
      out.fx.push({ key: `torch${ph}`, cw: 200, ch: 300, draw: (p) => fxTorch(p, ph), x: X + sx * 3.4, y: Y + 2.25, z: Z + 0.8, w: 0.4, h: 0.6, glow: 2.2 });
      out.fx.push({ key: "glowT", cw: 256, ch: 256, draw: (p) => fxGlow(p, "#ffa040"), x: X + sx * 3.4, y: Y + 2.2, z: Z + 0.85, w: 3.2, h: 3.2, soft: true, opacity: 0.45, glow: 1.4 });
    }
  }
  if (id === 18 || id === 19) {
    const [X, Y, Z] = KUDUS, ky = Y + 0.5, C = A.cow;
    stand(out, cam, W2(SUNAN_KUDUS, 110, "skudus"), [C[0] - 2.2, ky, C[2] + 1.4], { mode: "stand", expr: id === 19 && t > 52.25 - L ? "smile_closed" : "smile", blink: lidAt(t, 110), facing: 1, prop: id === 19 && t > 52.25 - L ? "palm" : null });
    stand(out, cam, W2(santri(0), 111, "s0"), [C[0] - 3.3, ky, C[2] + 0.2], { mode: "stand", expr: id === 19 && t > 52.6 ? "relief" : "neutral", blink: lidAt(t, 111), facing: 1 });
    stand(out, cam, W2(santri(1), 112, "s1"), [C[0] - 4.0, ky, C[2] + 1.2], { mode: "stand", expr: "smile_closed", blink: lidAt(t, 112), facing: 1 });
    stand(out, cam, W2(santri(2), 113, "s2"), [C[0] - 3.0, ky, C[2] - 1.0], { mode: "stand", expr: "smile", blink: lidAt(t, 113), facing: 1 });
    stand(out, cam, W2(HINDU, 114, "hindu"), [C[0] + 1.75, ky, C[2] + 0.9], { mode: "stand", expr: id === 19 && t > 53.7 - L ? "grin" : "smile", blink: lidAt(t, 114), facing: -1, prop: id === 19 && t > 54.3 ? "hands" : "tray" });
    cattle(out, "sapi", [C[0], ky, C[2]], id === 19 && t > 54.2 ? "relief" : "calm", id === 19 && t > 53.3 - L, false);
    if (id === 18) crowd(out, cam, t, 8, X - 7, X + 5, Z + 6, Z + 12, ky, (v) => (v % 3 ? localMan(v) : localWoman(v)), 41, 0.6);
  }
  if (id === 20) {
    const [X, Y, Z] = A.gamelan, gy = Y;
    stand(out, cam, W2(villager(1), 120, "keep"), [X - 0.9, gy, Z + 2.2], { mode: "stand", expr: t > 57.3 ? "stern" : "nervous", blink: lidAt(t, 120), prop: "hug", facing: -1 });
    stand(out, cam, W2(OFFICIAL, 121, "official"), [X + 0.9, gy, Z + 1.6], { mode: "stand", expr: "stern", blink: lidAt(t, 121), prop: t > 57.76 - L ? "point" : "crossed", facing: 1 });
  }
  if (id === 21) {
    const [X, Y, Z] = A.gamelan, gy = Y;
    const hit = Math.round(((t * 2.4) % 1) * 4) / 4;
    stand(out, cam, W2(villager(0), 125, "player"), [X - 0.6, gy, Z + 2.0], { mode: "sit", expr: "smile_closed", blink: lidAt(t, 125), prop: ["play", hit] });
    const sing = t > 60.2 - L;
    stand(out, cam, W2(oldBoy(1), 126, "singer"), [X + 1.0, gy, Z + 2.7], { mode: "stand", expr: sing ? (Math.floor(t * 5) % 2 ? "whistle" : "grin") : "smile", blink: lidAt(t, 126), facing: -1 });
    for (let k = 0; k < 8; k++) {
      const a = (t * 0.45 + k / 8) % 1, gold = k % 2 === 0;
      if (!gold && !sing) continue;
      const sx = gold ? X - 0.6 : X + 1.0;
      out.fx.push({ key: `note${k % 3}${gold}`, cw: 200, ch: 200, draw: (p) => fxNote(p, k % 3, gold ? "#b8862e" : "#3a6fc4"), x: sx + 0.5 * Math.sin(a * 6 + k), y: gy + 1.2 + a * 2.2, z: Z + 2.3, w: 0.32, h: 0.32 });
    }
  }
  if (id === 25 || id === 26) {
    const [X, Y, Z] = A.warung, ky = Y + 0.02;
    stand(out, cam, W2(SELLER, 130, "seller"), [X + 0.1, ky, Z - 0.9], { mode: "stand", expr: "smile", blink: lidAt(t, 130), facing: 0 });
    const lift = t > 75.7 - L;
    stand(out, cam, W2(EATER, 131, "eater"), [X - 0.4, ky, Z + 3.6], { mode: id === 26 ? "stand" : "sit", expr: id === 26 && lift ? "grin" : "smile", blink: lidAt(t, 131), prop: id === 26 ? (lift ? "bowl" : "bowl") : "bowl", facing: 1 });
    stand(out, cam, W2(modern(1), 132, "e2"), [X + 1.8, ky, Z + 1.6], { mode: "sit", expr: "smile_closed", blink: lidAt(t, 132), prop: "bowl", facing: -1 });
    stand(out, cam, W2(modern(2), 133, "e3"), [X - 1.2, ky, Z + 1.5], { mode: "sit", expr: "smile", blink: lidAt(t, 133), facing: 1 });
    const C: V3 = [X + 4.2, ky, Z + 1.4];
    cattle(out, "kerbau", C, "chew", false, false, (t * 1.5) % 1);
    cattle(out, "sapi", [C[0] + 3.2, ky, C[2] - 0.4], id === 26 && t > 76.45 - L ? "relief" : "calm", true, true);
    if (id === 25) crowd(out, cam, t, 12, X - 20, X + 30, Z + 6, Z + 14, ky, modern, 51, 0.7);
    for (let k = 0; k < 4; k++) { const a = (t * 0.6 + k / 4) % 1; out.fx.push({ key: `steam${k}`, cw: 256, ch: 256, draw: (p) => fxGlow(p, "#f4f1ea"), x: X + 0.55 + 0.1 * Math.sin(a * 5 + k), y: ky + 2.4 + a * 0.9, z: Z, w: 0.3 + a * 0.5, h: 0.3 + a * 0.5, soft: true, opacity: 0.35 * (1 - a) }); }
  }
  return out;
};
/** deck positions of the posed ships, filled by world.ts before stage() each frame */
export const SHIP_SEATS: Record<string, V3> = {};
export { fxBurst, clamp01, backOut, FPS, TODAY, DESA, KUDUS };
