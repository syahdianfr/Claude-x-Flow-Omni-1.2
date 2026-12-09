// Geometry + material helpers for the Midway short (from the bridge build.ts, without the town):
// merged static batches (one mesh per material), boxes, quads, extruded profiles and two-tone Lambert materials.
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { twoTone } from "./shade";

export const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

const mats = new Map<string, THREE.Material>();
/** shared two-tone Lambert material by key */
export const lam = (key: string, make: () => THREE.MeshLambertMaterialParameters, liftK = 1) => {
  let m = mats.get(key) as THREE.MeshLambertMaterial | undefined;
  if (!m) { m = twoTone(new THREE.MeshLambertMaterial(make()), liftK); mats.set(key, m); }
  return m;
};
/** flat colour shortcut */
export const col = (hex: string, liftK = 1) => lam("c" + hex + liftK, () => ({ color: hex }), liftK);
/** soft metal (painted steel): Phong with one broad highlight, two-tone */
export const metal = (hex: string, spec = "#6a6a6a", shin = 40) => {
  const key = `m${hex}${spec}${shin}`;
  let m = mats.get(key);
  if (!m) { m = twoTone(new THREE.MeshPhongMaterial({ color: hex, specular: spec, shininess: shin }), 0.4); mats.set(key, m); }
  return m;
};
/** unlit (self-coloured) material: signs, glows, lamps */
export const unlit = (hex: string, k = 1) => {
  const key = `u${hex}${k}`;
  let m = mats.get(key);
  if (!m) { m = new THREE.MeshBasicMaterial({ color: new THREE.Color(hex).multiplyScalar(k) }); mats.set(key, m); }
  return m;
};

const f32 = (a: THREE.BufferAttribute | THREE.InterleavedBufferAttribute) => {
  const out = new Float32Array(a.count * a.itemSize);
  for (let i = 0; i < a.count; i++) for (let k = 0; k < a.itemSize; k++) out[i * a.itemSize + k] = a.getComponent(i, k);
  return new THREE.Float32BufferAttribute(out, a.itemSize);
};
/** quad a,b,c,d counter-clockwise seen from its front; uv (u0,v0) at a, (u1,v1) at c */
export const quad = (a: THREE.Vector3, b: THREE.Vector3, c: THREE.Vector3, d: THREE.Vector3, u1 = 1, v1 = 1, u0 = 0, v0 = 0) => {
  const g = new THREE.BufferGeometry();
  const n = new THREE.Vector3().subVectors(b, a).cross(new THREE.Vector3().subVectors(d, a)).normalize();
  g.setAttribute("position", new THREE.Float32BufferAttribute([a, b, c, a, c, d].flatMap((v) => [v.x, v.y, v.z]), 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute([0, 1, 2, 3, 4, 5].flatMap(() => [n.x, n.y, n.z]), 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute([u0, v0, u1, v0, u1, v1, u0, v0, u1, v1, u0, v1], 2));
  return g;
};
/** axis box from min to max, texture tiled every `tile` metres (0 = one image per face) */
export const boxGeo = (min: THREE.Vector3, max: THREE.Vector3, tile = 0, bottom = false) => {
  const [x0, y0, z0] = [min.x, min.y, min.z], [x1, y1, z1] = [max.x, max.y, max.z];
  const t = (a: number) => (tile ? a / tile : 1);
  const w = x1 - x0, h = y1 - y0, d = z1 - z0;
  const faces = [
    quad(V(x0, y0, z1), V(x1, y0, z1), V(x1, y1, z1), V(x0, y1, z1), t(w), t(h)),
    quad(V(x1, y0, z0), V(x0, y0, z0), V(x0, y1, z0), V(x1, y1, z0), t(w), t(h)),
    quad(V(x0, y0, z0), V(x0, y0, z1), V(x0, y1, z1), V(x0, y1, z0), t(d), t(h)),
    quad(V(x1, y0, z1), V(x1, y0, z0), V(x1, y1, z0), V(x1, y1, z1), t(d), t(h)),
    quad(V(x0, y1, z1), V(x1, y1, z1), V(x1, y1, z0), V(x0, y1, z0), t(w), t(d)),
  ];
  if (bottom) faces.push(quad(V(x0, y0, z0), V(x1, y0, z0), V(x1, y0, z1), V(x0, y0, z1), t(w), t(d)));
  return mergeGeometries(faces, false);
};
/** box by centre + size */
export const box = (cx: number, cy: number, cz: number, sx: number, sy: number, sz: number, tile = 0, bottom = false) =>
  boxGeo(V(cx - sx / 2, cy - sy / 2, cz - sz / 2), V(cx + sx / 2, cy + sy / 2, cz + sz / 2), tile, bottom);
/** closed 2D profile (x, y) extruded along z from z0 to z1 (side walls + caps), flat-shaded for clean ink creases */
export const extrude = (pts: [number, number][], z0: number, z1: number) => {
  const shape = new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y)));
  const g = new THREE.ExtrudeGeometry(shape, { depth: z1 - z0, bevelEnabled: false, curveSegments: 6 });
  g.translate(0, 0, z0);
  return g.index ? g.toNonIndexed() : g;
};
/** horizontal profile (x, z plan) extruded upward from y0 to y1 */
export const plan = (pts: [number, number][], y0: number, y1: number) => {
  const g = extrude(pts.map(([x, z]) => [x, -z] as [number, number]), y0, y1);
  g.rotateX(-Math.PI / 2);
  return g;
};
export const cyl = (r0: number, r1: number, h: number, seg = 12) => new THREE.CylinderGeometry(r1, r0, h, seg).toNonIndexed();
export const at = (g: THREE.BufferGeometry, x: number, y: number, z: number, rx = 0, ry = 0, rz = 0, s = 1) =>
  g.applyMatrix4(new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), V(s, s, s)));

/** collects pieces by material and merges them into one mesh per material */
export class Batch {
  private g = new Map<THREE.Material, THREE.BufferGeometry[]>();
  add(geo: THREE.BufferGeometry, mat: THREE.Material, m?: THREE.Matrix4) {
    const src = geo.index ? geo.toNonIndexed() : geo;
    const x = new THREE.BufferGeometry();
    x.setAttribute("position", f32(src.attributes.position));
    if (src.attributes.normal) x.setAttribute("normal", f32(src.attributes.normal)); else x.computeVertexNormals();
    x.setAttribute("uv", src.attributes.uv ? f32(src.attributes.uv) : new THREE.Float32BufferAttribute(new Float32Array(src.attributes.position.count * 2), 2));
    if (m) x.applyMatrix4(m);
    const l = this.g.get(mat);
    if (l) l.push(x); else this.g.set(mat, [x]);
  }
  /** merged meshes into a new group (or the given parent) */
  build(parent: THREE.Object3D = new THREE.Group(), cast = true) {
    for (const [mat, list] of this.g) {
      const mesh = new THREE.Mesh(mergeGeometries(list, false), mat);
      mesh.castShadow = cast; mesh.receiveShadow = true;
      parent.add(mesh);
    }
    this.g.clear();
    return parent;
  }
}
