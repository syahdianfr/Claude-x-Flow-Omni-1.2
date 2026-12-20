// The 1000 cc inline four: castings (cut open by a clipping plane, with a
// section colour where they are cut), the parts that move, and the drive to
// the gearbox. Built in the engine's own frame (crank on Z, cylinders up +Y),
// then leaned forward by TILT.
import * as THREE from "three";
import { Brush, Evaluator, SUBTRACTION } from "three-bvh-csg";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import {
  TILT, CRANK, BORE, CRANK_R, PIN_TO_CROWN, PISTON_SKIRT, DECK, RIDGE, CYL_Z, PHASE, VALVES, VALVE_REACH, CAM_BASE,
  HEAD_TOP, COVER_TOP, BLOCK, CHAIN_Z, CRANK_SPROCKET, CAM_SPROCKET, PRIMARY_Z, ROTOR_Z, INPUT, OUTPUT, PRIMARY,
  GEARBOX_Z, RATIOS, SPROCKET, toLocal, slider, liftCurve, INTAKE_PEAK, EXHAUST_PEAK, roofY,
} from "./layout.js";
import { mesh, lathe, roundedBox, helixCurve } from "./geo.js";
import { extrudeXY, extrudeXZ, circlePts, roundRectPts, gearPts, sprocketPts, chainLoop } from "./shapes.js";
import { ghostMaterial } from "./mats.js";

const deg = Math.PI / 180;
const V3 = (a) => new THREE.Vector3(a[0], a[1], a[2] ?? 0);

// ---------- geometry helpers ----------
// closed cylinder (or cone) from point a to point b
function cylBetween(r, a, b, seg = 32, r2 = r) {
  const A = V3(a);
  const d = V3(b).sub(A);
  const len = d.length();
  const g = new THREE.CylinderGeometry(r2, r, len, seg, 1);
  g.translate(0, len / 2, 0);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()));
  g.translate(A.x, A.y, A.z);
  return g;
}
function boxGeo(x0, x1, y0, y1, z0, z1) {
  const g = new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0);
  g.translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
  return g;
}
// a tube with both ends capped, so it is a closed solid
function closedTube(points, radius, tubular = 36, radial = 18) {
  const curve = new THREE.CatmullRomCurve3(points.map(V3), false, "centripetal");
  const tube = new THREE.TubeGeometry(curve, tubular, radius, radial, false).toNonIndexed();
  const raw = new THREE.TubeGeometry(curve, tubular, radius, radial, false);
  const parts = [tube];
  for (const end of [0, 1]) {
    const c = curve.getPointAt(end);
    const out = curve.getTangentAt(end).multiplyScalar(end === 0 ? -1 : 1);
    const base = end === 0 ? 0 : tubular * (radial + 1);
    const pos = [];
    for (let j = 0; j < radial; j++) {
      let a = new THREE.Vector3().fromBufferAttribute(raw.attributes.position, base + j);
      let b = new THREE.Vector3().fromBufferAttribute(raw.attributes.position, base + j + 1);
      const n = a.clone().sub(c).cross(b.clone().sub(c));
      if (n.dot(out) < 0) [a, b] = [b, a];
      pos.push(c.x, c.y, c.z, a.x, a.y, a.z, b.x, b.y, b.z);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute("normal", new THREE.Float32BufferAttribute(Array.from({ length: pos.length / 3 }, () => [out.x, out.y, out.z]).flat(), 3));
    // u runs along the pipe (0 at the start, 1 at the end), as on the tube skins
    g.setAttribute("uv", new THREE.Float32BufferAttribute(Array.from({ length: (pos.length / 3) * 2 }, (_, k) => (k % 2 === 0 ? end : 0)), 2));
    parts.push(g);
  }
  raw.dispose();
  return mergeGeometries(parts);
}
// a pipe with a real wall (outer and inner skin, ring ends): cut open it shows a ring
function pipeSolid(points, rOut, rIn, tubular = 64, radial = 20) {
  const curve = new THREE.CatmullRomCurve3(points.map(V3), false, "centripetal");
  const outer = new THREE.TubeGeometry(curve, tubular, rOut, radial, false);
  const inner = new THREE.TubeGeometry(curve, tubular, rIn, radial, false);
  const ii = inner.index.array;
  for (let k = 0; k < ii.length; k += 3) [ii[k + 1], ii[k + 2]] = [ii[k + 2], ii[k + 1]];
  const n = inner.attributes.normal;
  for (let k = 0; k < n.count; k++) n.setXYZ(k, -n.getX(k), -n.getY(k), -n.getZ(k));
  const parts = [outer.toNonIndexed(), inner.toNonIndexed()];
  for (const end of [0, 1]) {
    const base = end === 0 ? 0 : tubular * (radial + 1);
    const out = curve.getTangentAt(end).multiplyScalar(end === 0 ? -1 : 1);
    const pos = [];
    for (let j = 0; j < radial; j++) {
      const P = (g, k) => new THREE.Vector3().fromBufferAttribute(g.attributes.position, base + k);
      let a = P(outer, j);
      let b = P(outer, j + 1);
      const c = P(inner, j);
      const d = P(inner, j + 1);
      const quad = [a, b, d, a, d, c];
      const nn = b.clone().sub(a).cross(d.clone().sub(a));
      if (nn.dot(out) < 0) quad.splice(0, 6, a, d, b, a, c, d);
      for (const p of quad) pos.push(p.x, p.y, p.z);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute("normal", new THREE.Float32BufferAttribute(Array.from({ length: pos.length / 3 }, () => [out.x, out.y, out.z]).flat(), 3));
    // u runs along the pipe (0 at the start, 1 at the end), as on the tube skins
    g.setAttribute("uv", new THREE.Float32BufferAttribute(Array.from({ length: (pos.length / 3) * 2 }, (_, k) => (k % 2 === 0 ? end : 0)), 2));
    parts.push(g);
  }
  const merged = mergeGeometries(parts);
  outer.dispose();
  inner.dispose();
  return { geometry: merged, curve };
}
// convex hull of 2D points (monotone chain)
function hull(points) {
  const p = [...points].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const cross = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const lower = [];
  for (const q of p) {
    while (lower.length >= 2 && cross(lower[lower.length - 2], lower[lower.length - 1], q) <= 0) lower.pop();
    lower.push(q);
  }
  const upper = [];
  for (const q of [...p].reverse()) {
    while (upper.length >= 2 && cross(upper[upper.length - 2], upper[upper.length - 1], q) <= 0) upper.pop();
    upper.push(q);
  }
  return lower.slice(0, -1).concat(upper.slice(0, -1));
}
const loc2 = (w) => toLocal(w).slice(0, 2); // world side-view point -> engine local x/y

// subtract groups of cutters from a solid; each group is merged into one
// brush, so the cutters within a group must not touch each other
function subtractAll(base, groups) {
  const ev = new Evaluator();
  ev.useGroups = false;
  ev.attributes = ["position", "uv", "normal"];
  const flat = (g) => (g.index ? g.toNonIndexed() : g);
  let a = new Brush(flat(base));
  a.updateMatrixWorld();
  for (const group of groups) {
    if (!group.length) continue;
    const b = new Brush(mergeGeometries(group.map(flat)));
    b.updateMatrixWorld();
    a = ev.evaluate(a, b, SUBTRACTION);
  }
  return a.geometry;
}

// point along a valve axis, s metres up the stem from the valve face
const along = (v, s, z) => [v.seat[0] + v.u[0] * s, v.seat[1] + v.u[1] * s, z];
const valveZ = (i, v, k) => CYL_Z[i] + (k ? 1 : -1) * v.dz; // k = 0 near (left), 1 far

// ---------- the castings ----------
function headGeometry() {
  const prof = [
    [-0.06, DECK], [0.06, DECK], [0.064, 0.212], [0.092, 0.25], [0.092, HEAD_TOP],
    [-0.09, HEAD_TOP], [-0.09, 0.248], [-0.068, 0.206],
  ];
  const base = extrudeXY(prof, [], BLOCK.z0, BLOCK.z1, { bevel: 0.0015, curveSegments: 4 });
  const G = { chamber: [], thread: [], well: [], throat: [], guide: [], bucket: [], portA: [], portB: [], pocket: [], cam: [], tunnel: [] };
  CYL_Z.forEach((z, i) => {
    const ch = new THREE.CylinderGeometry(BORE / 2, BORE / 2, 1, 56, 1);
    const p = ch.attributes.position;
    for (let k = 0; k < p.count; k++) p.setY(k, p.getY(k) > 0 ? roofY(p.getX(k)) : DECK - 0.004);
    ch.translate(0, 0, z);
    ch.computeVertexNormals();
    G.chamber.push(ch);
    G.thread.push(cylBetween(0.0055, [0, RIDGE - 0.004, z], [0, RIDGE + 0.021, z], 20));
    G.well.push(cylBetween(0.0105, [0, RIDGE + 0.019, z], [0, HEAD_TOP + 0.01, z], 28));
    G.pocket.push(boxGeo(-0.076, 0.079, 0.246, HEAD_TOP + 0.01, z - 0.036, z + 0.036));
    for (const [kind, v] of Object.entries(VALVES)) {
      for (const k of [0, 1]) {
        const vz = valveZ(i, v, k);
        G.throat.push(cylBetween(v.head / 2 - 0.002, along(v, -0.003, vz), along(v, 0.009, vz), 28));
        G.guide.push(cylBetween(0.0034, along(v, 0.005, vz), along(v, VALVE_REACH - 0.02, vz), 14));
        G.bucket.push(cylBetween(v.bucket + 0.0006, along(v, VALVE_REACH - 0.034, vz), along(v, VALVE_REACH + 0.03, vz), 28));
        const mid = z + 0.75 * (vz - z);
        const exit = z + 0.45 * (vz - z);
        const path =
          kind === "in"
            ? [along(v, 0.001, vz), along(v, 0.014, vz), [-0.048, 0.2, mid], [-0.074, 0.214, exit], [-0.098, 0.24, exit]]
            : [along(v, 0.001, vz), along(v, 0.013, vz), [0.044, 0.19, mid], [0.08, 0.188, exit]];
        (k ? G.portB : G.portA).push(closedTube(path, kind === "in" ? 0.0118 : 0.0105));
      }
    }
  });
  for (const v of Object.values(VALVES)) G.cam.push(cylBetween(0.0125, [v.cam[0], v.cam[1], BLOCK.z0 + 0.007], [v.cam[0], v.cam[1], BLOCK.z1 + 0.01], 32));
  G.tunnel.push(boxGeo(-0.087, 0.089, DECK - 0.01, HEAD_TOP + 0.01, 0.182, 0.208));
  return subtractAll(base, Object.values(G));
}

function coverGeometries() {
  const arc = (r0, inset) => {
    // outer (inset 0) or inner (inset > 0) line of the cam cover, back to front
    const x0 = -0.09 + inset;
    const x1 = 0.092 - inset;
    const top = COVER_TOP - inset;
    const pts = [[x0, HEAD_TOP], [x0, 0.3]];
    for (let k = 1; k <= 8; k++) {
      const a = Math.PI - (k / 8) * (Math.PI / 2);
      pts.push([x0 + r0 + r0 * Math.cos(a), top - r0 + r0 * Math.sin(a)]);
    }
    for (let k = 0; k <= 8; k++) {
      const a = Math.PI / 2 - (k / 8) * (Math.PI / 2);
      pts.push([x1 - r0 + r0 * Math.cos(a), top - r0 + r0 * Math.sin(a)]);
    }
    pts.push([x1, 0.3], [x1, HEAD_TOP]);
    return pts;
  };
  const outer = arc(0.026, 0);
  const inner = arc(0.021, 0.005);
  const shell = extrudeXY([...outer, ...inner.reverse()], [], BLOCK.z0, BLOCK.z1, { curveSegments: 2 });
  const holes = CYL_Z.map((z) => cylBetween(0.011, [0, COVER_TOP - 0.03, z], [0, COVER_TOP + 0.01, z], 28));
  const cut = subtractAll(shell, [holes]);
  const ends = [
    extrudeXY(outer, [], BLOCK.z0, BLOCK.z0 + 0.006, { curveSegments: 2 }),
    extrudeXY(outer, [], BLOCK.z1 - 0.006, BLOCK.z1, { curveSegments: 2 }),
  ];
  return [cut, ...ends];
}

// the crank chamber: open at the top under the bores, round around the crank
const CHAMBER_R = 0.06;
const NOTCH_X = 0.044;
function notchArc(reverse) {
  const a0 = Math.atan2(Math.sqrt(CHAMBER_R ** 2 - NOTCH_X ** 2), -NOTCH_X); // ~137 deg
  const a1 = Math.atan2(Math.sqrt(CHAMBER_R ** 2 - NOTCH_X ** 2), NOTCH_X) + Math.PI * 2; // ~403 deg
  const pts = [];
  for (let k = 0; k <= 40; k++) {
    const a = a0 + ((a1 - a0) * k) / 40;
    pts.push([CHAMBER_R * Math.cos(a), CHAMBER_R * Math.sin(a)]);
  }
  return reverse ? pts.reverse() : pts;
}
const notchShape = () => [[NOTCH_X, BLOCK.bottom], [-NOTCH_X, BLOCK.bottom], ...notchArc(false)];

function crankcaseOutline() {
  const rear = [[-0.025, 0.36], [-0.05, 0.27], [-0.055, 0.19], [-0.03, 0.15], [0.06, 0.145], [0.13, 0.155], [0.158, 0.19], [0.165, 0.25], [0.15, 0.3]].map(loc2);
  return [
    [BLOCK.x, BLOCK.bottom], [NOTCH_X, BLOCK.bottom], ...notchArc(true), [-NOTCH_X, BLOCK.bottom], [-BLOCK.x, BLOCK.bottom],
    ...rear, [0.078, -0.01], [0.07, 0.03],
  ];
}
const sumpHole = () => roundRectPts(-0.01, 0.175, 0.13, 0.285, 0.02).map(loc2);
const gearboxOutline = () =>
  [[0.05, 0.468], [-0.04, 0.495], [-0.105, 0.47], [-0.16, 0.42], [-0.178, 0.36], [-0.172, 0.29], [-0.135, 0.25], [-0.07, 0.225], [-0.045, 0.24], [-0.043, 0.27], [-0.018, 0.36]].map(loc2);
const gearHole = () => hull([...circlePts(INPUT[0], INPUT[1], 0.045, 40), ...circlePts(OUTPUT[0], OUTPUT[1], 0.066, 48)]).map(loc2);

// ---------- build ----------
export function buildEngine(scene, lib, { castPlane, ghostPlane, pipePlane }) {
  const group = new THREE.Group();
  group.name = "engine";
  group.position.set(...CRANK);
  group.rotation.z = TILT;
  scene.add(group);

  const clip = [castPlane];
  const M = {
    alu: lib.make("alu", { color: "#a2a7ad", flat: "#9da3a9", ph: { id: "white_stucco", repeat: [9, 9], normal: 0.55 }, rough: 0.56, metal: 0.8, env: 0.7, clip, section: true }),
    cover: lib.make("cover", { color: "#2a2d31", flat: "#34383d", ph: { id: "white_stucco", repeat: [9, 9], normal: 0.35 }, rough: 0.38, metal: 0.55, env: 0.8, clip, section: true }),
    piston: lib.make("piston", { color: "#cfd2d6", flat: "#c9cdd2", rough: 0.32, metal: 1, env: 0.8, clip, section: true, sectionColor: "#e8dcc4" }),
    rod: lib.make("rod", { color: "#8e949b", flat: "#7f868e", rough: 0.3, metal: 1, env: 1 }),
    crank: lib.make("crank", { color: "#7a8088", flat: "#6f767e", rough: 0.34, metal: 1, env: 1 }),
    polished: lib.make("polished", { color: "#cfd3d7", flat: "#d4d8dc", rough: 0.3, metal: 1, env: 0.6 }),
    camSteel: lib.make("camSteel", { color: "#8c929a", flat: "#9ca2a9", rough: 0.46, metal: 1, env: 0.38 }),
    valve: lib.make("valve", { color: "#c6c9cd", flat: "#c7cbd0", rough: 0.32, metal: 1, env: 0.75 }),
    valveEx: lib.make("valveEx", { color: "#a79f95", flat: "#a59b8e", rough: 0.3, metal: 1, env: 1 }),
    spring: lib.make("spring", { color: "#3d4147", flat: "#41464d", rough: 0.4, metal: 0.8, env: 0.9 }),
    chain: lib.make("chain", { color: "#5e636b", flat: "#5a6068", rough: 0.38, metal: 1, env: 1 }),
    gear: lib.make("gear", { color: "#9ba1a7", flat: "#939aa2", rough: 0.3, metal: 1, env: 1, emissive: "#ff9a2e" }),
    ceramic: lib.make("ceramic", { color: "#f0eee8", flat: "#ece9e1", rough: 0.32, metal: 0, env: 0.6, clip, section: true, sectionColor: "#ddd6c8" }),
    plugSteel: lib.make("plugSteel", { color: "#b3b7bb", flat: "#aeb2b7", rough: 0.3, metal: 1, env: 1, clip, section: true, sectionColor: "#8d9197" }),
    rubber: lib.make("rubber", { color: "#151618", flat: "#202225", rough: 0.62, metal: 0, env: 0.5, clip, section: true, sectionColor: "#2c2d30" }),
    tb: lib.make("tb", { color: "#8e949a", flat: "#8a9097", ph: { id: "white_stucco", repeat: [12, 12], normal: 0.4 }, rough: 0.45, metal: 0.9, env: 0.9, clip, section: true }),
    pipe: lib.make("pipe", { color: "#b9aa98", flat: "#a89a88", rough: 0.28, metal: 1, env: 1, clip: [pipePlane], section: true, sectionColor: "#8f4a32" }),
  };
  const ghostMat = ghostMaterial(ghostPlane, "#9cc8ff");
  const castMeshes = [];
  const cast = (geometry, material, opts = {}) => {
    const m = mesh(geometry, material, opts);
    castMeshes.push(m);
    return m;
  };

  // block: four bores and the cam chain tunnel
  const block = cast(
    extrudeXZ(
      roundRectPts(-BLOCK.x, BLOCK.z0, BLOCK.x, BLOCK.z1, 0.008),
      [...CYL_Z.map((z) => circlePts(0, z, BORE / 2, 64)), roundRectPts(-0.056, 0.183, 0.058, 0.207, 0.004)],
      BLOCK.bottom,
      DECK,
      { curveSegments: 2 },
    ),
    M.alu,
    { name: "block" },
  );
  let head;
  try {
    head = cast(headGeometry(), M.alu, { name: "head" });
  } catch (err) {
    console.error("head CSG failed", err);
    head = cast(extrudeXY([[-0.06, DECK], [0.06, DECK], [0.092, 0.25], [0.092, HEAD_TOP], [-0.09, HEAD_TOP], [-0.09, 0.248]], [], BLOCK.z0, BLOCK.z1), M.alu, { name: "head" });
  }
  const coverParts = coverGeometries().map((g) => cast(g, M.cover, { name: "camCover" }));
  const crankcase = cast(extrudeXY(crankcaseOutline(), [sumpHole()], BLOCK.z0, BLOCK.z1, { bevel: 0.002, curveSegments: 2 }), M.alu, { name: "crankcase" });
  const gearcase = cast(extrudeXY(gearboxOutline(), [gearHole()], GEARBOX_Z.z0, GEARBOX_Z.z1, { bevel: 0.002, curveSegments: 2 }), M.alu, { name: "gearcase" });
  const plates = [];
  for (const [z0, z1] of [[BLOCK.z0, BLOCK.z0 + 0.007], [-0.097, -0.083], [-0.007, 0.007], [0.083, 0.097], [0.167, 0.181], [BLOCK.z1 - 0.007, BLOCK.z1]]) {
    plates.push(cast(extrudeXY(notchShape(), [circlePts(0, 0, 0.0185, 32)], z0, z1, { curveSegments: 2 }), M.alu, { name: "bulkhead" }));
  }
  // plug tubes between the cams
  const tubes = CYL_Z.map((z) =>
    cast(lathe([[0.0105, 0.24], [0.0122, 0.24], [0.0122, HEAD_TOP + 0.002], [0.0105, HEAD_TOP + 0.002], [0.0105, 0.24]], 32), M.alu, { p: [0, 0, z], name: "plugTube" }),
  );
  // side covers: alternator (left), primary drive and clutch (right)
  const inL = loc2(INPUT);
  const outL = loc2(OUTPUT);
  const stator = cast(extrudeXY(circlePts(0, 0, 0.068, 64), [], -0.232, BLOCK.z0 + 0.001, { bevel: 0.004 }), M.cover, { name: "statorCover" });
  const clutchCover = cast(extrudeXY(hull([...circlePts(0, 0, 0.058, 40), ...circlePts(inL[0], inL[1], 0.092, 56)]), [], BLOCK.z1 - 0.001, 0.262, { bevel: 0.004 }), M.cover, { name: "clutchCover" });
  const dome = lathe([[0, 0], [0.072, 0], [0.068, 0.012], [0.052, 0.022], [0, 0.025]], 56);
  dome.rotateX(Math.PI / 2);
  const clutchDome = cast(dome, M.cover, { p: [inL[0], inL[1], 0.262], name: "clutchDome" });
  group.add(block, head, ...coverParts, crankcase, gearcase, ...plates, ...tubes, stator, clutchCover, clutchDome);

  // spark plugs and stick coils
  const plugs = CYL_Z.map((z) => {
    const g = new THREE.Group();
    g.position.set(0, RIDGE, z);
    g.add(
      cast(cylBetween(0.0012, [0, -0.0035, 0], [0, 0.001, 0], 10), M.plugSteel),
      cast(cylBetween(0.0052, [0, -0.0005, 0], [0, 0.019, 0], 20), M.plugSteel),
      cast(cylBetween(0.0085, [0, 0.019, 0], [0, 0.03, 0], 6), M.plugSteel),
      cast(lathe([[0, 0.03], [0.0058, 0.03], [0.0058, 0.04], [0.0052, 0.043], [0.0058, 0.046], [0.0052, 0.049], [0.0058, 0.052], [0.005, 0.066], [0.0022, 0.068], [0, 0.068]], 24), M.ceramic),
      cast(cylBetween(0.0095, [0, 0.05, 0], [0, COVER_TOP - RIDGE - 0.002, 0], 24), M.rubber),
      cast(roundedBox(0.034, 0.018, 0.03, 0.004), M.rubber, { p: [0.004, COVER_TOP - RIDGE + 0.006, 0] }),
    );
    group.add(g);
    return g;
  });

  // throttle bodies, injectors and fuel rail (intake side, up and back)
  const tbDir = new THREE.Vector2(-0.6, 0.8).normalize();
  const tbN = new THREE.Vector2(tbDir.y, -tbDir.x); // across the bore, toward the head
  const tbBase = [-0.08, 0.225];
  const injTip = [tbBase[0] + tbDir.x * 0.03 - tbN.x * 0.026, tbBase[1] + tbDir.y * 0.03 - tbN.y * 0.026];
  const injDir = new THREE.Vector2(-tbN.x + tbDir.x * 0.6, -tbN.y + tbDir.y * 0.6).normalize();
  const injEnd = [injTip[0] + injDir.x * 0.036, injTip[1] + injDir.y * 0.036];
  const intakeParts = [];
  const tbTurn = Math.atan2(-tbDir.x, tbDir.y);
  CYL_Z.forEach((z) => {
    const b = [tbBase[0] + tbDir.x * 0.075, tbBase[1] + tbDir.y * 0.075];
    const ring = lathe([[0.0215, 0], [0.026, 0], [0.026, 0.075], [0.0215, 0.075], [0.0215, 0]], 40);
    ring.rotateZ(tbTurn).translate(tbBase[0], tbBase[1], z);
    const stack = lathe([[0.0215, 0], [0.025, 0], [0.032, 0.035], [0.037, 0.05], [0.034, 0.052], [0.027, 0.036], [0.0215, 0.004], [0.0215, 0]], 40);
    stack.rotateZ(tbTurn).translate(b[0], b[1], z);
    const plate = cylBetween(0.0205, [tbBase[0] + tbDir.x * 0.045, tbBase[1] + tbDir.y * 0.045, z], [tbBase[0] + tbDir.x * 0.0465, tbBase[1] + tbDir.y * 0.0465, z], 32);
    intakeParts.push(
      cast(ring, M.tb, { name: "throttleBody" }),
      cast(stack, M.cover, { name: "stack" }),
      cast(cylBetween(0.0058, [injTip[0], injTip[1], z], [injEnd[0], injEnd[1], z], 16), M.rubber, { name: "injector" }),
      cast(plate, M.plugSteel),
    );
  });
  intakeParts.push(cast(cylBetween(0.0075, [injEnd[0], injEnd[1], CYL_Z[0] - 0.03], [injEnd[0], injEnd[1], CYL_Z[3] + 0.03], 16), M.tb, { name: "fuelRail" }));
  group.add(...intakeParts);

  // exhaust headers: out of the front of the head, down and under the engine
  const headers = CYL_Z.map((z, i) => {
    const s = (i - 1.5) / 1.5;
    const pts = [[0.058, 0.188, z], [0.1, 0.19, z * 0.98], [0.15, 0.17, z * 0.9], [0.19, 0.1, z * 0.75], [0.2, 0.0, z * 0.55 + 0.01 * s], [0.18, -0.09, z * 0.32], [0.13, -0.17, z * 0.14]].map(([x, y, zz]) => [x, y, zz]);
    const { geometry } = pipeSolid(pts, 0.019, 0.016);
    return cast(geometry, M.pipe, { name: "header" });
  });
  group.add(...headers);

  // ---------- moving parts ----------
  const crank = new THREE.Group();
  crank.name = "crank";
  group.add(crank);
  const cz = (g, z) => (g.translate(0, 0, z), g);
  const crankParts = { near: [] }; // parts in front of the side cut (hidden in that view)
  // main journals between the throws
  for (const [z0, z1] of [[-0.205, -0.158], [-0.112, -0.068], [-0.022, 0.022], [0.068, 0.112], [0.158, 0.245]]) {
    const m = mesh(cylBetween(0.017, [0, 0, z0], [0, 0, z1], 36), M.polished);
    crank.add(m);
    if (z0 < -0.2) crankParts.near.push(m);
  }
  CYL_Z.forEach((z, i) => {
    const a = (90 + PHASE[i]) * deg;
    const pin = [CRANK_R * Math.cos(a), CRANK_R * Math.sin(a)];
    crank.add(mesh(cylBetween(0.0165, [pin[0], pin[1], z - 0.0105], [pin[0], pin[1], z + 0.0105], 32), M.polished));
    // web: counterweight opposite the pin, boss round the pin
    const pts = [];
    for (let k = 0; k <= 24; k++) {
      const b = a + Math.PI - 1.05 + (2.1 * k) / 24;
      pts.push([0.056 * Math.cos(b), 0.056 * Math.sin(b)]);
    }
    pts.push(...circlePts(pin[0], pin[1], 0.0235, 24), ...circlePts(0, 0, 0.026, 24));
    const web = hull(pts);
    for (const side of [-1, 1]) {
      const w = mesh(extrudeXY(web, [], z + side * 0.0105 - (side < 0 ? 0.013 : 0), z + side * 0.0105 + (side > 0 ? 0.013 : 0), { bevel: 0.0012, curveSegments: 2 }), M.crank);
      crank.add(w);
      if (i === 0 && side < 0) crankParts.near.push(w);
    }
  });
  const rotor = mesh(cz(lathe([[0.016, -0.014], [0.062, -0.014], [0.062, 0.014], [0.016, 0.014], [0.016, -0.014]], 48).rotateX(Math.PI / 2), ROTOR_Z), M.spring);
  crank.add(rotor);
  crankParts.near.push(rotor);
  const crankSprocket = mesh(extrudeXY(sprocketPts(CRANK_SPROCKET, 16, 0.0025), [circlePts(0, 0, 0.012, 24)], CHAIN_Z - 0.004, CHAIN_Z + 0.004, { curveSegments: 2 }), M.gear);
  const primaryGear = mesh(extrudeXY(gearPts(PRIMARY.crank, 38, 0.004), [circlePts(0, 0, 0.012, 24)], PRIMARY_Z - 0.007, PRIMARY_Z + 0.007, { curveSegments: 2 }), M.gear);
  crank.add(crankSprocket, primaryGear);

  // connecting rods: outline in X/Y, big end at the origin, small end up +Y
  const rodGeo = (() => {
    const R0 = 0.0245;
    const r1 = 0.012;
    const L = 0.105;
    const pts = [];
    for (let k = 0; k <= 30; k++) {
      const b = (40 - (260 * k) / 30) * deg; // big end, round the bottom
      pts.push([R0 * Math.cos(b), R0 * Math.sin(b)]);
    }
    pts.push([-0.0105, 0.04], [-0.0075, L - 0.018]);
    for (let k = 0; k <= 24; k++) {
      const b = (220 - (260 * k) / 24) * deg; // small end, over the top
      pts.push([r1 * Math.cos(b), L + r1 * Math.sin(b)]);
    }
    pts.push([0.0075, L - 0.018], [0.0105, 0.04]);
    return extrudeXY(pts, [circlePts(0, 0, 0.0167, 36), circlePts(0, L, 0.0092, 24)], -0.0085, 0.0085, { bevel: 0.0008, curveSegments: 2 });
  })();
  const rods = CYL_Z.map((z) => {
    const g = new THREE.Group();
    g.position.z = z;
    g.add(mesh(rodGeo, M.rod));
    group.add(g);
    return g;
  });

  // pistons: crown, ring grooves, hollow skirt, wrist pin
  const crownTop = PIN_TO_CROWN;
  const R = BORE / 2 - 0.0003;
  const pistonGeo = lathe(
    [
      [0, crownTop + 0.0025], [0.012, crownTop + 0.0022], [0.024, crownTop + 0.0012], [R - 0.003, crownTop], [R, crownTop - 0.0015],
      [R, crownTop - 0.004], [R - 0.0015, crownTop - 0.0045], [R - 0.0015, crownTop - 0.0055], [R, crownTop - 0.006],
      [R, crownTop - 0.008], [R - 0.0015, crownTop - 0.0085], [R - 0.0015, crownTop - 0.0095], [R, crownTop - 0.01],
      [R, crownTop - 0.012], [R - 0.0018, crownTop - 0.0125], [R - 0.0018, crownTop - 0.015], [R, crownTop - 0.0155],
      [R, -PISTON_SKIRT], [R - 0.0035, -PISTON_SKIRT], [R - 0.0035, crownTop - 0.0085], [0, crownTop - 0.0085],
    ].reverse(),
    72,
  );
  const pistons = CYL_Z.map((z) => {
    const g = new THREE.Group();
    g.position.z = z;
    g.add(mesh(pistonGeo, M.piston, { name: "piston" }));
    g.add(mesh(cylBetween(0.0088, [0, 0, -0.033], [0, 0, 0.033], 28), M.polished));
    group.add(g);
    return g;
  });

  // valves with their springs and buckets
  const valveGeo = {};
  const bucketGeo = {};
  for (const [kind, v] of Object.entries(VALVES)) {
    const r = v.head / 2;
    valveGeo[kind] = lathe(
      [[0, 0], [r - 0.001, 0], [r, 0.0008], [r - 0.0006, 0.0018], [r * 0.6, 0.004], [0.0045, 0.009], [0.0029, 0.016], [0.0029, VALVE_REACH - 0.021], [0, VALVE_REACH - 0.021]],
      36,
    );
    bucketGeo[kind] = lathe([[0.006, VALVE_REACH - 0.02], [v.bucket, VALVE_REACH - 0.02], [v.bucket, VALVE_REACH], [0, VALVE_REACH], [0, VALVE_REACH - 0.004], [0.006, VALVE_REACH - 0.004], [0.006, VALVE_REACH - 0.02]], 36);
  }
  const retainerGeo = lathe([[0.0035, 0.086], [0.0105, 0.086], [0.0085, 0.091], [0.0035, 0.091], [0.0035, 0.086]], 28);
  const springGeo = new THREE.TubeGeometry(helixCurve(0.0094, 0, 1, 6.5, 300), 300, 0.00135, 8, false);
  const SPRING_BASE = VALVE_REACH - 0.034;
  const valves = [];
  CYL_Z.forEach((z, i) => {
    for (const [kind, v] of Object.entries(VALVES)) {
      for (const k of [0, 1]) {
        const vz = valveZ(i, v, k);
        const frame = new THREE.Group();
        frame.position.set(v.seat[0], v.seat[1], vz);
        frame.rotation.z = -v.side * v.angle;
        const moving = new THREE.Group();
        moving.add(mesh(valveGeo[kind], kind === "in" ? M.valve : M.valveEx), mesh(bucketGeo[kind], M.camSteel), mesh(retainerGeo, M.camSteel));
        const spring = mesh(springGeo, M.spring, { p: [0, SPRING_BASE, 0] });
        frame.add(moving, spring);
        group.add(frame);
        valves.push({ i, kind, k, v, frame, moving, spring });
      }
    }
  });

  // camshafts: lobes shaped so the lift they give is exactly liftCurve()
  const lobeGeo = {};
  for (const [kind, v] of Object.entries(VALVES)) {
    const pts = [];
    for (let k = 0; k < 180; k++) {
      const b = (k / 180) * Math.PI * 2;
      let d = b > Math.PI ? b - Math.PI * 2 : b;
      const beta = d / deg;
      const bump = Math.abs(beta) < 50 ? Math.cos((Math.PI / 2) * (beta / 50)) ** 2 : 0;
      const r = CAM_BASE + v.lift * bump;
      pts.push([r * Math.cos(b), r * Math.sin(b)]);
    }
    lobeGeo[kind] = extrudeXY(pts, [], -0.006, 0.006, { bevel: 0.0006, curveSegments: 2 });
  }
  const cams = {};
  for (const [kind, v] of Object.entries(VALVES)) {
    const g = new THREE.Group();
    g.position.set(v.cam[0], v.cam[1], 0);
    const down = Math.atan2(-v.u[1], -v.u[0]);
    const peak = kind === "in" ? INTAKE_PEAK : EXHAUST_PEAK;
    g.add(mesh(cylBetween(0.011, [0, 0, BLOCK.z0 + 0.008], [0, 0, CHAIN_Z + 0.006], 28), M.camSteel));
    CYL_Z.forEach((z, i) => {
      for (const k of [0, 1]) {
        const lobe = mesh(lobeGeo[kind], M.camSteel, { p: [0, 0, valveZ(i, v, k)] });
        lobe.rotation.z = down + ((PHASE[i] + peak) / 2) * deg;
        g.add(lobe);
      }
    });
    g.add(mesh(extrudeXY(sprocketPts(CAM_SPROCKET, 32, 0.0025), [circlePts(0, 0, 0.011, 24), ...[0, 1, 2, 3].map((q) => circlePts(0.022 * Math.cos(q * Math.PI / 2 + 0.6), 0.022 * Math.sin(q * Math.PI / 2 + 0.6), 0.0065, 18))], CHAIN_Z - 0.004, CHAIN_Z + 0.004, { curveSegments: 2 }), M.gear));
    group.add(g);
    cams[kind] = g;
  }

  // cam chain (links as instances)
  const camLoop = chainLoop([
    [0, 0, CRANK_SPROCKET + 0.0012],
    [VALVES.ex.cam[0], VALVES.ex.cam[1], CAM_SPROCKET + 0.0012],
    [VALVES.in.cam[0], VALVES.in.cam[1], CAM_SPROCKET + 0.0012],
  ]);
  const linkGeo = (pitch, h, w) => {
    const plate = roundedBox(pitch * 1.05, h, 0.0012, h * 0.45, 2);
    const parts = [plate.clone().translate(0, 0, w / 2), plate.clone().translate(0, 0, -w / 2), new THREE.CylinderGeometry(h * 0.36, h * 0.36, w, 10).rotateX(Math.PI / 2).translate(pitch / 2, 0, 0)];
    return mergeGeometries(parts.map((p) => (p.index ? p.toNonIndexed() : p)).map((p) => {
      for (const n of Object.keys(p.attributes)) if (!["position", "normal", "uv"].includes(n)) p.deleteAttribute(n);
      return p;
    }));
  };
  const CAM_PITCH = 0.008;
  const camLinks = Math.round(camLoop.length / CAM_PITCH);
  const camChain = new THREE.InstancedMesh(linkGeo(camLoop.length / camLinks, 0.0055, 0.0075), M.chain, camLinks);
  camChain.castShadow = true;
  camChain.frustumCulled = false;
  group.add(camChain);

  // clutch basket on the gearbox input shaft, and the gearbox
  const clutch = new THREE.Group();
  clutch.position.set(inL[0], inL[1], 0);
  clutch.add(
    mesh(extrudeXY(gearPts(PRIMARY.basket, 68, 0.004), [circlePts(0, 0, 0.02, 24)], PRIMARY_Z - 0.006, PRIMARY_Z + 0.006, { curveSegments: 2 }), M.gear),
    mesh(extrudeXY(gearPts(0.068, 28, 0.006), [circlePts(0, 0, 0.06, 48)], PRIMARY_Z + 0.006, 0.258, { curveSegments: 2 }), M.gear),
    mesh(cylBetween(0.058, [0, 0, PRIMARY_Z + 0.01], [0, 0, 0.255], 40), M.spring),
  );
  group.add(clutch);
  const input = new THREE.Group();
  input.position.set(inL[0], inL[1], 0);
  const output = new THREE.Group();
  output.position.set(outL[0], outL[1], 0);
  input.add(mesh(cylBetween(0.011, [0, 0, -0.125], [0, 0, PRIMARY_Z], 24), M.polished));
  output.add(mesh(cylBetween(0.013, [0, 0, SPROCKET.z - 0.01], [0, 0, 0.2], 24), M.polished));
  const gap = Math.hypot(inL[0] - outL[0], inL[1] - outL[1]);
  RATIOS.forEach((ratio, k) => {
    const rIn = gap / (1 + ratio);
    const rOut = gap - rIn;
    const z = -0.105 + k * 0.053;
    input.add(mesh(extrudeXY(gearPts(rIn, Math.round(rIn / 0.0021), 0.004), [circlePts(0, 0, 0.011, 20)], z - 0.0075, z + 0.0075, { curveSegments: 2 }), M.gear));
    output.add(mesh(extrudeXY(gearPts(rOut, Math.round(rOut / 0.0021), 0.004), [circlePts(0, 0, 0.013, 20)], z - 0.0075, z + 0.0075, { curveSegments: 2 }), M.gear));
  });
  output.add(mesh(extrudeXY(sprocketPts(SPROCKET.front, 16, 0.005), [circlePts(0, 0, 0.013, 20)], SPROCKET.z - 0.004, SPROCKET.z + 0.004, { curveSegments: 2 }), M.gear, { name: "frontSprocket" }));
  group.add(input, output);
  const top = RATIOS[RATIOS.length - 1]; // riding in top gear

  // ghosts of the castings, shown where the casting has been cut away
  const ghosts = castMeshes.map((m) => {
    const g = new THREE.Mesh(m.geometry, ghostMat);
    g.castShadow = false;
    g.receiveShadow = false;
    g.renderOrder = 5;
    m.add(g);
    return g;
  });

  const points = {};
  const tmp = new THREE.Vector3();
  const toW = (x, y, z) => {
    group.updateMatrixWorld();
    return group.localToWorld(tmp.set(x, y, z)).clone();
  };

  const state = { theta: 0, pinY: [0, 0, 0, 0], cycle: [0, 0, 0, 0], output: 0 };
  function update(theta) {
    state.theta = theta;
    crank.rotation.z = -theta * deg;
    CYL_Z.forEach((z, i) => {
      const c = theta - PHASE[i];
      state.cycle[i] = ((c % 720) + 720) % 720;
      const s = slider(c * deg);
      state.pinY[i] = s.pinY;
      pistons[i].position.y = s.pinY;
      rods[i].position.set(s.crankPin[0], s.crankPin[1], z);
      rods[i].rotation.z = s.rodAngle;
    });
    for (const q of valves) {
      const c = theta - PHASE[q.i];
      const lift = q.v.lift * liftCurve(c, q.kind === "in" ? INTAKE_PEAK : EXHAUST_PEAK);
      q.moving.position.y = -lift;
      q.spring.scale.y = 0.086 - lift - SPRING_BASE;
    }
    cams.in.rotation.z = cams.ex.rotation.z = (-theta / 2) * deg;
    // chain: a sprocket turning by angle a moves the chain a * r along the loop
    const camS = -theta * deg * (CRANK_SPROCKET + 0.0012);
    const m4 = new THREE.Matrix4();
    const q4 = new THREE.Quaternion();
    const zAxis = new THREE.Vector3(0, 0, 1);
    for (let k = 0; k < camLinks; k++) {
      const p = camLoop.sample(camS + (k * camLoop.length) / camLinks);
      m4.compose(tmp.set(p.x, p.y, CHAIN_Z), q4.setFromAxisAngle(zAxis, p.angle), new THREE.Vector3(1, 1, 1));
      camChain.setMatrixAt(k, m4);
    }
    camChain.instanceMatrix.needsUpdate = true;
    const basket = theta * deg * (PRIMARY.crank / PRIMARY.basket);
    clutch.rotation.z = basket;
    input.rotation.z = basket;
    output.rotation.z = -basket / top;
    state.output = output.rotation.z;

    // label anchors (world)
    points.piston1 = toW(0, state.pinY[0] + PIN_TO_CROWN, CYL_Z[0]);
    points.rod1 = toW(rods[0].position.x * 0.5, (rods[0].position.y + state.pinY[0]) * 0.5, CYL_Z[0]);
    points.crankPin1 = toW(rods[0].position.x, rods[0].position.y, CYL_Z[0]);
    for (let i = 0; i < 4; i++) points[`cyl${i + 1}`] = toW(0, DECK + 0.02, CYL_Z[i]);
    for (let i = 0; i < 4; i++) points[`crown${i + 1}`] = toW(0, state.pinY[i] + PIN_TO_CROWN, CYL_Z[i]);
  }

  // fixed label anchors (world)
  const iv = valves.find((q) => q.i === 0 && q.kind === "in" && q.k === 0);
  const ev = valves.find((q) => q.i === 0 && q.kind === "ex" && q.k === 0);
  Object.assign(points, {
    plug1: toW(0, RIDGE - 0.003, CYL_Z[0]),
    intakeValve1: toW(...along(iv.v, 0.03, valveZ(0, iv.v, 0))),
    exhaustValve1: toW(...along(ev.v, 0.03, valveZ(0, ev.v, 0))),
    camIn: toW(VALVES.in.cam[0], VALVES.in.cam[1] + 0.02, CYL_Z[1]),
    camEx: toW(VALVES.ex.cam[0], VALVES.ex.cam[1] + 0.02, CYL_Z[1]),
    camChain: toW(VALVES.ex.cam[0] + CAM_SPROCKET * 0.9, VALVES.ex.cam[1] - 0.06, CHAIN_Z),
    crankshaft: toW(0, 0, CYL_Z[1] + 0.045),
    clutch: toW(inL[0], inL[1] + 0.04, 0.262),
    injector1: toW(injTip[0], injTip[1], CYL_Z[0]),
    gearbox: toW(outL[0], outL[1] + 0.03, 0.05),
    frontSprocket: toW(outL[0], outL[1], SPROCKET.z),
  });

  update(0);

  return {
    group,
    update,
    state,
    points,
    ghosts,
    ghostMat,
    castMeshes,
    pistons,
    rods,
    valves,
    crankParts,
    cams,
    camChain,
    clutch,
    input,
    output,
    driveMats: { gear: M.gear },
    toW,
    ratios: { primary: PRIMARY.crank / PRIMARY.basket, top },
    hide: { stator, rotor },
    intake: { injTip, injDir: [-injDir.x, -injDir.y], tbBase, tbDir: [tbDir.x, tbDir.y] },
  };
}
