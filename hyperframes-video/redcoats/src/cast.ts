// Our cast as lit flat cards in the 3D world (pool / actor / fx machinery from the bridge, Midway and Nusantara
// shorts) and who walks where in every shot of "What If Britain Had Won?": colonists, redcoats and their officer, the
// signers, Washington, a settler at the 1763 line, a Shawnee family, freed men, women and children, a slave owner with
// his compensation, two teenagers and a parent, a Canadian politician of 1867 and a civil servant of 1982, a man in a
// flat cap, a clerk, Noah Webster and a child. Walkers are drawn side-on or front-on from their heading against the
// camera, with the stride matched to the apparent ground speed so the feet stay planted.
import * as THREE from "three";
import { Pen, bodyFront, bodySide, Outfit, Expr, FrontOpts, SideOpts, fxContact, fxShadow, fxBurst, fxDrum, townsfolk } from "./toon";
import { fxFlagUK, fxGold, fxScroll, fxBook, fxPaperStack, fxFolder, fxSheet, fxBackpack, fxBedroll, fxKingCoin, fxLetterU, fxRainbow, fxSnow, fxFlowers, fxBird, fxLine, fxSlam, fxDoor } from "./fx_us";
import { FPS, SHOTS, V3, smooth, clamp01, backOut, Light, A, rel, QUAY_Y, HARBOR, SQUARE, RIDGE, VALLEY, PLANT, FIELD, BANK, SUBURB, OTTAWA, MAIN, ST, sw, wt,
  WALKS, walkAt, walkDir, walkPhase, walkSense, shotSpan, mapXZ, APPALACHIANS } from "./story";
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
const CONTACT: Record<Light, [number, number, number]> = { day: [0.2, 0.21, 0.33], map: [0.2, 0.21, 0.33], golden: [0.24, 0.2, 0.33], dawn: [0.24, 0.2, 0.33], night: [0.12, 0.12, 0.24], interior: [0.22, 0.2, 0.3], grey: [0.26, 0.27, 0.33], snow: [0.36, 0.4, 0.6] };
const toSrgb = (v: number) => { const c = clamp01(v); return c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055; };
const hexOf = (c: [number, number, number], k: number) => "#" + c.map((v) => Math.round(255 * toSrgb(1 - (1 - v) * k)).toString(16).padStart(2, "0")).join("");
const blob = (out: Stage, x: number, y: number, z: number, sc = 1) => {
  const hl = Math.hypot(SUN.x, SUN.z) || 1, ox = -SUN.x / hl, oz = -SUN.z / hl, rot = Math.atan2(-ox, -oz);
  if (LNAME === "day") {
    const el = Math.asin(Math.min(0.99, Math.max(0.1, SUN.y)));
    const len = Math.min(2.4, Math.max(0.5, 1.6 / Math.tan(el))) * sc, h = len + 0.55 * sc, c = 0.3 * h, tc = hexOf([0.5, 0.5, 0.6], 1);
    out.fx.push({ key: `blob|shadow|${tc}`, cw: 128, ch: 256, draw: (p) => fxShadow(p, tc), x: x + ox * c, y: y + 0.018, z: z + oz * c, w: 0.72 * sc, h, flat: true, rot });
  }
  const cc = hexOf(CONTACT[LNAME], 1);
  out.fx.push({ key: `blob|contact|${cc}`, cw: 128, ch: 128, draw: (p) => fxContact(p, cc), x, y: y + 0.022, z, w: 0.52 * sc, h: 0.4 * sc, flat: true, rot });
};


// ---------------- outfits (our own characters; 18th-century British soldiers were clean-shaven) ----------------
const SKW = ["#f2c9a8", "#e8bf98", "#f0caa0", "#e2b48c", "#f6d2b2"];
const SKB = ["#8a5a3c", "#6e4630", "#9a6a48", "#5e3c28", "#7a4e34"];
const colonist = (v: number): Outfit => ({ jacket: ["#7a5a3a", "#3e5a4a", "#5a3a2e", "#3a4a6a", "#8a6a44"][v % 5], pants: ["#d9c8a0", "#6a5040", "#cdbb92", "#5a4a3a"][v % 4], boots: "#2a2420",
  hat: v % 3 === 2 ? "hair" : "tricorne", cap: "#2a2420", hair: ["#5a3b2a", "#2a201a", "#8a6a4a"][v % 3], scarf: "#f4f1e8", skin: SKW[v % 5] });
const REDCOAT = (v: number): Outfit => ({ jacket: "#b8282a", pants: "#ece6d6", boots: "#1d1a1e", hat: "tricorne", cap: "#1d1a1e", belt: "#f4f1e8", buttons: "#e9e5da", rifle: true, skin: SKW[(v + 1) % 5] });
const OFFICER: Outfit = { jacket: "#c42a2c", pants: "#ece6d6", boots: "#1d1a1e", hat: "tricorne", cap: "#1d1a1e", buttons: "#e8c45a", sash: "#8a2a3a", sword: true, skin: SKW[0], build: "stout" };
const DRUMMER: Outfit = { jacket: "#b8282a", pants: "#ece6d6", boots: "#1d1a1e", hat: "tricorne", cap: "#1d1a1e", belt: "#f4f1e8", buttons: "#e9e5da", skin: SKW[4], build: "kid" };
const signer = (v: number): Outfit => ({ jacket: ["#5a3a2a", "#2a2a32", "#4a2a3a", "#3a4a3a", "#6a5a3a", "#3a3a52"][v % 6], pants: ["#d9c8a0", "#2a2a32", "#5a4a3a"][v % 3], boots: "#1d1a1e",
  hat: v % 3 === 2 ? "tricorne" : "wig", cap: "#2a2420", hair: "#e9e6e0", rolls: "#e9e6e0", scarf: "#f4f1e8", skin: SKW[(v + 2) % 5], glasses: v === 3, build: v === 1 ? "stout" : "adult" });
const WASHINGTON: Outfit = { jacket: "#26406e", pants: "#d9c08a", boots: "#1d1a1e", hat: "tricorne", cap: "#1d1a1e", buttons: "#e8c45a", scarf: "#f4f1e8", skin: "#f2c9a8", lapel: "#d9c08a", rolls: "#e6e2da" }; // Continental blue with buff facings
const SETTLER: Outfit = { jacket: "#e6dcc4", pants: "#6a5040", boots: "#4a3a2a", hat: "widebrim", cap: "#5a4a3a", band: "#3a2a20", skin: SKW[3], sash: "#7a3a2a" };
const SHAWNEE_M: Outfit = { jacket: "#e9dcc4", pants: "#8a2a2a", boots: "#7a5a3a", hat: "turban", cap: "#e6d8bc", band: "#a8302a", skin: "#93664a", sash: "#2f4a7a" };
const SHAWNEE_W: Outfit = { jacket: "#b8573e", pants: "#3a2a2a", boots: "#7a5a3a", dress: "#2f3f6a", hat: "sanggul", hair: "#1d1512", band: "#d8d8d4", skin: "#9c6c4e" };
const SHAWNEE_K: Outfit = { jacket: "#e8dcc4", pants: "#5a3a2a", boots: "#7a5a3a", hat: "hair", hair: "#1d1512", skin: "#a07050", build: "kid" };
const SHAWNEE_E: Outfit = { jacket: "#3f6f8a", pants: "#5a3a2a", boots: "#7a5a3a", hat: "turban", cap: "#d9cdb2", band: "#2f4a7a", skin: "#8a5e44", build: "stout" };
const freedM = (v: number): Outfit => ({ jacket: ["#e9e2d0", "#c9b48a", "#dfe4e8"][v % 3], pants: ["#6a5a44", "#4a4a5a", "#7a5a3a"][v % 3], boots: "#3a2a20",
  hat: v % 2 ? "widebrim" : "hair", cap: "#c9a86a", band: "#7a5a3a", hair: "#1d1512", skin: SKB[v % 5] });
const freedW = (v: number): Outfit => ({ jacket: ["#d9a03a", "#3f6f8a", "#e9e2d0"][v % 3], pants: "#3a2a20", boots: "#3a2a20", dress: ["#7a3a3a", "#4a5a7a", "#5a6a3a"][v % 3],
  hat: "turban", cap: ["#e2b84a", "#c25a5a", "#3f8a6a"][v % 3], skin: SKB[(v + 2) % 5], build: v === 2 ? "stout" : "adult" });
const freedK = (v: number): Outfit => ({ jacket: ["#e9c26a", "#9ac2e0"][v % 2], pants: "#4a3a2a", boots: "#3a2a20", hat: "hair", hair: "#1d1512", skin: SKB[(v + 1) % 5], build: "kid", dress: v % 2 ? "#c25a7a" : undefined });
const OWNER: Outfit = { jacket: "#26262c", pants: "#5a5a62", boots: "#1d1a1e", hat: "tophat", cap: "#1d1a1e", scarf: "#f4f1e8", buttons: "#e8c45a", skin: "#f2c9a8", build: "stout" };
const DOORMAN: Outfit = { jacket: "#2f2f3a", pants: "#3a3a44", boots: "#1d1a1e", hat: "tophat", cap: "#2a2a30", scarf: "#f4f1e8", skin: SKW[2] };
const FARMER: Outfit = { jacket: "#c25a3a", pants: "#3b4a6a", boots: "#4a3a2a", hat: "widebrim", cap: "#d9b878", band: "#7a5a3a", skin: SKW[3] };
const FARMKID: Outfit = { jacket: "#f2c33a", pants: "#3b5b9a", boots: "#5a3b2a", hat: "hair", hair: "#c98a4a", skin: SKW[4], build: "kid" };
const TEEN_A: Outfit = { jacket: "#f2efe6", pants: "#3b4a6a", boots: "#f4f1ea", hat: "cap", cap: "#24407a", skin: SKW[1] };
const TEEN_B: Outfit = { jacket: "#c8352c", pants: "#3a3a48", boots: "#f4f1ea", hat: "hair", hair: "#5a3b2a", skin: SKW[0] };
const MOM: Outfit = { jacket: "#6a4a8a", pants: "#3b3f52", boots: "#3a2a22", hat: "hair", hair: "#3a2a20", skin: SKW[2] };
const POL1867: Outfit = { jacket: "#1f1c22", pants: "#4a4a52", boots: "#1d1a1e", hat: "tophat", cap: "#1d1a1e", scarf: "#f4f1e8", beard: "#7a6a5a", skin: SKW[0], build: "stout" };
const WOMAN82: Outfit = { jacket: "#3a5a8a", pants: "#2a2a32", boots: "#3a2a22", dress: "#7a3a4a", hat: "sanggul", hair: "#8a5a3a", band: "#c8486a", scarf: "#c8486a", skin: SKW[4] };
const FLATCAP: Outfit = { jacket: "#3a6a5a", pants: "#2a2a32", boots: "#3a2a22", hat: "flatcap", cap: "#5a4a3a", skin: SKW[3] };
const CLERK: Outfit = { jacket: "#2f3a5a", pants: "#2f3a5a", boots: "#1d1a1e", hat: "hair", hair: "#2a201a", glasses: true, skin: SKW[1] };
const WEBSTER: Outfit = { jacket: "#26262c", pants: "#3a3a42", boots: "#1d1a1e", hat: "wig", hair: "#e6e2da", scarf: "#f4f0e6", skin: SKW[2] };
const SCHOOLKID: Outfit = { jacket: "#f2c33a", pants: "#3b5b9a", boots: "#c8352c", hat: "hair", hair: "#2a201a", skin: SKB[2], build: "kid" };
const modernUS = (v: number): Outfit => ({ jacket: ["#2f5a8a", "#8a3a2a", "#3a6a4a", "#e9e4da", "#6a3a6a", "#c88a2a"][v % 6], pants: ["#2a2a32", "#3b4a6a", "#3a3a3a"][v % 3], boots: "#2a2424",
  hat: v % 4 === 1 ? "cap" : "hair", cap: "#2f4a7a", hair: ["#1d1512", "#8a5a3a", "#5a3b2a", "#d9b878"][v % 4], skin: (v % 3 ? SKW : SKB)[v % 5], dress: v % 5 === 2 ? "#5a3a6a" : undefined });
const coat82 = (v: number): Outfit => ({ ...modernUS(v), jacket: ["#7a4a3a", "#2f4a6a", "#5a5a3a", "#8a2a3a"][v % 4], scarf: ["#e8c45a", "#f4f1e8", "#c8486a"][v % 3] });

// ---------------- helpers ----------------
const front = { side: false, mirror: false };
/** a character card with a contact blob */
const stand = (out: Stage, cam: CamInfo, who: Who, p: V3, fo: FrontOpts, sc = 1, so: SideOpts = {}, view = front, shadow = true) => {
  out.places.push(person(cam, who, p[0], p[1], p[2], view, fo, so, sc));
  if (shadow) blob(out, p[0], p[1], p[2], sc);
};
const W2 = (o: Outfit, i: number, key: string): Who => ({ i, o, okey: key });
const toCam = (cam: CamInfo, p: V3): [number, number] => { const dx = cam.pos.x - p[0], dz = cam.pos.z - p[2], L = Math.hypot(dx, dz) || 1; return [dx / L, dz / L]; };
/** a walker heading along dir at v m/s: side view (planted march stride) or front view (stroll / march) */
const walker = (out: Stage, cam: CamInfo, t: number, who: Who, p: V3, dir: [number, number], v: number, moving: boolean, fo: FrontOpts = {}, sc = 1, soldier = false, phOff?: number, hold = false) => {
  const view = viewOf(cam, p[0], p[2], dir[0], dir[1]);
  const [cx, cz] = toCam(cam, p), c = cx * dir[0] + cz * dir[1], fsh = Math.sqrt(Math.max(0, 1 - c * c));
  const ph = q(walkPhase(t, phOff ?? hh(who.i, 3)), 30);
  if (view.side) stand(out, cam, who, p, fo, sc, { mode: moving ? "march" : "stand", phase: ph, stride: Math.max(0.2, (v * fsh) / 1.6 / sc), expr: fo.expr, blink: fo.blink, prop: hold ? "tuck" : undefined }, view);
  else {
    const lat = dir[0] * cam.right.x + dir[1] * cam.right.z;
    stand(out, cam, who, p, { mode: moving ? "march" : "stand", lift: soldier ? 60 : 38, phase: ph, facing: lat > 0.4 ? 1 : lat < -0.4 ? -1 : 0, ...fo, ...(hold ? { prop: "hands" as const } : {}) }, sc, {}, view);
  }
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
/** something carried in the tucking hand of a walker drawn with hold = true */
const held = (out: Stage, cam: CamInfo, view: { side: boolean }, key: string, cw: number, ch: number, draw: (p: Pen) => void, P: V3, d: [number, number], w: number, h: number) =>
  view.side ? carry(out, cam, key, cw, ch, draw, P, 1.0, w, h, 0.22, 0.22 * screenFwd(cam, d)) : carry(out, cam, key, cw, ch, draw, P, 0.95, w, h, 0.24, 0);
const flagFx = (out: Stage, t: number, kind: "kings" | "ensign" | "jack", x: number, y: number, z: number, w: number, i: number, mirror = false) => {
  const ph = q(((t * 0.8 + i * 0.37) % 1 + 1) % 1, 12);
  out.fx.push({ key: `flag${kind}${ph}`, cw: 420, ch: 260, draw: (p) => fxFlagUK(p, kind, ph), x, y, z, w: mirror ? -w : w, h: w * 0.62 }); // mirror: hoist on the right
};

// ---------------- the fleet ----------------
export type ShipPose = { kind: "carrack"; pos: V3; yaw: number; sail: "full" | "limp" };
// two groups: off the quay ahead of the colonists (+x, shot 1) and behind the landing column (-x, shot 2)
const FLEET: [number, number, number][] = [[65, -20, 0.3], [86, -37, 0.1], [108, -19, 0.45], [140, -46, 0.2], [-58, -46, -Math.PI / 2], [-112, -78, Math.PI / 2]];
export const shipsFor = (id: number, t: number): ShipPose[] => {
  if (id !== 1 && id !== 2) return [];
  return FLEET.map(([x, z, yaw], i) => ({ kind: "carrack" as const, pos: rel(HARBOR, x + 0.4 * Math.sin(t * 0.2 + i), 0, z), yaw, sail: "full" as const }));
};
export const SHIP_SEATS: Record<string, V3> = {};

export const stage = (id: number, t: number, cam: CamInfo): Stage => {
  const out: Stage = { places: [], fx: [] };
  const s = SHOTS[id - 1];
  LNAME = s.light; SUN = cam.sun.clone().normalize();
  const L = LEAD, S0 = s.a / FPS, T0 = shotSpan(id)[0] / FPS;
  /** the suburb front door leaf (an fx so it can swing): a = open angle, inward */
  const doorLeaf = (a: number) => {
    const hx = SUBURB[0] + 2.1, hz = SUBURB[2] + 5.34, dx = -Math.cos(a), dz = Math.sin(a);
    out.fx.push({ key: "doorleaf", cw: 200, ch: 430, draw: fxDoor, x: hx + dx * 0.5, y: 0.9 + 1.075, z: hz + dz * 0.5, w: 1.0, h: 2.15, face: Math.PI + a, glow: 0.9 });
  };
  /** falling snow: soft flake tiles in a box in front of the camera (forward = (right.z, -right.x)) */
  const snow = (n: number) => {
    const fx0 = cam.right.z, fz0 = -cam.right.x;
    for (let k = 0; k < n; k++) {
      const a = ((t * 0.16 + k / n) % 1 + 1) % 1, r = 2.5 + (k % 4) * 2.2, lat = ((k * 1.618) % 1 - 0.5) * r * 0.9;
      out.fx.push({ key: `snow${k % 3}`, cw: 512, ch: 512, draw: (p) => fxSnow(p, k % 3), x: cam.pos.x + fx0 * r + cam.right.x * lat, y: cam.pos.y + 2.4 - a * 4.8,
        z: cam.pos.z + fz0 * r + cam.right.z * lat, w: 0.55 + (k % 3) * 0.3, h: 0.55 + (k % 3) * 0.3, soft: true, opacity: 0.5 + 0.1 * (k % 3), nofog: true });
    }
  };
  void L; void S0; void backOut; void clamp01; void ST; void sw; void A;
  // ---- 1: thirteen colonists walk away along the quay, the fleet behind them ----
  if (id === 1 || id === 2) shipsFor(id, t).forEach((sp, i) => { const c = Math.cos(sp.yaw), sn = Math.sin(sp.yaw), lx = 0, lz = 10.6; flagFx(out, t, "ensign", sp.pos[0] + lx * c + lz * sn, 21.6, sp.pos[2] - lx * sn + lz * c, 5.4, i); });
  if (id === 1) {
    const P = walkAt(1, t), d = walkDir(1);
    for (let i = 0; i < 13; i++) walker(out, cam, t, W2(colonist(i), 10 + i, "col" + i), follow(P, d, i * 1.6, i % 2 ? 0.28 : -0.22), d, 1.25, true,
      { expr: i === 0 ? "grin" : (["stern", "smile_closed", "grin", "neutral"] as Expr[])[i % 4], blink: lidAt(t, 10 + i) });
    for (let k = 0; k < 4; k++) stand(out, cam, W2(colonist(20 + k), 40 + k, "dock" + k), rel(HARBOR, -18 + k * 9, QUAY_Y, 12 + (k % 2) * 2), { mode: "stand", expr: "smile_closed", blink: lidAt(t, 40 + k), facing: (k % 2 ? 1 : -1) as 1 | -1 });
  }
  // ---- 2: the redcoats march off the ships ----
  if (id === 2) {
    const P = walkAt(2, t), d = walkDir(2);
    walker(out, cam, t, W2(OFFICER, 30, "off"), P, d, 1.35, true, { expr: "stern", blink: lidAt(t, 30) }, 1, true, 0);
    for (let r = 0; r < 7; r++) for (let c2 = -1; c2 <= 1; c2++) walker(out, cam, t, W2(REDCOAT(r * 3 + c2 + 1), 31 + r * 3 + c2, `rc${r}_${c2}`), follow(P, d, 1.9 + r * 1.3, c2 * 0.9), d, 1.35, true, { expr: "stern", blink: lidAt(t, 31 + r * 3 + c2) }, 1, true, 0);
  }
  // ---- 3: an officer and an ensign with the King's Colours cross the State House square ----
  if (id === 3) {
    const P = walkAt(3, t), d = walkDir(3), E = follow(P, d, 1.1, 0.8), sf = screenFwd(cam, d);
    walker(out, cam, t, W2(OFFICER, 30, "off"), P, d, 1.3, true, { expr: "grin", blink: lidAt(t, 30) }, 1, true, 0);
    walker(out, cam, t, W2({ ...REDCOAT(5), rifle: false }, 50, "ens"), [E[0], E[1], E[2]], d, 1.3, true, { expr: "stern", blink: lidAt(t, 50) }, 1, true, 0, true);
    carry(out, cam, "pole", 24, 400, (p) => { p.g.fillStyle = "#6a4a30"; p.g.fillRect(6, 0, 12, 400); }, E, 1.95, 0.05, 2.2, 0.24, 0.22 * sf);
    { const [cx2, cz2] = toCam(cam, E), lx = 0.22 * sf - 0.6 * sf; flagFx(out, t, "kings", E[0] + cx2 * 0.23 + cam.right.x * lx, E[1] + 2.66, E[2] + cz2 * 0.23 + cam.right.z * lx, 1.2, 7, sf > 0); }
    for (let k = 0; k < 5; k++) stand(out, cam, W2(colonist(30 + k), 60 + k, "sq" + k), rel(SQUARE, -6 + k * 3.2, 0, 14 + (k % 2) * 1.5), { mode: "stand", expr: k % 2 ? "nervous" : "shock", blink: lidAt(t, 60 + k), facing: (k < 2 ? 1 : -1) as 1 | -1 });
  }
  // ---- 4: the signers file out under guard, a drummer in front ----
  if (id === 4) {
    const P = walkAt(4, t), d = walkDir(4);
    for (let i = 0; i < 6; i++) walker(out, cam, t, W2(signer(i), 70 + i, "sg" + i), follow(P, d, i * 1.7, 0), d, 1.0, true, { expr: (["nervous", "pained", "nervous", "shock", "nervous", "pained"] as Expr[])[i], blink: lidAt(t, 70 + i) });
    for (let i = 0; i < 5; i++) walker(out, cam, t, W2({ ...REDCOAT(i + 2), rifle: false }, 80 + i, "gd" + i), follow(P, d, i * 1.7 + 0.85, 2.3), d, 1.0, true, { expr: "stern", blink: lidAt(t, 80 + i) }, 1, true, 0);
    const Dm = follow(P, d, -1.35, 0.55);
    walker(out, cam, t, W2(DRUMMER, 86, "drm"), Dm, d, 1.0, true, { expr: "stern", blink: lidAt(t, 86) }, 1, true, 0);
    carry(out, cam, "drum", 260, 240, fxDrum, Dm, 0.62, 0.42, 0.38, 0.2);
  }
  // ---- 5: Washington, first in line ----
  if (id === 5) {
    const P = walkAt(5, t), d = walkDir(5);
    walker(out, cam, t, W2(WASHINGTON, 90, "gw"), P, d, 1.15, true, { expr: "stern", blink: lidAt(t, 90) }, 1.07);
    for (const sd of [-1, 1]) walker(out, cam, t, W2(REDCOAT(sd + 3), 91 + sd, "gwg" + sd), follow(P, d, 0.5, sd * 1.05), d, 1.15, true, { expr: "stern", blink: lidAt(t, 92 + sd) }, 1, true, 0);
    for (let i = 0; i < 4; i++) walker(out, cam, t, W2(signer(i + 1), 95 + i, "gws" + i), follow(P, d, 2.6 + i * 1.5, i % 2 ? 0.55 : -0.55), d, 1.15, true, { expr: "nervous", blink: lidAt(t, 95 + i) });
  }
  // ---- 6: the map: the 1763 line is a ribbon in the map set (revealed in world.ts) ----
  // ---- 7: a settler walks up to the line and is stopped ----
  if (id === 7) {
    const P = walkAt(7, t), d = walkDir(7), mv = walkSense(7, t) !== 0, sf = screenFwd(cam, d);
    walker(out, cam, t, W2(SETTLER, 100, "set"), P, d, 1.1, mv, { expr: mv ? "smile" : "shock", blink: lidAt(t, 100) });
    carry(out, cam, "bedroll", 240, 120, fxBedroll, P, 1.32, 0.5, 0.25, -0.06, -0.2 * sf);
    stand(out, cam, W2(REDCOAT(3), 101, "sentry"), rel(RIDGE, 0.45, 0, -0.6), { mode: "stand", expr: "stern", blink: lidAt(t, 101), facing: -1, prop: mv ? null : "palm" });
    for (const [z, i] of [[-24, 2], [27, 3]] as const) stand(out, cam, W2(REDCOAT(i), 102 + i, "pat" + i), rel(RIDGE, 1.0, 0, z), { mode: "stand", expr: "stern", blink: lidAt(t, 102 + i) });
  }
  // ---- 8: a Shawnee family walks home through their town ----
  if (id === 8) {
    const P = walkAt(8, t), d = walkDir(8);
    walker(out, cam, t, W2(SHAWNEE_M, 110, "shm"), P, d, 1.1, true, { expr: "smile_closed", blink: lidAt(t, 110) });
    walker(out, cam, t, W2(SHAWNEE_W, 111, "shw"), follow(P, d, 1.5, 0.25), d, 1.1, true, { expr: "smile", blink: lidAt(t, 111) });
    walker(out, cam, t, W2(SHAWNEE_K, 112, "shk"), follow(P, d, 1.3, -0.5), d, 1.1, true, { expr: "grin", blink: lidAt(t, 112) });
    walker(out, cam, t, W2(SHAWNEE_E, 113, "she"), follow(P, d, 3.2, 0.1), d, 1.1, true, { expr: "smile_closed", blink: lidAt(t, 113) });
    for (let k = 0; k < 3; k++) stand(out, cam, W2(k === 1 ? SHAWNEE_W : SHAWNEE_M, 114 + k, "shv" + k), rel(VALLEY, -4 + k * 6, 0, 6 + k), { mode: "stand", expr: "smile", blink: lidAt(t, 114 + k), facing: (k % 2 ? 1 : -1) as 1 | -1 });
  }
  // ---- 9 / 11: freedom walks out of the gate and down the oak road ----
  if (id === 9 || id === 11) {
    const P = walkAt(id, t), d = walkDir(id), v = WALKS[id].v, joy = id === 11;
    walker(out, cam, t, W2(freedM(0), 120, "fm0"), P, d, v, true, { expr: joy ? "laugh" : "relief", blink: lidAt(t, 120) });
    walker(out, cam, t, W2(freedW(0), 121, "fw0"), follow(P, d, 0.9, 0.95), d, v, true, { expr: joy ? "grin" : "relief_open", blink: lidAt(t, 121) });
    walker(out, cam, t, W2(freedK(0), 122, "fk0"), joy ? follow(P, d, -1.1, -0.7) : follow(P, d, 0.7, 1.6), d, v, true, { expr: "grin", blink: lidAt(t, 122) });
    walker(out, cam, t, W2(freedM(1), 123, "fm1"), follow(P, d, 2.2, -0.6), d, v, true, { expr: joy ? "grin" : "smile", blink: lidAt(t, 123) });
    walker(out, cam, t, W2(freedW(1), 124, "fw1"), follow(P, d, 2.6, 0.9), d, v, true, { expr: "smile", blink: lidAt(t, 124) });
    walker(out, cam, t, W2(freedW(2), 125, "fw2"), follow(P, d, 3.8, 0.2), d, v * 0.98, true, { expr: joy ? "laugh" : "relief", blink: lidAt(t, 125) });
    if (!joy) walker(out, cam, t, W2(freedK(1), 126, "fk1"), follow(P, d, 3.4, -0.9), d, v, true, { expr: "smile", blink: lidAt(t, 126) });
  }
  // ---- 10: no civil war: a farmer and his child pass a cannon gone to flowers, a bird on the barrel ----
  if (id === 10) {
    const P = walkAt(10, t), d = walkDir(10);
    walker(out, cam, t, W2(FARMER, 130, "farm"), P, d, 1.0, true, { expr: "smile_closed", blink: lidAt(t, 130) });
    walker(out, cam, t, W2(FARMKID, 131, "fkid"), follow(P, d, -0.6, 0.85), d, 1.0, true, { expr: "grin", blink: lidAt(t, 131) });
    const C = rel(FIELD, 1.6, 0, 2.6); // field gun: axle at C, barrel to x C+1.55, trail to C-2.2, wheels at z C+-0.62
    for (let k = 0; k < 6; k++) out.fx.push({ key: `flw${k % 4}`, cw: 300, ch: 260, draw: (p) => fxFlowers(p, k % 4), x: C[0] - 1.8 + k * 0.6, y: 0.2, z: C[2] - 0.85, w: 0.5, h: 0.42 }); // tufts at the wheels
    for (let k = 0; k < 6; k++) out.fx.push({ key: `flw${(k + 2) % 4}`, cw: 300, ch: 260, draw: (p) => fxFlowers(p, (k + 2) % 4), x: C[0] - 2.2 + k * 0.75, y: 0.42, z: C[2] + 1.0, w: 0.95, h: 0.84 }); // grown up behind
    const sing = Math.round(t * 4) % 2 === 0;
    out.fx.push({ key: `bird${sing}`, cw: 160, ch: 140, draw: (p) => fxBird(p, sing), x: C[0] + 1.1, y: 1.1, z: C[2], w: 0.24, h: 0.21 }); // on the barrel
  }
  // ---- 12: unluckily: the owner comes down the bank steps with his compensation ----
  if (id === 12) {
    const P = walkAt(12, t), d = walkDir(12);
    walker(out, cam, t, W2(OWNER, 140, "own"), P, d, 1.05, true, { expr: "grin", blink: lidAt(t, 140), prop: "bags" });
    for (let k = 0; k < 3; k++) { const a = ((t * 1.3 + k / 3) % 1 + 1) % 1, sd = k % 2 ? 1 : -1; carry(out, cam, `gold${q(Math.cos(t * 14 + k), 8)}`, 120, 120, (p) => fxGold(p, Math.cos(t * 14 + k)), P, 0.42 - a * 0.42, 0.08, 0.08, 0.25, sd * 0.36, { opacity: 1 }); }
    stand(out, cam, W2(DOORMAN, 141, "door"), rel(BANK, 2.6, 3.2, 9.0), { mode: "stand", expr: "smile_closed", blink: lidAt(t, 141), facing: 1 });
  }
  // ---- 13: America slams the door and walks out ----
  if (id === 13) {
    const P = walkAt(13, t), d = walkDir(13), mv = walkSense(13, t) !== 0, sf = screenFwd(cam, d), tS = wt(10, "slammed");
    walker(out, cam, t, W2(TEEN_A, 150, "ta"), P, d, 1.45, mv, { expr: mv ? "stern" : "neutral", blink: lidAt(t, 150) });
    carry(out, cam, "pack", 200, 240, (p) => fxBackpack(p, "#2f6a5a"), P, 1.2, 0.36, 0.43, -0.1, mv ? -0.18 * sf : 0);
    stand(out, cam, W2(TEEN_B, 151, "tb"), rel(SUBURB, -1.2, 0.92, 3.4), { mode: "stand", expr: t > tS ? "shock" : "smile_closed", blink: lidAt(t, 151), facing: 1 });
    doorLeaf(t < tS - 0.1 ? 1.25 : t < tS + 0.02 ? 1.25 * (1 - (t - (tS - 0.1)) / 0.12) : 0.08 * Math.max(0, Math.sin((t - tS) * 30)) * Math.exp(-(t - tS) * 9));
    const k = (t - tS + L) / 0.35;
    if (k > 0 && k < 1) out.fx.push({ key: `slam${q(k, 8)}`, cw: 400, ch: 400, draw: (p) => fxSlam(p, q(k, 8)), x: SUBURB[0] + 1.6, y: 1.95, z: SUBURB[2] + 5.45, w: 2.0, h: 2.0 });
  }
  // ---- 14: Canada stays and negotiates, one curfew at a time ----
  if (id === 14) {
    const P = walkAt(14, t), sg = walkSense(14, t), d0 = walkDir(14), d: [number, number] = [d0[0] * sg, d0[1] * sg];
    const turning = Math.abs(((t - T0) * WALKS[14].v) % WALKS[14].pace!) < 0.12;
    const v14 = walker(out, cam, t, W2(TEEN_B, 151, "tb"), P, d, 0.6, !turning, { expr: "grin", blink: lidAt(t, 151) }, 1, false, undefined, true);
    held(out, cam, v14, "sheet", 140, 180, fxSheet, P, d, 0.2, 0.26);
    doorLeaf(0);
    stand(out, cam, W2(MOM, 152, "mom"), rel(SUBURB, 0.9, 0.92, 4.6), { mode: "stand", expr: t > sw(10, 18) ? "smile_closed" : "stern", blink: lidAt(t, 152), prop: "crossed", facing: -1 });
  }
  // ---- 15 / 16: Ottawa, 1867 and 1982 ----
  if (id === 15 || id === 16) {
    const P = walkAt(id, t), d = walkDir(id), v = WALKS[id].v;
    if (id === 15) {
      const v15 = walker(out, cam, t, W2(POL1867, 160, "pol"), P, d, v, true, { expr: "smile_closed", blink: lidAt(t, 160) }, 1, false, undefined, true);
      held(out, cam, v15, "scroll", 300, 140, (p) => fxScroll(p, POL1867.skin!), P, d, 0.46, 0.22);
      for (let k = 0; k < 4; k++) stand(out, cam, W2(townsfolk(k + 2), 161 + k, "tf" + k), rel(OTTAWA, -9 + k * 5.5, 0, 3 + (k % 2) * 2), { mode: "stand", expr: "smile", blink: lidAt(t, 161 + k), facing: (k % 2 ? 1 : -1) as 1 | -1 });
    } else {
      const v16 = walker(out, cam, t, W2(WOMAN82, 166, "w82"), P, d, v, true, { expr: t > wt(11, "war") - 0.4 ? "grin" : "smile_closed", blink: lidAt(t, 166) }, 1, false, undefined, true);
      held(out, cam, v16, "folder", 220, 170, (p) => fxFolder(p, WOMAN82.skin!), P, d, 0.36, 0.28);
      for (let k = 0; k < 4; k++) walker(out, cam, t, W2(coat82(k), 167 + k, "c82" + k), rel(OTTAWA, -14 + k * 9 + 0.9 * (t - T0) * (k % 2 ? 1 : -1), 0, 4 + (k % 2) * 3), [k % 2 ? 1 : -1, 0], 0.9, true, { expr: "smile", blink: lidAt(t, 167 + k) });
    }
    snow(7);
  }
  // ---- 17 / 19 / 21: main street of a British America ----
  if (id === 17 || id === 18 || id === 19) for (const [x, i] of [[-3.5, 0], [2.5, 1], [16, 2]] as const) flagFx(out, t, "jack", MAIN[0] + x + 1.05, 6.2, MAIN[2] + 4.9, 2.0, i);
  if (id === 17) {
    const P = walkAt(17, t), d = walkDir(17), sf = screenFwd(cam, d), tossU = (((t - T0) / 1.1) % 1 + 1) % 1, spin = Math.cos(t * 22);
    walker(out, cam, t, W2(FLATCAP, 170, "fc"), P, d, 1.2, true, { expr: "whistle", blink: lidAt(t, 170) });
    carry(out, cam, `gold${q(spin, 8)}`, 120, 120, (p) => fxGold(p, spin), P, 1.25 + 0.75 * Math.sin(Math.PI * tossU), 0.16, 0.16, 0.25, 0.25 * sf);
    stand(out, cam, W2(modernUS(3), 171, "post"), rel(MAIN, -0.4, 0.15, 3.7), { mode: "stand", expr: "smile", blink: lidAt(t, 171), facing: -1 });
    for (let k = 0; k < 3; k++) walker(out, cam, t, W2(modernUS(k + 5), 172 + k, "mu" + k), rel(MAIN, -12 + k * 10 + 1.1 * (t - T0) * (k % 2 ? -1 : 1), 0.15, 4.2 - (k % 2) * 0.9), [k % 2 ? -1 : 1, 0], 1.1, true, { expr: "smile", blink: lidAt(t, 172 + k) });
  }
  if (id === 18) {
    const k = backOut(clamp01((t - S0 + 0.05) / 0.55)), turn = 0.12 + 0.88 * k;
    out.fx.push({ key: `kcoin${q(turn, 24)}`, cw: 600, ch: 600, draw: (p) => fxKingCoin(p, q(turn, 24)), x: MAIN[0] + 6.0, y: 1.55, z: MAIN[2] - 1.0, w: 0.36, h: 0.36, glow: 1.08 });
  }
  if (id === 19) {
    const P = walkAt(19, t), d = walkDir(19), sf = screenFwd(cam, d), wob = Math.sin(t * 5);
    walker(out, cam, t, W2(CLERK, 180, "clk"), P, d, 0.8, true, { expr: "nervous", blink: lidAt(t, 180), prop: "hands" });
    carry(out, cam, `stack${q(wob, 6)}`, 220, 420, (p) => fxPaperStack(p, q(wob, 6)), P, 1.12, 0.4, 0.72, 0.24, 0, { rot: wob * 0.03 }); void sf;
    for (let k = 0; k < 2; k++) walker(out, cam, t, W2(modernUS(k + 8), 181 + k, "mv" + k), rel(MAIN, -6 + k * 12 + 1.0 * (t - T0) * (k ? -1 : 1), 0.15, 4.3), [k ? -1 : 1, 0], 1.0, true, { expr: "smile", blink: lidAt(t, 181 + k) });
  }
  // ---- 20: Noah Webster drops the u ----
  if (id === 20) {
    const P = walkAt(20, t), d = walkDir(20), sf = screenFwd(cam, d), tu = wt(13, "u");
    const v20 = walker(out, cam, t, W2(WEBSTER, 190, "web"), P, d, 1.1, true, { expr: t > tu ? "smile_closed" : "stern", blink: lidAt(t, 190) }, 1, false, undefined, true);
    held(out, cam, v20, "book", 260, 200, (p) => fxBook(p, WEBSTER.skin!), P, d, 0.44, 0.34);
    const k = (t - tu + L) / 0.9;
    if (k > 0) {
      const B = follow(P, d, 0, 0), x0 = B[0] + cam.right.x * 0.12 * sf, z0 = B[2] + cam.right.z * 0.12 * sf;
      const back = Math.min(k, 1) * 0.6, hop = Math.abs(Math.sin(Math.PI * Math.max(0, k - 1) * 1.8)) * 0.3; // falls 0.9 m behind, then hops along after him
      const y = k < 1 ? 1.1 + 0.7 * Math.sin(Math.PI * k) - 1.1 * k : hop, sq = k < 1 ? 1 : hop < 0.04 ? 0.8 : 1.08;
      out.fx.push({ key: `letU${sq}`, cw: 260, ch: 300, draw: (p) => fxLetterU(p, sq), x: x0 - d[0] * back, y: P[1] + y + 0.14, z: z0 - d[1] * back, w: 0.26, h: 0.3 });
    }
    for (let k2 = 0; k2 < 4; k2++) stand(out, cam, W2(townsfolk(k2), 191 + k2, "wt" + k2), rel(SQUARE, -10 + k2 * 6, 0, 14 + (k2 % 2) * 2.5), { mode: "stand", expr: "smile", blink: lidAt(t, 191 + k2), facing: (k2 % 2 ? 1 : -1) as 1 | -1 });
  }
  // ---- 21: you would still be spelling it with a u ----
  if (id === 21) {
    const P = walkAt(21, t), d = walkDir(21), sf = screenFwd(cam, d);
    walker(out, cam, t, W2(SCHOOLKID, 200, "kid"), P, d, 1.0, true, { expr: "grin", blink: lidAt(t, 200) });
    carry(out, cam, "pack2", 200, 240, (p) => fxBackpack(p, "#c8352c"), P, 0.88, 0.3, 0.36, -0.06, -0.16 * sf);
    const ph = (((t - T0) * 2) % 1 + 1) % 1, hop = Math.sin(Math.PI * ph) * 0.3, sq = hop < 0.03 ? 0.82 : 1.06;
    out.fx.push({ key: `letU${sq}`, cw: 260, ch: 300, draw: (p) => fxLetterU(p, sq), x: P[0] + d[0] * 0.55 + cam.right.x * 0 + toCam(cam, P)[0] * 0.5, y: P[1] + hop + 0.16, z: P[2] + d[1] * 0.55 + toCam(cam, P)[1] * 0.5, w: 0.27, h: 0.31 });
    { const ux = P[0] + d[0] * 0.55 + toCam(cam, P)[0] * 0.5, uz = P[2] + d[1] * 0.55 + toCam(cam, P)[1] * 0.5, cc = hexOf(CONTACT[LNAME], 1), ks = 1 - hop * 1.6;
      out.fx.push({ key: `blob|contact|${cc}`, cw: 128, ch: 128, draw: (p) => fxContact(p, cc), x: ux, y: P[1] + 0.022, z: uz, w: 0.26 * ks, h: 0.18 * ks, flat: true }); }
    out.fx.push({ key: "rainbow", cw: 1024, ch: 520, draw: fxRainbow, x: FIELD[0] + 15, y: 40, z: FIELD[2] + 260, w: 240, h: 122, soft: true, opacity: 1, nofog: true });
  }
  return out;
};
export { fxBurst, clamp01, backOut, FPS, ST, sw, A, VALLEY, PLANT };
