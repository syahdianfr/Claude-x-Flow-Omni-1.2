// Procedural props for the Nusantara short, each modelled from period references (not from any film):
// stilt houses with palm-fibre thatch, Javanese mosques with tiered tajug roofs and a mustaka finial, a Hindu-Buddhist
// candi in grey andesite, split brick gates, Menara Kudus (a brick minaret built like a Majapahit temple, with inlaid
// Chinese plates and a two-tier roof), a Malay royal pavilion, three kinds of merchant ship (Arab dhow with a lateen
// sail, Chinese junk with battened mat sails, an Indian two-masted trader), the pier, spice sacks, palms, banana
// plants, a gamelan set and the wayang screen, a modern grand mosque and a soto stall. Everything is low-poly,
// flat-shaded and two-tone lit so the ink pass can draw its silhouettes and creases.
import * as THREE from "three";
import { mergeGeometries, mergeVertices } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { Batch, V, box, plan, cyl, col, lam, unlit, quad } from "./geo";
import { rep } from "./paint";
import { thatchTex, gedekTex, teakTex, andesiteTex, redBrickTex, plasterTex, sailTex, batikTex, hullTex } from "./paint3";

export const m4 = (x: number, y: number, z: number, ry = 0, rx = 0, rz = 0, s = 1) =>
  new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), V(s, s, s));
const mul = (a: THREE.Matrix4, b: THREE.Matrix4) => new THREE.Matrix4().multiplyMatrices(a, b);
export const texM = (key: string, t: () => THREE.Texture, rx: number, ry: number, side: THREE.Side = THREE.FrontSide) =>
  lam(key, () => ({ map: rep(t(), rx, ry), side }));
/** world-space tiled materials (geometry UVs in metres / tile) */
export const MAT = {
  ijuk: () => texM("ijukM", () => thatchTex("ijuk"), 1, 1, THREE.DoubleSide),
  nipa: () => texM("nipaM", () => thatchTex("nipa"), 1, 1, THREE.DoubleSide),
  alang: () => texM("alangM", () => thatchTex("alang"), 1, 1, THREE.DoubleSide),
  gedek: () => texM("gedekM", gedekTex, 1, 1),
  teak: () => texM("teakM", () => teakTex(), 1, 1),
  teakD: () => texM("teakDM", () => teakTex("#6a442a"), 1, 1),
  hullW: () => texM("hullWM", () => hullTex("#9a6a40"), 0.25, 1.4, THREE.DoubleSide),
  hullD: () => texM("hullDM", () => hullTex("#5e3c2a"), 0.25, 1.4, THREE.DoubleSide),
  andesite: () => texM("andesiteM", andesiteTex, 1, 1),
  brick: () => texM("brickJM", redBrickTex, 1, 1),
  white: () => texM("plasterW", () => plasterTex("#f1ece2"), 1, 1),
  cream: () => texM("plasterC", () => plasterTex("#efe1c2"), 1, 1),
  green: () => texM("plasterG", () => plasterTex("#8fbf9a"), 1, 1),
  sailC: () => { const m = unlit("#f1ece0", 0.96); m.side = THREE.DoubleSide; return m; }, // plain unlit canvas (shading read as soot)
  sailM: () => texM("sailMM", () => sailTex("mat"), 1, 1, THREE.DoubleSide),
  sailI: () => texM("sailIM", () => sailTex("indian"), 1, 1, THREE.DoubleSide),
  batikRoyal: () => texM("batikRoyal", () => batikTex("#e3b23c", "#b8822a"), 5, 5, THREE.DoubleSide),
};
const dark = () => unlit("#2a1c18");

// ---------------- primitive helpers ----------------
/** square frustum (4 sides, flat shaded) centred at y = base, axis-aligned */
export const frustum4 = (w0: number, w1: number, h: number) => {
  const g = new THREE.CylinderGeometry((w1 / 2) * Math.SQRT2, (w0 / 2) * Math.SQRT2, h, 4, 1, false).toNonIndexed();
  g.rotateY(Math.PI / 4); g.translate(0, h / 2, 0); g.computeVertexNormals();
  // planar UVs in metres on each face (so thatch / shingle textures tile like world materials)
  const p = g.attributes.position, uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    uv.setXY(i, (Math.abs(x) > Math.abs(z) ? z : x) / 2, y / 2);
  }
  return g;
};
/** tube between two points */
export const rod = (a: THREE.Vector3, b: THREE.Vector3, r: number, seg = 6) => {
  const d = new THREE.Vector3().subVectors(b, a), L = d.length();
  const g = cyl(r, r, L, seg);
  g.applyMatrix4(new THREE.Matrix4().compose(a.clone().add(b).multiplyScalar(0.5), new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d.normalize()), V(1, 1, 1)));
  return g;
};
/** symmetric gable roof (ridge along local x), eaves at y0, ridge at y1, half-depth d, length L, overhang o */
export const gable = (L: number, d: number, y0: number, y1: number, o = 0.5) => {
  const x0 = -L / 2 - o, x1 = L / 2 + o, z0 = d + o, h = y1 - y0, ze = z0, yl = y0 - (o * h) / d;
  const s1 = quad(V(x0, yl, ze), V(x1, yl, ze), V(x1, y1, 0), V(x0, y1, 0), (x1 - x0) / 2, Math.hypot(ze, y1 - yl) / 2);
  const s2 = quad(V(x1, yl, -ze), V(x0, yl, -ze), V(x0, y1, 0), V(x1, y1, 0), (x1 - x0) / 2, Math.hypot(ze, y1 - yl) / 2);
  return mergeGeometries([s1, s2], false);
};
/** a triangular gable wall (local x = ridge axis) closing a gable end at x */
export const gableEnd = (x: number, d: number, y0: number, y1: number, flip = false) => {
  const g = new THREE.BufferGeometry();
  const pts = flip ? [V(x, y0, -d), V(x, y0, d), V(x, y1, 0)] : [V(x, y0, d), V(x, y0, -d), V(x, y1, 0)];
  g.setAttribute("position", new THREE.Float32BufferAttribute(pts.flatMap((v) => [v.x, v.y, v.z]), 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute([0, 0, d, 0, d / 2, (y1 - y0) / 2], 2));
  g.computeVertexNormals();
  return g;
};

// ---------------- vegetation ----------------
export const palm = (b: Batch, x: number, y: number, z: number, h: number, lean: number, yaw: number) => {
  const trunk = col("#8a6a48"), leaf = col("#4f9a45"), leaf2 = col("#3f8a3e");
  let px = x, py = y, pz = z;
  const n = 6, dx = Math.sin(yaw) * lean, dz = Math.cos(yaw) * lean;
  for (let k = 0; k < n; k++) {
    const u = (k + 1) / n, nx = x + dx * u * u * h, ny = y + h * u, nz = z + dz * u * u * h;
    b.add(rod(V(px, py, pz), V(nx, ny, nz), 0.3 - 0.025 * k, 7), trunk);
    px = nx; py = ny; pz = nz;
  }
  for (let i = 0; i < 12; i++) { // arching fronds: a short rising stalk, then a long leaf drooping to a point (serrated edges)
    const a = (i / 12) * Math.PI * 2 + yaw + 0.2 * (i % 2), L = h * (0.4 + 0.06 * (i % 3)), L1 = L * 0.38, L2 = L * 0.7, up = 0.25 + 0.15 * (i % 2), dn = 0.95 + 0.25 * (i % 3) / 2;
    const s1 = plan([[0.08, 0], [0.42, L1 * 0.5], [0.5, L1], [-0.5, L1], [-0.42, L1 * 0.5], [-0.08, 0]], -0.04, 0.04);
    s1.applyMatrix4(new THREE.Matrix4().makeRotationX(-up));
    const e: [number, number][] = [[0.5, 0]]; for (let k = 1; k <= 5; k++) { const v = k / 6, w = 0.5 * (1 - v) + 0.04; e.push([w + 0.12 * (1 - v), L2 * (v - 0.06)], [w, L2 * v]); }
    const s2 = plan([...e, [0, L2], ...e.map(([x, z]) => [-x, z] as [number, number]).reverse()], -0.04, 0.04);
    s2.applyMatrix4(new THREE.Matrix4().makeRotationX(dn)); s2.translate(0, L1 * Math.sin(up), L1 * Math.cos(up));
    const M = m4(px, py, pz, a); b.add(s1, i % 2 ? leaf : leaf2, M); b.add(s2, i % 2 ? leaf : leaf2, M);
  }
  for (let i = 0; i < 4; i++) b.add(new THREE.IcosahedronGeometry(0.28, 0).toNonIndexed(), col("#6b4a2a"), m4(px + Math.cos(i * 1.6) * 0.35, py - 0.35, pz + Math.sin(i * 1.6) * 0.35));
};
/** banana plant: soft trunk + 7 broad arching leaves */
export const banana = (b: Batch, x: number, y: number, z: number, h: number, yaw: number) => {
  b.add(cyl(0.22, 0.16, h * 0.6, 7), col("#7f9a52"), m4(x, y + h * 0.3, z));
  for (let i = 0; i < 7; i++) {
    const a = yaw + (i / 7) * Math.PI * 2, L = h * 0.55;
    const lf = plan([[0, 0], [0.32, L * 0.15], [0.42, L * 0.6], [0.2, L], [-0.2, L], [-0.42, L * 0.6], [-0.32, L * 0.15]], -0.02, 0.02);
    lf.applyMatrix4(new THREE.Matrix4().makeRotationX(0.75 + 0.25 * (i % 3)));
    b.add(lf, i % 2 ? col("#5ea83f") : col("#4b9636"), m4(x, y + h * 0.58, z, a));
  }
};
export const bush = (b: Batch, x: number, y: number, z: number, s: number, c = "#4f9442") => {
  for (let i = 0; i < 4; i++) b.add(new THREE.IcosahedronGeometry(s * (0.6 + 0.12 * i), 1).toNonIndexed(), col(i % 2 ? c : "#5ba64a"), m4(x + Math.cos(i * 2.1) * s * 0.5, y + s * 0.5, z + Math.sin(i * 2.1) * s * 0.5));
};
/** broad shade tree (banyan / waringin): stout trunk + clustered crown */
export const tree = (b: Batch, x: number, y: number, z: number, h: number) => {
  b.add(cyl(0.6, 0.4, h * 0.55, 8), col("#6e5038"), m4(x, y + h * 0.27, z));
  for (let i = 0; i < 7; i++) {
    const a = i * 0.9, r = h * 0.3;
    b.add(new THREE.IcosahedronGeometry(h * (0.22 + 0.04 * (i % 3)), 1).toNonIndexed(), col(i % 2 ? "#3f8a3e" : "#4d9a44"), m4(x + Math.cos(a) * r * (i ? 1 : 0), y + h * (0.62 + 0.08 * (i % 2)), z + Math.sin(a) * r * (i ? 1 : 0)));
  }
};

// ---------------- buildings ----------------
export type House = { w: number; d: number; post: number; wall: number; roof: "ijuk" | "nipa" | "alang"; walls?: "gedek" | "teak" };
/** Malay / Javanese stilt house (rumah panggung): posts, plank floor, woven walls, steep thatched gable, ladder */
export const stiltHouse = (b: Batch, x: number, y: number, z: number, yaw: number, o: House) => {
  const M = m4(x, y, z, yaw), A = (g: THREE.BufferGeometry, m: THREE.Material) => b.add(g, m, M);
  const { w, d, post, wall } = o, teak = MAT.teak(), wallM = o.walls === "teak" ? MAT.teakD() : MAT.gedek();
  for (const sx of [-1, 0, 1]) for (const sz of [-1, 1]) A(box(sx * (w / 2 - 0.15), post / 2, sz * (d / 2 - 0.15), 0.22, post, 0.22, 1), teak);
  A(box(0, post + 0.1, 0, w + 0.5, 0.2, d + 0.5, 2), teak); // floor with a small veranda lip
  A(box(0, post + 0.2 + wall / 2, 0, w, wall, d, 2), wallM);
  // door and window (dark openings on the front, +z)
  A(quad(V(-0.45, post + 0.2, d / 2 + 0.01), V(0.45, post + 0.2, d / 2 + 0.01), V(0.45, post + 2.0, d / 2 + 0.01), V(-0.45, post + 2.0, d / 2 + 0.01)), dark());
  A(quad(V(w / 2 - 1.5, post + 1.1, d / 2 + 0.01), V(w / 2 - 0.6, post + 1.1, d / 2 + 0.01), V(w / 2 - 0.6, post + 1.8, d / 2 + 0.01), V(w / 2 - 1.5, post + 1.8, d / 2 + 0.01)), dark());
  // steep gable thatch, ridge along x, gable ends in woven wall
  const ey = post + 0.2 + wall, ry = ey + d * 0.85, roofM = o.roof === "ijuk" ? MAT.ijuk() : o.roof === "nipa" ? MAT.nipa() : MAT.alang();
  A(gable(w, d / 2, ey, ry, 0.7), roofM);
  A(gableEnd(-w / 2, d / 2, ey, ry, true), wallM); A(gableEnd(w / 2, d / 2, ey, ry), wallM);
  A(box(0, ry + 0.06, 0, w + 1.6, 0.14, 0.18), col("#3a2a20"));
  for (const s of [-1, 1]) { // crossed gable tips (Malay "silang gunting")
    A(rod(V(s * (w / 2 + 0.75), ry - 0.3, -0.5), V(s * (w / 2 + 0.75), ry + 0.7, 0.5), 0.05), col("#3a2a20"));
    A(rod(V(s * (w / 2 + 0.75), ry - 0.3, 0.5), V(s * (w / 2 + 0.75), ry + 0.7, -0.5), 0.05), col("#3a2a20"));
  }
  // ladder to the door
  const lz = d / 2 + 0.25 + post * 0.45;
  for (const s of [-1, 1]) A(rod(V(s * 0.38, 0, lz), V(s * 0.38, post + 0.2, d / 2 + 0.25), 0.05), teak);
  for (let k = 1; k < 5; k++) { const u = k / 5; A(box(0, u * post, lz - (lz - d / 2 - 0.25) * u, 0.8, 0.06, 0.12), teak); }
};
/** tiered tajug roof: n square frustums with short vertical clerestories between, topped by a mustaka finial */
export const tajug = (b: Batch, M: THREE.Matrix4, y: number, w: number, n: number, mat: THREE.Material, mustaka = "#5a4632") => {
  let yy = y, ww = w;
  for (let i = 0; i < n; i++) {
    const top = i === n - 1, h = top ? ww * 0.62 : ww * 0.26, w1 = top ? ww * 0.06 : ww * 0.5;
    b.add(frustum4(ww, w1, h).translate(0, yy, 0), mat, M);
    yy += h;
    if (!top) { const cw = w1 * 0.96; b.add(box(0, yy + ww * 0.05, 0, cw, ww * 0.1, cw, 1), col("#e9e1cf"), M); yy += ww * 0.1; ww = w1 * 1.35; }
  }
  b.add(cyl(0.18 * (w / 10), 0.05, w * 0.06, 8).translate(0, yy + w * 0.03, 0), col(mustaka), M);
  b.add(new THREE.SphereGeometry(w * 0.025, 8, 6).toNonIndexed().translate(0, yy + w * 0.07, 0), col(mustaka), M);
  return yy;
};
/** Javanese mosque (masjid / langgar): stone plinth, plastered or wooden walls, front serambi (veranda) on posts,
 *  tiered tajug roof of ijuk or dark shingle. tiers = 1 (langgar) .. 3 (grand). */
export const masjidJawa = (b: Batch, x: number, y: number, z: number, yaw: number, s: number, tiers: number, roof: "ijuk" | "shingle" = "ijuk", wallM: THREE.Material = MAT.white()) => {
  const M = m4(x, y, z, yaw), A = (g: THREE.BufferGeometry, m: THREE.Material) => b.add(g, m, M);
  const w = 8 * s, h = 3.2 * s, roofM = roof === "ijuk" ? MAT.ijuk() : col("#4a3a32");
  A(box(0, 0.35 * s, 0, w + 1.2 * s, 0.7 * s, w + 1.2 * s + 4 * s, 1), MAT.andesite()); // plinth incl. veranda
  A(box(0, 0.7 * s + h / 2, -1 * s, w, h, w, 1), wallM);
  // doors (three dark arched openings) toward the veranda (+z)
  for (const dx of [-2.2, 0, 2.2]) {
    const zf = -1 * s + w / 2 + 0.01;
    A(quad(V((dx - 0.55) * s, 0.7 * s, zf), V((dx + 0.55) * s, 0.7 * s, zf), V((dx + 0.55) * s, 0.7 * s + 2.1 * s, zf), V((dx - 0.55) * s, 0.7 * s + 2.1 * s, zf)), dark());
  }
  tajug(b, M.clone().multiply(new THREE.Matrix4().makeTranslation(0, 0, -1 * s)), 0.7 * s + h, w + 1.4 * s, tiers, roofM);
  // serambi: posts + a low hipped roof
  const vz = -1 * s + w / 2 + 2 * s;
  for (const sx of [-1, -0.33, 0.33, 1]) A(box(sx * (w / 2 - 0.2), 0.7 * s + 1.3 * s, vz + 1.6 * s, 0.25 * s, 2.6 * s, 0.25 * s, 1), MAT.teak());
  A(frustum4(w + 1.2 * s, w * 0.55, 1.1 * s).applyMatrix4(new THREE.Matrix4().makeScale(1, 1, 0.5)).translate(0, 0.7 * s + 2.6 * s, vz + 0.2 * s), roofM, );
};
/** Hindu-Buddhist candi in grey andesite: stepped terraces, body with a doorway and kala niche, three receding
 *  roof storeys with corner ratna finials and a crowning ratna (Prambanan / Sambisari family, simplified) */
export const candi = (b: Batch, x: number, y: number, z: number, yaw: number, s: number) => {
  const M = m4(x, y, z, yaw), A = (g: THREE.BufferGeometry) => b.add(g, MAT.andesite(), M);
  let yy = 0;
  for (const [w, h] of [[16, 1.2], [13.5, 1.2], [11, 1.0]] as const) { A(box(0, yy + (h * s) / 2, 0, w * s, h * s, w * s, 3)); yy += h * s; }
  // stairs up the front (+z)
  for (let k = 0; k < 6; k++) A(box(0, (k + 0.5) * 0.56 * s, (8 + 2.6 - k * 0.45) * s, 2.4 * s, 0.56 * s, 0.6 * s, 3));
  const bw = 8 * s, bh = 6 * s;
  A(box(0, yy + bh / 2, 0, bw, bh, bw, 3));
  A(box(0, yy + bh + 0.3 * s, 0, bw + 0.8 * s, 0.6 * s, bw + 0.8 * s, 3)); // cornice
  b.add(quad(V(-0.8 * s, yy, bw / 2 + 0.02), V(0.8 * s, yy, bw / 2 + 0.02), V(0.8 * s, yy + 3.2 * s, bw / 2 + 0.02), V(-0.8 * s, yy + 3.2 * s, bw / 2 + 0.02)), unlit("#1d1a18"), M);
  A(box(0, yy + 3.9 * s, bw / 2 + 0.12 * s, 2.2 * s, 1.1 * s, 0.3 * s, 3)); // kala lintel block
  yy += bh + 0.6 * s;
  let w = bw * 0.9;
  for (let i = 0; i < 3; i++) {
    const h = 2.0 * s * (1 - i * 0.15);
    A(box(0, yy + h / 2, 0, w, h, w, 3));
    for (const cx of [-1, 1]) for (const cz of [-1, 1]) {
      const r = 0.38 * s * (1 - i * 0.15);
      A(cyl(r, r * 0.25, r * 3.2, 8).translate(cx * w * 0.45, yy + h + r * 1.6, cz * w * 0.45));
    }
    yy += h; w *= 0.72;
  }
  A(cyl(0.9 * s, 0.25 * s, 3.2 * s, 10).translate(0, yy + 1.6 * s, 0));
  A(new THREE.SphereGeometry(0.4 * s, 10, 6).toNonIndexed().translate(0, yy + 3.4 * s, 0));
};
/** split gate (candi bentar) in red brick: two mirrored stepped halves with a passage between */
export const candiBentar = (b: Batch, x: number, y: number, z: number, yaw: number, s: number, gap = 2.4) => {
  const M = m4(x, y, z, yaw);
  for (const sd of [-1, 1]) {
    let yy = 0, w = 3.2 * s;
    const cx = sd * (gap / 2 + 1.6 * s);
    for (let i = 0; i < 6; i++) {
      const h = (i === 0 ? 2.4 : 1.0) * s;
      b.add(box(cx + sd * (3.2 * s - w) / 2, yy + h / 2, 0, w, h, 2.6 * s * (1 - i * 0.08), 2.4), MAT.brick(), M);
      yy += h; w *= 0.8;
    }
  }
};
/** Menara Kudus (1549-ish): stepped brick base with front stairs, a square tower with Majapahit-style mouldings
 *  and inlaid Chinese ceramic plates, an open timber belfry and a two-tier tajug roof. Height ~18.5 m. */
export const menaraKudus = (b: Batch, x: number, y: number, z: number, yaw: number) => {
  const M = m4(x, y, z, yaw), A = (g: THREE.BufferGeometry, m: THREE.Material = MAT.brick()) => b.add(g, m, M);
  let yy = 0;
  for (const [w, h] of [[10, 0.9], [9, 0.9], [8.2, 1.4]] as const) { A(box(0, yy + h / 2, 0, w, h, w, 2.4)); yy += h; }
  for (let k = 0; k < 7; k++) A(box(0, (k + 0.5) * 0.45, 5 + 2.4 - k * 0.42, 1.8, 0.45, 0.6, 2.4)); // stairs (+z)
  // tower: two storeys, each with a base moulding, a recessed panel band and a cornice
  let w = 7.0;
  for (let i = 0; i < 2; i++) {
    const h = i === 0 ? 5.2 : 4.0;
    A(box(0, yy + 0.3, 0, w + 0.6, 0.6, w + 0.6, 2.4)); // base moulding
    A(box(0, yy + 0.6 + h / 2, 0, w, h, w, 2.4));
    A(box(0, yy + 0.6 + h * 0.5, 0, w + 0.2, h * 0.5, w + 0.2, 2.4)); // panel band (proud) for creases
    // inlaid plates: white-and-blue discs on each face (the tower's Chinese porcelain)
    for (let f = 0; f < 4; f++) {
      const R = new THREE.Matrix4().makeRotationY((f * Math.PI) / 2);
      const rowsY = i === 0 ? [0.42, 0.62] : [0.5];
      for (const ry of rowsY) for (let c = -3; c <= 3; c++) {
        const dx = c * (w * 0.13) + (ry === 0.62 ? w * 0.065 : 0), yP = yy + 0.6 + h * ry;
        if (Math.abs(dx) > w * 0.44) continue;
        b.add(new THREE.CircleGeometry(0.18, 14).toNonIndexed().translate(dx, yP, (w + 0.2) / 2 + 0.02).applyMatrix4(R), col("#3b5f9e"), M);
        b.add(new THREE.CircleGeometry(0.14, 14).toNonIndexed().translate(dx, yP, (w + 0.2) / 2 + 0.03).applyMatrix4(R), col("#f2f1ec"), M);
      }
    }
    // doorway on the lower storey front, niche above
    if (i === 0) b.add(quad(V(-0.6, yy + 0.6, w / 2 + 0.11), V(0.6, yy + 0.6, w / 2 + 0.11), V(0.6, yy + 2.8, w / 2 + 0.11), V(-0.6, yy + 2.8, w / 2 + 0.11)), unlit("#2a1a14"), M);
    yy += 0.6 + h;
    A(box(0, yy + 0.25, 0, w + 0.9, 0.5, w + 0.9, 2.4)); // cornice
    yy += 0.5; w *= 0.88;
  }
  // open timber belfry: four corner posts holding the roof (the bedug drum hangs inside)
  for (const cx of [-1, 1]) for (const cz of [-1, 1]) A(box(cx * (w / 2 - 0.3), yy + 1.2, cz * (w / 2 - 0.3), 0.35, 2.4, 0.35, 1), MAT.teakD());
  A(cyl(0.65, 0.65, 1.1, 14).applyMatrix4(new THREE.Matrix4().makeRotationZ(Math.PI / 2)).translate(0, yy + 1.3, 0), col("#8a5a34"));
  yy += 2.4;
  tajug(b, M, yy, w + 1.6, 2, col("#4a3a34"), "#c9a24a");
};
/** Malay royal pavilion (balai): raised plank platform on posts, open sides, a steep long gable in dark shingle
 *  with crossed gable tips, yellow-and-gold royal hangings */
export const balai = (b: Batch, x: number, y: number, z: number, yaw: number) => {
  const M = m4(x, y, z, yaw), A = (g: THREE.BufferGeometry, m: THREE.Material) => b.add(g, m, M);
  const W = 14, D = 9, P = 1.4;
  for (let i = -3; i <= 3; i++) for (const sz of [-1, 1]) if (i !== 0) A(box(i * (W / 6.5), P / 2 + 1.6, sz * (D / 2 - 0.2), 0.3, P + 3.2, 0.3, 1), MAT.teakD());
  A(box(0, P / 2, 0, W + 1, P, D + 1, 2), MAT.teak());
  for (let k = 0; k < 4; k++) A(box(0, (k + 0.5) * (P / 4), D / 2 + 0.5 + (4 - k) * 0.4, 3, P / 4, 0.4, 2), MAT.teak()); // steps (+z)
  const ey = P + 3.2, ry = ey + 4.2;
  A(gable(W, D / 2, ey, ry, 1.0), col("#3f3230"));
  A(gableEnd(-W / 2 - 0.2, D / 2, ey, ry, true), MAT.teakD()); A(gableEnd(W / 2 + 0.2, D / 2, ey, ry), MAT.teakD());
  for (const s of [-1, 1]) {
    A(rod(V(s * (W / 2 + 1.1), ry - 0.6, -0.9), V(s * (W / 2 + 1.1), ry + 1.3, 0.9), 0.07), col("#c9a24a"));
    A(rod(V(s * (W / 2 + 1.1), ry - 0.6, 0.9), V(s * (W / 2 + 1.1), ry + 1.3, -0.9), 0.07), col("#c9a24a"));
  }
  // royal hangings (yellow is the Malay royal colour) along the front eave, and a canopy over the dais
  A(box(0, ey - 0.35, D / 2 + 0.05, W, 0.7, 0.06, 2), MAT.batikRoyal());
  A(box(0, P + 2.6, -1.2, 4.2, 0.12, 3.2, 2), MAT.batikRoyal());
  for (const cx of [-1, 1]) for (const cz of [-1, 1]) A(rod(V(cx * 2, P, -1.2 + cz * 1.5), V(cx * 2, P + 2.6, -1.2 + cz * 1.5), 0.05), col("#c9a24a"));
  A(box(0, P + 0.2, -1.2, 3.6, 0.4, 2.6, 1), col("#7a2e2a")); // dais
  A(box(0, P + 2.3, -D / 2 + 0.35, W + 0.4, 4.6, 0.16, 2), MAT.teakD()); // back wall
  A(box(0, P + 1.7, -D / 2 + 0.45, 4.6, 2.6, 0.06, 2), MAT.batikRoyal()); // royal cloth behind the dais
};
/** royal yellow parasol (payung kuning) on a pole */
export const payung = (b: Batch, x: number, y: number, z: number, h = 3.2, c = "#e9b83a") => {
  b.add(cyl(0.04, 0.04, h, 6).translate(x, y + h / 2, z), col("#8a6a34"));
  b.add(new THREE.ConeGeometry(1.1, 0.5, 16, 1, true).toNonIndexed().translate(x, y + h, z), lam("payung" + c, () => ({ color: c, side: THREE.DoubleSide })));
  b.add(cyl(1.12, 1.12, 0.22, 16).translate(x, y + h - 0.33, z), col("#c7902a"));
};
/** wooden pier: posts + plank deck along local -z */
export const pier = (b: Batch, x: number, y: number, z0: number, z1: number, w = 3.2) => {
  const L = z0 - z1, deck = MAT.teak();
  b.add(box(x, y - 0.1, (z0 + z1) / 2, w, 0.2, L, 2), deck);
  for (let k = 0; k <= L / 3; k++) for (const s of [-1, 1]) b.add(cyl(0.16, 0.16, y + 2, 6).translate(x + s * (w / 2 - 0.1), (y - 2) / 2 + 0.5, z0 - k * 3), MAT.teakD());
  for (const s of [-1, 1]) b.add(box(x + s * (w / 2 - 0.05), y + 0.05, (z0 + z1) / 2, 0.14, 0.14, L, 2), MAT.teakD());
};
/** spice sacks: open burlap sacks with the spice heaped at the mouth (pepper black, cloves red-brown, nutmeg
 *  tan with red mace), plus woven baskets */
export const SPICE = { pepper: "#2b2624", cloves: "#6b3324", nutmeg: "#a8784a" } as const;
export const sack = (b: Batch, x: number, y: number, z: number, kind: keyof typeof SPICE, s = 1) => {
  b.add(cyl(0.34 * s, 0.4 * s, 0.75 * s, 10).translate(x, y + 0.375 * s, z), col("#c9a873"));
  b.add(cyl(0.36 * s, 0.34 * s, 0.1 * s, 10).translate(x, y + 0.78 * s, z), col("#b8975f"));
  b.add(new THREE.SphereGeometry(0.33 * s, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2).toNonIndexed().scale(1, 0.45, 1).translate(x, y + 0.8 * s, z), col(SPICE[kind]));
};
export const basket = (b: Batch, x: number, y: number, z: number, s = 1, fill: string = SPICE.nutmeg) => {
  b.add(cyl(0.42 * s, 0.32 * s, 0.32 * s, 12).translate(x, y + 0.16 * s, z), col("#b4884e"));
  b.add(new THREE.SphereGeometry(0.4 * s, 10, 5, 0, Math.PI * 2, 0, Math.PI / 2).toNonIndexed().scale(1, 0.35, 1).translate(x, y + 0.32 * s, z), col(fill));
};
/** market stall: four posts and a thatched mono-pitch roof over a bamboo bench */
export const stall = (b: Batch, x: number, y: number, z: number, yaw: number) => {
  const M = m4(x, y, z, yaw);
  for (const [sx, sz, h] of [[-1.5, -1, 2.6], [1.5, -1, 2.6], [-1.5, 1, 2.2], [1.5, 1, 2.2]] as const) b.add(box(sx, h / 2, sz, 0.12, h, 0.12, 1), MAT.teak(), M);
  b.add(quad(V(-2, 2.75, -1.4), V(2, 2.75, -1.4), V(2, 2.05, 1.5), V(-2, 2.05, 1.5)).rotateY(0), MAT.nipa(), M);
  b.add(quad(V(2, 2.75, -1.4), V(-2, 2.75, -1.4), V(-2, 2.05, 1.5), V(2, 2.05, 1.5)), MAT.nipa(), M);
  b.add(box(0, 0.7, 0, 3, 0.1, 1.6, 1), col("#c6a46a"), M);
  for (const sx of [-1.3, 1.3]) for (const sz of [-0.7, 0.7]) b.add(box(sx, 0.35, sz, 0.08, 0.7, 0.08), col("#a8884e"), M);
};

// ---------------- ships ----------------
type HullOpt = { L: number; B: number; D: number; F: number; sheerBow: number; sheerStern: number; transom: number; bowW: number };
/** lofted hull (bow toward local -z): N sections, each a keel-to-gunwale half-section mirrored; planked UVs */
export const hullGeo = (o: HullOpt) => {
  const N = 18, sec: THREE.Vector3[][] = [];
  for (let i = 0; i <= N; i++) {
    const s = i / N; // 0 = stern (+z) .. 1 = bow (-z)
    const z = o.L / 2 - s * o.L;
    const fore = Math.sin(Math.PI * Math.min(1, s / 0.55 * 0.5 + (s > 0.55 ? (s - 0.55) / 0.45 * 0.5 : 0)));
    let wk = s < 0.45 ? o.transom + (1 - o.transom) * Math.sin((s / 0.45) * Math.PI / 2) : o.bowW + (1 - o.bowW) * Math.cos(((s - 0.45) / 0.55) * Math.PI / 2);
    wk = Math.max(wk, 0.001) * (0.98 + 0.02 * fore);
    const w = (o.B / 2) * wk, d = o.D * (0.35 + 0.65 * Math.sin(Math.PI * Math.min(0.999, 0.08 + 0.84 * s)));
    const top = o.F + (s < 0.5 ? o.sheerStern * (1 - s / 0.5) ** 2 : o.sheerBow * ((s - 0.5) / 0.5) ** 2);
    const pts: THREE.Vector3[] = [];
    for (const [a, k] of [[0, 0], [0.55, -0.85], [0.88, -0.45], [1, -0.05], [0.99, 0.5], [0.97, 1]] as const) pts.push(V(w * a, k <= 0 ? d * k : top * k, z));
    sec.push(pts);
  }
  const pos: number[] = [], uv: number[] = [];
  const push = (v: THREE.Vector3, u: number, vv: number) => { pos.push(v.x, v.y, v.z); uv.push(u, vv); };
  for (const side of [1, -1]) for (let i = 0; i < N; i++) for (let j = 0; j < 5; j++) {
    const m = (v: THREE.Vector3) => V(v.x * side, v.y, v.z);
    const a = m(sec[i][j]), b2 = m(sec[i + 1][j]), c = m(sec[i + 1][j + 1]), d = m(sec[i][j + 1]);
    const ua = sec[i][j].z / 1.5, ub = sec[i + 1][j].z / 1.5, va = j * 0.35, vb = (j + 1) * 0.35;
    if (side > 0) { push(a, ua, va); push(b2, ub, va); push(c, ub, vb); push(a, ua, va); push(c, ub, vb); push(d, ua, vb); }
    else { push(a, ua, va); push(c, ub, vb); push(b2, ub, va); push(a, ua, va); push(d, ua, vb); push(c, ub, vb); }
  }
  // transom (stern) panel
  const st = sec[0];
  for (let j = 0; j < 5; j++) {
    const a = st[j], c = st[j + 1], am = V(-a.x, a.y, a.z), cm = V(-c.x, c.y, c.z);
    push(a, a.x, a.y); push(am, -a.x, a.y); push(cm, -c.x, c.y); push(a, a.x, a.y); push(cm, -c.x, c.y); push(c, c.x, c.y);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.computeVertexNormals();
  const deck = sec.map((p) => [p[5].x * 0.95, p[5].z] as [number, number]);
  return { g, deck, sec };
};
/** a sail surface spanning a (tack), b (head/peak), c (clew) [triangle] or a 4-point panel, billowing along n */
export const sailGeo = (pts: THREE.Vector3[], billow: number, n: THREE.Vector3, droop = 0) => {
  const R = 10, pos: number[] = [], uvs: number[] = [];
  const P = (u: number, v: number) => {
    let p: THREE.Vector3;
    if (pts.length === 3) { const a = pts[0], b = pts[1], c = pts[2]; p = a.clone().lerp(b, u).lerp(c.clone().lerp(b, u), v); }
    else { const top = pts[0].clone().lerp(pts[1], u), bot = pts[3].clone().lerp(pts[2], u); p = top.lerp(bot, v); }
    const k = Math.sin(Math.PI * u) * Math.sin(Math.PI * Math.min(1, v * (pts.length === 3 ? 1 : 1)));
    p.addScaledVector(n, billow * k);
    p.y -= droop * k * 1.2;
    return p;
  };
  for (let i = 0; i < R; i++) for (let j = 0; j < R; j++) {
    const a = P(i / R, j / R), b = P((i + 1) / R, j / R), c = P((i + 1) / R, (j + 1) / R), d = P(i / R, (j + 1) / R);
    for (const [p, u, v] of [[a, i, j], [b, i + 1, j], [c, i + 1, j + 1], [a, i, j], [c, i + 1, j + 1], [d, i, j + 1]] as const) { pos.push(p.x, p.y, p.z); uvs.push(u / R, v / R); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  { const m = mergeVertices(g, 1e-4); m.computeVertexNormals(); const nn = m.toNonIndexed(); g.setAttribute("normal", nn.attributes.normal); g.setAttribute("position", nn.attributes.position); g.setAttribute("uv", nn.attributes.uv); }
  if (false)   g.computeVertexNormals();
  return g;
};
export type ShipKind = "dhow" | "junk" | "indian";
export type Ship = { g: THREE.Group; full: THREE.Object3D; limp: THREE.Object3D; seats: THREE.Vector3[]; kind: ShipKind; L: number };
/** a merchant ship as its own group (it moves); `full` / `limp` hold the sails filled by the monsoon or hanging */
export const ship = (kind: ShipKind, s = 1): Ship => {
  const g = new THREE.Group(), body = new Batch(), full = new Batch(), limp = new Batch();
  const o: HullOpt = kind === "junk"
    ? { L: 24 * s, B: 7 * s, D: 2.2 * s, F: 2.4 * s, sheerBow: 1.2 * s, sheerStern: 3.2 * s, transom: 0.7, bowW: 0.42 }
    : kind === "dhow" ? { L: 20 * s, B: 5.6 * s, D: 2.2 * s, F: 1.9 * s, sheerBow: 1.8 * s, sheerStern: 1.6 * s, transom: 0.55, bowW: 0.02 }
    : { L: 22 * s, B: 6.2 * s, D: 2.3 * s, F: 2.0 * s, sheerBow: 1.4 * s, sheerStern: 1.9 * s, transom: 0.5, bowW: 0.04 };
  const H = hullGeo(o);
  const hullM = kind === "junk" ? MAT.hullD() : MAT.hullW();
  body.add(H.g, hullM);
  // white lime antifouling below the waterline on the Arab and Indian ships, a red-and-white stern on the junk
  const deckY = o.F - 0.15;
  body.add(plan(H.deck, deckY - 0.12, deckY), MAT.teak());
  const seats: THREE.Vector3[] = [];
  const mast = (z: number, h: number, rake: number) => { const a = V(0, deckY, z), t = V(0, deckY + h, z - rake); body.add(rod(a, t, 0.16 * s, 7), MAT.teakD()); return t; };
  if (kind === "dhow") {
    // raised poop deck aft, lateen yard raked forward, triangular cotton sail
    body.add(box(0, deckY + 0.6 * s, o.L * 0.36, o.B * 0.7, 1.2 * s, o.L * 0.22, 1), MAT.teak());
    const top = mast(-o.L * 0.08, 13 * s, 1.2 * s);
    const tack = V(0, deckY + 1.2 * s, -o.L * 0.47), peak = V(0, deckY + 17 * s, o.L * 0.32);
    body.add(rod(tack, peak, 0.1 * s), MAT.teakD());
    const clew = V(0.4 * s, deckY + 1.3 * s, o.L * 0.25);
    full.add(sailGeo([tack, peak, clew], 2.6 * s, V(1, 0, 0)), MAT.sailC());
    const lt = V(0, deckY + 4.5 * s, -o.L * 0.25), lp = V(0, deckY + 7.5 * s, o.L * 0.1); // yard lowered
    limp.add(rod(lt, lp, 0.1 * s), MAT.teakD());
    limp.add(sailGeo([lt, lp, V(0.3 * s, deckY + 1.6 * s, 0)], 0.3 * s, V(1, 0, 0), 0.6 * s), MAT.sailC());
    void top;
    seats.push(V(0, deckY, -o.L * 0.2), V(1.2 * s, deckY, o.L * 0.05), V(0, deckY + 1.2 * s, o.L * 0.36));
  } else if (kind === "junk") {
    body.add(box(0, deckY + 1.2 * s, o.L * 0.36, o.B * 0.82, 2.4 * s, o.L * 0.24, 1), col("#6a4430"));
    body.add(box(0, deckY + 2.5 * s, o.L * 0.36, o.B * 0.9, 0.2 * s, o.L * 0.27, 1), col("#a83a2a"));
    // painted bow eye (a junk tradition) as unlit discs on both bows
    for (const sd of [-1, 1]) {
      const p = V(sd * o.B * 0.25, o.F * 0.75, -o.L * 0.43), R = new THREE.Matrix4().makeRotationY(sd * 1.25);
      body.add(new THREE.CircleGeometry(0.45 * s, 14).toNonIndexed().applyMatrix4(R).translate(p.x, p.y, p.z), unlit("#f2efe6"));
      body.add(new THREE.CircleGeometry(0.22 * s, 12).toNonIndexed().applyMatrix4(R).translate(p.x + sd * 0.02, p.y, p.z - 0.01), unlit("#1a1414"));
    }
    for (const [z, h, w] of [[-o.L * 0.3, 15, 6.5], [o.L * 0.02, 18, 8], [o.L * 0.3, 11, 4.5]] as const) {
      const top = mast(z, h * s, 0);
      const x0 = 0.25 * s, y0 = deckY + 2.2 * s, y1 = top.y - 0.4 * s;
      const pts = [V(x0, y1, z - w * 0.3 * s), V(x0, y1 + 0.6 * s, z + w * 0.7 * s), V(x0, y0, z + w * 0.85 * s), V(x0, y0, z - w * 0.25 * s)];
      full.add(sailGeo(pts, 0.9 * s, V(1, 0, 0)), MAT.sailM());
      for (let k = 1; k < 7; k++) { const v = k / 7, a = pts[0].clone().lerp(pts[3], v), b2 = pts[1].clone().lerp(pts[2], v); full.add(rod(a.add(V(0.5 * s * Math.sin(Math.PI * v), 0, 0)), b2.add(V(0.5 * s * Math.sin(Math.PI * v), 0, 0)), 0.06 * s, 5), col("#3a2a20")); }
      // furled: the battened sail stacked low on the boom
      limp.add(box(x0, y0 + 1.2 * s, z + w * 0.3 * s, 0.6 * s, 2.4 * s, w * 1.05 * s, 1), MAT.sailM());
    }
    seats.push(V(0, deckY, -o.L * 0.15), V(-1.5 * s, deckY, o.L * 0.1), V(0, deckY + 2.6 * s, o.L * 0.36));
  } else {
    body.add(box(0, deckY + 0.7 * s, o.L * 0.36, o.B * 0.7, 1.4 * s, o.L * 0.22, 1), MAT.teakD());
    for (const [z, h, w] of [[-o.L * 0.18, 13, 7], [o.L * 0.15, 10, 5.5]] as const) {
      const top = mast(z, h * s, 0.6 * s);
      const yT = top.y - 0.6 * s, yB = deckY + 2.5 * s;
      body.add(rod(V(-w * 0.55 * s, yT, z - 0.6 * s), V(w * 0.55 * s, yT, z - 0.6 * s), 0.08 * s), MAT.teakD());
      full.add(sailGeo([V(-w * 0.5 * s, yT, z - 0.5 * s), V(w * 0.5 * s, yT, z - 0.5 * s), V(w * 0.55 * s, yB, z - 0.5 * s), V(-w * 0.55 * s, yB, z - 0.5 * s)], 1.6 * s, V(0, 0, -1)), MAT.sailI());
      limp.add(sailGeo([V(-w * 0.5 * s, yT, z - 0.5 * s), V(w * 0.5 * s, yT, z - 0.5 * s), V(w * 0.5 * s, yT - 3 * s, z - 0.5 * s), V(-w * 0.5 * s, yT - 3 * s, z - 0.5 * s)], 0.2 * s, V(0, 0, -1), 0.4 * s), MAT.sailI());
    }
    seats.push(V(0, deckY, -o.L * 0.3), V(1.4 * s, deckY, 0), V(0, deckY + 1.4 * s, o.L * 0.36));
  }
  // a plain pennant at the masthead (no national or religious emblem)
  const fy = deckY + (kind === "junk" ? 18 : kind === "dhow" ? 13 : 13) * s;
  const pz = kind === "junk" ? o.L * 0.02 : kind === "dhow" ? -o.L * 0.08 - 1.2 * s : -o.L * 0.18 - 0.6 * s;
  full.add(sailGeo([V(0, fy + 0.6 * s, pz), V(0, fy, pz - 3.2 * s), V(0, fy - 0.6 * s, pz)], 0.25 * s, V(1, 0, 0)), lam("pennantR", () => ({ color: "#c8452e", side: THREE.DoubleSide })));
  limp.add(sailGeo([V(0, fy + 0.5 * s, pz), V(0.1, fy - 2.4 * s, pz + 0.4 * s), V(0, fy - 0.5 * s, pz)], 0.05 * s, V(1, 0, 0)), lam("pennantR", () => ({ color: "#c8452e", side: THREE.DoubleSide })));
  body.build(g);
  const F = full.build(new THREE.Group()), Lm = limp.build(new THREE.Group());
  for (const grp of [F, Lm]) grp.traverse((o) => { (o as THREE.Mesh).receiveShadow = false; });
  g.add(F, Lm);
  return { g, full: F, limp: Lm, seats, kind, L: o.L };
};

// ---------------- wayang, gamelan ----------------
const KELIR_GLOW = new THREE.MeshBasicMaterial({ color: new THREE.Color("#ffd49a").multiplyScalar(1.15), side: THREE.DoubleSide });
/** the kelir: a white cloth screen in a carved wooden frame over a banana-trunk log; blencong lamp behind */
export const kelir = (b: Batch, x: number, y: number, z: number, yaw: number) => {
  const M = m4(x, y, z, yaw), W = 6, H = 2.6, Y0 = 0.7;
  b.add(box(0, Y0 + H / 2, 0, W, H, 0.04), KELIR_GLOW, M);
  for (const sx of [-1, 1]) b.add(box(sx * (W / 2 + 0.08), (Y0 + H + 0.3) / 2, 0, 0.16, Y0 + H + 0.3, 0.16, 1), MAT.teakD(), M);
  b.add(box(0, Y0 + H + 0.12, 0, W + 0.5, 0.24, 0.18, 1), MAT.teakD(), M);
  b.add(box(0, Y0 - 0.06, 0, W + 0.3, 0.12, 0.12, 1), MAT.teakD(), M);
  b.add(cyl(0.22, 0.22, W + 0.4, 10).applyMatrix4(new THREE.Matrix4().makeRotationZ(Math.PI / 2)).translate(0, 0.25, 0.1), col("#8fa65a"), M); // gedebog
  // carved top crest
  b.add(frustum4(1.4, 0.2, 0.6).applyMatrix4(new THREE.Matrix4().makeScale(1, 1, 0.15)).translate(0, Y0 + H + 0.24, 0), col("#b0802e"), M);
};
/** gamelan: saron (bronze bars on a carved trough), bonang (two rows of pot gongs), the big hanging gong, kendang */
export const gamelan = (b: Batch, x: number, y: number, z: number, yaw: number) => {
  const M = m4(x, y, z, yaw), bronze = lam("bronze", () => ({ color: "#c79a3c" })), wood = col("#7a2f22"), gold = col("#d1a447");
  for (const [sx, sz] of [[-2.2, 0], [-0.6, 0], [1.0, 0]] as const) { // three saron
    b.add(box(sx, 0.18, sz, 1.2, 0.36, 0.42, 1), wood, M);
    for (let k = 0; k < 7; k++) b.add(box(sx - 0.48 + k * 0.16, 0.38, sz, 0.12, 0.04, 0.34), bronze, M);
  }
  // bonang: frame with 2 x 6 pot gongs
  b.add(box(0, 0.32, -1.5, 2.6, 0.12, 0.9, 1), wood, M);
  for (let r = 0; r < 2; r++) for (let k = 0; k < 6; k++) {
    const px = -1.05 + k * 0.42, pz = -1.5 + (r ? 0.22 : -0.22);
    b.add(cyl(0.16, 0.18, 0.12, 10).translate(px, 0.44, pz), bronze, M);
    b.add(new THREE.SphereGeometry(0.06, 8, 5).toNonIndexed().translate(px, 0.52, pz), bronze, M);
  }
  // gong ageng in its carved frame
  for (const sx of [-1, 1]) b.add(box(2.8 + sx * 0.9, 1.1, -1.4, 0.18, 2.2, 0.18, 1), wood, M);
  b.add(box(2.8, 2.25, -1.4, 2.2, 0.25, 0.22, 1), gold, M);
  b.add(cyl(0.8, 0.8, 0.1, 24).applyMatrix4(new THREE.Matrix4().makeRotationX(Math.PI / 2)).translate(2.8, 1.25, -1.4), bronze, M);
  b.add(new THREE.SphereGeometry(0.14, 10, 6).toNonIndexed().translate(2.8, 1.25, -1.33), bronze, M);
  b.add(cyl(0.22, 0.18, 0.7, 12).applyMatrix4(new THREE.Matrix4().makeRotationZ(Math.PI / 2)).translate(-2.9, 0.24, -1.3), col("#9a6a3a"), M); // kendang
  b.add(box(0, 0.01, -0.8, 7.2, 0.02, 3.4), lam("tikar", () => ({ color: "#c9a96a" })), M); // mat
};

/** village wedding dais (pelaminan): a low platform, a carved backdrop in red and gold, janur kuning (young
 *  coconut-leaf) arches on bamboo poles at both sides */
export const pelaminan = (b: Batch, x: number, y: number, z: number, yaw: number) => {
  const M = m4(x, y, z, yaw), A = (g: THREE.BufferGeometry, m: THREE.Material) => b.add(g, m, M);
  A(box(0, 0.2, 0, 3.6, 0.4, 2.2, 1), MAT.teak());
  A(box(0, 0.42, 0, 3.4, 0.04, 2.0), col("#a8302a"));
  A(box(0, 1.6, -1.0, 3.8, 2.4, 0.12, 2), MAT.batikRoyal());
  A(box(0, 2.9, -1.0, 4.2, 0.3, 0.18, 1), col("#c9a24a"));
  A(box(0, 0.5, -0.75, 1.8, 0.16, 0.5, 1), col("#7a2e2a")); // low cushion behind the couple
  for (const sx of [-1, 1]) {
    A(cyl(0.06, 0.05, 3.6, 6).translate(sx * 1.95, 1.8, 0.6), col("#d6c27a"));
    for (let k = 0; k < 9; k++) { // drooping janur fronds from the pole top
      const a = (k / 9) * Math.PI * 2, L = 0.9;
      const lf = plan([[0, 0], [0.06, L * 0.4], [0, L], [-0.06, L * 0.4]], -0.01, 0.01);
      lf.applyMatrix4(new THREE.Matrix4().makeRotationX(1.9 + 0.3 * (k % 2)));
      A(lf.applyMatrix4(m4(sx * 1.95, 3.55, 0.6, a)), col("#e8d36a"));
    }
  }
};

// ---------------- modern ----------------
/** modern grand mosque: square prayer hall with arched windows, a large dome on a drum, one tall minaret */
export const grandMosque = (b: Batch, x: number, y: number, z: number, yaw: number) => {
  const M = m4(x, y, z, yaw), A = (g: THREE.BufferGeometry, m: THREE.Material) => b.add(g, m, M), wall = MAT.white();
  A(box(0, 1, 0, 70, 2, 70, 4), col("#d9d2c4"));
  A(box(0, 2 + 9, 0, 52, 18, 52, 4), wall);
  for (let f = 0; f < 4; f++) { // arched window bays
    const R = new THREE.Matrix4().makeRotationY((f * Math.PI) / 2);
    for (let k = -3; k <= 3; k++) {
      const g = quad(V(k * 6.5 - 1.6, 5, 26.02), V(k * 6.5 + 1.6, 5, 26.02), V(k * 6.5 + 1.6, 14, 26.02), V(k * 6.5 - 1.6, 14, 26.02)).applyMatrix4(R);
      A(g, unlit("#3c5a7c"));
      A(new THREE.CircleGeometry(1.6, 12, 0, Math.PI).toNonIndexed().translate(k * 6.5, 14, 26.03).applyMatrix4(R), unlit("#3c5a7c"));
    }
  }
  A(box(0, 20.6, 0, 54, 1.2, 54, 4), col("#e8e2d6"));
  A(cyl(17, 17, 6, 24).translate(0, 24, 0), wall);
  A(new THREE.SphereGeometry(18, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2).toNonIndexed().translate(0, 27, 0), lam("domeM", () => ({ color: "#d9dee6" })));
  A(cyl(0.5, 0.2, 4, 8).translate(0, 47, 0), col("#d8b24a"));
  A(new THREE.TorusGeometry(1.1, 0.24, 6, 18, Math.PI * 1.25).toNonIndexed().rotateZ(Math.PI * 0.875).translate(0, 50.1, 0), col("#d8b24a"));
  A(new THREE.SphereGeometry(0.8, 10, 6).toNonIndexed().translate(0, 45.6, 0), col("#d8b24a"));
  const mx = 44, mz = -20; // minaret
  A(cyl(2.6, 2.2, 66, 12).translate(mx, 33, mz), wall);
  for (const hy of [30, 52]) A(cyl(3.6, 3.6, 1.2, 12).translate(mx, hy, mz), col("#e8e2d6"));
  A(new THREE.ConeGeometry(2.4, 7, 12).toNonIndexed().translate(mx, 69.5, mz), lam("domeM", () => ({ color: "#d9dee6" })));
  A(new THREE.TorusGeometry(0.7, 0.16, 6, 16, Math.PI * 1.25).toNonIndexed().rotateZ(Math.PI * 0.875).translate(mx, 73.7, mz), col("#d8b24a"));
};
/** soto stall (warung): wooden cart with a glass case, steaming pot, a blue tarp over a table and plastic stools */
export const warung = (b: Batch, x: number, y: number, z: number, yaw: number) => {
  const M = m4(x, y, z, yaw), A = (g: THREE.BufferGeometry, m: THREE.Material) => b.add(g, m, M);
  A(box(0, 0.9, 0, 2.2, 0.8, 1.0, 1), col("#2f7a58"));
  A(box(0, 1.55, 0, 2.2, 0.5, 1.0, 1), lam("glassW", () => ({ color: "#cfe6ee", transparent: true, opacity: 0.6 })));
  A(box(0, 1.82, 0, 2.3, 0.06, 1.1, 1), col("#245e46"));
  for (const sx of [-0.9, 0.9]) A(cyl(0.3, 0.3, 0.08, 12).applyMatrix4(new THREE.Matrix4().makeRotationX(Math.PI / 2)).translate(sx, 0.32, 0.52), col("#3a3a3a"));
  A(cyl(0.32, 0.3, 0.42, 14).translate(0.55, 2.06, 0), lam("potM", () => ({ color: "#b9bec4" })));
  A(cyl(0.3, 0.3, 0.02, 14).translate(0.55, 2.27, 0), col("#d7a84a")); // broth surface
  for (const sx of [-1, 1]) A(cyl(0.04, 0.04, 2.7, 6).translate(sx * 2.4 + 0.6, 1.35, -0.6), col("#8d8d8d"));
  A(box(0.6, 2.66, 1.0, 5.2, 0.05, 3.4).rotateX(-0.12), lam("tarp", () => ({ color: "#3f78c4", side: THREE.DoubleSide })));
  A(box(0.6, 0.75, 2.2, 2.6, 0.06, 0.9, 1), col("#d9c19a"));
  for (const [sx, c] of [[-0.6, "#d8453a"], [0.6, "#3a77c8"], [1.8, "#d8453a"]] as const) for (const sz of [1.4, 3.0]) A(cyl(0.18, 0.2, 0.45, 10).translate(sx, 0.225, sz), col(c));
  for (const sx of [-0.2, 0.6, 1.4]) A(cyl(0.12, 0.08, 0.08, 12).translate(sx, 0.82, 2.2), col("#f4f1ea"));
};
export { mul };

// ======================================================================== Clove Island props
/** clove tree (Syzygium aromaticum): straight grey trunk, dense conical evergreen crown, clusters of pink-red buds */
export const cloveTree = (b: Batch, x: number, y: number, z: number, h: number, buds = true, seed = 1) => {
  const rr = (k: number) => { const v = Math.sin(seed * 91.7 + k * 13.3) * 4375.85; return v - Math.floor(v); };
  b.add(cyl(0.22 * h / 10, 0.14 * h / 10, h * 0.45, 7).translate(x, y + h * 0.22, z), col("#7d7268"));
  const lv = [col("#2f6e3a"), col("#3a7d40"), col("#2a6334")];
  // egg-shaped, lumpy canopy (real clove trees are dense ovals), buds in small clusters at the outer twigs
  const blobs: [number, number, number, number][] = [[0, 0.52, 0, 0.27], [0.15, 0.46, 0.05, 0.2], [-0.14, 0.47, -0.06, 0.2], [0.02, 0.66, 0.1, 0.23], [-0.06, 0.64, -0.12, 0.21], [0.05, 0.8, 0, 0.17], [0.13, 0.62, -0.1, 0.16], [-0.13, 0.6, 0.12, 0.16]];
  blobs.forEach(([dx, dy, dz, r], i) => b.add(new THREE.IcosahedronGeometry(h * r, 1).toNonIndexed().scale(1, 1.08, 1).translate(x + h * dx + (rr(i) - 0.5) * 0.3, y + h * dy, z + h * dz + (rr(i + 7) - 0.5) * 0.3), lv[i % 3]));
  if (buds) for (let i = 0; i < 9; i++) {
    const a = rr(i + 20) * Math.PI * 2, cy = y + h * (0.58 + 0.24 * rr(i + 40)), r = h * 0.25;
    for (let k = 0; k < 3; k++) b.add(new THREE.IcosahedronGeometry(h * 0.012, 0).toNonIndexed().translate(x + Math.cos(a) * r + (k - 1) * h * 0.012, cy + (k % 2) * h * 0.014, z + Math.sin(a) * r), col(k === 1 ? "#e0a050" : "#c9503f"));
  }
};
/** an ancient clove tree (the Afo legend): massive gnarled trunk, wide spreading crown */
export const oldCloveTree = (b: Batch, x: number, y: number, z: number) => {
  const trunk = col("#6e645a");
  for (let k = 0; k < 4; k++) b.add(rod(V(x + (k - 1.5) * 0.5, y, z + (k % 2) * 0.4), V(x + (k - 1.5) * 0.25, y + 9, z), 0.7 - 0.08 * k, 8), trunk);
  for (let k = 0; k < 6; k++) { const a = k * 1.05; b.add(rod(V(x, y + 8, z), V(x + Math.cos(a) * 6, y + 13 + (k % 2) * 2, z + Math.sin(a) * 6), 0.35, 6), trunk); }
  for (let i = 0; i < 14; i++) { const a = i * 0.45, r = 4 + (i % 3) * 2.2; b.add(new THREE.IcosahedronGeometry(3.4 + (i % 4) * 0.6, 1).toNonIndexed().translate(x + Math.cos(a) * r, y + 15 + (i % 3) * 2.2, z + Math.sin(a) * r), col(i % 2 ? "#2f6a3a" : "#3a7a42")); }
};
/** concave volcanic island: stacked frustums from the sea floor, forest skirts, bare rock summit, a smoke wisp is fx */
export const volcano = (b: Batch, x: number, z: number, r: number, h: number, forest: THREE.Material, rockM: THREE.Material, base = -4) => {
  const prof: [number, number][] = [[1.0, base], [0.78, 0.06], [0.55, 0.2], [0.36, 0.42], [0.22, 0.66], [0.12, 0.88], [0.08, 0.98], [0.06, 1.0]];
  for (let i = 0; i + 1 < prof.length; i++) {
    const [r0, y0] = prof[i], [r1, y1] = prof[i + 1], ya = i === 0 ? base : y0 * h, yb = y1 * h;
    b.add(new THREE.CylinderGeometry(r * r1, r * r0, yb - ya, 36, 1, true).toNonIndexed().translate(x, (ya + yb) / 2, z), i < 4 ? forest : rockM);
  }
};
/** Portuguese fort of coral stone (Gamalama / São João Baptista family): square curtain walls with four angle
 *  bastions, a sea gate, tiled barracks inside, cannon on the walls (Poly Haven cannon_01 placed by the set) */
export const fort = (b: Batch, x: number, y: number, z: number, wall: THREE.Material, roofM: THREE.Material, S = 46, H = 7) => {
  const M = m4(x, y, z, 0), A = (g: THREE.BufferGeometry, m: THREE.Material) => b.add(g, m, M);
  for (const [cx, cz, sx, sz] of [[0, -S / 2, S, 2.2], [0, S / 2, S, 2.2], [-S / 2, 0, 2.2, S], [S / 2, 0, 2.2, S]] as const) {
    if (cz === -S / 2) { A(box(-S / 4 - 1.8, H / 2, cz, S / 2 - 3.6, H, sz, 3), wall); A(box(S / 4 + 1.8, H / 2, cz, S / 2 - 3.6, H, sz, 3), wall); A(box(0, H - 1.0, cz, 7.2, 2.0, sz, 3), wall); }
    else A(box(cx, H / 2, cz, sx, H, sz, 3), wall);
    for (let k = -S / 2 + 1.2; k < S / 2; k += 2.4) { // crenellations
      const px = sx > sz ? cx + k : cx, pz = sx > sz ? cz : cz + k;
      A(box(px, H + 0.45, pz, sx > sz ? 1.2 : sx + 0.2, 0.9, sx > sz ? sz + 0.2 : 1.2, 3), wall); // merlon: 1.2 along the wall, wall-thick across
    }
  }
  for (const [bx, bz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]] as const) { // angle bastions (diamond)
    const g = new THREE.CylinderGeometry(7, 7.6, H + 0.6, 4, 1).toNonIndexed().translate(0, (H + 0.6) / 2, 0);
    A(g.applyMatrix4(new THREE.Matrix4().makeTranslation(bx * S / 2, 0, bz * S / 2)), wall);
  }
  b.add(quad(V(-1.6, 0, -S / 2 - 1.15), V(1.6, 0, -S / 2 - 1.15), V(1.6, 4.2, -S / 2 - 1.15), V(-1.6, 4.2, -S / 2 - 1.15)), unlit("#22180f"), M); // gate (faces -z)
  for (const [bx, bz, w, d] of [[-10, 8, 14, 7], [10, 10, 12, 6], [0, -6, 10, 6]] as const) {
    A(box(bx, 2.2, bz, w, 4.4, d, 3), wall);
    A(gable(w, d / 2, 4.4, 6.6, 0.5).applyMatrix4(new THREE.Matrix4().makeTranslation(bx, 0, bz)), roofM);
  }
};
/** kora-kora: the Moluccan war canoe, a long slim hull with outrigger floats on booms, a thatched deck house and
 *  plain banners on poles (no emblems) */
export const korakora = (s = 1) => {
  const g = new THREE.Group(), b = new Batch();
  const H = hullGeo({ L: 22 * s, B: 2.6 * s, D: 1.0 * s, F: 1.1 * s, sheerBow: 1.6 * s, sheerStern: 1.6 * s, transom: 0.02, bowW: 0.02 });
  b.add(H.g, MAT.hullD());
  for (const z of [-6, -2, 2, 6]) b.add(box(0, 1.15 * s, z * s, 9 * s, 0.14 * s, 0.18 * s, 1), MAT.teakD()); // booms
  for (const sx of [-1, 1]) b.add(box(sx * 4.4 * s, 0.3 * s, 0, 0.5 * s, 0.4 * s, 16 * s, 1), col("#6a4a32")); // outrigger floats
  for (const sx of [-1, 1]) b.add(box(sx * 2.6 * s, 1.2 * s, 0, 2.2 * s, 0.08 * s, 15 * s, 1), MAT.teak()); // paddler platforms
  b.add(box(0, 2.0 * s, 1.5 * s, 2.0 * s, 1.6 * s, 5 * s, 1), MAT.teakD());
  b.add(gable(5 * s, 1.4 * s, 2.8 * s, 3.8 * s, 0.4).applyMatrix4(new THREE.Matrix4().makeRotationY(Math.PI / 2)).translate(0, 0, 1.5 * s), MAT.ijuk());
  const banner = lam("bannerY", () => ({ color: "#e2b23c", side: THREE.DoubleSide })), banner2 = lam("bannerR", () => ({ color: "#b83a2c", side: THREE.DoubleSide }));
  for (const [z, m] of [[-9, banner], [9, banner2], [5, banner]] as const) {
    b.add(cyl(0.06 * s, 0.06 * s, 6 * s, 6).translate(0, 4 * s, z * s), MAT.teakD());
    b.add(sailGeo([V(0, 6.8 * s, z * s), V(0, 6.2 * s, z * s + 2.4 * s), V(0, 5.4 * s, z * s)], 0.2 * s, V(1, 0, 0)), m);
  }
  b.build(g);
  return g;
};
/** Portuguese nau / carrack: high castles fore and aft, three masts with plain square sails (no emblems) */
export const carrack = (s = 1) => {
  const g = new THREE.Group(), body = new Batch(), full = new Batch();
  const H = hullGeo({ L: 30 * s, B: 9 * s, D: 3 * s, F: 3.2 * s, sheerBow: 2.6 * s, sheerStern: 4.6 * s, transom: 0.7, bowW: 0.1 });
  body.add(H.g, MAT.hullD());
  const dy = 3.2 * s - 0.15;
  body.add(plan(H.deck, dy - 0.12, dy), MAT.teak());
  body.add(box(0, dy + 2.2 * s, 11 * s, 7.4 * s, 4.4 * s, 8 * s, 1), MAT.teakD()); // aftcastle
  body.add(box(0, dy + 1.6 * s, -11 * s, 6 * s, 3.2 * s, 6 * s, 1), MAT.teakD()); // forecastle
  for (const [z, h, w] of [[-8, 20, 11], [1, 26, 14], [9, 18, 8]] as const) {
    body.add(cyl(0.3 * s, 0.24 * s, h * s, 8).translate(0, dy + (h * s) / 2, z * s), MAT.teakD());
    for (const [yy, ww] of [[0.45, 1], [0.78, 0.7]] as const) {
      const yT = dy + h * s * (yy + 0.17), yB = dy + h * s * (yy - 0.08);
      body.add(rod(V(-w * ww * 0.55 * s, yT, z * s), V(w * ww * 0.55 * s, yT, z * s), 0.12 * s), MAT.teakD());
      full.add(sailGeo([V(-w * ww * 0.5 * s, yT, z * s - 0.2), V(w * ww * 0.5 * s, yT, z * s - 0.2), V(w * ww * 0.55 * s, yB, z * s - 0.2), V(-w * ww * 0.55 * s, yB, z * s - 0.2)], 1.6 * s, V(0, 0, -1)), MAT.sailC());
    }
  }
  body.build(g); const F = full.build(new THREE.Group()); F.traverse((o) => { (o as THREE.Mesh).receiveShadow = false; }); g.add(F);
  return g;
};
/** modern ice-cream van: rounded pastel box, serving hatch with an awning, a giant cone on the roof */
export const iceTruck = (b: Batch, x: number, y: number, z: number, yaw: number) => {
  const M = m4(x, y, z, yaw), A = (g: THREE.BufferGeometry, m: THREE.Material) => b.add(g, m, M);
  A(box(0, 1.7, 0, 2.4, 2.4, 6.0, 1), col("#f6c8d6"));
  A(box(0, 1.15, -3.2, 2.3, 1.3, 1.6, 1), col("#f6c8d6"));
  A(box(0, 1.9, -3.95, 2.0, 0.7, 0.05), col("#9fd0e8")); // windscreen
  A(box(1.21, 2.1, 0.4, 0.05, 1.0, 2.6), unlit("#3a2a30")); // serving hatch
  A(box(1.6, 2.75, 0.4, 0.9, 0.06, 2.9).rotateZ(-0.25), col("#f2e27a"));
  A(box(0, 0.62, 0, 2.5, 0.25, 7.4, 1), col("#e9e4ea"));
  for (const zz of [-3.0, 2.2]) for (const sx of [-1, 1]) A(cyl(0.42, 0.42, 0.3, 14).applyMatrix4(new THREE.Matrix4().makeRotationZ(Math.PI / 2)).translate(sx * 1.2, 0.42, zz), col("#2a2a2c"));
  A(new THREE.ConeGeometry(0.55, 1.6, 14).toNonIndexed().rotateX(Math.PI).translate(0, 3.7, 0.6), col("#d9a65a"));
  A(new THREE.SphereGeometry(0.62, 14, 10).toNonIndexed().translate(0, 4.65, 0.6), col("#f7d3e1"));
  A(new THREE.SphereGeometry(0.15, 8, 6).toNonIndexed().translate(0, 5.25, 0.6), col("#c8352c"));
};
/** merchant's balance scale on a stand (cloves in one pan, gold in the other); tilt in radians */
export const balance = (tilt: number) => {
  const g = new THREE.Group(), b = new Batch(), brassM = lam("brassS", () => ({ color: "#c9a24a" }));
  b.add(cyl(0.05, 0.08, 0.9, 8).translate(0, 0.45, 0), brassM);
  b.add(cyl(0.18, 0.22, 0.05, 12).translate(0, 0.02, 0), brassM);
  b.build(g);
  const beam = new THREE.Group(), bb = new Batch();
  bb.add(box(0, 0, 0, 1.1, 0.04, 0.04), brassM);
  for (const sx of [-1, 1]) {
    for (const k of [-1, 1]) bb.add(rod(V(sx * 0.52, 0, 0), V(sx * 0.52 + k * 0.12, -0.35, 0), 0.006, 4), brassM);
    bb.add(cyl(0.17, 0.13, 0.04, 14).translate(sx * 0.52, -0.37, 0), brassM);
  }
  bb.add(new THREE.SphereGeometry(0.12, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2).toNonIndexed().scale(1, 0.5, 1).translate(-0.52, -0.35, 0), col("#6a3a26")); // cloves
  for (let i = 0; i < 6; i++) bb.add(cyl(0.05, 0.05, 0.012, 10).translate(0.52 + (i % 3 - 1) * 0.05, -0.34 + Math.floor(i / 3) * 0.013, (i % 2) * 0.03), col("#e2b84a"));
  bb.build(beam); beam.position.y = 0.9; beam.rotation.z = tilt; g.add(beam);
  return g;
};
/** tarps of drying cloves (brown carpet) on a village road */
export const cloveTarp = (b: Batch, x: number, y: number, z: number, w: number, d: number, yaw: number, m: THREE.Material) => {
  b.add(box(0, 0.015, 0, w + 0.3, 0.02, d + 0.3).applyMatrix4(m4(x, y, z, yaw)), col("#3a6fb5"));
  b.add(box(0, 0.04, 0, w, 0.03, d, 1).applyMatrix4(m4(x, y, z, yaw)), m);
};
