// Low-poly props of "Like Amber" (our own geometry, Poly Haven textures through assets.ts): a Doric temple and white
// island houses, olive and cypress trees, dry-stone walls; old-town houses (timber 1600s, pastel baroque 1750s) with
// painted HD facades; a market stall; a palace gallery's chandeliers and a gilded chair; a monastery church; a field
// shed; a scholar's table; a coil, a galvanometer, a horseshoe magnet with a copper disc; a power-station generator
// with a spinning rotor; wind turbines, cooling towers and pylons; brick New York houses of 1882; party things.
import * as THREE from "three";
import { Batch, box, cyl, col, unlit, lam, V } from "./geo";
import { gable, gableEnd, texM } from "./props";
import { facadeHD, roofHD } from "./paint";
import { hash } from "./props_ny";
import { phMat } from "./assets";

export const T = (x: number, y: number, z: number, yaw = 0) => new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, yaw, 0)), V(1, 1, 1));
export const at = (M: THREE.Matrix4, x: number, y: number, z: number) => V(x, y, z).applyMatrix4(M);
/** a round bar from a to b */
export const strut = (a: THREE.Vector3, b: THREE.Vector3, r: number, seg = 6) => {
  const d = b.clone().sub(a), L = d.length(), g = cyl(r, r, L, seg);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d.normalize())); g.translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2);
  return g;
};
const ni = (g: THREE.BufferGeometry) => (g.index ? g.toNonIndexed() : g);

// ---------------- Greece ----------------
/** a Doric temple, long axis along local x, front at +x: stylobate, 6 x 13 columns, entablature, pediments, a roof */
export const temple = (b: Batch, M: THREE.Matrix4, s = 1) => {
  const marble = col("#efe9dc"), shadeM = col("#d8cfbe"), roofM = col("#c8714a");
  const L = 30 * s, Wd = 13 * s, H = 9 * s, r = 0.75 * s;
  for (let k = 0; k < 3; k++) b.add(box(0, (k + 0.5) * 0.45 * s, 0, L + (3 - k) * 1.2 * s, 0.45 * s, Wd + (3 - k) * 1.2 * s), k % 2 ? shadeM : marble, M);
  const y0 = 1.35 * s;
  for (let i = 0; i < 13; i++) for (const zz of [-1, 1]) b.add(cyl(r * 0.86, r, H, 12).translate(-L / 2 + 1.1 * s + i * ((L - 2.2 * s) / 12), y0 + H / 2, zz * (Wd / 2 - 1.0 * s)), marble, M);
  for (let i = 1; i < 5; i++) for (const xx of [-1, 1]) b.add(cyl(r * 0.86, r, H, 12).translate(xx * (L / 2 - 1.1 * s), y0 + H / 2, -Wd / 2 + 1.0 * s + i * ((Wd - 2.0 * s) / 5)), marble, M);
  b.add(box(0, y0 + H + 0.9 * s, 0, L, 1.8 * s, Wd), marble, M);
  b.add(box(0, y0 + H + 0.2 * s, 0, L - 0.4 * s, 0.4 * s, Wd - 0.4 * s), shadeM, M);
  const yr = y0 + H + 1.8 * s;
  const roof = gable(L, Wd / 2, yr, yr + 2.6 * s, 0.3 * s); b.add(roof, roofM, M);
  for (const xx of [-1, 1]) b.add(gableEnd(xx * L / 2, Wd / 2, yr, yr + 2.6 * s, xx < 0), marble, M);
  // the inner cella wall, so the colonnade reads against a shadowed wall
  b.add(box(0, y0 + H / 2, 0, L - 7 * s, H, Wd - 5 * s), shadeM, M);
};
/** a white island house: a stucco cube with a flat roof parapet, a blue door and shutters (seeded size) */
export const greekHouse = (b: Batch, x: number, z: number, w: number, d: number, h: number, yaw: number, seed: number) => {
  const M = T(x, 0, z, yaw), wall = phMat("stucco", 1, 1, "#fbf8f2"), blue = col(["#2a5aa8", "#2a7ab8", "#3a6a9a"][seed % 3]);
  b.add(box(0, h / 2, 0, w, h, d), wall, M);
  b.add(box(0, h + 0.15, 0, w + 0.1, 0.3, d + 0.1), col("#f4f0e8"), M);
  b.add(box(w * 0.18, 0.95, -d / 2 - 0.02, 0.9, 1.9, 0.06), blue, M);
  for (const s of [-1, 1]) if (w > 3) { b.add(box(-w * 0.22 + s * 0.42, h * 0.6, -d / 2 - 0.03, 0.34, 0.9, 0.05), blue, M); b.add(box(-w * 0.22, h * 0.6, -d / 2 - 0.01, 0.5, 0.8, 0.03), col("#2a2c38"), M); }
  if (seed % 3 === 0) { b.add(new THREE.SphereGeometry(1.0, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2).toNonIndexed().translate(0, h + 0.3, 0), blue, M); } // a little blue dome
};
/** an olive tree: twisted grey trunk, a few grey-green clumps */
export const olive = (b: Batch, x: number, z: number, h: number, seed: number) => {
  const bark = col("#6a604e"), lf = [col("#7c8a5a"), col("#8e9a6a"), col("#6e7c50")];
  b.add(cyl(0.2, 0.32, h * 0.42, 7).rotateZ((hash(seed, 1) - 0.5) * 0.4).translate(x, h * 0.2, z), bark);
  for (let k = 0; k < 5; k++) { const a = k * 1.3 + seed, r = h * (0.2 + 0.07 * hash(k, seed));
    b.add(new THREE.IcosahedronGeometry(r, 1).toNonIndexed().scale(1.3, 0.75, 1.3).translate(x + Math.cos(a) * h * 0.22, h * (0.56 + 0.08 * (k % 2)), z + Math.sin(a) * h * 0.22), lf[k % 3]); }
};
/** a cypress: a tall dark-green spindle */
export const cypress = (b: Batch, x: number, z: number, h: number) => {
  b.add(cyl(0.12, 0.15, 1.2, 6).translate(x, 0.6, z), col("#5a4a3a"));
  b.add(new THREE.SphereGeometry(1, 10, 10).toNonIndexed().scale(h * 0.13, h * 0.5, h * 0.13).translate(x, h * 0.55, z), col("#3e5a34"));
};
/** a dry-stone wall from (x0, z0) to (x1, z1) */
export const stoneWall = (b: Batch, x0: number, z0: number, x1: number, z1: number, h = 0.8) => {
  const L = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.round(L / 0.9)), yaw = Math.atan2(x1 - x0, z1 - z0);
  for (let i = 0; i < n; i++) { const u = (i + 0.5) / n, c = ["#b8ab92", "#a89c84", "#c4b89e"][i % 3];
    b.add(box(0, h / 2, 0, 0.7, h * (0.9 + 0.2 * hash(i, 3)), L / n + 0.05), col(c), T(x0 + (x1 - x0) * u, 0, z0 + (z1 - z0) * u, yaw)); }
};

// ---------------- the old town ----------------
/** a town house with its front (painted HD facade) facing local -z: w wide, d deep, h to the eaves, a gable roof along x */
export const townHouse = (b: Batch, M: THREE.Matrix4, w: number, d: number, h: number, o: { wall: string; shutter: string; roof: string; timber?: boolean; brick?: boolean; key: string }) => {
  const fac = texM("fac" + o.key, () => facadeHD(o.key, w, h, { wall: o.wall, shutter: o.shutter, door: true, timber: o.timber, brick: o.brick }), 1, 1);
  b.add(box(0, h / 2, 0, w, h, d), col(o.brick ? "#a8583a" : o.wall), M);
  { const g = new THREE.PlaneGeometry(w, h); g.rotateY(Math.PI); g.translate(0, h / 2, -d / 2 - 0.01); b.add(ni(g), fac, M); }
  { const g = new THREE.PlaneGeometry(w, h); g.translate(0, h / 2, d / 2 + 0.01); b.add(ni(g), fac, M); }
  const rM = texM("roofHD" + o.roof, () => roofHD(o.roof), 1, 1);
  b.add(gable(w, d / 2, h, h + d * 0.45, 0.3), rM, M);
  for (const s of [-1, 1]) b.add(gableEnd(s * w / 2, d / 2, h, h + d * 0.45, s < 0), col(o.brick ? "#a8583a" : o.wall), M);
  b.add(box(0, h + 0.08, -d / 2 - 0.12, w + 0.2, 0.16, 0.24), col("#e8e0d0"), M); // eaves cornice
  b.add(box(w * 0.3, h + d * 0.3, 0.4, 0.5, 1.6, 0.5), col("#8a5a44"), M);        // chimney
};
/** a market stall: a trestle table with a striped awning on four posts, front facing local -z */
export const marketStall = (b: Batch, M: THREE.Matrix4, c = "#c8352c") => {
  const wood = col("#8a6242");
  b.add(box(0, 0.86, 0, 2.4, 0.08, 1.0), wood, M);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.add(box(sx * 1.1, 0.43, sz * 0.4, 0.07, 0.86, 0.07), wood, M);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.add(box(sx * 1.2, 1.15, sz * 0.55, 0.06, 2.3, 0.06), wood, M);
  for (let i = 0; i < 6; i++) { const g = box(-1.25 + (i + 0.5) * (2.5 / 6), 0, 0, 2.5 / 6, 0.03, 1.4); g.rotateX(-0.25); g.translate(0, 2.3, -0.05); b.add(g, col(i % 2 ? "#f4ecd8" : c), M); }
  b.add(box(0, 0.4, 0.2, 2.2, 0.8, 0.04), col("#6a4a32"), M);
};
/** the iron rod on a roof ridge with its chain going down to an upstairs window (Richmann's apparatus, 1753) */
export const roofRod = (b: Batch, top: THREE.Vector3, win: THREE.Vector3) => {
  const iron = col("#2a2a30");
  b.add(strut(V(top.x, top.y - 1.2, top.z), V(top.x, top.y + 3.2, top.z), 0.04), iron);
  b.add(new THREE.ConeGeometry(0.08, 0.3, 6).toNonIndexed().translate(top.x, top.y + 3.35, top.z), iron);
  b.add(strut(V(top.x, top.y + 0.6, top.z), win, 0.015, 4), iron);
};

// ---------------- the palace ----------------
/** a crystal chandelier: rings of glowing candles and drops on a gilt frame, hanging from y */
export const chandelier = (b: Batch, x: number, y: number, z: number, s = 1) => {
  const gilt = col("#c8a24a"), flame = unlit("#fff2c8", 1.6), drop = unlit("#e8f0ff", 1.2);
  b.add(cyl(0.02, 0.02, 1.4 * s, 4).translate(x, y - 0.7 * s, z), gilt);
  for (const [r, yy, n] of [[0.75, -1.6, 12], [0.45, -1.2, 8], [0.2, -0.9, 5]] as [number, number, number][]) {
    const R = r * s, Y = y + yy * s;
    b.add(new THREE.TorusGeometry(R, 0.03 * s, 4, 20).toNonIndexed().rotateX(Math.PI / 2).translate(x, Y, z), gilt);
    for (let k = 0; k < n; k++) { const a = (k / n) * Math.PI * 2, px = x + Math.cos(a) * R, pz = z + Math.sin(a) * R;
      b.add(cyl(0.025 * s, 0.025 * s, 0.14 * s, 5).translate(px, Y + 0.08 * s, pz), col("#f4efe2"));
      b.add(new THREE.SphereGeometry(0.035 * s, 6, 4).toNonIndexed().scale(1, 1.6, 1).translate(px, Y + 0.2 * s, pz), flame);
      b.add(new THREE.OctahedronGeometry(0.04 * s).toNonIndexed().scale(1, 1.8, 1).translate(px, Y - 0.12 * s, pz), drop); }
  }
  b.add(new THREE.SphereGeometry(0.16 * s, 10, 8).toNonIndexed().translate(x, y - 1.85 * s, z), gilt);
};
/** a gilded armchair with red velvet, facing local -z */
export const throne = (b: Batch, M: THREE.Matrix4) => {
  const gilt = col("#c8a24a"), red = col("#a82a32");
  b.add(box(0, 0.46, 0, 0.9, 0.12, 0.8), gilt, M); b.add(box(0, 0.55, 0, 0.78, 0.08, 0.7), red, M);
  b.add(box(0, 1.2, 0.36, 0.9, 1.4, 0.1), gilt, M); b.add(box(0, 1.2, 0.3, 0.72, 1.2, 0.04), red, M);
  for (const sx of [-1, 1]) { b.add(box(sx * 0.42, 0.75, 0, 0.08, 0.06, 0.78), gilt, M); for (const sz of [-1, 1]) b.add(box(sx * 0.38, 0.22, sz * 0.32, 0.08, 0.44, 0.08), gilt, M); }
  b.add(new THREE.SphereGeometry(0.1, 8, 6).toNonIndexed().translate(0, 1.98, 0.36), gilt, M);
};

// ---------------- the monastery, the field ----------------
/** a stone church with a square bell tower (front facing local -z) and a cloister wall */
export const church = (b: Batch, M: THREE.Matrix4) => {
  const stone = phMat("granite", 1, 1, "#d8ccb4"), roofM = col("#6a5a52");
  b.add(box(0, 6, 0, 12, 12, 30), stone, M);
  b.add(gable(30, 6, 12, 18, 0.4).rotateY(Math.PI / 2), roofM, M);
  for (const s of [-1, 1]) b.add(gableEnd(s * 15, 6, 12, 18, s < 0).rotateY(Math.PI / 2), stone, M);
  b.add(box(0, 12, -18, 6, 24, 6), stone, M);
  b.add(new THREE.ConeGeometry(4.4, 8, 4).toNonIndexed().rotateY(Math.PI / 4).translate(0, 28, -18), roofM, M);
  for (let k = 0; k < 4; k++) b.add(box(0, 9 + k * 0.01, -15 + k * 7.5, 12.1, 4.0, 1.2), col("#2a2a34"), M); // tall windows
  b.add(box(0, 2, -21.05, 2.4, 4, 0.2), col("#4a3426"), M);
  for (const s of [-1, 1]) b.add(box(s * 22, 2, 10, 0.8, 4, 40), stone, M);
  b.add(box(0, 2, 30, 44, 4, 0.8), stone, M);
};
/** a field shed of weathered boards, the door open, front facing local -z */
export const shed = (b: Batch, M: THREE.Matrix4) => {
  const boards = phMat("wood", 1, 1, "#8a7058"), roofM = col("#4a4440");
  b.add(box(0, 1.3, 0, 3.6, 2.6, 3.0), boards, M);
  b.add(gable(3.6, 1.5, 2.6, 3.5, 0.3), roofM, M);
  for (const s of [-1, 1]) b.add(gableEnd(s * 1.8, 1.5, 2.6, 3.5, s < 0), boards, M);
  b.add(box(0.5, 1.0, -1.52, 1.0, 2.0, 0.04), col("#1e1a18"), M);                                 // the dark doorway
  const door = box(0, 1.0, 0, 1.0, 2.0, 0.06); door.rotateY(-1.9); door.translate(1.0 + 0.5 * Math.cos(1.9), 0, -1.55 - 0.5 * Math.sin(1.9)); b.add(door, phMat("wood", 1, 1, "#7a6048"), M);
};
/** a split-rail fence from (x0, z0) to (x1, z1) */
export const fence = (b: Batch, x0: number, z0: number, x1: number, z1: number) => {
  const L = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.round(L / 2.4)), wood = col("#7a6248");
  for (let i = 0; i <= n; i++) b.add(box(x0 + (x1 - x0) * i / n, 0.6, z0 + (z1 - z0) * i / n, 0.12, 1.2, 0.12), wood);
  for (const y of [0.5, 1.0]) b.add(strut(V(x0, y, z0), V(x1, y, z1), 0.04, 5), wood);
};

// ---------------- the laboratories ----------------
/** a coil of copper wire on a wooden reel, standing upright (axis y), centre bottom at M */
export const coil = (b: Batch, M: THREE.Matrix4, r = 0.11, h = 0.3) => {
  const cu = col("#c8763a"), cu2 = col("#a85e2a"), wood = col("#7a5236");
  b.add(cyl(r * 1.5, r * 1.5, 0.03, 16).translate(0, 0.015, 0), wood, M); b.add(cyl(r * 1.5, r * 1.5, 0.03, 16).translate(0, h - 0.015, 0), wood, M);
  const n = 9; for (let i = 0; i < n; i++) b.add(cyl(r, r, h / n * 0.9, 16).translate(0, 0.03 + (i + 0.5) * (h - 0.06) / n, 0), i % 2 ? cu : cu2, M);
  b.add(cyl(r * 0.45, r * 0.45, 0.012, 12).translate(0, h + 0.001, 0), col("#1e1a18"), M);          // the dark hole down the middle
};
/** a galvanometer: a wooden box with a white round dial facing local -z; returns the needle's pivot (world) */
export const galvanometer = (b: Batch, M: THREE.Matrix4) => {
  b.add(box(0, 0.16, 0, 0.36, 0.32, 0.2), col("#6a4228"), M);
  b.add(new THREE.CylinderGeometry(0.15, 0.15, 0.02, 24, 1, false, -Math.PI / 2, Math.PI).toNonIndexed().rotateX(Math.PI / 2).translate(0, 0.19, -0.105), col("#f4efe2"), M);   // a half-round scale
  b.add(new THREE.TorusGeometry(0.15, 0.012, 6, 24, Math.PI).toNonIndexed().translate(0, 0.19, -0.115), col("#c8a24a"), M); b.add(box(0, 0.19, -0.115, 0.32, 0.02, 0.02), col("#c8a24a"), M);
  for (let k = -4; k <= 4; k++) { const a = (k / 4) * 0.9, g = box(0, 0.115, 0, 0.006, 0.03, 0.004); g.rotateZ(-a); g.translate(0, 0.19, -0.117); b.add(g, col("#2a2420"), M); }
  return at(M, 0, 0.19, -0.124);
};
/** a Faraday disc rig: a horseshoe magnet lying on its side on a block (arms along local x at z = +-0.09, poles at
 *  x = 0.03), a copper disc (radius 0.28, facing local -z) on an axle at (-0.25, 0.52) whose rim runs between the poles;
 *  returns the disc's centre (world) — the disc and its crank are a separate group that turns */
export const discRig = (b: Batch, M: THREE.Matrix4) => {
  const red = col("#c8352c"), steel = col("#9aa0a8"), wood = col("#7a5236");
  b.add(box(0, 0.03, 0, 1.0, 0.06, 0.45), wood, M);
  b.add(box(0.33, 0.27, 0, 0.3, 0.42, 0.3), wood, M);
  for (const s of [-1, 1]) { b.add(box(0.3, 0.52, s * 0.09, 0.5, 0.09, 0.06), red, M); b.add(box(0.03, 0.52, s * 0.09, 0.07, 0.092, 0.065), steel, M); }
  b.add(box(0.56, 0.52, 0, 0.08, 0.09, 0.24), red, M);
  b.add(box(-0.25, 0.27, 0.16, 0.06, 0.5, 0.06), wood, M);
  b.add(cyl(0.012, 0.012, 0.3, 6).rotateX(Math.PI / 2).translate(-0.25, 0.52, 0.04), steel, M);
  return at(M, -0.25, 0.52, 0);
};

// ---------------- the power station ----------------
/** a generator lying along local x: a green casing (cut open over the front half when open), copper stator coils
 *  inside; returns the rotor axis centre (world). The rotor is a separate group that spins. */
export const generator = (b: Batch, M: THREE.Matrix4, open: boolean, R = 2.4, L = 12) => {
  const green = col("#3a7a62"), dark = col("#2a3a36"), cu = col("#c8763a");
  b.add(box(0, 0.5, 0, L + 1, 1.0, R * 2 + 0.6), col("#5a5e64"), M);                                 // plinth
  const cy = 1.0 + R;
  if (!open) b.add(cyl(R, R, L, 32).rotateZ(Math.PI / 2).translate(0, cy, 0), green, M);
  else {
    // the back half of the casing (a half cylinder) and the end rings; the copper stator bars round the inside
    const half = new THREE.CylinderGeometry(R, R, L, 32, 1, true, 0, Math.PI).toNonIndexed(); half.rotateZ(Math.PI / 2); half.rotateX(Math.PI / 2); half.translate(0, cy, 0); b.add(half, green, M);
    const inner = new THREE.CylinderGeometry(R - 0.12, R - 0.12, L, 32, 1, true, 0, Math.PI).toNonIndexed(); inner.rotateZ(Math.PI / 2); inner.rotateX(Math.PI / 2); inner.translate(0, cy, 0);
    b.add(inner, lam("genInner", () => ({ color: "#2e3e3a", side: THREE.DoubleSide })), M);
    b.add(box(0, cy - R + 0.08, 0, L, 0.16, R * 1.6), dark, M);
    for (const s of [-1, 1]) b.add(new THREE.TorusGeometry(R - 0.1, 0.16, 8, 40).toNonIndexed().rotateY(Math.PI / 2).translate(s * L / 2, cy, 0), green, M);
    for (let k = 0; k <= 16; k++) { const a = Math.PI * (k / 16), y = cy + Math.cos(a) * (R - 0.32), z = Math.sin(a) * (R - 0.32);
      b.add(box(0, y, z, L - 0.3, 0.16, 0.16), k % 2 ? cu : col("#b0642a"), M); }
    b.add(box(0, cy + R + 0.6, 0, 0.12, 1.2, 0.12), col("#e8c23a"), M);                              // a yellow guard post
  }
  for (const s of [-1, 1]) { b.add(cyl(R * 0.5, R * 0.6, 1.2, 20).rotateZ(Math.PI / 2).translate(s * (L / 2 + 0.6), cy, 0), green, M); b.add(cyl(0.22, 0.22, 2.4, 12).rotateZ(Math.PI / 2).translate(s * (L / 2 + 1.6), cy, 0), col("#8a8e96"), M); }
  return at(M, 0, cy, 0);
};
/** the rotor: a long steel drum with red and blue magnet poles (built along x, centred at the origin) */
export const rotor = (b: Batch, R = 1.7, L = 11.4) => {
  b.add(cyl(R * 0.82, R * 0.82, L, 24).rotateZ(Math.PI / 2), col("#7a8088"));
  for (let k = 0; k < 4; k++) { const a = (k / 4) * Math.PI * 2, g = box(0, 0, 0, L - 0.4, 0.5, R * 0.8); g.translate(0, R * 0.78, 0); g.rotateX(a); b.add(g, col(k % 2 ? "#c8352c" : "#2a5ab8")); }
  b.add(cyl(0.22, 0.22, L + 3.4, 12).rotateZ(Math.PI / 2), col("#9aa0a8"));
};
/** a wind turbine: a white tower and nacelle; returns the hub (world). The three blades are a separate group. */
export const turbineTower = (b: Batch, x: number, z: number, h: number, yaw: number) => {
  const W = col("#f2f2ee");
  b.add(cyl(h * 0.022, h * 0.04, h, 12).translate(x, h / 2, z), W);
  const M = T(x, h, z, yaw);
  b.add(box(0, 0, 0.6, 1.8, 1.8, 5.2), W, M);
  b.add(new THREE.SphereGeometry(0.9, 10, 8).toNonIndexed().scale(1, 1, 1.4).translate(0, 0, -2.2), W, M);
  return at(M, 0, 0, -2.6);
};
export const blades = (b: Batch, L: number) => {
  const W = col("#f6f6f2");
  for (let k = 0; k < 3; k++) { const g = new THREE.BufferGeometry(); const pts = [V(-0.9, 0.6, 0), V(0.9, 0.6, 0), V(0.3, L, 0), V(-0.9, 0.6, 0), V(0.3, L, 0), V(-0.25, L, 0)];
    g.setAttribute("position", new THREE.Float32BufferAttribute(pts.flatMap((v) => [v.x, v.y, v.z]), 3)); g.computeVertexNormals(); g.rotateZ((k / 3) * Math.PI * 2);
    b.add(g, W); const g2 = g.clone(); g2.scale(1, 1, -1); b.add(g2, W); }
};
/** a cooling tower (hyperboloid shell, open top) */
export const coolingTower = (b: Batch, x: number, z: number, h: number, r: number) => {
  const pts: THREE.Vector2[] = []; for (let i = 0; i <= 12; i++) { const u = i / 12, w = r * (0.62 + 0.38 * ((u - 0.72) / 0.72) ** 2); pts.push(new THREE.Vector2(w, u * h)); }
  const g = new THREE.LatheGeometry(pts, 32).toNonIndexed(); g.translate(x, 0, z); b.add(g, col("#d8d4cc"));
  const g2 = new THREE.LatheGeometry(pts.map((p) => new THREE.Vector2(p.x - 0.3, p.y)), 32).toNonIndexed(); g2.scale(-1, 1, 1); g2.translate(x, 0, z); b.add(g2, col("#9a968e"));
};
/** a steel lattice pylon, crossarms along local x; returns the six wire points (world) */
export const pylon = (b: Batch, M: THREE.Matrix4, h = 34) => {
  const st = col("#8a9098"), P = (x: number, y: number, z: number) => at(M, x, y, z), wb = 4, wt = 1.2;
  const leg = (sx: number, sz: number) => [P(sx * wb, 0, sz * wb), P(sx * wt, h * 0.82, sz * wt)];
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const [a, c] = leg(sx, sz); b.add(strut(a, c, 0.18), st); }
  for (let k = 0; k < 6; k++) { const y0 = (k / 6) * h * 0.82, y1 = ((k + 1) / 6) * h * 0.82, w0 = wb + (wt - wb) * (k / 6), w1 = wb + (wt - wb) * ((k + 1) / 6);
    for (const [ax, az, bx, bz] of [[-1, -1, 1, -1], [1, -1, 1, 1], [1, 1, -1, 1], [-1, 1, -1, -1]]) { b.add(strut(P(ax * w0, y0, az * w0), P(bx * w1, y1, bz * w1), 0.07, 4), st); b.add(strut(P(ax * w1, y1, az * w1), P(bx * w1, y1, bz * w1), 0.07, 4), st); } }
  b.add(strut(P(0, h * 0.82, 0), P(0, h, 0), 0.25), st);
  const pts: THREE.Vector3[] = [];
  for (const [y, w] of [[h * 0.62, 7], [h * 0.78, 9]] as [number, number][]) { b.add(strut(P(-w, y, 0), P(w, y, 0), 0.14), st); for (const s of [-1, 1]) { b.add(strut(P(s * w, y, 0), P(s * w, y - 1.6, 0), 0.04, 4), col("#c8ccd2")); pts.push(P(s * w, y - 1.6, 0)); } }
  return pts;
};
/** a power line: three sagging wires between two pylons' wire points */
export const sag = (b: Batch, a: THREE.Vector3, c: THREE.Vector3, s = 4, n = 12) => {
  const m = col("#2a2c30"); let prev = a.clone();
  for (let k = 1; k <= n; k++) { const u = k / n, p = a.clone().lerp(c, u); p.y -= s * 4 * u * (1 - u); b.add(strut(prev, p, 0.05, 3), m); prev = p; }
};

// ---------------- New York, 1882 ----------------
/** a brick row house of 1882, front facing local -z: painted brick facade with windows, a stone stoop and a cornice */
export const brickRow = (b: Batch, M: THREE.Matrix4, w: number, h: number, seed: number) => {
  const brown = ["#8a4a34", "#7a4232", "#6a4a3e", "#9a5a3a"][seed % 4];
  const fac = texM("ny" + seed, () => facadeHD("ny" + seed, w, h, { wall: brown, shutter: "#3a3a3a", door: true, brick: true }), 1, 1);
  b.add(box(0, h / 2, 6, w, h, 12), col(brown), M);
  { const g = new THREE.PlaneGeometry(w, h); g.rotateY(Math.PI); g.translate(0, h / 2, -0.01); b.add(ni(g), fac, M); }
  b.add(box(0, h + 0.3, -0.2, w + 0.2, 0.6, 0.5), col("#4a3a32"), M);
};

// ---------------- the party ----------------
/** a balloon on its string (sphere + knot), at (x, y, z) with the string down to y0 */
export const balloon = (b: Batch, x: number, y: number, z: number, c: string, y0 = -1) => {
  b.add(new THREE.SphereGeometry(0.16, 14, 10).toNonIndexed().scale(1, 1.18, 1).translate(x, y, z), col(c));
  b.add(new THREE.ConeGeometry(0.03, 0.05, 6).toNonIndexed().rotateX(Math.PI).translate(x, y - 0.2, z), col(c));
  if (y0 > -1) b.add(cyl(0.004, 0.004, y - 0.22 - y0, 3).translate(x, (y - 0.22 + y0) / 2, z), col("#f4f2ec"));
};
/** bunting: little coloured flags on a sagging string between a and c */
export const bunting = (b: Batch, a: THREE.Vector3, c: THREE.Vector3, n = 12) => {
  const cs = ["#e8483a", "#f2c43a", "#3a8ad8", "#4ac87a", "#e86a9a"];
  for (let k = 0; k < n; k++) { const u = (k + 0.5) / n, p = a.clone().lerp(c, u); p.y -= 0.35 * 4 * u * (1 - u);
    const g = new THREE.BufferGeometry(); const dx = c.x - a.x, dz = c.z - a.z, L = Math.hypot(dx, dz) || 1, ux = (dx / L) * 0.13, uz = (dz / L) * 0.13;
    const pts = [V(p.x - ux, p.y, p.z - uz), V(p.x + ux, p.y, p.z + uz), V(p.x, p.y - 0.3, p.z)];
    g.setAttribute("position", new THREE.Float32BufferAttribute(pts.flatMap((v) => [v.x, v.y, v.z]), 3)); g.computeVertexNormals();
    b.add(g, lam("flag" + cs[k % 5], () => ({ color: cs[k % 5], side: THREE.DoubleSide }))); }
  let prev = a.clone(); for (let k = 1; k <= 10; k++) { const u = k / 10, p = a.clone().lerp(c, u); p.y -= 0.35 * 4 * u * (1 - u); b.add(strut(prev, p, 0.006, 3), col("#f4f2ec")); prev = p; }
};
