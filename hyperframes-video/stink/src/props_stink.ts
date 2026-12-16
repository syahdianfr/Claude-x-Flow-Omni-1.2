// Low-poly props for "The Smell That Saved London" (our own geometry, generic: no real building copied): a long
// Gothic-revival riverside hall with buttresses, pointed windows, pinnacles and square towers; a stone quay wall; big
// outfall pipes running over the quay and down to the water; a Victorian lamp post; a brick sewer tube (open half-built
// in a trench, or a closed tunnel seen from inside); a street water pump; a debating chamber's green benches and tall
// curtained windows; an eaves gutter with a downpipe; a small paddle steamer.
import * as THREE from "three";
import { Batch, box, cyl, col } from "./geo";
import { hash } from "./props_ny";

export const STONE = "#d8c49a", STONE_S = "#b8a47a", ROOF = "#5a5e6a", IRON = "#2e3034";
const pointed = (b: Batch, x: number, y: number, z: number, w: number, h: number, c: string, dz = -0.06) => {
  // a pointed (lancet) window or arch on a +z facing wall: a rectangle with a triangle cap
  b.add(box(x, y + h * 0.4, z - dz, w, h * 0.8, 0.12), col(c));
  const g = new THREE.BufferGeometry(); const t = y + h * 0.8, zz = z - dz + 0.061;
  g.setAttribute("position", new THREE.Float32BufferAttribute([x - w / 2, t, zz, x + w / 2, t, zz, x, t + h * 0.28, zz], 3)); g.computeVertexNormals();
  b.add(g, col(c));
};
/** the hall's front faces +z at z; it runs from x0 to x1; h = eaves height */
export const gothicHall = (b: Batch, x0: number, x1: number, z: number, h: number, depth = 16) => {
  const L = x1 - x0, cx = (x0 + x1) / 2, stone = col(STONE), dark = col(STONE_S);
  b.add(box(cx, h / 2, z - depth / 2, L, h, depth), stone);
  b.add(box(cx, 0.6, z + 0.15, L + 0.4, 1.2, 0.3), dark);                          // plinth
  b.add(box(cx, h + 0.3, z + 0.1, L + 0.2, 0.6, 0.4), dark);                        // parapet
  // steep slate roof
  { const g = new THREE.BufferGeometry(), r = depth / 2, H2 = h + 5.5, zc = z - r;
    const v = [x0, h, z, x1, h, z, x1, H2, zc, x0, h, z, x1, H2, zc, x0, H2, zc, x0, h, z - depth, x1, H2, zc, x1, h, z - depth, x0, h, z - depth, x0, H2, zc, x1, H2, zc];
    g.setAttribute("position", new THREE.Float32BufferAttribute(v, 3)); g.computeVertexNormals(); b.add(g, col(ROOF)); }
  // bays: buttresses with pinnacles, two storeys of pointed windows
  const bays = Math.floor(L / 4.2);
  for (let k = 0; k <= bays; k++) {
    const x = x0 + (k * L) / bays;
    b.add(box(x, h / 2 + 0.5, z + 0.35, 0.7, h + 1, 0.7), dark);
    b.add(box(x, h + 1.6, z + 0.35, 0.36, 2.2, 0.36), stone);
    b.add(new THREE.ConeGeometry(0.3, 1.4, 4).toNonIndexed().rotateY(Math.PI / 4).translate(x, h + 3.4, z + 0.35), dark);
    if (k < bays) for (const y of [2.2, 2.2 + h * 0.45]) { const xm = x + L / bays / 2; pointed(b, xm - 0.75, y, z, 1.0, h * 0.3, "#3a4250"); pointed(b, xm + 0.75, y, z, 1.0, h * 0.3, "#3a4250"); }
  }
  // square towers with pyramid caps
  const tower = (x: number, w: number, th: number) => {
    b.add(box(x, th / 2, z - w / 2 + 0.8, w, th, w), stone);
    for (const s of [-1, 1]) b.add(box(x + s * (w / 2 - 0.2), th / 2 + 0.6, z + 0.9, 0.6, th + 1.2, 0.6), dark);
    for (let y = h + 2; y < th - 4; y += 5.5) pointed(b, x, y, z + 0.8, w * 0.36, 4.2, "#3a4250");
    b.add(box(x, th + 0.5, z - w / 2 + 0.8, w + 0.6, 1.0, w + 0.6), dark);
    b.add(new THREE.ConeGeometry(w * 0.75, w * 1.6, 4).toNonIndexed().rotateY(Math.PI / 4).translate(x, th + 1 + w * 0.8, z - w / 2 + 0.8), col(ROOF));
    for (const s of [-1, 1]) for (const t of [-1, 1]) b.add(new THREE.ConeGeometry(0.4, 2.2, 4).toNonIndexed().translate(x + s * w / 2, th + 2.1, z - w / 2 + 0.8 + t * w / 2), dark);
  };
  tower(x0 + L * 0.18, 7, h + 16);
  tower(x0 + L * 0.62, 9, h + 26);
  tower(x1 - 4, 6, h + 10);
};
/** a stone quay wall along x at z (water side +z), from the ground (0) down to below the water */
export const quayWall = (b: Batch, x0: number, x1: number, z: number, parapet = 0) => {
  const L = x1 - x0, cx = (x0 + x1) / 2;
  b.add(box(cx, -1.6, z - 0.6, L, 3.2, 1.2), col("#9a8e7a"));
  b.add(box(cx, 0.06, z - 0.5, L, 0.14, 1.1), col("#c8bca4"));                  // coping
  if (parapet) { b.add(box(cx, parapet / 2, z - 0.35, L, parapet, 0.5), col("#c8bca4")); b.add(box(cx, parapet + 0.06, z - 0.35, L, 0.12, 0.62), col("#dcd2bc")); }
};
/** an outfall pipe: it comes up out of the paving at (x, z0) through a dark iron collar, runs at height yp out over the
 *  quay edge zq to its open mouth at zq + 0.8 */
export const outfall = (b: Batch, x: number, z0: number, zq: number, yp = 0.6, r = 0.26) => {
  const m = col("#6a5a4a"), ring = col("#3a3028"), z1 = zq + 0.8;
  b.add(cyl(r, r, yp, 14).translate(x, yp / 2, z0), m);                                   // rising out of the ground
  b.add(cyl(r + 0.12, r + 0.12, 0.12, 14).translate(x, 0.06, z0), ring);                  // the collar on the paving
  b.add(new THREE.SphereGeometry(r, 12, 8).toNonIndexed().translate(x, yp, z0), m);       // the elbow
  b.add(cyl(r, r, z1 - z0, 14).rotateX(Math.PI / 2).translate(x, yp, (z0 + z1) / 2), m);
  for (let z = z0 + 0.8; z < z1; z += 1.0) b.add(cyl(r + 0.05, r + 0.05, 0.12, 14).rotateX(Math.PI / 2).translate(x, yp, z), ring);
  b.add(cyl(r * 0.8, r * 0.8, 0.02, 14).rotateX(Math.PI / 2).translate(x, yp, z1 + 0.01), col("#2a2018"));
};
/** a Victorian lamp post (iron column, lantern) */
export const lampPost = (b: Batch, x: number, z: number, h = 3.6) => {
  const iron = col(IRON);
  b.add(cyl(0.16, 0.2, 0.5, 10).translate(x, 0.25, z), iron);
  b.add(cyl(0.07, 0.09, h, 8).translate(x, h / 2, z), iron);
  b.add(box(x, h - 0.2, z, 0.5, 0.06, 0.08), iron);
  b.add(cyl(0.2, 0.13, 0.5, 4).rotateY(Math.PI / 4).translate(x, h + 0.25, z), col("#f2e6b0"));
  b.add(new THREE.ConeGeometry(0.28, 0.3, 4).toNonIndexed().rotateY(Math.PI / 4).translate(x, h + 0.65, z), iron);
};
/** a brick tube along x of inner radius r (centre at height r above y0); open = only the lower half and one arch ring per
 *  2 m (half-built in a trench); inside = faces turned inward (a tunnel seen from inside) */
export const brickTube = (b: Batch, x0: number, x1: number, y0: number, z: number, r: number, mat: THREE.Material, open = false, inside = false) => {
  const L = x1 - x0, cx = (x0 + x1) / 2;
  const shell = (len: number, xc: number, th0: number, th: number) => {
    const g = new THREE.CylinderGeometry(r, r, len, 40, 1, true, th0, th).toNonIndexed();
    g.rotateZ(Math.PI / 2).translate(xc, y0 + r, z);
    if (inside) { const p = g.attributes.position.array as Float32Array; for (let i = 0; i < p.length; i += 9) for (let k = 0; k < 3; k++) { const t = p[i + 3 + k]; p[i + 3 + k] = p[i + 6 + k]; p[i + 6 + k] = t; } g.computeVertexNormals(); }
    b.add(g, mat);
    if (!inside) { const o = new THREE.CylinderGeometry(r + 0.35, r + 0.35, len, 40, 1, true, th0, th).toNonIndexed(); o.rotateZ(Math.PI / 2).translate(xc, y0 + r, z); b.add(o, mat); }
  };
  if (open) { shell(L, cx, Math.PI * 0.5, Math.PI); for (let x = x0 + 1; x < x1 - 4; x += 2.5) shell(0.7, x, 0, Math.PI * 2); }
  else shell(L, cx, 0, Math.PI * 2);
};
/** a cast-iron street pump facing +z: a fluted column, a cap, a handle, a spout over a stone trough */
export const pump = (b: Batch, x: number, z: number, fz = 1) => {
  const iron = col("#3a4a44");
  b.add(cyl(0.2, 0.24, 1.5, 10).translate(x, 0.75, z), iron);
  b.add(cyl(0.3, 0.22, 0.2, 10).translate(x, 1.6, z), iron);
  b.add(new THREE.SphereGeometry(0.16, 10, 6).toNonIndexed().translate(x, 1.78, z), iron);
  b.add(box(x, 1.0, z + 0.32 * fz, 0.1, 0.1, 0.5), iron);
  b.add(box(x - 0.42, 1.35, z, 0.7, 0.07, 0.07).rotateZ(0), iron);
  b.add(box(x, 0.2, z + 0.75 * fz, 0.9, 0.4, 0.6), col("#a89e8a"));
};
/** the chamber's tiered green benches along x (members face -z toward the floor), from z0 back */
export const benches = (b: Batch, x0: number, x1: number, z0: number, rows = 4) => {
  const L = x1 - x0, cx = (x0 + x1) / 2, green = col("#3e7a4e"), wood = col("#5a3a24");
  for (let r = 0; r < rows; r++) {
    const z = z0 + r * 0.9, y = r * 0.35;
    b.add(box(cx, y + 0.12, z + 0.45, L, 0.24 + y * 0 + 0.0, 0.9), wood);
    b.add(box(cx, y + 0.42, z + 0.2, L, 0.14, 0.5), green);
    b.add(box(cx, y + 0.78, z + 0.5, L, 0.6, 0.12), green);
    b.add(box(cx, y / 2, z + 0.45, L, y + 0.01, 0.9), wood);
  }
};
/** a tall pointed window with two curtain drops on a -z facing back wall (wall at z, room toward -z) */
export const tallWindow = (b: Batch, x: number, y: number, z: number, w: number, h: number) => {
  b.add(box(x, y + h * 0.4, z - 0.02, w, h * 0.8, 0.04), col("#cfe0ec"));
  const g = new THREE.BufferGeometry(), t = y + h * 0.8, zz = z - 0.04;
  g.setAttribute("position", new THREE.Float32BufferAttribute([x + w / 2, t, zz, x - w / 2, t, zz, x, t + h * 0.25, zz], 3)); g.computeVertexNormals(); b.add(g, col("#cfe0ec"));
  for (let k = -1; k <= 1; k++) b.add(box(x + (k * w) / 3, y + h * 0.5, z - 0.06, 0.06, h, 0.04), col("#6a5a44"));
  b.add(box(x, y + h * 0.4, z - 0.06, w, 0.06, 0.04), col("#6a5a44"));
};
/** one curtain drop (its own group so it can change colour): w wide, h tall, hanging from the top at y */
export const curtainGeo = (w: number, h: number) => {
  const g = new THREE.BoxGeometry(w, h, 0.12, 6, 1, 1).toNonIndexed(); const p = g.attributes.position.array as Float32Array;
  for (let i = 0; i < p.length; i += 3) p[i + 2] += 0.06 * Math.sin((p[i] / w) * Math.PI * 6);
  g.computeVertexNormals(); g.translate(0, -h / 2, 0); return g;
};
/** an eaves gutter along a house front (x0..x1 at height y, wall at z facing -z) and a downpipe at xd to a drain */
export const gutter = (b: Batch, x0: number, x1: number, y: number, z: number, xd: number) => {
  const m = col("#3a3e44");
  b.add(cyl(0.13, 0.13, x1 - x0, 10, ).rotateZ(Math.PI / 2).translate((x0 + x1) / 2, y, z - 0.2), m);
  b.add(cyl(0.07, 0.07, y - 0.3, 8).translate(xd, (y - 0.3) / 2 + 0.3, z - 0.12), m);
  b.add(box(xd, 0.28, z - 0.32, 0.16, 0.08, 0.4), m);
  b.add(box(xd, 0.02, z - 0.55, 0.5, 0.04, 0.4), col("#2a2a2e"));
};
/** a small paddle steamer along x (deck at y = 1.2 above its base) */
export const steamer = (b: Batch, x: number, y: number, z: number, s = 1) => {
  const M = new THREE.Matrix4().makeScale(s, s, s).setPosition(x, y, z);
  const add = (g: THREE.BufferGeometry, c: string) => b.add(g, col(c), M);
  add(box(0, 0.6, 0, 14, 1.2, 3.2), "#3a3a40"); add(box(0, 1.25, 0, 14.2, 0.1, 3.3), "#c8b48a");
  add(new THREE.CylinderGeometry(1.6, 1.6, 1.2, 3, 1).toNonIndexed().scale(1.2, 1, 1).translate(7, 0.6, 0), "#3a3a40");
  add(box(-1, 1.9, 0, 5, 1.2, 2.4), "#e8e2d4"); add(cyl(0.3, 0.34, 2.6, 10).translate(1, 2.9, 0), "#2a2a2e"); add(box(1, 4.1, 0, 0.7, 0.2, 0.7), "#b8352c");
  for (const zz of [-1.75, 1.75]) add(cyl(1.3, 1.3, 0.5, 14).rotateX(Math.PI / 2).translate(0.5, 1.1, zz), "#8a3a2e");
  for (let k = 0; k < 4; k++) add(box(-3 + k * 1.3, 1.9, -1.21, 0.6, 0.5, 0.02), "#3a4a5a");
  void hash;
};
