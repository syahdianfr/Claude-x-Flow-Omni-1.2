// Our cast as lit flat cards in the 3D world (pool / actor / fx machinery from the bridge and Midway shorts) and who
// stands where in every shot: merchants from Arabia, Gujarat and China, local Malay and Javanese people, the king of
// Malacca and the princess of Pasai, the Wali Songo, Sunan Kalijaga as the dalang, Sunan Kudus, a Hindu neighbour, the
// sacred cow and a buffalo, and modern Indonesians. Saints are drawn calm and dignified (no gags on them); no prayer
// postures are drawn; no Arabic script appears anywhere.
import * as THREE from "three";
import { Pen, bodyFront, bodySide, bodyBack, Outfit, Expr, FrontOpts, SideOpts, fxContact, fxShadow, fxNote, fxBurst, fxCloud } from "./toon";
import { fxCattle, fxWayang, fxCoin, fxWind, fxGlow, fxTorch, fxClove, fxFlag, fxCloveBranch, Moo } from "./fx2";
import { fxFlame, fxSmoke } from "./fx";
import { FPS, SHOTS, V3, smooth, clamp01, backOut, Light, A, rel, PIER_Y, GROUND, MALACCA, PORT, TERNATE, FORT, AFO, ISLES, ISLE_LIST, ST, sw } from "./story";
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
const CONTACT: Record<Light, [number, number, number]> = { day: [0.2, 0.21, 0.33], map: [0.2, 0.21, 0.33], golden: [0.24, 0.2, 0.33], dawn: [0.24, 0.2, 0.33], night: [0.12, 0.12, 0.24], interior: [0.22, 0.2, 0.3] };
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
const GUJ: Outfit = { jacket: "#f2ead8", pants: "#efe6d2", boots: "#8a5a34", dress: "#f4efe2", hat: "turban", cap: "#f8f6ef", moustache: "#2a201a", skin: "#b9805a", sash: "#3f6f8a" }; // white jama + small white turban
const HUI: Outfit = { jacket: "#3b5c8c", pants: "#2e3a52", boots: "#2a2420", dress: "#35547f", hat: "kufi", cap: "#f6f4ee", beard: "#2a2420", skin: "#f0caa0" };
// local men: a short lurik / plain shirt over a kain worn to the shin, iket headcloth (no long robe, no hood)
const localMan = (v: number): Outfit => ({ jacket: ["#e6d8b8", "#3e5a7a", "#a8583a", "#d9c49a", "#5a6a4a"][v % 5], pants: ["#6a3a2a", "#3a3a4a", "#5a3a22", "#4a4a3a", "#7a4a2a"][(v + 2) % 5],
  boots: "#5a3b2a", hat: "iket", cap: ["#4a2e1e", "#2a2a3a", "#6a4020", "#2e3a2a"][v % 4], skin: SK[v % 5], wrap: true });
const localWoman = (v: number): Outfit => ({ jacket: ["#e9c3a0", "#c25a5a", "#d8a65a", "#9a6a8a", "#5a8a7a"][v % 5], pants: "#4a3a2a", boots: "#5a3b2a",
  dress: ["#6a3a2a", "#7a2a3a", "#4a3a5a", "#5a4a2a"][v % 4], hat: "sanggul", hair: "#1d1512", band: v % 2 ? "#f6f1e4" : "#f29a2e", skin: SK[(v + 1) % 5] });
const BRIDE: Outfit = { jacket: "#9a2f2a", pants: "#4a3a2a", boots: "#7a4a2a", dress: "#7a2420", hat: "selendang", cap: "#d4a23c", hair: "#1d1512", band: "#e2b84a", skin: SK[3] };
const GROOM: Outfit = { ...ARAB, jacket: "#f6f2e4", dress: "#e9dfc6" };
const KING: Outfit = { jacket: "#e3b23c", pants: "#c7902a", boots: "#6a4a2a", dress: "#c28a2a", hat: "tengkolok", cap: "#e8b83c", moustache: "#1d1512", skin: SK[1], build: "stout" };
const PRINCESS: Outfit = { jacket: "#d98fa0", pants: "#4a3a2a", boots: "#7a4a2a", dress: "#cf8496", hat: "selendang", cap: "#6f9e7e", hair: "#1d1512", band: "#e2b84a", skin: SK[3] };
const SYAH: Outfit = { jacket: "#7a2e2a", pants: "#3a2a2a", boots: "#4a2a1a", dress: "#3a2a4a", hat: "tengkolok", cap: "#e3b23c", moustache: "#1d1512", skin: SK[2], sash: "#e3b23c" }; // Malacca official: folded headcloth + sash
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

// ---------------- Clove Island characters ----------------
const ternMan = (v: number): Outfit => ({ jacket: ["#f2ead8", "#e6d8b8", "#3e5a7a", "#a8583a"][v % 4], pants: ["#8a2a2a", "#2a3a6a", "#5a3a22", "#3a4a3a"][(v + 1) % 4], boots: "#5a3b2a", hat: "iket", cap: ["#b8302a", "#3a2a4a", "#2a4a3a", "#6a4020"][v % 4], skin: SK[(v + 2) % 5], wrap: true });
const ZAINAL: Outfit = { jacket: "#e9d79a", pants: "#e9e4d6", boots: "#6a4a2a", dress: "#e2c87a", hat: "turban", cap: "#f8f6ef", band: "#d9b04a", moustache: "#1d1512", skin: SK[1], sash: "#7a2e2a" }; // royal yellow, gold-banded turban
const SULTAN: Outfit = { ...ZAINAL, sash: "#a8302a" }; // the same ruler as at Giri (green is for Hairun)
const TEACHER: Outfit = { jacket: "#f2efe6", pants: "#e9e4d6", boots: "#7a5a3a", dress: "#efeadf", hat: "turban", cap: "#f8f6ef", beard: "#8a8580", skin: SK[0] };
const HAIRUN: Outfit = { jacket: "#4a7a5a", pants: "#3a4a3a", boots: "#5a3b2a", dress: "#3f6a4e", hat: "turban", cap: "#f8f6ef", band: "#d9b04a", beard: "#e8e4dc", skin: SK[1] };
const CAPTAIN: Outfit = { jacket: "#9aa2ac", pants: "#6a2a2a", boots: "#2a2424", hat: "morion", beard: "#3a2a20", buttons: "#c9ced4", sash: "#b8302a", skin: "#f2c9a8" }; // steel breastplate + red sash (a black coat read as a priest)
const PSOLDIER = (v: number): Outfit => ({ jacket: ["#a83a32", "#8a6a3a", "#6a2a2a"][v % 3], pants: "#3a3a48", boots: "#2a2424", hat: "morion", moustache: v % 2 ? "#3a2a20" : undefined, skin: ["#f2c9a8", "#e8bf98", "#f0caa0"][v % 3] });
const BAAB: Outfit = { jacket: "#d9a63a", pants: "#3a2a2a", boots: "#4a2a1a", hat: "turban", cap: "#f8f6ef", band: "#d9b04a", moustache: "#1d1512", skin: SK[1], sash: "#a8302a", wrap: true }; // the white gold-banded turban of his father, royal yellow
const WARRIOR = (v: number): Outfit => ({ jacket: ["#3a3030", "#5a2a2a", "#2a3a3a"][v % 3], pants: ["#8a2a2a", "#2a2a3a"][v % 2], boots: "#3a2a1a", hat: "iket", cap: "#b8302a", skin: SK[(v + 1) % 5], wrap: true });
const EMPEROR: Outfit = { jacket: "#e3b23c", pants: "#c7902a", boots: "#3a2a1a", dress: "#d9a63a", hat: "imperial", moustache: "#1d1512", skin: "#f0caa0", build: "stout" };
const COURTIER: Outfit = { jacket: "#a8302a", pants: "#6a2020", boots: "#1d1512", dress: "#9a2a26", hat: "wusha", skin: "#f0caa0" };
const EUROM: Outfit = { jacket: "#6a4a32", pants: "#3a2a22", boots: "#2a1a14", dress: "#5a2a2a", hat: "flatcap", cap: "#2a2430", moustache: "#6a4a30", skin: "#f2c9a8" };
const DUTCH = (v: number): Outfit => ({ jacket: ["#6a3a2a", "#2f4a3a", "#7a2e2e"][v % 3], pants: "#5a4a3a", boots: "#3a2a1a", hat: "widebrim", cap: "#4a3a2e", band: "#e07a2a", scarf: "#f4f0e6", sash: "#e07a2a", moustache: "#5a3a20", skin: "#f2c9a8" }); // VOC: white collar, orange sash
const POIVRE: Outfit = { jacket: "#2f4a7a", pants: "#e9e2cf", boots: "#2a2424", hat: "tricorne", skin: "#f2c9a8", buttons: "#e8c45a" };
const FARMER = (v: number): Outfit => ({ jacket: ["#e8d9b8", "#3e6a8a", "#c25a3a", "#5a7a4a"][v % 4], pants: ["#3a3a4a", "#5a4a3a"][v % 2], boots: "#3a2a22", hat: v % 2 ? "hijab" : "peci", cap: ["#c25a7a", "#1f1c22", "#3f6f8a", "#1f1c22"][v % 4], skin: SK[v % 5] });
const SMOKER: Outfit = { jacket: "#e9e4da", pants: "#3b4a6a", boots: "#3a2a22", hat: "peci", moustache: "#2a201a", skin: SK[2] };
const TRUCKMAN: Outfit = { jacket: "#f4f1ea", pants: "#3a3a3a", boots: "#3a2a22", hat: "cap", cap: "#e04a6a", skin: SK[3] };

// ---------------- per-shot staging ----------------
export type ShipPose = { kind: "dhow" | "junk" | "indian" | "carrack" | "kora"; pos: V3; yaw: number; sail: "full" | "limp"; scale?: number };
export const shipsFor = (id: number, t: number): ShipPose[] => {
  const T = TERNATE, out: ShipPose[] = [];
  if (id === 6) { const u = t - SHOTS[5].a / FPS; return [
    { kind: "dhow", pos: rel(T, 44, 0, -140 + 6 * u), yaw: Math.PI + 0.05, sail: "full" },
    { kind: "junk", pos: rel(T, 56, 0, -178 + 6 * u), yaw: Math.PI, sail: "full" },
    { kind: "indian", pos: rel(T, 30, 0, -196 + 6 * u), yaw: Math.PI + 0.1, sail: "full" }]; }
  if (id === 11) { const u = t - SHOTS[10].a / FPS; return [{ kind: "carrack", pos: rel(FORT, -24 + 2.2 * u, -GROUND, -100 + 3.3 * u), yaw: Math.PI + 0.6, sail: "full" }]; } // broadside, heading for the shore
  if (id === 13) return [{ kind: "carrack", pos: rel(FORT, -8, -GROUND, -78), yaw: 1.3, sail: "full" }]; // sails set: bare yards read as crosses
  if (id === 14) { const u = t - SHOTS[13].a / FPS; for (let i = 0; i < 6; i++) out.push({ kind: "kora", pos: rel(T, -60 - i * 26 + (i % 2) * 8, 0, -110 - (i % 3) * 22 + 3 * u), yaw: Math.PI - 0.1, sail: "full" }); return out; }
  if (id === 15) { for (let i = 0; i < 10; i++) { const a = -Math.PI * 0.97 + (i / 9) * Math.PI * 0.94; out.push({ kind: "kora", pos: [FORT[0] + Math.cos(a) * 72, 0, FORT[2] - 58 + Math.sin(a) * 26], yaw: a + Math.PI, sail: "full" }); } return out; } // a ring of war canoes on the water, bows to the fort
  if (id === 19) { const u = t - SHOTS[18].a / FPS; const kinds = ["dhow", "junk", "indian", "dhow", "junk", "indian", "dhow", "junk"] as const;
    kinds.forEach((k, i) => out.push({ kind: k, pos: rel(T, 40 + i * 3, 0, -58 - i * 30 + 2 * u), yaw: Math.PI + 0.04, sail: i < 1 ? "limp" : "full" })); return out; } // a queue to the pier
  if (id === 1 || id === 2 || id === 10 || id === 17) return [{ kind: "dhow", pos: rel(T, 46, 0, -26), yaw: 0.1, sail: "limp" }, { kind: "junk", pos: rel(T, 30, 0, -34), yaw: -0.1, sail: "limp" }];
  if (id === 7 || id === 8) return [{ kind: "dhow", pos: rel(id === 7 ? PORT : MALACCA, -7, 0, -27), yaw: 0.04, sail: "limp" }, { kind: "indian", pos: rel(id === 7 ? PORT : MALACCA, 9, 0, -31), yaw: -0.05, sail: "limp" }];
  return out;
};
export const SHIP_SEATS: Record<string, V3> = {};

export const stage = (id: number, t: number, cam: CamInfo): Stage => {
  const out: Stage = { places: [], fx: [] };
  const s = SHOTS[id - 1];
  LNAME = s.light; SUN = cam.sun.clone().normalize();
  const L = LEAD, S0 = s.a / FPS;
  const smoke = (x: number, y: number, z: number, n: number, size: number, dark = 1) => {
    for (let k = 0; k < n; k++) { const a = (t * 0.25 + k / n) % 1; out.fx.push({ key: `smk${dark}${k % 4}`, cw: 256, ch: 256, draw: (p) => fxSmoke(p, dark, k % 4), x: x + a * size * 0.6 + Math.sin(k) * size * 0.2, y: y + a * size * 2.2, z: z + Math.cos(k * 1.3) * size * 0.2, w: size * (0.5 + a), h: size * (0.5 + a), soft: true, opacity: 0.85 * (1 - a) }); }
  };
  const flame = (x: number, y: number, z: number, h: number, i: number) => { const ph = Math.round((((t * 1.6 + i * 0.37) % 1) + 1) % 1 * 12) / 12; out.fx.push({ key: `flame${ph}${i % 3}`, cw: 300, ch: 500, draw: (p: Pen) => fxFlame(p, ph, i % 3), x, y: y + h * 0.45, z, w: h * 0.6, h, glow: 1.9 }); };
  if (id === 1 || id === 19) { // Gamalama's summit wisp and its cap of cloud
    smoke(TERNATE[0] + 10, 755, TERNATE[2] + 1350, 6, 90, 0);
    for (let k = 0; k < 5; k++) out.fx.push({ key: `cloudT${k % 3}`, cw: 512, ch: 256, draw: (p) => fxCloud(p, k % 3), x: TERNATE[0] - 420 + k * 210, y: 560 + (k % 2) * 70, z: TERNATE[2] + 1150 + (k % 3) * 120, w: 420, h: 170, soft: true, opacity: 0.92 });
  }
  if (id === 2) {
    const P = rel(TERNATE, -100, GROUND, 180);
    stand(out, cam, W2(ternMan(0), 1, "picker"), [P[0] + 0.15, P[1], P[2]], { mode: "stand", expr: "smile", blink: lidAt(t, 1), prop: "palm", facing: -1 });
    out.fx.push({ key: "branch", cw: 700, ch: 700, draw: fxCloveBranch, x: P[0] - 0.52, y: P[1] + 1.56, z: P[2] - 0.25, w: 1.0, h: 1.0 });
    const pop = t - sw(0, 16) + L;
    if (pop > 0) { const k = backOut(clamp01(pop / 0.35)); out.fx.push({ key: "clove", cw: 300, ch: 600, draw: fxClove, x: P[0] + 0.75, y: P[1] + 1.5, z: P[2] - 0.6, w: 0.3 * k, h: 0.6 * k, glow: 1.05 }); }
  }
  if (id === 3) ISLE_LIST.forEach(([dz, , h], i) => {
    const t0 = sw(1, 10) + i * 0.22, k = backOut(clamp01((t - t0 + L) / 0.35));
    if (k > 0) out.fx.push({ key: "isleGlow", cw: 256, ch: 256, draw: (p) => fxGlow(p, "#ffd56a"), x: ISLES[0], y: h + 120, z: ISLES[2] + dz, w: 260 * k, h: 260 * k, glow: 1.6, soft: true, opacity: 0.9, nofog: true });
  });
  if (id === 4) {
    const [X, Y, Z] = A.throne;
    stand(out, cam, W2(EMPEROR, 10, "emperor"), [X, Y + 0.0, Z - 1.0], { mode: "sit", expr: "smile_closed", blink: lidAt(t, 10) }, 1, {}, front, false);
    const bow = smooth((t - sw(2, 12) + L) / 0.5);
    const CX = X - 0.62, CZ = Z - 5.6;
    stand(out, cam, W2(COURTIER, 11, "courtier"), [CX, 0, CZ], { mode: "stand", expr: t > sw(2, 3) - L && t < sw(2, 8) ? (Math.floor(t * 6) % 2 ? "whistle" : "smile_closed") : "smile", blink: lidAt(t, 11), facing: -1, tilt: 14 * bow, prop: t < sw(2, 3) ? "palm" : null });
    { const u = clamp01((t - (sw(2, 2) - L)) / Math.max(0.3, sw(2, 3) - sw(2, 2))); if (u < 1) out.fx.push({ key: "clove", cw: 300, ch: 600, draw: fxClove, x: CX + 0.24 - 0.24 * u, y: 1.0 + 0.22 * u, z: CZ - 0.12, w: 0.07, h: 0.14, glow: 1.05 }); } // the clove goes to his lips
    if (t > sw(2, 6) - L && t < sw(2, 10)) for (let k = 0; k < 3; k++) { const u = ((t - sw(2, 6)) * 2 + k / 3) % 1; const q = Math.round(u * 8) / 8; out.fx.push({ key: `twk${q}`, cw: 400, ch: 400, draw: (p) => fxBurst(p, q, "#ffe27a", 4, 10, 170), x: CX + 0.08 + u * 0.4, y: 1.24 + u * 0.22 + 0.04 * k, z: CZ - 0.15, w: 0.14, h: 0.14, glow: 1.8 }); } // sweet breath, from his mouth toward the emperor
  }
  if (id === 5) {
    const [X, Y, Z] = A.table;
    stand(out, cam, W2(EUROM, 15, "euro"), [X - 0.95, 0, Z + 1.9], { mode: "stand", expr: t > sw(2, 17) - L ? "shock" : "nervous", blink: lidAt(t, 15), facing: 1, prop: "palm" });
    for (let k = 0; k < 5; k++) { const u = (t - sw(2, 16) - k * 0.1) / 0.8; if (u > 0 && u < 1) { const c = Math.round(Math.cos(u * 10 + k) * 10) / 10; out.fx.push({ key: `ducat${c}`, cw: 200, ch: 200, draw: (p) => fxCoin(p, c, true), x: X + 0.5 + (k - 2) * 0.15, y: Y + 0.5 + 0.8 * Math.sin(u * Math.PI), z: Z - 0.2, w: 0.14, h: 0.14, glow: 1.15 }); } }
  }
  if (id === 7) {
    const [X, Y, Z] = A.jpier;
    for (let i = 0; i < 3; i++) stand(out, cam, W2(localMan(i + 2), 20 + i, "mid" + i), [X - 1.0 + i, Y, Z + 0.4 * (i % 2)], { mode: "stand", expr: i === 1 ? "grin" : "smile", blink: lidAt(t, 20 + i), facing: (([1, 0, -1] as const)[i]), prop: i === 1 ? "coin" : "crossed" });
    for (let k = 0; k < 6; k++) { const u = ((t * 0.8 + k / 6) % 1); const c = Math.round(Math.cos(u * 12 + k) * 10) / 10; out.fx.push({ key: `coin${c}`, cw: 200, ch: 200, draw: (p) => fxCoin(p, c), x: X - 0.2 + (k - 3) * 0.35, y: Y + 2.3 + u * 1.2, z: Z + 0.6, w: 0.22, h: 0.22, glow: 1.15 }); }
  }
  if (id === 8) {
    const [X, Y, Z] = A.mPier;
    stand(out, cam, W2(SYAH, 25, "syah"), [X - 0.9, Y, Z + 1.2], { mode: "stand", expr: "grin", blink: lidAt(t, 25), facing: 1, prop: "coin" });
    for (let i = 0; i < 3; i++) { const z = Z + 0.3 + (t - S0) * 0.7 - i * 2.4; if (z > Z - 6 && z < Z + 3) stand(out, cam, W2(localMan(i + 5), 26 + i, "por" + i), [X - 0.05, Y, z], { mode: "stroll", phase: Math.round(((t * 1.8 + i * 0.3) % 1) * 30) / 30, expr: "stern", blink: lidAt(t, 26 + i), prop: "sack" }); }
    for (let k = 0; k < 3; k++) { const tk = S0 + 0.25 + k * 0.55, u = (t - tk) / 0.45; if (u > 0 && u < 1) { const c = Math.round(Math.cos(u * 3) * 10) / 10; out.fx.push({ key: `coin${c}`, cw: 200, ch: 200, draw: (p) => fxCoin(p, c), x: X - 0.3 - 0.35 * u, y: Y + 1.25 + Math.sin(u * Math.PI) * 0.35, z: Z + 1.3, w: 0.2, h: 0.2, glow: 1.15 }); } } // coin from the porter's hand to his palm
  }
  if (id === 9) {
    const [X, Y, Z] = A.giri;
    stand(out, cam, W2(ZAINAL, 30, "zainal"), [X - 0.65, Y + 0.7, Z - 5.2], { mode: "cross", expr: "smile_closed", blink: lidAt(t, 30), facing: 1 }, 1, {}, front, false);
    stand(out, cam, W2(TEACHER, 31, "teacher"), [X + 0.65, Y + 0.7, Z - 5.4], { mode: "cross", expr: "smile_closed", blink: lidAt(t, 31), facing: -1 }, 1, {}, front, false);
    out.fx.push({ key: "mat", cw: 512, ch: 256, draw: fxMat, x: X, y: Y + 0.72, z: Z - 5.3, w: 2.6, h: 1.1, flat: true });
  }
  if (id === 10) {
    const [X, Y, Z] = A.balai, py = Y + 1.4 + 0.4;
    stand(out, cam, W2(SULTAN, 32, "sultan"), [X, py, Z + 1.2], { mode: "stand", expr: "smile", blink: lidAt(t, 32) }, 1, {}, front, true);
    for (const [x, z, i] of [[-1.35, 2.3, 0], [1.35, 2.3, 1], [-1.9, 0.5, 2], [1.9, 0.5, 3]] as const) stand(out, cam, W2(ternMan(i + 4), 33 + i, "ct" + i), [X + x, Y + 1.4, Z + z], { mode: "sit", expr: "smile_closed", blink: lidAt(t, 33 + i), facing: x < 0 ? 1 : -1 });
    for (let k = 0; k < 7; k++) { const u = (t - S0 - 0.2 - k * 0.12) / 1.0; if (u > 0 && u < 1) { const c = Math.round(Math.cos(u * 10 + k) * 10) / 10; out.fx.push({ key: `coin${c}`, cw: 200, ch: 200, draw: (p) => fxCoin(p, c), x: X + (k - 3) * 0.4, y: py + 2.4 + 1.2 * Math.sin(u * Math.PI), z: Z + 0.8, w: 0.28, h: 0.28, glow: 1.15 }); } }
  }
  if (id === 11) for (let i = 0; i < 4; i++) stand(out, cam, W2(PSOLDIER(i), 40 + i, "ps" + i), [FORT[0] - 9 + i * 6, FORT[1] + 7.0, FORT[2] - 22.6], { mode: "stand", expr: "stern", blink: lidAt(t, 40 + i) }, 1, {}, front, false);
  if (id === 12) {
    const [X, , Z] = ROOM, gone = t > sw(6, 11) - L;
    if (!gone) stand(out, cam, W2(HAIRUN, 45, "hairun"), [X - 1.0, 0, Z + 0.2], { mode: "sit", expr: "smile_closed", blink: lidAt(t, 45), facing: 1 }, 1, {}, front, false);
    else out.fx.push({ key: "turban2", cw: 300, ch: 220, draw: fxTurban, x: X - 0.62, y: 0.88, z: Z - 0.3, w: 0.4, h: 0.29 }); // his turban left on the table
    stand(out, cam, W2(CAPTAIN, 46, "captain"), [X + 1.0, 0, Z + 0.2], { mode: "sit", expr: gone ? "stern" : "smile_closed", blink: lidAt(t, 46), facing: -1 }, 0.96, {}, front, false);
    const ph = Math.round(((t * 3) % 1) * 12) / 12;
    if (!gone || t < sw(6, 11) + 0.15) out.fx.push({ key: `torch${ph}`, cw: 200, ch: 300, draw: (p) => fxTorch(p, ph), x: X, y: 1.05, z: Z, w: 0.1, h: 0.15, glow: 2.2 });
    if (gone) smoke(X, 1.02, Z, 2, 0.12, 0);
  }
  if (id === 13) {
    stand(out, cam, W2(CAPTAIN, 46, "captain"), [FORT[0] + 2, FORT[1] + 7.0, FORT[2] - 22.6], { mode: "stand", expr: "smile_closed", blink: lidAt(t, 46), prop: "crossed" }, 1, {}, front, false);
    stand(out, cam, W2(PSOLDIER(1), 41, "ps1"), [FORT[0] - 1.2, FORT[1] + 7.0, FORT[2] - 22.4], { mode: "stand", expr: "smile_closed", blink: lidAt(t, 41) }, 1, {}, front, false);
  }
  if (id === 14) {
    const sp = SHIP_SEATS.kora0;
    if (sp) stand(out, cam, W2(BAAB, 50, "baab"), sp, { mode: "stand", expr: "stern", blink: lidAt(t, 50), prop: "point", facing: 1 }, 1.05, {}, front, false);
    for (const k of ["kora1", "kora2", "kora9"]) if (SHIP_SEATS[k]) stand(out, cam, W2(WARRIOR(k.length), 51 + k.length, k), SHIP_SEATS[k], { mode: "stand", expr: "stern", blink: lidAt(t, 51) }, 1, {}, front, false);
  }
  if (id === 15) {
    const surrender = t > sw(9, 9) - L;
    if (surrender) { const k = smooth((t - sw(9, 9) + L) / 0.6); out.fx.push({ key: `flagW${Math.round(t * 4) % 2}`, cw: 300, ch: 300, draw: (p) => fxFlag(p, Math.round(t * 4) % 2), x: FORT[0] + 1.5, y: FORT[1] + 9 + 4 * k, z: FORT[2] - 23.5, w: 7, h: 7 }); }
    for (const [dx, dz] of [[-14, 6], [9, -4], [18, 10]] as const) smoke(FORT[0] + dx, FORT[1] + 6, FORT[2] + dz, 4, 7, 1);
    for (let i = 0; i < 12; i++) stand(out, cam, W2(WARRIOR(i), 90 + i, "wb" + i), [FORT[0] - 30 + i * 5.2, GROUND, FORT[2] - 33 - (i % 2) * 2], { mode: "stand", expr: "stern", blink: lidAt(t, 90 + i) }, 1.3);
    for (let i = 0; i < 3; i++) stand(out, cam, W2(PSOLDIER(i), 40 + i, "ps" + i), [FORT[0] - 6 + i * 5, FORT[1] + 7.0, FORT[2] - 22.6], { mode: "stand", expr: surrender ? "dazed" : "nervous", blink: lidAt(t, 40 + i) }, 1, {}, front, false);
  }
  if (id === 17) {
    const [X, Y, Z] = A.market;
    stand(out, cam, W2(ternMan(1), 55, "seller"), [X - 0.19, Y, Z + 1.2], { mode: "stand", expr: "grin", blink: lidAt(t, 55), prop: "sack" }, 1.15); // the one sack, centred between the two front coins (the camera sits 0.3 off axis)
    const bidders: [number, number, Outfit][] = [[-1.05, -0.6, ARAB], [1.05, -0.7, GUJ], [-0.7, -2.2, HUI], [0.7, -2.3, localMan(3)], [-1.6, 0.6, PSOLDIER(0)], [1.6, 0.5, localMan(6)]];
    bidders.forEach(([x, z, o], i) => { const up = t > S0 + 0.3 + i * 0.22; stand(out, cam, W2(o, 56 + i, "bid" + i), [X + x, Y, Z + z], { mode: "stand", expr: up ? "grin" : "smile", blink: lidAt(t, 56 + i), prop: up ? "coin" : null, facing: x < 0 ? 1 : -1 });
      if (up) out.fx.push({ key: `coin1`, cw: 200, ch: 200, draw: (p) => fxCoin(p, 1), x: X + x + 0.35 * (x < 0 ? 1 : -1), y: Y + 1.8, z: Z + z, w: 0.17, h: 0.17, glow: 1.15 }); });
  }
  if (id === 18) {
    const [X, Y, Z] = A.truck;
    stand(out, cam, W2(TRUCKMAN, 60, "truck"), [X + 0.4, Y + 0.9, Z - 1.5], { mode: "stand", expr: "grin", blink: lidAt(t, 60), prop: "icecream" }, 1, {}, front, false);
    for (let i = 0; i < 12; i++) stand(out, cam, W2(modern(i + 3), 61 + i, "q" + i), [X + 0.5 + (i % 2) * 0.35, Y + 0.08, Z - 1.9 - i * 0.9], { mode: "stand", expr: i % 2 === 0 ? "nervous" : "whistle", blink: lidAt(t, 61 + i), facing: -1, prop: i === 0 ? "icecream" : null }, 0.82);
    out.fx.push({ key: "sun", cw: 256, ch: 256, draw: (p) => fxGlow(p, "#fff2a0"), x: X - 6, y: Y + 15, z: Z + 30, w: 9, h: 9, glow: 2.2, soft: true, opacity: 1, nofog: true }); // the hottest day
  }
  if (id === 20) {
    const P = rel(A.GROVE, 0, GROUND, 20);
    for (let i = 0; i < 3; i++) { const x = P[0] - 1.15 + i * 1.15, z = P[2] - 13.2 + (i % 2) * 1.0; stand(out, cam, W2(DUTCH(i), 70 + i, "nl" + i), [x, P[1], z], { mode: "stand", expr: "stern", blink: lidAt(t, 70 + i), prop: "torch", facing: i === 1 ? 0 : i ? -1 : 1 });
    }
    for (const [i, dx] of [[0, -2.4], [1, 2.4], [2, -6.5], [3, 6.5]] as const) { const x = P[0] + dx, z = P[2] + 7 + (i % 2), k = smooth((t - S0 - 0.3 - i * 0.25) / 0.6); if (k > 0) { flame(x, P[1] + 6.4, z, 4.6 * k, i + 3); smoke(x, P[1] + 10, z, 3, 4, 1); } } // flames in the crowns, between the men
  }
  if (id === 21) {
    const P = rel(AFO, 4.6, 9, -23), u = smooth((t - (sw(13, 9) - 0.3)) / 1.4) * 1.25 + 0.15 * clamp01((t - sw(13, 14)) / 1.6);
    stand(out, cam, W2(POIVRE, 75, "poivre"), [P[0] - u, P[1], P[2]], { mode: "stroll", phase: Math.round(((t * 1.4) % 1) * 30) / 30, expr: t > sw(13, 12) - L ? "grin" : "nervous", blink: lidAt(t, 75), prop: "pot", facing: 1 });
    out.fx.push({ key: "moon", cw: 256, ch: 256, draw: (p) => fxGlow(p, "#f6f0d8"), x: P[0] - 60, y: P[1] + 70, z: P[2] + 160, w: 30, h: 30, glow: 1.6, soft: true, opacity: 1, nofog: true });
  }
  if (id === 22) {
    const [X, Y, Z] = A.tarps;
    out.fx.push({ key: "clovePile", cw: 1024, ch: 512, draw: fxClovePile, x: X + 0.15, y: Y + 0.06, z: Z - 1.0, w: 1.5, h: 0.75, flat: true }); // cloves you can count
    for (let i = 0; i < 3; i++) stand(out, cam, W2(FARMER(i), 80 + i, "far" + i), [X - 3.2 + i * 4.2, Y, Z + 1.2 + (i % 2) * 0.4], { mode: "stand", expr: i === 1 ? "smile" : "smile_closed", blink: lidAt(t, 80 + i), prop: "rake", facing: i === 2 ? -1 : 1, tilt: 4 * Math.sin(t * 3 + i) });
  }
  if (id === 23) {
    const [X, Y, Z] = A.bench;
    stand(out, cam, W2(SMOKER, 85, "smoker"), [X, Y + 0.2, Z - 0.1], { mode: "sit", expr: t > sw(14, 13) - L ? "smile_closed" : "smile", blink: lidAt(t, 85), prop: "kretek", facing: -1 }, 1, {}, front, false);
    const ex = X - 0.44, ey = Y + 0.99; // the kretek tip (screen-right of him)
    for (let k = 0; k < 4; k++) { const a = (t * 0.35 + k / 4) % 1; out.fx.push({ key: `smk0${k}`, cw: 256, ch: 256, draw: (p) => fxSmoke(p, 0, k), x: ex + 0.04 * Math.sin(a * 8 + k), y: ey + 0.04 + a * 0.8, z: Z - 0.25, w: 0.1 + a * 0.32, h: 0.1 + a * 0.32, soft: true, opacity: 0.9 * (1 - a * 0.7) }); } // a thin curl rising from the tip
    if (Math.floor(t * 7) % 3 === 0) out.fx.push({ key: "crk", cw: 500, ch: 500, draw: (p) => fxBurst(p, 0.4, "#ffb04a", 6, 20, 160), x: ex, y: ey, z: Z - 0.25, w: 0.1, h: 0.1, glow: 2 });
  }
  return out;
};
/** the talks room inside the fort (a small interior set far from the island) */
export const ROOM: V3 = [-12000, 0, 800];
/** a scatter of individual dried cloves (stalk + round head + four sepals), seen from above; canvas 1024 x 512 */
const fxClovePile = (p: Pen) => {
  p.ol = 3;
  for (let i = 0; i < 90; i++) {
    const h1 = Math.sin(i * 12.9898) * 43758.5453, h2 = Math.sin(i * 78.233) * 12345.678, h3 = Math.sin(i * 39.425) * 24634.6345;
    const x = 40 + (h1 - Math.floor(h1)) * 944, y = 40 + (h2 - Math.floor(h2)) * 432, a = (h3 - Math.floor(h3)) * Math.PI * 2, L = 54;
    const c = ["#5a2e1c", "#7a3e24", "#8a4a2a", "#6a3420"][i % 4], ex = x + Math.cos(a) * L, ey = y + Math.sin(a) * L;
    p.stroke([[x, y], [ex, ey]], 11, "#1a0e08"); p.stroke([[x, y], [ex, ey]], 7, c);
    for (let k = 0; k < 4; k++) { const b = a + Math.PI / 4 + (k * Math.PI) / 2; p.stroke([[ex, ey], [ex + Math.cos(b) * 9, ey + Math.sin(b) * 9]], 4, c); }
    p.ell(ex, ey, 9, 9, mix2(c), 2.5);
  }
};
const mix2 = (c: string) => (c === "#5a2e1c" ? "#4a2214" : "#5e2c18");
/** woven pandan mat (seen from above when flat) */
const fxMat = (p: Pen) => { p.ol = 5; p.poly([[16, 16], [496, 16], [496, 240], [16, 240]], "#c9a86a", 6); for (let k = 1; k < 12; k++) p.stroke([[16 + k * 40, 20], [16 + k * 40, 236]], 3, "#a8884e"); p.poly([[30, 30], [482, 30], [482, 226], [30, 226]], null, 3); };
/** Hairun's white turban on the table, drawn as he wore it (same dome, horizontal wraps, gold band across the front)
 *  with its loose end trailing off the table; canvas 300 x 220 */
const fxTurban = (p: Pen) => {
  p.ol = 6;
  p.ell(150, 182, 126, 18, "#4a3a2e", 0);
  p.poly([[236, 160], [272, 176], [292, 214], [276, 218], [258, 184], [226, 172]], "#e9e3d2", 5); // loose end
  const pts: [number, number][] = [];
  for (let i = 0; i <= 24; i++) { const a = Math.PI * (1 + i / 24); pts.push([150 + 118 * Math.cos(a), 176 + 112 * Math.sin(a)]); }
  pts.push([268, 180], [32, 180]);
  p.poly(pts, "#f6f3ea", 6);
  for (let k = 1; k <= 3; k++) { const yy = 176 - 112 * 0.22 * k, xx = 118 * Math.sqrt(1 - (0.22 * k) ** 2) * 0.97; p.stroke([[150 - xx, yy + 6], [150 + (k % 2 ? 10 : -10), yy - 10], [150 + xx, yy + 6]], 4, "#b9b2a2"); }
  p.stroke([[42, 152], [258, 152]], 10, "#d9b04a");
};
export { fxBurst, clamp01, backOut, FPS, TERNATE, ISLES, ST, sw, PORT, MALACCA, PIER_Y, GROUND };
