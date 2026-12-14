// The walking spring of "The Spring That Walked", as real 3D geometry: a toy spring is a column of steel rings. A flip
// from one resting spot A to the next B pours the rings over an arch: the stack on A shrinks, the stack on B grows, and the
// rings in between ride a curve from the top of A to the top of B (gravity tips the top coils over; the weight passes
// ring to ring). A path of resting spots + arrival times gives the spring walking down stairs, off a shelf, down a ramp.
// The rings are rebuilt each frame into one preallocated mesh (no per-frame allocation). Static springs (sitting on a
// shelf, in a box) go into the merged Batches with staticSpring().
import * as THREE from "three";
import { Batch, lam } from "./geo";
import { NOINK } from "./ink";
import type { V3 } from "./story";

export type Ring = { p: V3; ax: V3 };
export const COILS = 34, RAD = 0.1, WIRE = 0.0042, PITCH = 0.0058;
const SEG_T = 22, SEG_R = 5;
const TPL = (() => { const g = new THREE.TorusGeometry(1, WIRE / RAD, SEG_R, SEG_T).toNonIndexed(); g.rotateX(Math.PI / 2); return g; })();
const TP = TPL.attributes.position.array as Float32Array, TN = TPL.attributes.normal.array as Float32Array, TV = TPL.attributes.position.count;
export const STEEL = "#cdd3dc";
/** ribbed steel: rings alternate light / darker (vertex colours), no world ink (the packed rings would ink solid black) */
const TONES = [[0.86, 0.88, 0.92], [0.55, 0.59, 0.66]];
const springMat = () => lam("springVC", () => ({ color: "#ffffff", vertexColors: true }));
const toneInto = (c: Float32Array, o: number, k: number) => { const t = TONES[k % 2]; for (let i = 0; i < TV; i++) { const j = (o + i) * 3; c[j] = t[0]; c[j + 1] = t[1]; c[j + 2] = t[2]; } };

const up = new THREE.Vector3(0, 1, 0), qa = new THREE.Quaternion(), va = new THREE.Vector3(), m4 = new THREE.Matrix4(), nm = new THREE.Matrix3(), sv = new THREE.Vector3();
/** write one ring (centre p, axis ax, radius scale sc) into arrays at vertex offset o */
const ringInto = (pos: Float32Array, nor: Float32Array, o: number, r: Ring, sc: number) => {
  va.set(r.ax[0], r.ax[1], r.ax[2]).normalize(); qa.setFromUnitVectors(up, va);
  m4.compose(sv.set(r.p[0], r.p[1], r.p[2]), qa, va.set(RAD * sc, RAD * sc, RAD * sc)); nm.getNormalMatrix(m4);
  const e = m4.elements, n = nm.elements;
  for (let i = 0; i < TV; i++) {
    const x = TP[i * 3], y = TP[i * 3 + 1], z = TP[i * 3 + 2], j = (o + i) * 3;
    pos[j] = e[0] * x + e[4] * y + e[8] * z + e[12]; pos[j + 1] = e[1] * x + e[5] * y + e[9] * z + e[13]; pos[j + 2] = e[2] * x + e[6] * y + e[10] * z + e[14];
    const a = TN[i * 3], b = TN[i * 3 + 1], c = TN[i * 3 + 2]; let nx = n[0] * a + n[3] * b + n[6] * c, ny = n[1] * a + n[4] * b + n[7] * c, nz = n[2] * a + n[5] * b + n[8] * c;
    const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l; nor[j] = nx; nor[j + 1] = ny; nor[j + 2] = nz;
  }
};

/** one dynamic spring (up to max rings) */
export class SpringRig {
  mesh: THREE.Mesh; private pos: Float32Array; private nor: Float32Array; private max: number;
  constructor(parent: THREE.Object3D, max = 140) {
    this.max = max; this.pos = new Float32Array(max * TV * 3); this.nor = new Float32Array(max * TV * 3);
    const cc = new Float32Array(max * TV * 3); for (let k = 0; k < max; k++) toneInto(cc, k * TV, k);
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(this.pos, 3).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute("normal", new THREE.BufferAttribute(this.nor, 3).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute("uv", new THREE.BufferAttribute(new Float32Array(max * TV * 2), 2));
    g.setAttribute("color", new THREE.BufferAttribute(cc, 3));
    this.mesh = new THREE.Mesh(g, springMat()); this.mesh.layers.set(NOINK); this.mesh.frustumCulled = false; this.mesh.castShadow = true; this.mesh.receiveShadow = true; this.mesh.visible = false;
    parent.add(this.mesh);
  }
  set(rings: Ring[] | null, sc = 1) {
    if (!rings || !rings.length) { this.mesh.visible = false; return; }
    const n = Math.min(this.max, rings.length);
    for (let k = 0; k < n; k++) ringInto(this.pos, this.nor, k * TV, rings[k], sc);
    const g = this.mesh.geometry; g.setDrawRange(0, n * TV);
    (g.attributes.position as THREE.BufferAttribute).needsUpdate = true; (g.attributes.normal as THREE.BufferAttribute).needsUpdate = true;
    g.computeBoundingSphere(); this.mesh.visible = true;
  }
}

/** a resting stack of rings on the point b (sc = size) */
export const stackAt = (b: V3, n = COILS, sc = 1, lean = 0): Ring[] => {
  const out: Ring[] = [];
  for (let i = 0; i < n; i++) { const h = (i + 0.5) * PITCH * sc; out.push({ p: [b[0] + lean * h, b[1] + h + WIRE * sc, b[2]], ax: [lean, 1, 0] }); }
  return out;
};
/** the rings mid-flip from resting spot A to B, u 0..1 (sc = size; arch = extra arch height) */
export const flip = (A: V3, B: V3, u: number, sc = 1, n = COILS, arch = 0.14): Ring[] => {
  const U = Math.max(0, Math.min(1, u)), nArc = Math.round(n * 0.5 * Math.sin(Math.PI * U)), rem = n - nArc;
  const nA = Math.round(rem * (1 - U)), nB = rem - nA, p = PITCH * sc, out: Ring[] = [];
  for (let i = 0; i < nA; i++) out.push({ p: [A[0], A[1] + (i + 0.5) * p + WIRE * sc, A[2]], ax: [0, 1, 0] });
  for (let i = 0; i < nB; i++) out.push({ p: [B[0], B[1] + (i + 0.5) * p + WIRE * sc, B[2]], ax: [0, 1, 0] });
  if (nArc > 0) {
    const TA: V3 = [A[0], A[1] + nA * p, A[2]], TB: V3 = [B[0], B[1] + nB * p, B[2]];
    const top = Math.max(TA[1], TB[1]) + arch * sc * (0.4 + 0.6 * Math.sin(Math.PI * U));
    const C: V3 = [(TA[0] + TB[0]) / 2, 2 * top - (TA[1] + TB[1]) / 2, (TA[2] + TB[2]) / 2];
    const at = (s: number): V3 => { const a = (1 - s) ** 2, b = 2 * s * (1 - s), c = s * s; return [a * TA[0] + b * C[0] + c * TB[0], a * TA[1] + b * C[1] + c * TB[1], a * TA[2] + b * C[2] + c * TB[2]]; };
    for (let j = 0; j < nArc; j++) {
      const s = (j + 1) / (nArc + 1), P = at(s), Q = at(Math.min(1, s + 0.01)), R = at(Math.max(0, s - 0.01));
      out.push({ p: P, ax: [Q[0] - R[0], Q[1] - R[1], Q[2] - R[2]] });
    }
  }
  return out;
};
/** a spring walking a path of resting spots; times[i] = when it rests fully on path[i] (a flip fills the gap).
 *  Before times[0] it sits on path[0]; after the last it stands on the last spot (a small settling wobble). */
export const walkPath = (path: V3[], times: number[], t: number, sc = 1, arch = 0.14, fd = 1e9): Ring[] => {
  if (t <= times[0]) return stackAt(path[0], COILS, sc);
  for (let i = 0; i < path.length - 1; i++) if (t < times[i + 1]) {
    const s0 = Math.max(times[i], times[i + 1] - fd);
    if (t < s0) return stackAt(path[i], COILS, sc, 0.25 * Math.exp(-(t - times[i]) * 5) * Math.sin((t - times[i]) * 26));
    const u = (t - s0) / (times[i + 1] - s0), e = u * u * (3 - 2 * u) * 0.6 + u * 0.4;
    return flip(path[i], path[i + 1], e, sc, COILS, arch);
  }
  const w = t - times[times.length - 1];
  return stackAt(path[path.length - 1], COILS, sc, 0.25 * Math.exp(-w * 5) * Math.sin(w * 26));
};
/** a spring stretched along a polyline (n rings evenly spaced, axis along the line) */
export const stretched = (pts: V3[], n: number): Ring[] => {
  const L: number[] = [0];
  for (let i = 1; i < pts.length; i++) L.push(L[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1], pts[i][2] - pts[i - 1][2]));
  const tot = L[L.length - 1] || 1, out: Ring[] = [];
  for (let k = 0; k < n; k++) {
    const s = (k / (n - 1)) * tot; let i = 0; while (i < pts.length - 2 && L[i + 1] < s) i++;
    const u = (s - L[i]) / Math.max(1e-6, L[i + 1] - L[i]), a = pts[i], b = pts[i + 1];
    out.push({ p: [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u], ax: [b[0] - a[0], b[1] - a[1], b[2] - a[2]] });
  }
  return out;
};
/** static spring stacks (on a shelf, a counter, a table): collected, then built into one NOINK mesh per set */
export class SpringBatch {
  private pos: number[][] = []; private nor: number[][] = []; private cc: number[][] = [];
  add(x: number, y: number, z: number, sc = 1, lean = 0) {
    const rings = stackAt([x, y, z], COILS, sc, lean), pos = new Float32Array(rings.length * TV * 3), nor = new Float32Array(rings.length * TV * 3), c = new Float32Array(rings.length * TV * 3);
    rings.forEach((r, k) => { ringInto(pos, nor, k * TV, r, sc); toneInto(c, k * TV, k); });
    this.pos.push(Array.from(pos)); this.nor.push(Array.from(nor)); this.cc.push(Array.from(c));
  }
  build(parent: THREE.Object3D) {
    if (!this.pos.length) return;
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(this.pos.flat(), 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(this.nor.flat(), 3)); g.setAttribute("color", new THREE.Float32BufferAttribute(this.cc.flat(), 3));
    const m = new THREE.Mesh(g, springMat()); m.layers.set(NOINK); m.castShadow = true; m.receiveShadow = true; parent.add(m);
  }
}
export const SPRINGS = new SpringBatch();
/** a static spring stack (built with SPRINGS.build at the end of the set) */
export const staticSpring = (_b: Batch, x: number, y: number, z: number, sc = 1, lean = 0) => SPRINGS.add(x, y, z, sc, lean);
