// Our cast as lit flat cards in the 3D world (pool / actor / fx machinery from the bridge short) plus who stands where
// in every Midway shot: Nagumo, the codebreakers, the Midway radioman, pilots in their cockpits, hangar crews, the
// bedroom guy; and the 2D effects (thought bubble, radio waves, bursts, smoke, clothes, cartoon bombs, steam).
import * as THREE from "three";
import { Pen, bodyFront, bodySide, Outfit, Expr, FrontOpts, SideOpts, SKINS, fxBurst, fxContact, fxShadow, fxPlank, mix } from "./toon";
import { fxThought, fxRadio, fxSmoke, fxCloth, fxCartoonBomb, fxHole, fxFlak, fxSpeed, fxBoil, bombIcon } from "./fx";
import {
  FPS, SHOTS, V3, W, smooth, clamp01, NAGUMO, NAGUMO_DUSK, BASEMENT, HANGAR, BEDROOM, KITCHEN, RADIOMAN, TANK, ISLAND, ISLAND_Y, HOLE, DECK, Light,
} from "./story";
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
export type Place = { key: string; draw: (p: Pen) => void; x: number; y: number; z: number; scale?: number; mirror?: boolean; yaw?: number; size?: [number, number, number] };
export type FxPlace = { key: string; cw: number; ch: number; draw: (p: Pen) => void; x: number; y: number; z: number; w: number; h: number;
  flat?: boolean; rot?: number; soft?: boolean; glow?: number; opacity?: number; nofog?: boolean };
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
const CONTACT: Record<Light, [number, number, number]> = { day: [0.2, 0.21, 0.33], high: [0.2, 0.21, 0.33], golden: [0.24, 0.2, 0.33], dawn: [0.24, 0.2, 0.33], interior: [0.22, 0.2, 0.3] };
const toSrgb = (v: number) => { const c = clamp01(v); return c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055; };
const hexOf = (c: [number, number, number], k: number) => "#" + c.map((v) => Math.round(255 * toSrgb(1 - (1 - v) * k)).toString(16).padStart(2, "0")).join("");
const blob = (out: Stage, x: number, y: number, z: number, sc = 1) => {
  const hl = Math.hypot(SUN.x, SUN.z) || 1, ox = -SUN.x / hl, oz = -SUN.z / hl, rot = Math.atan2(-ox, -oz);
  if (LNAME === "day" || LNAME === "high") {
    const el = Math.asin(Math.min(0.99, Math.max(0.1, SUN.y)));
    const len = Math.min(2.4, Math.max(0.5, 1.6 / Math.tan(el))) * sc, h = len + 0.55 * sc, c = 0.3 * h, tc = hexOf([0.42, 0.44, 0.62], 1);
    out.fx.push({ key: `blob|shadow|${tc}`, cw: 128, ch: 256, draw: (p) => fxShadow(p, tc), x: x + ox * c, y: y + 0.018, z: z + oz * c, w: 0.72 * sc, h, flat: true, rot });
  }
  const cc = hexOf(CONTACT[LNAME], 1);
  out.fx.push({ key: `blob|contact|${cc}`, cw: 128, ch: 128, draw: (p) => fxContact(p, cc), x, y: y + 0.022, z, w: 0.52 * sc, h: 0.4 * sc, flat: true, rot });
};

// ---------------- outfits (our own characters) ----------------
const NAG: Outfit = { jacket: "#f2f0e8", pants: "#e9e6dc", boots: "#2a2a2e", hat: "navycap", buttons: "#e8c45a", build: "stout", skin: SKINS[1] };
const JP_PILOT: Outfit = { jacket: "#7a5a3a", pants: "#6a4c32", boots: "#2a2420", hat: "flight", cap: "#5e4028", scarf: "#f4f1ea", skin: SKINS[2] };
const JP_CREW: Outfit[] = [0, 1, 2].map((v) => ({ jacket: ["#d8d2bc", "#c9c2a6", "#e2dcc6"][v], pants: "#3e4656", boots: "#2a2a2e", hat: "cap", cap: ["#3a3f52", "#2e3446", "#e9e4d4"][v], skin: SKINS[(v + 1) % 4], buttons: "#c9ccd2" }));
const BOSS: Outfit = { jacket: "#9a2f36", pants: "#3a3346", boots: "#6a2a2a", hat: "hair", hair: "#4a3a2c", glasses: true, skin: SKINS[0], buttons: "#e8c45a" };
const CODER: Outfit[] = [{ jacket: "#e8e4da", pants: "#2e3446", boots: "#3a2a22", hat: "hair", hair: "#2a201a", glasses: true, skin: SKINS[3] },
  { jacket: "#c9d6e8", pants: "#3a3346", boots: "#3a2a22", hat: "hair", hair: "#a86a3a", skin: SKINS[2] }];
const RADIO: Outfit = { jacket: "#c8b38a", pants: "#9a8660", boots: "#3a2a22", hat: "dixie", skin: SKINS[2], buttons: "#7a6a4a" };
const SAILOR: Outfit = { jacket: "#f4f2ea", pants: "#2e3a5a", boots: "#2a2a2e", hat: "dixie", skin: SKINS[0] };
const US_PILOT: Outfit = { jacket: "#b59a6a", pants: "#9a8256", boots: "#3a2a22", hat: "flight", cap: "#8a6a44", skin: SKINS[0] };
const GUY: Outfit = { jacket: "#f2efe6", pants: "#3b4a6a", boots: "#7a4a3a", hat: "hair", hair: "#3a2a20", skin: SKINS[1] };

const front = { side: false, mirror: false };
/** a character card with a contact blob */
const stand = (out: Stage, cam: CamInfo, who: Who, p: V3, fo: FrontOpts, sc = 1, so: SideOpts = {}, view = front, shadow = true) => {
  out.places.push(person(cam, who, p[0], p[1], p[2], view, fo, so, sc));
  if (shadow) blob(out, p[0], p[1], p[2], sc);
};

// ---------------- pilots (seat positions from world.ts) ----------------
const pilots = (out: Stage, cam: CamInfo, t: number, seats: Seat[], id: number) => {
  for (const s of seats) {
    const us = s.plane === "tbd" || s.plane === "sbd", o = us ? US_PILOT : JP_PILOT, i = 300 + s.idx;
    const d = cam.pos.distanceTo(tmp.set(...s.pos));
    if (d > 260) continue;
    let fo: FrontOpts = { mode: "stand", expr: "neutral", blink: lidAt(t, i), facing: 0 };
    const lead = s.idx % 10 === 0;
    if (id === 7 && lead) fo = { ...fo, expr: t < 20.85 ? "grin" : "stern", prop: t < 20.85 ? "mic" : "point", facing: -1 };
    if (id === 10 && lead) fo = { ...fo, expr: "stern", prop: "binoculars", facing: 1 };
    if (id === 16 && lead) fo = { ...fo, expr: t > 44.1 - LEAD ? "grin" : "stern", prop: t > 44.1 - LEAD ? "point" : null, facing: 1 };
    if ((id === 13 || id === 14 || id === 15) && !us) fo = { ...fo, expr: "grin" };
    if (id === 13 && us) fo = { ...fo, expr: "stern" };
    out.places.push(person(cam, { i, o, okey: us ? "usp" : "jpp" }, s.pos[0], s.pos[1] - 0.28 * s.scale, s.pos[2], front, fo, {}, 0.75 * s.scale));
  }
};

// ---------------- per-shot staging ----------------
const BUBBLE_T = [2.89, 3.24, 3.64, 3.84, 4.12, 4.24, 4.54, 4.72]; // icon flips on the words of "because its admiral kept changing his mind about bombs"
const hammerK = (t: number, hits: number[]) => {
  let k = 1;
  for (const th of hits) { const n = (t - th) * FPS; if (n >= -11 && n < -7) k = Math.min(k, 1 - smooth((n + 11) / 4)); else if (n >= -7 && n < 0) k = 0; }
  return k;
};
const CLOTH_COL = ["#e2453c", "#3f6fb5", "#f3d35a", "#2f8a4f", "#c25a7a", "#f7f1e1", "#7b5ac9", "#f08a2c"];

export const stage = (id: number, t: number, cam: CamInfo, seats: Seat[]): Stage => {
  const out: Stage = { places: [], fx: [] };
  const s = SHOTS[id - 1];
  LNAME = s.light; SUN = cam.sun.clone().normalize();
  pilots(out, cam, t, seats, id);
  const N = NAGUMO;
  if (id === 2 || id === 8) {
    const fo: FrontOpts = id === 2
      ? { mode: "stand", expr: t < 2.89 - LEAD ? "neutral" : t < 4.72 ? "nervous" : "pained", blink: lidAt(t, 1), look: t > 3.5 ? 1 : 0 }
      : { mode: "stand", expr: "stern", prop: t > W(22.06) / FPS - LEAD ? "point" : null, blink: lidAt(t, 1) };
    stand(out, cam, { i: 1, o: NAG, okey: "nag" }, N, fo, 1, {}, front, false);
    if (id === 2 && t > 2.8) {
      let k = 0; for (const tb of BUBBLE_T) if (t >= tb - LEAD) k++;
      const icon = k % 2, pop = clamp01((t - 2.8) / 0.25);
      out.fx.push({ key: `thought${icon}${q(pop, 10)}`, cw: 500, ch: 420, draw: (p) => fxThought(p, icon, q(pop, 10)), x: N[0] + 0.75, y: N[1] + 2.55, z: N[2] - 0.35, w: 1.25, h: 1.05 });
    }
  }
  if (id === 4) {
    const B = BASEMENT, know = t > 12.39 - LEAD;
    stand(out, cam, { i: 2, o: BOSS, okey: "boss" }, [B[0], 0, B[2]], { mode: "sit", expr: know ? "grin" : "smile", blink: lidAt(t, 2), look: know ? 0 : -1 }, 1, {}, front, false);
    stand(out, cam, { i: 3, o: CODER[0], okey: "c0" }, [B[0] - 3.1, 0, B[2] - 2.4], { mode: "sit", expr: know ? "smile" : "neutral", blink: lidAt(t, 3), look: 1 }, 1, {}, front, false);
    stand(out, cam, { i: 4, o: CODER[1], okey: "c1" }, [B[0] + 3.0, 0, B[2] - 2.6], { mode: "sit", expr: "smile_closed", blink: lidAt(t, 4), look: -1 }, 1, {}, front, false);
  }
  if (id === 5) {
    const fake = t < 15.6;
    stand(out, cam, { i: 5, o: RADIO, okey: "radio" }, RADIOMAN, { mode: "stand", expr: fake ? (Math.floor(t * 2.5) % 2 ? "pained" : "nervous") : "smile", prop: "mic", blink: fake ? 0 : lidAt(t, 5), facing: fake ? 0 : 1 });
    stand(out, cam, { i: 6, o: SAILOR, okey: "sailor" }, [TANK[0] + 0.3, ISLAND_Y, TANK[2] + 2.2], { mode: "stand", expr: t > 16.1 ? "grin" : "smile_closed", blink: lidAt(t, 6), facing: -1, wave: t > 16.3 ? q(Math.sin(t * 8), 20) : undefined });
    const mast: V3 = [RADIOMAN[0] - 7.5, ISLAND_Y + 15.8, RADIOMAN[2] - 6.5];
    for (let k = 0; k < 2; k++) {
      const u = q((t * 0.9 + k * 0.5) % 1, 20);
      out.fx.push({ key: `radio${u}`, cw: 400, ch: 300, draw: (p) => fxRadio(p, u), x: mast[0] + 1.6 + k * 0.2, y: mast[1], z: mast[2], w: 4.2, h: 3.15, rot: 0.15 });
    }
  }
  if (id === 6) {
    // bombs falling and bursting on the island
    const BLASTS: [number, number, number][] = [[18.3, -55, -28], [18.6, -20, -10], [18.85, 30, 8], [19.1, 55, -20], [19.3, -75, 5]];
    for (const [tb, x, z] of BLASTS) {
      const fall = (t - (tb - 0.9)) / 0.9;
      if (fall > 0 && fall < 1) out.fx.push({ key: "bombIcon", cw: 300, ch: 150, draw: (p) => bombIcon(p, 150, 75, 260), x: ISLAND[0] + x + 30 * (1 - fall), y: ISLAND_Y + 100 * (1 - fall * fall), z: ISLAND[2] + z, w: 3.2, h: 1.6, rot: -1.2 });
      const u = (t - tb) / 0.5;
      if (u >= 0 && u < 1) out.fx.push({ key: `burstO${q(u, 30)}`, cw: 500, ch: 500, draw: (p) => fxBurst(p, q(u, 30), "#ffb347", 12, 60, 240), x: ISLAND[0] + x, y: ISLAND_Y + 7, z: ISLAND[2] + z, w: 18, h: 18, glow: 1.6 });
      if (t > tb) for (let k = 0; k < 5; k++) {
        const a = ((t - tb) * 0.35 + k * 0.2) % 1;
        out.fx.push({ key: `smokeD${k}`, cw: 256, ch: 256, draw: (p) => fxSmoke(p, 1, k), x: ISLAND[0] + x + a * 10, y: ISLAND_Y + 4 + a * 26, z: ISLAND[2] + z + k, w: 8 + a * 14, h: 8 + a * 14, soft: true, opacity: 0.85 * (1 - a) });
      }
    }
  }
  if (id === 9 || id === 11 || id === 12 || id === 21) hangarCrew(out, cam, id, t);
  if (id === 20) {
    const hits = [52.05, 52.55, 53.16];
    out.fx.push({ key: "hole", cw: 300, ch: 220, draw: fxHole, x: HOLE[0], y: HOLE[1] + 0.03, z: HOLE[2], w: 1.6, h: 1.15, flat: true, rot: 0.2 });
    if (t > 51.75) out.fx.push({ key: "plank", cw: 320, ch: 110, draw: fxPlank, x: HOLE[0] + 0.05, y: HOLE[1] + 0.06, z: HOLE[2], w: 1.9, h: 0.65, flat: true, rot: 0.3 });
    stand(out, cam, { i: 7, o: JP_CREW[0], okey: "crew0" }, [HOLE[0] + 0.95, DECK, HOLE[2] + 0.3], { mode: "stand", expr: "smile_closed", prop: ["hammer", q(hammerK(t, hits), 30)], blink: lidAt(t, 7), facing: -1 });
    stand(out, cam, { i: 8, o: JP_CREW[2], okey: "crew2" }, [HOLE[0] - 1.4, DECK, HOLE[2] - 0.8], { mode: "stand", expr: "smile", blink: lidAt(t, 8), facing: 1, prop: "crossed" });
    for (const th of hits) if (t >= th && t < th + 5 / FPS) { const u = (t - th) / (5 / FPS); out.fx.push({ key: `burst${q(u, 30)}`, cw: 500, ch: 500, draw: (p) => fxBurst(p, q(u, 30)), x: HOLE[0] + 0.3, y: HOLE[1] + 0.35, z: HOLE[2] + 0.2, w: 0.7, h: 0.7 }); }
    for (let k = 0; k < 3; k++) { const a = (t * 0.4 + k / 3) % 1; out.fx.push({ key: `smokeL${k}`, cw: 256, ch: 256, draw: (p) => fxSmoke(p, 0, k), x: HOLE[0] - 0.4 + a * 0.6, y: HOLE[1] + 0.3 + a * 2.2, z: HOLE[2] - 0.3, w: 0.6 + a * 1.2, h: 0.6 + a * 1.2, soft: true, opacity: 0.6 * (1 - a) }); }
  }
  if (id === 22) bedroom(out, cam, t);
  if (id === 24) {
    const P = NAGUMO_DUSK;
    stand(out, cam, { i: 1, o: NAG, okey: "nag" }, P, { mode: "stand", expr: "pained" }, 1, { mode: "stand", expr: t > 68.5 ? "pained" : "neutral", blink: lidAt(t, 1) },
      { side: true, mirror: viewOf(cam, P[0], P[2], -0.55, 0.83).mirror });
  }
  if (id === 25) {
    const K = KITCHEN;
    out.fx.push({ key: `boil${q((t * 1.4) % 1, 20)}`, cw: 512, ch: 512, draw: (p) => fxBoil(p, q((t * 1.4) % 1, 20)), x: K[0], y: 1.14, z: K[2] - 0.1, w: 0.42, h: 0.42, flat: true });
    for (let k = 0; k < 4; k++) { const a = (t * 0.6 + k / 4) % 1; out.fx.push({ key: `steam${k}`, cw: 256, ch: 256, draw: (p) => fxSmoke(p, 0, k + 3), x: K[0] - 0.05 + 0.1 * Math.sin(a * 5 + k), y: 1.2 + a * 0.55, z: K[2] - 0.1, w: 0.2 + a * 0.35, h: 0.2 + a * 0.35, soft: true, opacity: 0.45 * (1 - a) }); }
    const td = t - 71.17;
    if (td >= 0) { const u = Math.min(1, td / 0.3); out.fx.push({ key: `ding${q(u, 30)}`, cw: 500, ch: 500, draw: (p) => fxBurst(p, q(u, 30), "#fff3b0", 10, 30, 220), x: K[0] + 0.45, y: 1.08, z: K[2] + 0.13, w: 0.32, h: 0.32 }); }
  }
  if (id === 18) {
    const u = q((t * 3) % 1, 12);
    out.fx.push({ key: `speed${u}`, cw: 512, ch: 512, draw: (p) => fxSpeed(p, u), x: cam.pos.x, y: cam.pos.y - 3, z: cam.pos.z, w: 5, h: 5, soft: true, opacity: 0.8, nofog: true });
  }
  if (id === 13) {
    for (let k = 0; k < 9; k++) {
      const a = (t * 0.5 + hh(k)) % 1, x = 120 + hh(k, 2) * 160, y = 30 + hh(k, 3) * 60, z = 20 + hh(k, 4) * 80;
      out.fx.push({ key: `flak${q(a, 20)}`, cw: 256, ch: 256, draw: (p) => fxFlak(p, q(a, 20)), x, y, z, w: 6 + a * 4, h: 6 + a * 4, soft: true, opacity: 0.9 * (1 - a) });
    }
  }
  if (id === 15 && t > 41.5) {
    for (let k = 0; k < 6; k++) out.fx.push({ key: "glint", cw: 128, ch: 128, draw: glint, x: 118 + (k - 3) * 9, y: 520 + (k % 2) * 8, z: -150 - k * 6, w: 7, h: 7, glow: 1.8, nofog: true });
  }
  return out;
};
const glint = (p: Pen) => { for (const [a, r] of [[0, 60], [90, 60], [45, 30], [135, 30]] as const) { const c = Math.cos((a * Math.PI) / 180), s = Math.sin((a * Math.PI) / 180); p.stroke([[64 - c * r, 64 - s * r], [64 + c * r, 64 + s * r]], a % 90 ? 4 : 7, "#ffffff"); } };

// ---------------- hangar crews ----------------
/** carts the crews push: id, kind, path (local x, z from .. to), timing; world.ts places the 3D trolleys at the same spots */
export type Cart = { kind: "bomb" | "torp"; x0: number; z0: number; x1: number; z1: number; t0: number; t1: number };
export const CARTS: Record<number, Cart[]> = {
  9: [{ kind: "torp", x0: -1.4, z0: 1, x1: 4, z1: -6, t0: 23.0, t1: 26.0 }, { kind: "bomb", x0: 6, z0: 8, x1: -0.8, z1: 4, t0: 23.6, t1: 26.0 }, { kind: "torp", x0: -1.4, z0: 13, x1: 4.5, z1: 8, t0: 22.4, t1: 25.4 }],
  11: [{ kind: "bomb", x0: -1.0, z0: 4, x1: 6, z1: -3, t0: 28.3, t1: 30.0 }, { kind: "torp", x0: 6, z0: 9, x1: -1.2, z1: 1, t0: 28.5, t1: 30.2 }, { kind: "torp", x0: 5, z0: -12, x1: -1.4, z1: -8, t0: 28.2, t1: 30.0 }],
};
export const cartAt = (c: Cart, t: number): [number, number, number] => {
  const u = smooth((t - c.t0) / (c.t1 - c.t0));
  return [c.x0 + (c.x1 - c.x0) * u, c.z0 + (c.z1 - c.z0) * u, Math.atan2(c.x1 - c.x0, c.z1 - c.z0)];
};
const hangarCrew = (out: Stage, cam: CamInfo, id: number, t: number) => {
  const H = HANGAR;
  (CARTS[id] ?? []).forEach((c, i) => {
    const [x, z, yaw] = cartAt(c, t), moving = t > c.t0 && t < c.t1;
    const dx = Math.sin(yaw), dz = Math.cos(yaw), len = c.kind === "torp" ? 2.9 : 1.5;
    const px = H[0] + x - dx * (len + 0.55), pz = H[2] + z - dz * (len + 0.55);
    const view = viewOf(cam, px, pz, dx, dz), ph = q((t * 1.6 + i * 0.3) % 1, 30);
    const expr: Expr = id === 11 ? (i % 2 ? "shock" : "nervous") : "stern";
    stand(out, cam, { i: 20 + i, o: JP_CREW[i % 3], okey: `crew${i % 3}` }, [px, 0, pz],
      { mode: moving ? "stroll" : "stand", phase: ph, expr, blink: lidAt(t, 20 + i), prop: "crossed" },
      1, { mode: moving ? "push" : "stand", pose: 1, expr, blink: lidAt(t, 20 + i), phase: ph }, view);
  });
  if (id === 11 || id === 12) {
    // runners with bombs in their arms
    const runs: [number, number, number, number, number][] = id === 11 ? [[7, -6, 3, 6, 28.4], [8.5, 8, 2, -4, 28.9]] : [[8, -4, 5.2, 2.8, 30.2], [9, 10, 5.4, 5.6, 30.4]];
    runs.forEach(([x0, z0, x1, z1, t0], i) => {
      const dur = 1.6, u = clamp01((t - t0) / dur), x = x0 + (x1 - x0) * smooth(u), z = z0 + (z1 - z0) * smooth(u);
      const dropped = id === 12 && t > 30.97 - LEAD + i * 0.1;
      stand(out, cam, { i: 30 + i, o: JP_CREW[(i + 1) % 3], okey: `crew${(i + 1) % 3}` }, [H[0] + x, 0, H[2] + z],
        { mode: u > 0 && u < 1 ? "stroll" : "stand", phase: q((t * 2.2 + i * 0.4) % 1, 30), expr: dropped ? "relief" : id === 11 ? "nervous" : "stern", prop: dropped ? null : "bomb", blink: lidAt(t, 30 + i), facing: x1 > x0 ? 1 : -1 });
    });
  }
  if (id === 21) {
    stand(out, cam, { i: 40, o: JP_CREW[0], okey: "crew0" }, [H[0] + 7.5, 0, H[2] - 3], { mode: "stand", expr: "nervous", blink: lidAt(t, 40), facing: -1 });
    stand(out, cam, { i: 41, o: JP_CREW[1], okey: "crew1" }, [H[0] + 2.8, 0, H[2] + 9], { mode: "stand", expr: "shock", blink: 0, facing: 1 });
    // sparks near the pile and a fuel drip glint
    for (let k = 0; k < 3; k++) { const u = ((t * 1.7 + k * 0.33) % 1); if (u < 0.35) out.fx.push({ key: `spark${q(u / 0.35, 20)}`, cw: 500, ch: 500, draw: (p) => fxBurst(p, q(u / 0.35, 20), "#ffd34a", 8, 20, 200), x: H[0] + 4.2 + k * 0.9, y: 0.9 + k * 0.3, z: H[2] + 6 + k * 2, w: 0.8, h: 0.8, glow: 1.8 }); }
  }
};

// ---------------- bedroom analogy ----------------
const bedroom = (out: Stage, cam: CamInfo, t: number) => {
  const R = BEDROOM, boom = W(61.47) / FPS, explosive = t > 60.72 - LEAD;
  const shirt = t < 57.54 - LEAD ? "#e2453c" : t < 58.69 ? "#3f6fb5" : null;
  const after = t > boom;
  const expr: Expr = after ? "dazed" : explosive ? "shock" : t > 58.69 ? "nervous" : t > 57.54 ? "neutral" : "smile";
  stand(out, cam, { i: 50, o: after ? { ...GUY, hair: "#1a1214", jacket: "#5a5a60" } : GUY, okey: after ? "guyb" : "guy" }, [R[0], 0, R[2]],
    { mode: "stand", expr, prop: shirt ? ["shirt", shirt] : explosive && !after ? "crossed" : null, blink: after ? 0 : lidAt(t, 50) });
  // clothes pile up on the floor ("your whole floor ends up covered"), then turn into bombs
  const n = Math.round(4 + 26 * smooth((t - 57.0) / 2.6));
  for (let i = 0; i < n; i++) {
    const a = hh(i, 1) * Math.PI * 2, d = 0.7 + hh(i, 2) * 2.2, x = R[0] + Math.cos(a) * d * 1.2, z = R[2] + 0.4 + Math.sin(a) * d;
    if (Math.abs(x - (R[0] - 2.2)) < 0.9 && z < R[2] - 0.2) continue; // not inside the bed
    if (explosive && !after) {
      const u = q((t * 2 + hh(i, 4)) % 1, 10);
      out.fx.push({ key: `cbomb${u}`, cw: 300, ch: 300, draw: (p) => fxCartoonBomb(p, u), x, y: 0.22, z, w: 0.42, h: 0.42 });
    } else if (!after) {
      const kind = i % 5, c = CLOTH_COL[i % CLOTH_COL.length];
      out.fx.push({ key: `cloth${kind}${c}`, cw: 300, ch: 300, draw: (p) => fxCloth(p, kind, c), x, y: 0.02 + i * 0.0015, z, w: 0.62, h: 0.62, flat: true, rot: hh(i, 3) * 6 });
    }
  }
  if (after) for (let k = 0; k < 8; k++) { const a = ((t - boom) * 0.5 + k / 8) % 1; out.fx.push({ key: `smokeB${k}`, cw: 256, ch: 256, draw: (p) => fxSmoke(p, 0, k), x: R[0] + (hh(k) - 0.5) * 4, y: 0.4 + a * 2, z: R[2] + (hh(k, 2) - 0.5) * 3, w: 1.2 + a, h: 1.2 + a, soft: true, opacity: 0.7 * (1 - a) }); }
};
export { mix };
