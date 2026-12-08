// Props of "The Telescope That Needed Glasses" (our own low-poly models from public NASA dimensions, Poly Haven CC0
// textures and procedural tiles through assets.ts): the shuttle stack (orbiter, orange tank, two boosters) and its pad
// tower, the 2.4 m primary mirror with its central hole, its stand, the polishing turntable and the tall test tower, a
// control-room console row and wall screen, a comedy-film bar, an optician's counter and eye chart (shapes, no
// letters), a press podium, a museum case with the box of corrective mirrors, a capitol building, a crew walkway and
// silver crew van, the telescope in orbit (foil tube, open door, two solar wings, antennas) and the shuttle's open bay.
// Everything is generic: no logos, no lettering, no flags. Local frames: front faces -z, origin at the ground.
import * as THREE from "three";
import { Batch, box, cyl, col, unlit, V } from "./geo";
import { m4, rod } from "./props";
import { phMat, litMat, TexName } from "./assets";

export const T = (x: number, y: number, z: number, yaw = 0) => new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, yaw, 0)), V(1, 1, 1));
export const at = (M: THREE.Matrix4, x: number, y: number, z: number) => V(x, y, z).applyMatrix4(M);
/** a thin box between two points */
export const strut = (a: THREE.Vector3, b: THREE.Vector3, t: number) => {
  const d = b.clone().sub(a), L = d.length(), g = new THREE.BoxGeometry(t, L, t).toNonIndexed();
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
  g.applyMatrix4(new THREE.Matrix4().compose(a.clone().add(b).multiplyScalar(0.5), q, new THREE.Vector3(1, 1, 1)));
  return g;
};
/** an extruded flat shape in the local x-y plane, thickness t centred on z = 0 */
const slab = (pts: [number, number][], t: number) => {
  const s = new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y)));
  const g = new THREE.ExtrudeGeometry(s, { depth: t, bevelEnabled: false }).toNonIndexed(); g.translate(0, 0, -t / 2);
  return g;
};

// ---------------- the shuttle ----------------
/** the shuttle stack standing on its base (y = 0 at the booster skirts): the rust-orange tank, two white boosters on its
 *  sides (x), the white orbiter on its +z side with a black belly and nose, delta wings, the tail fin and three engines */
export const shuttleStack = (b: Batch, M: THREE.Matrix4) => {
  const W = col("#f2f2ee"), K = col("#26272c"), O = col("#c86a32"), G = col("#8a8e96");
  b.add(cyl(4.2, 4.2, 40, 24).translate(0, 4 + 20, 0), O, M);                                   // the external tank
  b.add(cyl(4.2, 2.6, 5, 24).translate(0, 46.5, 0), O, M); b.add(cyl(2.6, 0.2, 5, 24).translate(0, 51.5, 0), O, M);
  for (const s of [-1, 1]) {                                                                     // the solid rocket boosters
    const x = s * 6.3;
    b.add(cyl(1.85, 1.85, 38, 16).translate(x, 3 + 19, 0), W, M);
    b.add(cyl(1.85, 0.3, 4.5, 16).translate(x, 43.2, 0), W, M);
    b.add(cyl(1.6, 2.3, 3, 16).translate(x, 1.5, 0), G, M);
    for (const y of [10, 24, 36]) b.add(cyl(1.88, 1.88, 0.25, 16).translate(x, y, 0), col("#d8d8d2"), M);
  }
  const oz = 8.1;                                                                                // the orbiter, belly toward the tank
  b.add(box(0, 23, oz, 5.2, 30, 5.4), W, M);
  b.add(box(0, 23, oz - 2.72, 5.0, 30, 0.08), K, M);                                             // black belly tiles
  b.add(cyl(2.6, 0.6, 5, 16).translate(0, 40.5, oz), W, M); b.add(cyl(0.6, 0.1, 1.2, 12).translate(0, 43.6, oz), K, M);
  b.add(box(0, 36, oz + 2.72, 3.6, 2.2, 0.08), K, M);                                            // cockpit windows band
  const wing = slab([[2.6, 8], [12, 8], [12, 10], [2.6, 23]], 0.8);
  for (const s of [-1, 1]) { const g = wing.clone(); if (s < 0) g.scale(-1, 1, 1); b.add(g.translate(0, 0, oz - 1.6), W, M); }
  b.add(slab([[-11.9, 8.1], [-11.9, 9.6], [-2.8, 22.6], [2.8, 22.6], [11.9, 9.6], [11.9, 8.1]], 0.12).translate(0, 0, oz - 2.05), K, M); // wing undersides
  b.add(slab([[0, 7.5], [0, 14], [7, 6.5]], 0.6).rotateY(-Math.PI / 2).translate(0, 0, oz + 2.4), W, M); // tail fin (out along +z)
  for (const [x, y] of [[0, 6.6], [-1.3, 7.2], [1.3, 7.2]]) b.add(cyl(0.9, 0.5, 1.6, 12).translate(x, y - 1.4, oz + 0.4), G, M);
};
/** the fixed service tower beside the pad: a grey lattice, a hammerhead crane, the water tower, the concrete pad */
export const padTower = (b: Batch, M: THREE.Matrix4, lattice: (b: Batch, M: THREE.Matrix4, w: number, h: number, dy?: number, t?: number, c?: string) => void) => {
  b.add(box(0, 4, 0, 60, 8, 50, 6), phMat("concrete", 1, 1, "#b8b4ac"), M);
  lattice(b, new THREE.Matrix4().multiplyMatrices(M, T(-14, 8, 0)), 10, 76, 6, 0.6, "#9aa0a8");
  b.add(box(-14, 86, 4, 4, 2, 24), col("#9aa0a8"), M);                                          // crane boom
  for (const y of [30, 50, 66]) b.add(box(-8.5, 8 + y, 0, 7, 0.8, 2), col("#c8352c"), M);       // swing arms
  b.add(new THREE.SphereGeometry(5, 16, 10).toNonIndexed().translate(28, 50, -20), col("#e8e8e2"), M); // water tower
  for (const [x, z] of [[24, -24], [32, -24], [24, -16], [32, -16]]) b.add(cyl(0.4, 0.4, 46, 6).translate(x, 23, z), col("#d8d8d2"), M);
};

// ---------------- the mirror ----------------
/** the 2.4 m primary mirror with its central hole: a ring-shaped glass blank, front face at local z = -0.15 */
export const mirrorBlank = (R = 1.2, r = 0.3, t = 0.3) => {
  const s = new THREE.Shape(); s.absarc(0, 0, R, 0, Math.PI * 2, false);
  const h = new THREE.Path(); h.absarc(0, 0, r, 0, Math.PI * 2, true); s.holes.push(h);
  const g = new THREE.ExtrudeGeometry(s, { depth: t, bevelEnabled: false, curveSegments: 48 }).toNonIndexed(); g.translate(0, 0, -t / 2);
  return g;
};
/** the mirror's polished face (its own material): a ring just in front of the blank */
export const mirrorFace = (R = 1.2, r = 0.3, t = 0.3) => new THREE.RingGeometry(r, R - 0.02, 64, 1).toNonIndexed().rotateY(Math.PI).translate(0, 0, -t / 2 - 0.004);
/** the steel cradle that holds the mirror upright: a base, two side posts, a bottom saddle */
export const mirrorStand = (b: Batch, M: THREE.Matrix4) => {
  const st = col("#5a6a7a"), dk = col("#3a4048");
  b.add(box(0, 0.08, 0, 3.0, 0.16, 1.2), dk, M);
  for (const s of [-1, 1]) { b.add(box(s * 1.32, 1.0, 0, 0.14, 2.0, 0.5), st, M); b.add(box(s * 1.32, 2.02, 0, 0.3, 0.08, 0.5), st, M); }
  b.add(box(0, 0.24, 0, 2.2, 0.16, 0.5), st, M);
  for (const s of [-1, 1]) b.add(box(s * 0.9, 0.42, 0, 0.3, 0.3, 0.42), col("#c8a03a"), M);  // padded saddle blocks
};
/** the polishing turntable: a big round table on a plinth; the mirror lies face up on it at y = 1.05 + 0.15 */
export const turntable = (b: Batch, M: THREE.Matrix4) => {
  b.add(cyl(1.0, 1.1, 0.7, 24).translate(0, 0.35, 0), col("#4a5260"), M);
  b.add(cyl(1.55, 1.55, 0.25, 40).translate(0, 0.86, 0), col("#6a7480"), M);
  b.add(cyl(1.5, 1.5, 0.04, 40).translate(0, 1.0, 0), col("#2a2e36"), M);
};
/** the tall test tower over the turntable (the null corrector at the top looks down at the mirror): four posts, rings
 *  of braces, a platform with the corrector cylinder and two metering rods with end caps. Returns the near cap (world). */
export const testTower = (b: Batch, M: THREE.Matrix4, h = 9) => {
  const st = col("#7a8490"), dk = col("#3a4048"), hw = 1.5;
  for (const [x, z] of [[-hw, -hw], [hw, -hw], [hw, hw], [-hw, hw]]) b.add(box(x, h / 2, z, 0.16, h, 0.16), st, M);
  for (let y = 1.8; y < h; y += 1.8) for (const s of [-1, 1]) { b.add(box(0, y, s * hw, 2 * hw, 0.1, 0.1), st, M); b.add(box(s * hw, y, 0, 0.1, 0.1, 2 * hw), st, M); }
  for (const s of [-1, 1]) { b.add(strut(V(-hw, 0.2, s * hw), V(hw, 1.8, s * hw), 0.07).applyMatrix4(M), st); b.add(strut(V(s * hw, 0.2, -hw), V(s * hw, 1.8, hw), 0.07).applyMatrix4(M), st); }
  b.add(box(0, h, 0, 3.4, 0.14, 3.4), dk, M);
  b.add(cyl(0.34, 0.34, 1.3, 20).translate(0, h - 0.7, 0), col("#c8ccd2"), M);               // the null corrector, looking down
  b.add(cyl(0.36, 0.36, 0.08, 20).translate(0, h - 1.36, 0), dk, M);
  for (const s of [-1]) {                                                                    // the metering rod with its black-painted end cap
    b.add(cyl(0.025, 0.025, 2.6, 8).translate(s * 0.22, h - 1.4 - 1.3, -0.2), col("#d8dce2"), M);
    b.add(cyl(0.08, 0.08, 0.1, 14).translate(s * 0.22, h - 4.04, -0.2), unlit("#0b0b0d", 1), M);   // matte-black cap
  }
  return at(M, -0.22, h - 4.04, -0.2);
};

// ---------------- the control room ----------------
/** a row of consoles: a long desk with sloped panels, CRT monitors (screen material), small lamp buttons */
export const consoleRow = (b: Batch, M: THREE.Matrix4, n: number, screen: THREE.Material) => {
  const body = col("#8a8e94"), top = col("#5a6068"), beige = col("#cfc8b4");
  b.add(box(0, 0.38, 0, n * 1.4, 0.76, 0.9), body, M);
  b.add(box(0, 0.78, -0.1, n * 1.4, 0.05, 1.1), top, M);
  for (let k = 0; k < n; k++) {
    const x = (k - (n - 1) / 2) * 1.4;
    b.add(box(x, 1.06, 0.1, 0.56, 0.5, 0.5), beige, M); b.add(box(x, 1.06, -0.155, 0.46, 0.36, 0.01), screen, M);
    b.add(box(x, 0.82, -0.35, 0.5, 0.04, 0.2), col("#d8d2c0"), M);
    for (let j = 0; j < 4; j++) b.add(box(x - 0.45 + j * 0.05, 0.81, -0.42, 0.03, 0.02, 0.03), unlit(["#ff6a4a", "#ffd04a", "#5ad87a", "#5aa8ff"][(j + k) % 4], 1.4), M);
  }
};

// ---------------- the bar, the optician, the press room, the museum ----------------
/** a bar counter (dark wood, brass foot rail) along local x, a back shelf of bottles against the wall at +z */
export const barCounter = (b: Batch, M: THREE.Matrix4, L: number) => {
  const wd = phMat("wood", 1, 1, "#6a3a24"), top = col("#3a2216");
  b.add(box(0, 0.55, 0, L, 1.1, 0.6, 1), wd, M); b.add(box(0, 1.12, -0.05, L + 0.1, 0.06, 0.75), top, M);
  b.add(cyl(0.03, 0.03, L, 8).rotateZ(Math.PI / 2).translate(0, 0.22, -0.42), col("#c8a04a"), M);
  b.add(box(0, 1.5, 1.6, L, 0.05, 0.3), top, M); b.add(box(0, 1.95, 1.6, L, 0.05, 0.3), top, M);
  for (let k = 0; k < L * 6; k++) { const x = -L / 2 + 0.1 + k / 6, h = 0.24 + 0.08 * ((k * 7) % 3);
    b.add(cyl(0.04, 0.04, h, 8).translate(x, 1.53 + h / 2 + (k % 2 ? 0.45 : 0), 1.6), col(["#2a6a3a", "#8a4a1e", "#c8b070", "#3a2a6a", "#a8302a"][k % 5]), M); }
};
/** an eye chart without letters: rows of rings with a gap, shrinking down the card (local front -z) */
export const eyeChart = (b: Batch, M: THREE.Matrix4) => {
  b.add(box(0, 1.6, 0, 0.62, 0.9, 0.02), col("#f6f4ee"), M);
  for (let r = 0; r < 6; r++) { const n = r + 1, s = 0.11 * 0.78 ** r, y = 1.95 - r * 0.13;
    for (let k = 0; k < n; k++) b.add(new THREE.TorusGeometry(s / 2, s / 7, 6, 18, Math.PI * 1.75).toNonIndexed().rotateZ(((k * 3 + r) % 4) * Math.PI / 2).translate((k - (n - 1) / 2) * s * 1.6, y, -0.012), col("#1e1d22"), M); }
};
/** a press podium: a wooden lectern with a sloped top, a pair of microphones on goosenecks */
export const podium = (b: Batch, M: THREE.Matrix4) => {
  const wd = phMat("wood", 1, 1, "#7a4a2a");
  b.add(box(0, 0.55, 0, 0.8, 1.1, 0.55, 1), wd, M);
  b.add(box(0, 1.16, -0.02, 0.86, 0.06, 0.62).rotateX(-0.25).translate(0, 0, 0), col("#5a3420"), M);
  for (const s of [-1, 1]) { b.add(rod(V(s * 0.12, 1.2, -0.22), V(s * 0.06, 1.42, -0.36), 0.008, 5).applyMatrix4(M), col("#2a2a30")); b.add(new THREE.SphereGeometry(0.03, 8, 6).toNonIndexed().translate(s * 0.06, 1.43, -0.37).applyMatrix4(M), col("#1e1d22")); }
};
/** a plain folding chair facing +z: grey steel legs, a padded seat, a low back at -z */
export const foldChair = (b: Batch, M: THREE.Matrix4) => {
  const st = col("#4a4e58"), pad = col("#2e3e5a");
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.add(box(sx * 0.2, 0.22, sz * 0.18, 0.03, 0.44, 0.03), st, M);
  b.add(box(0, 0.46, 0, 0.46, 0.05, 0.42), pad, M);
  for (const sx of [-1, 1]) b.add(box(sx * 0.2, 0.66, -0.2, 0.03, 0.4, 0.03), st, M);
  b.add(box(0, 0.76, -0.21, 0.44, 0.18, 0.03), pad, M);
};
/** a TV camera on a tripod: three legs, a head, the camera body (camera model placed by the set) */
export const tripod = (b: Batch, M: THREE.Matrix4, h = 1.35) => {
  const k = col("#2a2a30");
  for (let i = 0; i < 3; i++) { const a = (i / 3) * Math.PI * 2; b.add(rod(V(0, h, 0), V(Math.cos(a) * 0.42, 0, Math.sin(a) * 0.42), 0.015, 5).applyMatrix4(M), k); }
  b.add(box(0, h + 0.04, 0, 0.16, 0.08, 0.16), k, M);
  b.add(box(0, h + 0.26, 0.05, 0.3, 0.36, 0.62), col("#3a3a42"), M);                             // a TV camera on the head, lens toward +z
  b.add(cyl(0.09, 0.11, 0.22, 12).rotateX(Math.PI / 2).translate(0, h + 0.26, 0.47), k, M);
  b.add(box(0, h + 0.5, -0.05, 0.08, 0.12, 0.3), k, M);
};
/** the box of corrective mirrors (about the size of a phone booth, lying down): gold foil body, navy end panels,
 *  a row of handholds, four little arms folded out carrying round mirrors. Local axis along x, base at y = 0. */
export const costar = (b: Batch, M: THREE.Matrix4, L = 2.2, deep = false) => {
  // gold foil body, navy ends; `deep` darkens the albedos for the bright museum hall so the box reads like the orbit one
  const wh = col(deep ? "#c88a00" : "#e2b24a"), bl = col(deep ? "#121c40" : "#24345a"), gd = col("#eef0f2");
  b.add(box(0, 0.45, 0, L, 0.9, 0.9, 0, true), wh, M);
  for (const s of [-1, 1]) b.add(box(s * (L / 2 + 0.01), 0.45, 0, 0.06, 0.92, 0.92, 0, true), bl, M);
  for (let k = 1; k < 4; k++) b.add(box(-L / 2 + k * (L / 4), 0.45, 0, 0.025, 0.92, 0.92, 0, true), col(deep ? "#8a621a" : "#b88a2e"), M);   // foil seams
  for (let k = 0; k < 5; k++) b.add(box(-L / 2 + 0.3 + k * ((L - 0.6) / 4), 0.93, -0.3, 0.2, 0.04, 0.04), gd, M);
  for (let k = 0; k < 4; k++) { const x = -L / 2 + 0.45 + k * 0.42;
    b.add(box(x, 0.98, 0.22, 0.04, 0.16, 0.04), col("#9aa0a8"), M);
    b.add(cyl(0.07, 0.07, 0.02, 16).rotateX(Math.PI / 2 - 0.5).translate(x, 1.08, 0.24), unlit("#cfe6ff", 1.25), M); }
};
/** a glass display case on a plinth (the glass is its own transparent material) */
export const displayCase = (b: Batch, glass: Batch, M: THREE.Matrix4, w: number, d: number, h: number, gm: THREE.Material) => {
  b.add(box(0, 0.35, 0, w, 0.7, d, 1), phMat("plaster", 1, 1, "#e8e4dc"), M);
  b.add(box(0, 0.71, 0, w + 0.04, 0.03, d + 0.04), col("#3a3a40"), M);
  glass.add(box(0, 0.72 + h / 2, 0, w, h, d), gm, M);
  for (const [x, z] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) b.add(box((x * w) / 2, 0.72 + h / 2, (z * d) / 2, 0.03, h, 0.03), col("#3a3a40"), M);
  b.add(box(0, 0.72 + h, 0, w + 0.02, 0.03, d + 0.02), col("#3a3a40"), M);
};

// ---------------- the capitol, the crew walkway ----------------
/** a capitol building (simplified): central block with a columned portico, wings, the drum, the dome and its lantern */
export const capitol = (b: Batch, x: number, y: number, z: number, yaw: number) => {
  const M = m4(x, y, z, yaw), S = phMat("stucco", 1, 1, "#f6f3ec"), C = col("#f2efe8");
  b.add(box(0, 12, 0, 80, 24, 44, 4), S, M);
  for (const s of [-1, 1]) b.add(box(s * 95, 10, -4, 110, 20, 40, 4), S, M);
  for (let k = 0; k < 10; k++) b.add(cyl(1.0, 1.0, 16, 12).translate(-20 + k * 4.45, 12 + 4, 30), C, M);
  b.add(box(0, 4, 30, 48, 8, 10, 3), S, M);
  b.add(box(0, 25, 30, 46, 2.5, 4), C, M);
  { const g = new THREE.BufferGeometry(), pts = [-24, 26.2, 32, 24, 26.2, 32, 0, 34, 32]; g.setAttribute("position", new THREE.Float32BufferAttribute(pts, 3)); g.computeVertexNormals(); b.add(g, C, M); } // pediment
  for (let k = 0; k < 6; k++) for (let w = 0; w < 4; w++) for (const s of [-1, 1]) b.add(box(s * (50 + k * 14), 8 + w * 4, 16.1, 3, 2.2, 0.2), col("#7d8ea4"), M);
  b.add(cyl(18, 18, 6, 36).translate(0, 27, 0), S, M);
  b.add(cyl(15, 15, 12, 36).translate(0, 36, 0), S, M);
  for (let k = 0; k < 28; k++) { const a = (k / 28) * Math.PI * 2; b.add(cyl(0.6, 0.6, 12, 8).translate(Math.cos(a) * 16, 36, Math.sin(a) * 16), C, M); }
  b.add(cyl(13.5, 13.5, 6, 36).translate(0, 45, 0), S, M);
  b.add(new THREE.SphereGeometry(13.5, 36, 14, 0, Math.PI * 2, 0, Math.PI / 2).toNonIndexed().scale(1, 1.25, 1).translate(0, 48, 0), S, M);
  b.add(cyl(2.6, 2.6, 6, 16).translate(0, 68, 0), C, M);
  b.add(new THREE.SphereGeometry(2.8, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2).toNonIndexed().translate(0, 71, 0), C, M);
  b.add(cyl(0.6, 0.4, 4, 8).translate(0, 75, 0), col("#8a8e96"), M);
};
/** a flight of wide marble steps rising toward +z from (0, 0, 0): n steps */
export const steps = (b: Batch, M: THREE.Matrix4, w: number, n: number, rise = 0.16, run = 0.42) => {
  const m = phMat("marble", 1, 1, "#f2efe8");
  for (let k = 0; k < n; k++) b.add(box(0, (k + 1) * rise / 2, k * run + (n - k) * run / 2, w, (k + 1) * rise, run, 2), m, M);
};
/** the crew building front: a long white wall with ribbon windows and a door canopy (front = local -z) */
export const opsBuilding = (b: Batch, M: THREE.Matrix4) => {
  const S = phMat("stucco", 1, 1, "#ece8de");
  b.add(box(0, 5, 0, 90, 10, 14, 3), S, M);
  for (const yy of [2.6, 6.8]) b.add(box(0, yy, -7.02, 88, 1.4, 0.06), col("#4a5a72"), M);
  b.add(box(0, 1.3, -7.06, 3.6, 2.6, 0.06), col("#3a4a62"), M);
  b.add(box(0, 3.3, -9, 8, 0.3, 4.2), col("#d9dce0"), M);
  for (const s of [-1, 1]) b.add(cyl(0.1, 0.1, 3.2, 8).translate(s * 3.6, 1.6, -10.8), col("#8d949c"), M);
};
/** the silver crew van (a rounded aluminium motorhome): body along local x, windows, wheels */
export const crewVan = (b: Batch, M: THREE.Matrix4) => {
  const al = col("#c8ccd2"), dk = col("#2e3440");
  b.add(box(0, 1.6, 0, 8.4, 2.4, 2.4), al, M);
  b.add(cyl(1.2, 1.2, 2.4, 20, ).rotateX(Math.PI / 2).scale(0.6, 1, 1).translate(4.2, 1.6, 0), al, M);
  b.add(cyl(1.2, 1.2, 2.4, 20).rotateX(Math.PI / 2).scale(0.5, 1, 1).translate(-4.2, 1.6, 0), al, M);
  for (const s of [-1, 1]) { for (let k = 0; k < 5; k++) b.add(box(-3 + k * 1.4, 2.0, s * 1.21, 1.0, 0.6, 0.04), dk, M); b.add(box(0, 1.15, s * 1.21, 8.3, 0.08, 0.03), col("#9aa0a8"), M); }
  b.add(box(4.82, 2.0, 0, 0.04, 0.7, 1.9), dk, M);
  for (const s of [-1, 1]) for (const r of [-1, 1]) b.add(cyl(0.45, 0.45, 0.3, 14).rotateX(Math.PI / 2).translate(s * 2.8, 0.45, r * 1.12), col("#1e1d22"), M);
};

// ---------------- the telescope in orbit ----------------
/** the telescope with its axis along local x (the aperture at +x, centre at the origin): the foil-wrapped light shield
 *  and tube, the aft shroud with gold handrails and an open instrument-bay door (at -x), the open aperture door, two
 *  solar wings on masts (out along local ±z) and two high-gain antennas. Returns the bay opening (local). */
export const telescope = (b: Batch, foil: THREE.Material, solar: THREE.Material, open = true) => {
  const sv = col("#d8dce2"), gd = col("#c8a03a"), dk = col("#2a2e36"), wh = col("#eef0f2");
  b.add(cyl(2.1, 2.1, 9.6, 32).rotateZ(Math.PI / 2).translate(1.8, 0, 0), foil);           // the light shield and forward tube
  b.add(cyl(2.25, 2.25, 4.2, 32).rotateZ(Math.PI / 2).translate(-5.1, 0, 0), sv);          // the aft shroud
  b.add(cyl(2.12, 2.12, 0.1, 32).rotateZ(Math.PI / 2).translate(6.62, 0, 0), dk);          // the dark opening (seen past the door)
  b.add(cyl(2.25, 2.25, 0.16, 32).rotateZ(Math.PI / 2).translate(-7.25, 0, 0), wh);        // aft bulkhead
  for (let k = 0; k < 6; k++) { const a = (k / 6) * Math.PI * 2 + 0.3;                     // gold handrails along the aft shroud
    b.add(box(-5.1, Math.sin(a) * 2.36, Math.cos(a) * 2.36, 3.6, 0.07, 0.07), gd); }
  for (const x of [-6.8, -3.4]) b.add(cyl(2.3, 2.3, 0.08, 32).rotateZ(Math.PI / 2).translate(x, 0, 0), gd);
  // the aperture door, hinged at the top of the opening, swung up and back
  const door = cyl(2.2, 2.2, 0.12, 32).rotateZ(Math.PI / 2);
  door.translate(0, -2.2, 0).rotateZ(open ? -1.85 : 0).translate(6.7, 2.2, 0); b.add(door, foil);
  // the instrument bay door (aft shroud, facing -z), open on its hinge
  b.add(box(-5.4, 0, -2.27, 1.9, 1.9, 0.04), dk);
  for (const s of [-1, 1]) { b.add(box(-5.4 + s * 0.99, 0, -2.3, 0.08, 2.06, 0.18), sv); b.add(box(-5.4, s * 0.99, -2.3, 1.9, 0.08, 0.18), sv); }   // the opening's frame lip (depth cue)
  b.add(box(-5.4, 0, -2.27, 1.8, 1.8, 0.06).translate(5.4, 0, 2.27).rotateY(-1.6).translate(-5.4 - 0.95, 0, -2.27 - 0.95 + 0.95), sv);
  // solar wings: masts along ±z from the forward end of the aft shroud, two blankets each side
  for (const s of [-1, 1]) {
    b.add(cyl(0.09, 0.09, 12.4, 8).rotateX(Math.PI / 2).translate(-3.0, 0, s * (2.3 + 6.2)), sv);
    for (const dx of [-1.32, 1.32]) { b.add(box(-3.0 + dx, 0, s * (2.8 + 5.9), 2.4, 0.03, 11.8), solar); b.add(box(-3.0 + dx, 0, s * (2.8 + 5.9), 2.48, 0.02, 11.9), gd); }
  }
  // high-gain antennas on booms (up and down)
  for (const s of [-1, 1]) {
    b.add(cyl(0.05, 0.05, 2.6, 6).translate(0.5, s * (2.1 + 1.3), 0), sv);
    b.add(new THREE.SphereGeometry(0.75, 16, 6, 0, Math.PI * 2, 0, 0.9).toNonIndexed().rotateX(s > 0 ? Math.PI : 0).translate(0.5, s * 3.9, 0), wh);
  }
  return V(-5.4, 0, -2.3);
};
/** the shuttle's payload bay seen from above the aft end: the bay floor and walls along local x, the sills, the doors
 *  folded open outward on both sides (their radiators inside), the cradle that holds the telescope, the crew-cabin
 *  bulkhead with its windows at +x */
export const payloadBay = (b: Batch, M: THREE.Matrix4, L = 18) => {
  const wh = col("#eef0f2"), gr = col("#b8bcc4"), dk = col("#2a2e36");
  b.add(box(0, -0.2, 0, L, 0.4, 4.6), gr, M);
  for (const s of [-1, 1]) { b.add(box(0, 1.6, s * 2.4, L, 3.6, 0.2), wh, M); b.add(box(0, 3.45, s * 2.55, L, 0.14, 0.5), gr, M); }
  for (const s of [-1, 1]) { const g = new THREE.CylinderGeometry(2.6, 2.6, L, 24, 1, true, 0, Math.PI / 2).toNonIndexed().rotateZ(Math.PI / 2).rotateX(s > 0 ? -0.15 : Math.PI + 0.15);
    g.translate(0, 3.5, s * 2.6); b.add(g, wh, M); }
  b.add(box(L / 2 + 0.1, 2.0, 0, 0.3, 4.6, 5.0), wh, M);
  for (const z of [-0.8, 0.8]) b.add(box(L / 2 - 0.06, 3.0, z, 0.04, 0.6, 1.1), dk, M);   // aft flight-deck windows
  b.add(new THREE.TorusGeometry(2.3, 0.18, 8, 24, Math.PI).toNonIndexed().rotateY(Math.PI / 2).rotateZ(Math.PI).translate(-2.0, 3.9, 0), gr, M); // the cradle ring
  for (const s of [-1, 1]) b.add(box(-2.0, 1.9, s * 1.9, 0.5, 3.6, 0.4), gr, M);
};
/** the robot arm from the bay sill to a foot restraint (local points); returns nothing */
export const robotArm = (b: Batch, a: THREE.Vector3, el: THREE.Vector3, w: THREE.Vector3) => {
  const wh = col("#eef0f2"), gd = col("#c8a03a"), dk = col("#3a3e46");
  b.add(rod(a, el, 0.19, 10), wh); b.add(rod(el, w, 0.17, 10), wh);
  b.add(new THREE.SphereGeometry(0.28, 10, 8).toNonIndexed().translate(el.x, el.y, el.z), dk);
  b.add(new THREE.SphereGeometry(0.24, 10, 8).toNonIndexed().translate(a.x, a.y, a.z), dk);
  b.add(box(w.x, w.y - 0.12, w.z, 0.7, 0.08, 0.45), gd);                                   // the foot restraint
};
export const texMat = (n: TexName, k = 1) => litMat(n, k);
