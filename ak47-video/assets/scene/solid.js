// Closed solids for a cutaway: every shape here is watertight and faces
// outward, because the cut faces are drawn from the back faces seen through
// the clipping plane (mats.js addSection).
import * as THREE from "three";

// signed volume of an indexed or plain geometry: negative means it is inside out
function volume(geo) {
  const p = geo.attributes.position;
  const ix = geo.index;
  const n = ix ? ix.count : p.count;
  const at = (k) => (ix ? ix.getX(k) : k);
  let v = 0;
  for (let k = 0; k < n; k += 3) {
    const [a, b, c] = [at(k), at(k + 1), at(k + 2)];
    const ax = p.getX(a), ay = p.getY(a), az = p.getZ(a);
    const bx = p.getX(b), by = p.getY(b), bz = p.getZ(b);
    const cx = p.getX(c), cy = p.getY(c), cz = p.getZ(c);
    v += ax * (by * cz - bz * cy) - ay * (bx * cz - bz * cx) + az * (bx * cy - by * cx);
  }
  return v / 6;
}
export function outward(geo) {
  if (volume(geo) < 0) {
    const a = geo.index.array;
    for (let k = 0; k < a.length; k += 3) [a[k + 1], a[k + 2]] = [a[k + 2], a[k + 1]];
    geo.computeVertexNormals();
  }
  return geo;
}

// A solid of revolution round the X axis. profile: [x, r] pairs along the
// outline; sharp corners are split so they shade as edges. A hollow part goes
// out along the outside and back along the inside, ending where it started.
export function latheX(profile, segments = 64, { crease = 28, y = 0 } = {}) {
  const pts = [];
  const dir = (a, b) => Math.atan2(b[1] - a[1], b[0] - a[0]);
  const closed = profile.length > 3 && profile[0][0] === profile.at(-1)[0] && profile[0][1] === profile.at(-1)[1];
  profile.forEach((p, i) => {
    pts.push(p);
    if (i === 0 || i === profile.length - 1) return;
    let turn = Math.abs(dir(profile[i - 1], p) - dir(p, profile[i + 1]));
    if (turn > Math.PI) turn = 2 * Math.PI - turn;
    if (turn > (crease * Math.PI) / 180) pts.push(p);
  });
  void closed;
  // twice the signed area of the outline tells which way round it was given
  let area = 0;
  for (let i = 0; i < profile.length; i++) {
    const [x0, r0] = profile[i];
    const [x1, r1] = profile[(i + 1) % profile.length];
    area += x0 * r1 - x1 * r0;
  }
  if (area > 0) pts.reverse();
  const geo = new THREE.LatheGeometry(pts.map(([x, r]) => new THREE.Vector2(Math.max(r, 0), x)), segments);
  geo.rotateZ(-Math.PI / 2); // the lathe's axis (Y) becomes X
  if (y) geo.translate(0, y, 0);
  return geo;
}

// A solid through a run of outlines: rings of points [[x, y, z], ...], all the
// same count, each closed on itself; both ends are capped. smooth: angle under
// which neighbouring faces shade as one.
export function loftSolid(rings, { uv = 1, capStart = true, capEnd = true } = {}) {
  const n = rings[0].length;
  const m = rings.length;
  const pos = [];
  const uvs = [];
  const index = [];
  const vlen = [0];
  for (let j = 1; j < m; j++) vlen.push(vlen[j - 1] + Math.hypot(...rings[j][0].map((v, k) => v - rings[j - 1][0][k])));
  for (let j = 0; j < m; j++) {
    let u = 0;
    for (let i = 0; i <= n; i++) {
      const p = rings[j][i % n];
      if (i > 0) u += Math.hypot(...p.map((v, k) => v - rings[j][(i - 1) % n][k]));
      pos.push(...p);
      uvs.push(u * uv, vlen[j] * uv); // the wood's grain (the texture's V) runs along the part
    }
  }
  const w = n + 1;
  for (let j = 0; j < m - 1; j++)
    for (let i = 0; i < n; i++) {
      const a = j * w + i;
      index.push(a, a + w, a + 1, a + 1, a + w, a + w + 1);
    }
  const cap = (ring, flip) => {
    // flatten along the axis the ring faces most, triangulate, add its own vertices
    const face = [0, 0, 0];
    ring.forEach((p, i) => {
      const q = ring[(i + 1) % n];
      face[0] += (p[1] - q[1]) * (p[2] + q[2]);
      face[1] += (p[2] - q[2]) * (p[0] + q[0]);
      face[2] += (p[0] - q[0]) * (p[1] + q[1]);
    });
    const size = face.map(Math.abs);
    const drop = size.indexOf(Math.max(...size));
    const [s, t] = [0, 1, 2].filter((k) => k !== drop);
    const flat = ring.map((p) => new THREE.Vector2(p[s], p[t]));
    const tris = THREE.ShapeUtils.triangulateShape(flat, []);
    const base = pos.length / 3;
    ring.forEach((p) => {
      pos.push(...p);
      uvs.push(p[s] * uv, p[t] * uv);
    });
    // triangulateShape keeps the outline's own direction round the ring
    for (const [a, b, c] of tris) {
      const forward = (b - a + n) % n < (c - a + n) % n;
      const keep = forward !== flip;
      index.push(base + a, base + (keep ? b : c), base + (keep ? c : b));
    }
  };
  // the side quads run along the ring as a -> next ring -> next point, so the
  // first cap follows the ring's direction and the last goes against it
  if (capStart) cap(rings[0], false);
  if (capEnd) cap(rings[m - 1], true);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(index);
  geo.computeVertexNormals();
  return outward(geo);
}

// Rounded rectangle outline in two numbers per point, centred on (cx, cy).
export function rrect(cx, cy, w, h, r, k = 6) {
  const out = [];
  const x0 = w / 2 - r;
  const y0 = h / 2 - r;
  for (const [sx, sy, a] of [[1, -1, -90], [1, 1, 0], [-1, 1, 90], [-1, -1, 180]])
    for (let i = 0; i <= k; i++) {
      const t = ((a + (90 * i) / k) * Math.PI) / 180;
      out.push([cx + sx * x0 + r * Math.cos(t), cy + sy * y0 + r * Math.sin(t)]);
    }
  return out;
}

// The rifled bore: a tube of `count` lands and grooves that turns once every
// `pitch` metres, seen from inside. Group 0 is the lands, group 1 the grooves.
export function rifledBore({ r, groove, count, pitch, x0, x1 }, rings = 150) {
  const outline = [];
  const kind = [];
  const step = (2 * Math.PI) / count;
  const add = (a, rad, k) => {
    outline.push([a, rad]);
    kind.push(k);
  };
  for (let g = 0; g < count; g++) {
    const a = g * step;
    for (let i = 0; i <= 3; i++) add(a + (i / 3) * step * 0.5, r, i < 3 ? 0 : 1);
    for (let i = 0; i <= 3; i++) add(a + step * (0.53 + (i / 3) * 0.44), r + groove, 1);
  }
  const n = outline.length;
  const pos = [];
  const uv = [];
  const lists = [[], []];
  for (let j = 0; j <= rings; j++) {
    const x = x0 + ((x1 - x0) * j) / rings;
    const turn = ((x - x0) / pitch) * 2 * Math.PI;
    for (let i = 0; i <= n; i++) {
      const [a0, rad] = outline[i % n];
      const a = a0 + (i === n ? 2 * Math.PI : 0) + turn;
      pos.push(x, rad * Math.cos(a), rad * Math.sin(a));
      uv.push(x, a);
    }
  }
  const w = n + 1;
  for (let j = 0; j < rings; j++)
    for (let i = 0; i < n; i++) {
      const a = j * w + i;
      lists[kind[i]].push(a, a + w, a + 1, a + 1, a + w, a + w + 1);
    }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex([...lists[0], ...lists[1]]);
  geo.addGroup(0, lists[0].length, 0);
  geo.addGroup(lists[0].length, lists[1].length, 1);
  geo.computeVertexNormals();
  // the surface must face the bore's axis
  const p = geo.attributes.position;
  const nor = geo.attributes.normal;
  if (nor.getY(1) * p.getY(1) + nor.getZ(1) * p.getZ(1) > 0) {
    const a = geo.index.array;
    for (let k = 0; k < a.length; k += 3) [a[k + 1], a[k + 2]] = [a[k + 2], a[k + 1]];
    geo.computeVertexNormals();
  }
  return geo;
}
