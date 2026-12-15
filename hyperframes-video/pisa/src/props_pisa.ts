// Low-poly props of "The Tower That Leaned Too Soon" (our own geometry): the round marble bell tower built floor by
// floor (a blind-arcade base, six open galleries of columns, a smaller bell chamber) that can lean and grow per frame;
// a wooden scaffold; a treadwheel crane; piles of cut blocks; a generic striped basilica; a city wall; a cement mixer
// of the 1930s; a drilling rig; a ring of lead weights; a railing and a gate; a bed with a pillow; a stack of books.
// Generic: no real signage, logos or inscriptions.
import * as THREE from "three";
import { Batch, box, cyl, col } from "./geo";
import { T, strut } from "./props_electric";
import { hash } from "./props_ny";
import { V } from "./geo";

export const MARBLE = "#f2ece0", MARBLE_S = "#d9cfbd", WOODC = "#8a6440";
/** tower dimensions (half real size: the real one is ~56 m tall, ~15.5 m across) */
export const TW_R = 4.0, TW_BASE = 5.2, TW_GAL = 3.6, TW_BELL = 3.6, TW_FLOORS = 8;
/** base height of floor k (0 = ground) */
export const floorY = (k: number) => (k === 0 ? 0 : TW_BASE + (k - 1) * TW_GAL);
export const floorH = (k: number) => (k === 0 ? TW_BASE : k === TW_FLOORS - 1 ? TW_BELL : TW_GAL);
export const towerTop = (n: number) => (n <= 0 ? 0 : floorY(n - 1) + floorH(n - 1));

/** one floor of the tower into its own group (base at y 0) */
const floorGeo = (b: Batch, k: number, sc: number) => {
  const m = col(MARBLE), ms = col(MARBLE_S), dark = col("#b8ad98"), S = sc;
  if (k === 0) {
    b.add(cyl(TW_R * S, TW_R * S, TW_BASE * S, 40).translate(0, (TW_BASE / 2) * S, 0), ms);
    for (let i = 0; i < 15; i++) { const a = (i / 15) * Math.PI * 2, x = Math.cos(a) * (TW_R + 0.12) * S, z = Math.sin(a) * (TW_R + 0.12) * S;   // blind arcade half-columns
      b.add(cyl(0.2 * S, 0.22 * S, (TW_BASE - 0.9) * S, 8).translate(x, ((TW_BASE - 0.9) / 2 + 0.3) * S, z), m); }
    b.add(cyl((TW_R + 0.25) * S, (TW_R + 0.3) * S, 0.3 * S, 40).translate(0, 0.15 * S, 0), m);
    b.add(cyl((TW_R + 0.35) * S, (TW_R + 0.35) * S, 0.4 * S, 40).translate(0, (TW_BASE - 0.2) * S, 0), m);
    // a dark door
    b.add(box(0, 1.3 * S, -(TW_R + 0.05) * S, 1.3 * S, 2.6 * S, 0.12 * S), col("#4a3a2e"));
    return;
  }
  const bell = k === TW_FLOORS - 1, R0 = bell ? 2.7 : TW_R - 0.6, Rc = bell ? 3.0 : TW_R - 0.05, H = floorH(k), n = bell ? 12 : 24;
  b.add(cyl(R0 * S, R0 * S, H * S, 32).translate(0, (H / 2) * S, 0), bell ? dark : ms);                 // the inner wall in shade
  b.add(cyl((Rc + 0.15) * S, (Rc + 0.15) * S, 0.3 * S, 40).translate(0, 0.15 * S, 0), m);             // the gallery floor
  for (let i = 0; i < n; i++) { const a = ((i + 0.5) / n) * Math.PI * 2;
    b.add(cyl(0.11 * S, 0.13 * S, (H - 0.9) * S, 7).translate(Math.cos(a) * Rc * S, (0.3 + (H - 0.9) / 2) * S, Math.sin(a) * Rc * S), m); }
  b.add(cyl((Rc + 0.25) * S, (Rc + 0.2) * S, 0.6 * S, 40).translate(0, (H - 0.3) * S, 0), m);          // the arcade band + cornice
  if (bell) {
    b.add(cyl((Rc + 0.25) * S, (Rc + 0.25) * S, 0.25 * S, 40).translate(0, (H + 0.12) * S, 0), m);
    b.add(new THREE.SphereGeometry(R0 * 0.75 * S, 20, 8, 0, Math.PI * 2, 0, Math.PI / 2).toNonIndexed().scale(1, 0.35, 1).translate(0, (H + 0.2) * S, 0), col("#b8a890"));
    b.add(new THREE.SphereGeometry(0.5 * S, 12, 8).toNonIndexed().translate(0, (H - 1.4) * S, 0), col("#8a6a3a"));   // a bell
  }
};
export type Tower = { root: THREE.Group; floors: THREE.Group[]; scaffold: THREE.Group; sc: number;
  /** n floors shown (fractional: the top one rises), lean in degrees toward -x, sink (m), scaffold on/off */
  set: (n: number, leanDeg: number, sink?: number, scaffold?: boolean) => void };
/** the tower at (x, z), scale sc (1 = this short's half-size tower) */
export const pisaTower = (parent: THREE.Object3D, x: number, z: number, sc = 1): Tower => {
  const root = new THREE.Group(); root.position.set(x, 0, z); parent.add(root);
  const floors: THREE.Group[] = [];
  for (let k = 0; k < TW_FLOORS; k++) { const g = new THREE.Group(), b = new Batch(); floorGeo(b, k, sc); b.build(g); g.position.y = floorY(k) * sc; root.add(g); floors.push(g); }
  // a wooden scaffold: a ring of poles with two rings of planks (sits on the top floor shown)
  const scaffold = new THREE.Group(), poles = new THREE.Group(), planks = new THREE.Group(); scaffold.add(poles, planks);
  { const b = new Batch(), w = col(WOODC), R = (TW_R + 0.9) * sc;
    for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; b.add(cyl(0.07 * sc, 0.07 * sc, 1, 6).translate(Math.cos(a) * R, 0.5, Math.sin(a) * R), w); }
    b.build(poles); }
  { const b = new Batch(), w = col(WOODC), R = (TW_R + 0.9) * sc;
    for (const y of [1.3, 3.2]) for (let i = 0; i < 12; i++) { const a0 = (i / 12) * Math.PI * 2, a1 = ((i + 1) / 12) * Math.PI * 2;
      b.add(strut(V(Math.cos(a0) * R, y * sc, Math.sin(a0) * R), V(Math.cos(a1) * R, y * sc, Math.sin(a1) * R), 0.05 * sc, 5), w); }
    b.build(planks); }
  root.add(scaffold);
  const set = (n: number, leanDeg: number, sink = 0, scaf = false) => {
    const full = Math.floor(n), part = n - full;
    floors.forEach((g, k) => { g.visible = k < full || (k === full && part > 0.01); g.scale.y = k < full ? 1 : Math.max(0.01, part); });
    root.rotation.z = THREE.MathUtils.degToRad(leanDeg); root.position.y = -sink * sc;
    scaffold.visible = scaf; const top = towerTop(Math.min(TW_FLOORS, Math.ceil(n - 0.01))) * sc;
    planks.position.y = Math.max(0, top - 1.2 * sc); poles.scale.y = Math.max(4.4 * sc, top + 3.2 * sc);
  };
  return { root, floors, scaffold, sc, set };
};

/** a treadwheel crane: an A-frame, a boom, a big wheel (medieval building site), base at (x, z), boom toward yaw */
export const crane = (b: Batch, x: number, z: number, yaw: number, h = 9) => {
  const M = T(x, 0, z, yaw), w = col(WOODC), wd = col("#6e4e30");
  for (const s of [-1, 1]) { b.add(strut(V(s * 1.2, 0, -0.8), V(0, h, 0), 0.12, 6), w, M); b.add(strut(V(s * 1.2, 0, 0.8), V(0, h, 0), 0.12, 6), w, M); }
  b.add(strut(V(0, h * 0.4, 0), V(0, h + 0.6, 4.2), 0.11, 6), w, M);   // the boom
  b.add(new THREE.TorusGeometry(1.5, 0.12, 6, 24).toNonIndexed().translate(0, 1.6, -1.6), wd, M);
  for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI; b.add(strut(V(Math.cos(a) * 1.5, 1.6 + Math.sin(a) * 1.5, -1.6), V(-Math.cos(a) * 1.5, 1.6 - Math.sin(a) * 1.5, -1.6), 0.05, 4), wd, M); }
  b.add(box(0, 0.6, -1.6, 0.2, 1.2, 0.2), wd, M);
};
/** a pile of cut marble blocks */
export const blocks = (b: Batch, x: number, z: number, n: number, seed: number) => {
  for (let i = 0; i < n; i++) { const r = Math.floor(i / 4), c = i % 4;
    b.add(box(x + (c - 1.5) * 0.85 + 0.1 * hash(i, seed), 0.25 + r * 0.5, z + 0.2 * hash(i, seed + 1) + (r % 2) * 0.3, 0.8, 0.48, 0.6), col(i % 3 ? MARBLE : MARBLE_S)); }
};
/** a generic striped basilica (long nave along x, aisles, a gable front at +x... facing -z), centred at (x, z) */
export const basilica = (b: Batch, x: number, z: number, L = 40, W = 16) => {
  const m = col(MARBLE), band = col("#8a8a90"), roofM = col("#a86a4a");
  b.add(box(x, 6, z, L, 12, W), m);
  for (let k = 0; k < 5; k++) b.add(box(x, 1.5 + k * 2.2, z - W / 2 - 0.02, L, 0.35, 0.06), band);    // grey stripes along the front side
  b.add(box(x, 9, z, L, 18, W * 0.5), m);                                                          // the high nave
  for (let k = 0; k < 4; k++) b.add(box(x, 13 + k * 1.2, z - W * 0.25 - 0.02, L, 0.3, 0.06), band);
  for (let i = 0; i < 12; i++) b.add(box(x - L / 2 + 2 + i * ((L - 4) / 11), 5, z - W / 2 - 0.08, 0.5, 6, 0.12), col(MARBLE_S));   // blind arches as pilasters
  const g = new THREE.CylinderGeometry(W * 0.27, W * 0.27, L, 3, 1).toNonIndexed(); g.rotateZ(Math.PI / 2); g.rotateX(Math.PI); g.scale(1, 0.45, 1); g.translate(x, 18 + W * 0.06, z); b.add(g, roofM);
  b.add(new THREE.SphereGeometry(4, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2).toNonIndexed().scale(1, 0.8, 1).translate(x, 18.5, z), col("#b8a890"));   // a crossing dome
};
/** a crenellated city wall from x0 to x1 at z */
export const cityWall = (b: Batch, x0: number, x1: number, z: number, h = 8) => {
  const m = col("#c8a886");
  b.add(box((x0 + x1) / 2, h / 2, z, x1 - x0, h, 1.6), m);
  for (let x = x0 + 0.6; x < x1; x += 1.6) b.add(box(x, h + 0.45, z - 0.5, 0.8, 0.9, 0.6), m);
};
/** a 1930s cement mixer: a tilted drum on a frame with two wheels */
export const mixer = (b: Batch, x: number, z: number, yaw = 0) => {
  const M = T(x, 0, z, yaw), red = col("#b8483a"), steel = col("#5a5e66");
  b.add(box(0, 0.6, 0, 1.6, 0.2, 0.8), steel, M);
  for (const s of [-1, 1]) b.add(cyl(0.32, 0.32, 0.12, 14).rotateX(Math.PI / 2).translate(-0.5, 0.32, s * 0.48), col("#2a2a2e"), M);
  const d = cyl(0.55, 0.35, 1.1, 16); d.rotateZ(-0.6); d.translate(0.2, 1.35, 0); b.add(d, red, M);
  b.add(box(0.75, 1.0, 0, 0.3, 0.8, 0.6), steel, M);
};
/** a drilling rig: a yellow carriage with an inclined drill pipe going into the ground toward +x... local -x (under the tower) */
export const drillRig = (b: Batch, x: number, z: number, yaw = 0) => {
  const M = T(x, 0, z, yaw), y = col("#e8b83a"), steel = col("#6a6e76");
  b.add(box(0, 0.5, 0, 1.6, 1.0, 1.0), y, M); b.add(box(0.4, 1.3, 0, 0.6, 0.6, 0.7), y, M);
  b.add(strut(V(0.6, 2.2, 0), V(-1.8, -0.6, 0), 0.09, 8), steel, M);
  b.add(box(-0.3, 1.2, 0, 0.3, 1.6, 0.3), steel, M);
  b.add(box(0.1, 3.0, 0, 0.22, 4.2, 0.22), y, M); b.add(box(0.1, 5.15, 0, 0.6, 0.2, 0.4), steel, M);   // the mast
};
/** the counterweight: a concrete collar on the high side with lead ingots stacked on it (n ingots shown) */
export const leadStack = (b: Batch, x: number, z: number, n: number) => {
  b.add(box(x, 0.4, z, 1.6, 0.8, 7.0), col("#b8b4aa"));
  for (let i = 0; i < n; i++) { const r = Math.floor(i / 6), c = i % 6;
    b.add(box(x + (r % 2) * 0.05, 0.95 + r * 0.3, z - 2.6 + c * 1.04, 1.2, 0.28, 0.9), col(i % 2 ? "#7a8088" : "#8a9098")); }
};
/** an iron railing from (x0, z0) to (x1, z1) */
export const railing = (b: Batch, x0: number, z0: number, x1: number, z1: number, h = 1.1) => {
  const L = Math.hypot(x1 - x0, z1 - z0), n = Math.max(2, Math.round(L / 0.25)), m = col("#2e3236");
  for (let i = 0; i <= n; i++) { const u = i / n; b.add(box(x0 + (x1 - x0) * u, h / 2, z0 + (z1 - z0) * u, 0.04, h, 0.04), m); }
  for (const y of [0.15, h - 0.05]) b.add(strut(V(x0, y, z0), V(x1, y, z1), 0.03, 5), m);
};
/** a gate leaf of the railing (in its own group so it can swing), hinge at the group origin, leaf along +x */
export const gateLeaf = (b: Batch, w: number, h = 1.5) => {
  const m = col("#8a2a22"), n = Math.round(w / 0.2);
  for (let i = 0; i <= n; i++) b.add(box((i / n) * w, h / 2, 0, 0.04, h, 0.04), m);
  for (const y of [0.15, h * 0.5, h - 0.05]) b.add(box(w / 2, y, 0, w, 0.05, 0.05), m);
};
/** a big soft bed: wooden frame, a thick mattress, a pillow at the +z... at local (px) */
export const softBed = (b: Batch, x: number, z: number) => {
  b.add(box(x, 0.2, z, 2.2, 0.4, 1.6), col("#8a5a3a"));
  b.add(box(x, 0.58, z, 2.1, 0.36, 1.52), col("#f2ece0"));
  b.add(box(x + 1.15, 0.9, z, 0.1, 1.8, 1.6), col("#8a5a3a"));        // headboard at +x
  b.add(box(x - 0.2, 0.77, z, 1.5, 0.04, 1.54), col("#6a8ac8"));      // a blue blanket
};
