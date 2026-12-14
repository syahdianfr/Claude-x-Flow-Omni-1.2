// The walking spring of "The Spring That Walked", as real 3D geometry: a toy spring is a column of steel rings. A flip
// from one resting spot A to the next B pours the rings over an arch: the stack on A shrinks, the stack on B grows, and the
// rings in between ride a curve from the top of A to the top of B (gravity tips the top coils over; the weight passes
// ring to ring). A path of resting spots + arrival times gives the spring walking down stairs, off a shelf, down a ramp.
// The coil frames are threaded by one continuous wire helix, rebuilt each frame into a preallocated mesh. Static springs (sitting on a
// shelf, in a box) go into the merged Batches with staticSpring().
import * as THREE from "three";
import { Batch, lam } from "./geo";
import { NOINK } from "./ink";
import type { V3 } from "./story";

export type Ring = { p: V3; ax: V3 };
export const COILS = 34, RAD = 0.1, WIRE = 0.0024, PITCH = 0.0058;
/** helix samples per coil, tube sides */
const SEG_C = 14, SIDES = 5;
export const STEEL = "#b4bcc8";
/** brushed steel, no world ink (the packed coils would ink solid black); a continuous helix of thin wire, so the gaps
 *  between coils show the dark inside of the spring */
const springMat = () => lam("springSteel", () => ({ color: STEEL }));
const VPP = SIDES * 6; // vertices per helix segment (non-indexed quads)

const A = new THREE.Vector3(), U = new THREE.Vector3(), Vv = new THREE.Vector3(), Cc = new THREE.Vector3(), Pt = new THREE.Vector3();
/** one continuous wire helix threaded through the coil frames (ring centres + axes): coil k's frame is parallel-
 *  transported from coil k-1, the wire winds once per coil. Writes non-indexed triangles; returns the vertex count. */
const helixInto = (pos: Float32Array, nor: Float32Array, o: number, rings: Ring[], sc: number, maxV: number) => {
  const n = rings.length; if (n < 2) return 0;
  const R = RAD * sc, w = WIRE * sc, pts: number[] = [], cen: number[] = [];
  let u = new THREE.Vector3(1, 0, 0);
  const axis = (k: number) => A.set(rings[k].ax[0], rings[k].ax[1], rings[k].ax[2]).normalize();
  { const a = axis(0); u.sub(a.clone().multiplyScalar(u.dot(a))); if (u.lengthSq() < 1e-6) u.set(0, 0, 1); u.normalize(); }
  for (let k = 0; k < n - 1; k++) for (let j = 0; j < SEG_C; j++) {
    const s = j / SEG_C, p0 = rings[k].p, p1 = rings[k + 1].p;
    Cc.set(p0[0] + (p1[0] - p0[0]) * s, p0[1] + (p1[1] - p0[1]) * s, p0[2] + (p1[2] - p0[2]) * s);
    A.set(rings[k].ax[0] * (1 - s) + rings[k + 1].ax[0] * s, rings[k].ax[1] * (1 - s) + rings[k + 1].ax[1] * s, rings[k].ax[2] * (1 - s) + rings[k + 1].ax[2] * s).normalize();
    u.sub(Pt.copy(A).multiplyScalar(u.dot(A))).normalize(); Vv.crossVectors(A, u);
    const th = Math.PI * 2 * s;
    pts.push(Cc.x + R * (Math.cos(th) * u.x + Math.sin(th) * Vv.x), Cc.y + R * (Math.cos(th) * u.y + Math.sin(th) * Vv.y), Cc.z + R * (Math.cos(th) * u.z + Math.sin(th) * Vv.z));
    cen.push(Cc.x, Cc.y, Cc.z);
  }
  const m = pts.length / 3; let v = o;
  const T = new THREE.Vector3(), N = new THREE.Vector3(), B = new THREE.Vector3(), ring: THREE.Vector3[][] = [];
  for (let i = 0; i < m; i++) {
    const i0 = Math.max(0, i - 1), i1 = Math.min(m - 1, i + 1);
    T.set(pts[i1 * 3] - pts[i0 * 3], pts[i1 * 3 + 1] - pts[i0 * 3 + 1], pts[i1 * 3 + 2] - pts[i0 * 3 + 2]).normalize();
    N.set(pts[i * 3] - cen[i * 3], pts[i * 3 + 1] - cen[i * 3 + 1], pts[i * 3 + 2] - cen[i * 3 + 2]); N.sub(Pt.copy(T).multiplyScalar(N.dot(T))).normalize(); B.crossVectors(T, N);
    const cs: THREE.Vector3[] = [];
    for (let q = 0; q < SIDES; q++) { const ph = (q / SIDES) * Math.PI * 2; cs.push(new THREE.Vector3().copy(N).multiplyScalar(Math.cos(ph)).addScaledVector(B, Math.sin(ph))); }
    ring.push(cs);
  }
  const put = (i: number, q: number) => { const d = ring[i][q % SIDES], j = v * 3;
    pos[j] = pts[i * 3] + d.x * w; pos[j + 1] = pts[i * 3 + 1] + d.y * w; pos[j + 2] = pts[i * 3 + 2] + d.z * w; nor[j] = d.x; nor[j + 1] = d.y; nor[j + 2] = d.z; v++; };
  for (let i = 0; i < m - 1 && v + VPP <= maxV; i++) for (let q = 0; q < SIDES; q++) { put(i, q); put(i + 1, q); put(i + 1, q + 1); put(i, q); put(i + 1, q + 1); put(i, q + 1); }
  return v - o;
};

/** one dynamic spring (up to max coils) */
export class SpringRig {
  mesh: THREE.Mesh; private pos: Float32Array; private nor: Float32Array; private maxV: number;
  constructor(parent: THREE.Object3D, max = 140) {
    this.maxV = max * SEG_C * VPP; this.pos = new Float32Array(this.maxV * 3); this.nor = new Float32Array(this.maxV * 3);
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(this.pos, 3).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute("normal", new THREE.BufferAttribute(this.nor, 3).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute("uv", new THREE.BufferAttribute(new Float32Array(this.maxV * 2), 2));
    this.mesh = new THREE.Mesh(g, springMat()); this.mesh.layers.set(NOINK); this.mesh.frustumCulled = false; this.mesh.castShadow = true; this.mesh.receiveShadow = true; this.mesh.visible = false;
    parent.add(this.mesh);
  }
  set(rings: Ring[] | null, sc = 1) {
    if (!rings || rings.length < 2) { this.mesh.visible = false; return; }
    const nv = helixInto(this.pos, this.nor, 0, order(rings), sc, this.maxV);
    const g = this.mesh.geometry; g.setDrawRange(0, nv);
    (g.attributes.position as THREE.BufferAttribute).needsUpdate = true; (g.attributes.normal as THREE.BufferAttribute).needsUpdate = true;
    g.computeBoundingSphere(); this.mesh.visible = true;
  }
}
/** the coil frames in wire order: flip() lists stack A bottom-up, stack B bottom-up, then the arch from A to B; the wire
 *  runs A bottom -> A top -> arch -> B top -> B bottom. Rings tagged by the order they were made (see flip). */
const order = (rings: Ring[]) => (rings as Ring[] & { wire?: number[] }).wire ? (rings as Ring[] & { wire: number[] }).wire.map((i) => rings[i]) : rings;

/** a resting stack of rings on the point b (sc = size) */
export const stackAt = (b: V3, n = COILS, sc = 1, lean = 0): Ring[] => {
  const out: Ring[] = [];
  for (let i = 0; i < n; i++) { const h = (i + 0.5) * PITCH * sc; out.push({ p: [b[0] + lean * h, b[1] + h + WIRE * sc, b[2]], ax: [lean, 1, 0] }); }
  return out;
};
/** the rings mid-flip from resting spot A to B, u 0..1 (sc = size; arch = extra arch height) */
export const flip = (A: V3, B: V3, u: number, sc = 1, n = COILS, arch = 0.14): Ring[] => {
  const U = Math.max(0, Math.min(1, u)), nArc = Math.round(n * 0.5 * Math.sin(Math.PI * U)), rem = n - nArc;
  const nA = nArc === 0 ? (U < 0.5 ? n : 0) : Math.round(rem * (1 - U)), nB = rem - nA, p = PITCH * sc, out: Ring[] = [];
  for (let i = 0; i < nA; i++) out.push({ p: [A[0], A[1] + (i + 0.5) * p + WIRE * sc, A[2]], ax: [0, 1, 0] });
  for (let i = 0; i < nB; i++) out.push({ p: [B[0], B[1] + (i + 0.5) * p + WIRE * sc, B[2]], ax: [0, -1, 0] });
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
  // wire order: A bottom-up, the arch, B top-down
  const wire: number[] = [];
  for (let i = 0; i < nA; i++) wire.push(i);
  for (let j = 0; j < nArc; j++) wire.push(nA + nB + j);
  for (let i = nB - 1; i >= 0; i--) wire.push(nA + i);
  (out as Ring[] & { wire?: number[] }).wire = wire;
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
  private parts: { pos: Float32Array; nor: Float32Array; n: number }[] = [];
  add(x: number, y: number, z: number, sc = 1, lean = 0) {
    const rings = stackAt([x, y, z], COILS, sc, lean), maxV = COILS * SEG_C * VPP, pos = new Float32Array(maxV * 3), nor = new Float32Array(maxV * 3);
    this.parts.push({ pos, nor, n: helixInto(pos, nor, 0, rings, sc, maxV) });
  }
  build(parent: THREE.Object3D) {
    if (!this.parts.length) return;
    const tot = this.parts.reduce((a, p) => a + p.n, 0), pos = new Float32Array(tot * 3), nor = new Float32Array(tot * 3); let o = 0;
    for (const p of this.parts) { pos.set(p.pos.subarray(0, p.n * 3), o * 3); nor.set(p.nor.subarray(0, p.n * 3), o * 3); o += p.n; }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(pos, 3)); g.setAttribute("normal", new THREE.BufferAttribute(nor, 3));
    const m = new THREE.Mesh(g, springMat()); m.layers.set(NOINK); m.castShadow = true; m.receiveShadow = true; parent.add(m);
    this.parts = [];
  }
}
export const SPRINGS = new SpringBatch();
/** a static spring stack (built with SPRINGS.build at the end of the set) */
export const staticSpring = (_b: Batch, x: number, y: number, z: number, sc = 1, lean = 0) => SPRINGS.add(x, y, z, sc, lean);
