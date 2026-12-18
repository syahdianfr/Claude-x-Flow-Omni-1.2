// Small geometry helpers shared by the model modules.
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";

export const V = (x, y, z) => new THREE.Vector3(x, y, z);
export const clamp01 = (v) => Math.min(1, Math.max(0, v));

// A surface through rings of points (every ring has the same count).
// groupOf(i, j) may return a material index for the quad between ring j and j+1, point i and i+1.
export function loft(rings, { closed = false, groupOf = null, groups = 1 } = {}) {
  const n = rings[0].length;
  const m = rings.length;
  const cols = closed ? n + 1 : n;
  const pos = new Float32Array(cols * m * 3);
  const uv = new Float32Array(cols * m * 2);
  // u: arc length along each ring, v: arc length along the middle of the rings
  const vLen = [0];
  for (let j = 1; j < m; j++) {
    const a = rings[j - 1][n >> 1];
    const b = rings[j][n >> 1];
    vLen.push(vLen[j - 1] + a.distanceTo(b));
  }
  for (let j = 0; j < m; j++) {
    let u = 0;
    for (let i = 0; i < cols; i++) {
      const p = rings[j][i % n];
      if (i > 0) u += p.distanceTo(rings[j][(i - 1) % n]);
      const k = j * cols + i;
      pos[k * 3] = p.x;
      pos[k * 3 + 1] = p.y;
      pos[k * 3 + 2] = p.z;
      uv[k * 2] = u;
      uv[k * 2 + 1] = vLen[j];
    }
  }
  const lists = Array.from({ length: groups }, () => []);
  for (let j = 0; j < m - 1; j++) {
    for (let i = 0; i < cols - 1; i++) {
      const a = j * cols + i;
      const b = a + 1;
      const c = a + cols;
      const d = c + 1;
      const g = groupOf ? groupOf(i, j) : 0;
      lists[g].push(a, b, c, b, d, c);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  geo.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  const index = [];
  let start = 0;
  lists.forEach((list, g) => {
    index.push(...list);
    geo.addGroup(start, list.length, g);
    start += list.length;
  });
  geo.setIndex(index);
  geo.computeVertexNormals();
  return geo;
}

export function roundedBox(w, h, d, r = 0.01, seg = 3) {
  return new RoundedBoxGeometry(w, h, d, seg, Math.min(r, w / 2 - 1e-4, h / 2 - 1e-4, d / 2 - 1e-4));
}

export function tubeAlong(points, radius, segments = 64, radial = 10) {
  const curve = new THREE.CatmullRomCurve3(points.map((p) => (p.isVector3 ? p : V(...p))), false, "centripetal");
  return { curve, geometry: new THREE.TubeGeometry(curve, segments, radius, radial, false) };
}

// A tube whose radius ripples along its length (corrugated loom, coil springs).
export function ribbedTube(curve, radius, ribsPerMetre, depth, segments = 200, radial = 10) {
  const geo = new THREE.TubeGeometry(curve, segments, radius, radial, false);
  const len = curve.getLength();
  const pos = geo.attributes.position;
  const nor = geo.attributes.normal;
  const uv = geo.attributes.uv;
  for (let k = 0; k < pos.count; k++) {
    const s = uv.getX(k) * len * ribsPerMetre;
    const off = depth * (0.5 + 0.5 * Math.cos(s * Math.PI * 2));
    pos.setXYZ(k, pos.getX(k) + nor.getX(k) * off, pos.getY(k) + nor.getY(k) * off, pos.getZ(k) + nor.getZ(k) * off);
  }
  geo.computeVertexNormals();
  return geo;
}

// A helix along +Y from y0 to y1 (coil windings, springs, filaments).
export function helixCurve(radius, y0, y1, turns, steps = 400) {
  const pts = [];
  for (let k = 0; k <= steps; k++) {
    const s = k / steps;
    const a = s * turns * Math.PI * 2;
    pts.push(V(Math.cos(a) * radius, y0 + (y1 - y0) * s, Math.sin(a) * radius));
  }
  return new THREE.CatmullRomCurve3(pts);
}

// Ring of a lathe profile, given as [radius, height] pairs.
export function lathe(profile, segments = 64) {
  return new THREE.LatheGeometry(
    profile.map(([r, y]) => new THREE.Vector2(r, y)),
    segments,
  );
}

export function mesh(geometry, material, { p, r, s, name, shadow = true } = {}) {
  const m = new THREE.Mesh(geometry, material);
  if (p) m.position.set(...p);
  if (r) m.rotation.set(...r);
  if (s) (typeof s === "number" ? m.scale.setScalar(s) : m.scale.set(...s));
  if (name) m.name = name;
  m.castShadow = shadow;
  m.receiveShadow = true;
  return m;
}
