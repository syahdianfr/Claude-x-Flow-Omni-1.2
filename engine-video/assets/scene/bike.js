// The motorcycle round the engine: a naked 1000 cc sport bike (generic, no
// brand). Twin-spar frame, swingarm, wheels with discs, upside-down fork,
// tank, seat, tail, radiator, exhaust, and the drive chain. Every part can be
// X-rayed: a clipping plane removes the solid and a ghost twin stays behind.
import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { FRONT_AXLE, REAR_AXLE, WHEEL, STEER_HEAD, RAKE, PIVOT, OUTPUT, SPROCKET, toWorld, CYL_Z } from "./layout.js";
import { V, loft, lathe, mesh, roundedBox, helixCurve } from "./geo.js";
import { extrudeXY, circlePts, sprocketPts, chainLoop, roundRectPts } from "./shapes.js";
import { ghostMaterial } from "./mats.js";

const deg = Math.PI / 180;

// A rounded-rectangle tube swept along a path (frame spars, swingarm arms).
function sweepBox(points, w, h, r = 0.008, segs = 60) {
  const curve = new THREE.CatmullRomCurve3(points.map((p) => V(...p)), false, "centripetal");
  const ringPts = roundRectPts(-w / 2, -h / 2, w / 2, h / 2, Math.min(r, w / 2 - 1e-4, h / 2 - 1e-4), 4);
  const rings = [];
  for (let k = 0; k <= segs; k++) {
    const t = k / segs;
    const p = curve.getPointAt(t);
    const tan = curve.getTangentAt(t);
    // the width runs across the bike (Z), the height in the side-view plane
    const ref = Math.abs(tan.z) > 0.9 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 0, 1);
    const side = ref.clone().addScaledVector(tan, -tan.dot(ref)).normalize();
    const nrm = new THREE.Vector3().crossVectors(tan, side).normalize();
    rings.push(ringPts.map(([a, b]) => p.clone().addScaledVector(side, a).addScaledVector(nrm, b)));
  }
  // closed ends
  const c0 = curve.getPointAt(0);
  const c1 = curve.getPointAt(1);
  rings.unshift(ringPts.map(() => c0.clone()));
  rings.push(ringPts.map(() => c1.clone()));
  return loft(rings, { closed: true });
}

// A smooth body (tank, seat, tail) from cross-sections along X.
// sections: [x, yBottom, yTop, halfWidth, zCentre=0]
function bodyLoft(sections, n = 40, squareness = 0.35) {
  const rings = [];
  const ring = ([x, y0, y1, hw, zc = 0]) => {
    const pts = [];
    const cy = (y0 + y1) / 2;
    const hy = (y1 - y0) / 2;
    for (let k = 0; k < n; k++) {
      const a = (k / n) * Math.PI * 2;
      const c = Math.cos(a);
      const s = Math.sin(a);
      const e = 2 / (2 + squareness * 4); // superellipse exponent
      const cz = Math.sign(c) * Math.abs(c) ** e;
      const sy = Math.sign(s) * Math.abs(s) ** e;
      pts.push(V(x, cy + hy * sy, zc + hw * cz));
    }
    return pts;
  };
  const first = sections[0];
  const last = sections[sections.length - 1];
  rings.push(ring([first[0], (first[1] + first[2]) / 2, (first[1] + first[2]) / 2, 0.0001, first[4]]));
  for (const s of sections) rings.push(ring(s));
  rings.push(ring([last[0], (last[1] + last[2]) / 2, (last[1] + last[2]) / 2, 0.0001, last[4]]));
  return loft(rings, { closed: true });
}

function cylBetween(r, a, b, seg = 24, r2 = r) {
  const A = V(...a);
  const d = V(...b).sub(A);
  const len = d.length();
  const g = new THREE.CylinderGeometry(r2, r, len, seg, 1);
  g.translate(0, len / 2, 0);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()));
  g.translate(A.x, A.y, A.z);
  return g;
}

export function buildBike(scene, lib, { bikePlane, bikeGhostPlane, drivePlane, driveGhostPlane }) {
  const root = new THREE.Group();
  root.name = "bike";
  scene.add(root);
  const drive = new THREE.Group();
  drive.name = "drive";
  scene.add(drive);

  const clip = [bikePlane];
  const dclip = [drivePlane];
  // tread grooves on the tyre crown (the lathe's v runs round the section,
  // starting and ending on the crown; u runs round the wheel)
  const treadTex = lib.canvas(1024, 128, (c, w, h) => {
    c.fillStyle = "#808080";
    c.fillRect(0, 0, w, h);
    c.strokeStyle = "#1e1e1e";
    c.lineWidth = 6;
    c.lineCap = "round";
    for (let k = 0; k < 16; k++) {
      const x = (k / 16) * w;
      for (const [y0, y1] of [[2, 15], [h - 2, h - 15]]) {
        c.beginPath();
        c.moveTo(x, y0);
        c.lineTo(x + 34, y1);
        c.lineTo(x + 70, y1 + (y1 > y0 ? 2 : -2));
        c.stroke();
      }
    }
  }, { srgb: false, repeat: [4, 1] });
  const radTex = lib.canvas(256, 256, (c, w, h) => {
    c.fillStyle = "#3a3e44";
    c.fillRect(0, 0, w, h);
    c.strokeStyle = "#16181b";
    c.lineWidth = 2;
    for (let x = 0; x < w; x += 6) {
      c.beginPath();
      c.moveTo(x, 0);
      c.lineTo(x, h);
      c.stroke();
    }
    c.strokeStyle = "#5a5f66";
    c.lineWidth = 3;
    for (let y = 0; y < h; y += 24) {
      c.beginPath();
      c.moveTo(0, y);
      c.lineTo(w, y);
      c.stroke();
    }
  }, { repeat: [6, 3] });

  const mk = (name, spec, d = false) => lib.make(name + (d ? "D" : ""), { ...spec, clip: d ? dclip : clip });
  const B = (d) => ({
    paint: mk("paint", { color: "#0e5361", flat: "#11606f", rough: 0.32, metal: 0.55, physical: true, clearcoat: 1, clearcoatRough: 0.06, env: 1.2 }, d),
    frame: mk("frame", { color: "#1b1d20", flat: "#26292d", rough: 0.36, metal: 0.75, env: 1 }, d),
    plastic: mk("plastic", { color: "#141518", flat: "#1d1f22", rough: 0.55, metal: 0, env: 0.6, ph: { id: "rubberized_track", repeat: [5, 5], normal: 0.12, rough: false } }, d),
    tyre: mk("tyre", { color: "#18191b", flat: "#232427", rough: 0.86, ph: { id: "rubberized_track", repeat: [10, 1], normal: 0.45 }, bumpMap: treadTex, bumpScale: 0.8, env: 0.5 }, d),
    rim: mk("rim", { color: "#18191c", flat: "#24272b", rough: 0.28, metal: 0.65, physical: true, clearcoat: 0.6, clearcoatRough: 0.1, env: 1 }, d),
    disc: mk("disc", { color: "#a3a8ae", flat: "#9aa0a6", rough: 0.32, metal: 1, env: 1 }, d),
    caliper: mk("caliper", { color: "#2a2d31", flat: "#34373c", rough: 0.4, metal: 0.6, env: 0.9 }, d),
    chrome: mk("chrome", { color: "#d3d7db", flat: "#d6d9dc", rough: 0.2, metal: 1, env: 0.75 }, d),
    steel: mk("steel", { color: "#9ca1a7", flat: "#959ba2", rough: 0.3, metal: 1, env: 1 }, d),
    pipe: mk("exhaust", { color: "#b8b0a5", flat: "#a89f93", rough: 0.24, metal: 1, env: 1.1 }, d),
    muffler: mk("muffler", { color: "#7f8389", flat: "#7a7f85", rough: 0.28, metal: 1, env: 1.1 }, d),
    seat: mk("seat", { color: "#3a3a3a", flat: "#2b2b2d", rough: 0.7, ph: { id: "fabric_leather_02", repeat: [3, 3], normal: 0.8, diffuse: true }, env: 0.5 }, d),
    rad: mk("radCore", { color: "#ffffff", flat: "#3c4046", rough: 0.55, metal: 0.6, map: radTex, env: 0.6 }, d),
    lens: mk("lens", { color: "#ffffff", flat: "#dfe6ee", rough: 0.15, metal: 0, emissive: "#eef5ff", emissiveIntensity: 1.4, env: 0.8 }, d),
    tail: mk("tailLamp", { color: "#3a0606", flat: "#8a1010", rough: 0.2, emissive: "#ff2020", emissiveIntensity: 1.2, env: 0.8 }, d),
    chain: mk("driveChain", { color: "#4f545b", flat: "#4b5056", rough: 0.4, metal: 1, env: 1, emissive: "#ff9a2e" }, d),
    sprocket: mk("sprocket", { color: "#8f959c", flat: "#8a9097", rough: 0.32, metal: 1, env: 1, emissive: "#ff9a2e" }, d),
    wheelGlow: mk("rimGlow", { color: "#18191c", flat: "#24272b", rough: 0.28, metal: 0.65, env: 1, emissive: "#ff9a2e" }, d),
  });
  const M = B(false);
  const D = B(true);
  const parts = [];
  const add = (parent, m) => {
    parent.add(m);
    parts.push(m);
    return m;
  };

  // ---------- wheels ----------
  function wheel(R, width, rimW, mats, front) {
    const g = new THREE.Group();
    const rim = WHEEL.rim;
    const hw = width / 2;
    // tyre section: superellipse round the tread, flat-ish sidewalls
    const prof = [];
    const rc = (rim + R) / 2 + 0.006;
    const hr = (R - rim) / 2 - 0.006 + 0.0;
    for (let k = 0; k <= 64; k++) {
      const a = (k / 64) * Math.PI * 2;
      const c = Math.cos(a);
      const s = Math.sin(a);
      prof.push([rc + hr * Math.sign(c) * Math.abs(c) ** 0.7 + (c > 0 ? 0 : 0), hw * Math.sign(s) * Math.abs(s) ** 0.55]);
    }
    const tyreGeo = lathe(prof.map(([r, y]) => [Math.max(rim - 0.004, r), y]), 96);
    tyreGeo.rotateX(Math.PI / 2);
    add(g, mesh(tyreGeo, mats.tyre, { name: "tyre" }));
    // rim barrel with flanges
    const hb = rimW / 2;
    const barrel = lathe([[rim - 0.012, -hb], [rim + 0.008, -hb - 0.002], [rim + 0.01, -hb + 0.006], [rim - 0.008, -hb + 0.012], [rim - 0.012, hb - 0.012], [rim + 0.01, hb - 0.006], [rim + 0.008, hb + 0.002], [rim - 0.012, hb], [rim - 0.016, 0], [rim - 0.012, -hb]], 96);
    barrel.rotateX(Math.PI / 2);
    add(g, mesh(barrel, mats.rim));
    // five split spokes
    const spokeGeo = extrudeXY([[-0.0075, 0.05], [-0.0042, rim - 0.012], [0.0042, rim - 0.012], [0.0075, 0.05]], [], -0.011, 0.011, { bevel: 0.003, curveSegments: 2 });
    for (let k = 0; k < 5; k++) {
      for (const off of [-0.12, 0.12]) {
        const m = add(g, mesh(spokeGeo, mats.rim));
        m.rotation.z = (k / 5) * Math.PI * 2 + off;
      }
    }
    add(g, mesh(cylBetween(0.055, [0, 0, -hw * 0.55], [0, 0, hw * 0.55], 40), mats.rim));
    add(g, mesh(cylBetween(0.012, [0, 0, -hw * 0.75 - 0.02], [0, 0, hw * 0.75 + 0.02], 20), mats.steel));
    // brake discs
    const discR = front ? 0.16 : 0.11;
    const holes = [];
    for (let k = 0; k < (front ? 24 : 16); k++) {
      const a = (k / (front ? 24 : 16)) * Math.PI * 2;
      const rr = discR - 0.022 - (k % 2) * 0.012;
      holes.push(circlePts(rr * Math.cos(a), rr * Math.sin(a), 0.0035, 10));
    }
    const discGeo = extrudeXY(circlePts(0, 0, discR, 96), [circlePts(0, 0, discR - 0.042, 64), ...holes], -0.0025, 0.0025, { curveSegments: 2 });
    const carrier = extrudeXY(circlePts(0, 0, discR - 0.04, 64), [circlePts(0, 0, 0.05, 40), ...[0, 1, 2, 3, 4].map((k) => circlePts(0.075 * Math.cos(k * 1.2566 + 0.6), 0.075 * Math.sin(k * 1.2566 + 0.6), 0.018, 20))], -0.003, 0.003, { curveSegments: 2 });
    for (const z of front ? [-0.076, 0.076] : [0.098]) {
      add(g, mesh(discGeo, mats.disc, { p: [0, 0, z] }));
      add(g, mesh(carrier, mats.caliper, { p: [0, 0, z + Math.sign(z) * 0.004] }));
    }
    return g;
  }

  const front = wheel(WHEEL.front, 0.12, 0.09, M, true);
  front.position.set(FRONT_AXLE[0], FRONT_AXLE[1], 0);
  root.add(front);
  const rear = wheel(WHEEL.rear, 0.19, 0.152, D, false);
  rear.position.set(REAR_AXLE[0], REAR_AXLE[1], 0);
  drive.add(rear);
  const rearSprocket = add(drive, mesh(extrudeXY(sprocketPts(SPROCKET.rear, 43, 0.005), [circlePts(0, 0, 0.06, 48), ...[0, 1, 2, 3, 4, 5].map((k) => circlePts(0.082 * Math.cos(k * 1.0472), 0.082 * Math.sin(k * 1.0472), 0.012, 20))], SPROCKET.z - 0.004, SPROCKET.z + 0.004, { curveSegments: 2 }), D.sprocket, { name: "rearSprocket" }));
  rearSprocket.position.set(REAR_AXLE[0], REAR_AXLE[1], 0);

  // calipers
  const axisDir = new THREE.Vector2(-Math.sin(RAKE), Math.cos(RAKE)); // up the fork
  for (const z of [-0.076, 0.076]) {
    const c = add(root, mesh(roundedBox(0.035, 0.11, 0.03, 0.01), M.caliper, { p: [FRONT_AXLE[0] - 0.13, FRONT_AXLE[1] + 0.06, z + Math.sign(z) * 0.022] }));
    c.rotation.z = -0.5;
  }
  add(drive, mesh(roundedBox(0.07, 0.035, 0.03, 0.01), D.caliper, { p: [REAR_AXLE[0] + 0.02, REAR_AXLE[1] - 0.095, 0.115] }));

  // ---------- fork, clamps, bars, cockpit ----------
  const forkTop = [FRONT_AXLE[0] + axisDir.x * 0.635, FRONT_AXLE[1] + axisDir.y * 0.635];
  const at = (s) => [FRONT_AXLE[0] + axisDir.x * s, FRONT_AXLE[1] + axisDir.y * s];
  for (const z of [-0.105, 0.105]) {
    add(root, mesh(cylBetween(0.0285, [...at(0.27), z], [...at(0.655), z], 32), M.frame, { name: "forkOuter" }));
    add(root, mesh(cylBetween(0.0215, [...at(0.05), z], [...at(0.29), z], 32), M.chrome, { name: "forkInner" }));
    add(root, mesh(roundedBox(0.07, 0.11, 0.05, 0.012), M.frame, { p: [...at(0.02), z] }));
  }
  for (const [s, th] of [[0.47, 0.03], [0.625, 0.022]]) {
    const p = at(s);
    const clamp = add(root, mesh(roundedBox(0.11, th, 0.29, 0.012), M.frame, { p: [p[0] - 0.028, p[1], 0] }));
    clamp.rotation.z = RAKE;
  }
  const bars = [];
  for (const sz of [-1, 1]) {
    const a = at(0.6);
    bars.push(add(root, mesh(cylBetween(0.011, [a[0], a[1], sz * 0.12], [a[0] - 0.07, a[1] - 0.02, sz * 0.33], 16), M.frame)));
    add(root, mesh(cylBetween(0.017, [a[0] - 0.045, a[1] - 0.013, sz * 0.26], [a[0] - 0.072, a[1] - 0.021, sz * 0.34], 16), M.plastic));
  }
  const dash = add(root, mesh(roundedBox(0.03, 0.09, 0.15, 0.008), M.plastic, { p: [forkTop[0] + 0.03, forkTop[1] + 0.06, 0] }));
  dash.rotation.z = 0.5;
  // headlight nose: one wide LED bar
  const nose = add(root, mesh(bodyLoft([[0.625, 0.83, 0.87, 0.04], [0.6, 0.81, 0.9, 0.08], [0.53, 0.79, 0.92, 0.11], [0.47, 0.8, 0.9, 0.09]], 32, 0.5), M.paint, { name: "nose" }));
  void nose;
  add(root, mesh(roundedBox(0.012, 0.018, 0.14, 0.006), M.lens, { p: [0.612, 0.858, 0] }));

  // ---------- frame ----------
  const spars = [];
  for (const sz of [-1, 1]) {
    const path = [
      [STEER_HEAD[0] - 0.01, STEER_HEAD[1] - 0.06, sz * 0.07],
      [0.34, 0.79, sz * 0.16],
      [0.22, 0.735, sz * 0.235],
      [0.08, 0.69, sz * 0.245],
      [-0.06, 0.63, sz * 0.24],
      [-0.165, 0.565, sz * 0.215],
      [-0.215, 0.48, sz * 0.2],
      [-0.225, 0.36, sz * 0.2],
      [-0.205, 0.27, sz * 0.2],
    ];
    spars.push(add(root, mesh(sweepBox(path, 0.034, 0.095, 0.01, 80), M.frame, { name: "spar" })));
    // down tube to the engine's front mount
    const mount = toWorld([0.08, 0.12, sz * 0.2]);
    add(root, mesh(sweepBox([[0.34, 0.77, sz * 0.15], [0.3, 0.66, sz * 0.19], mount], 0.026, 0.04, 0.008, 30), M.frame));
    // swingarm pivot bolt head
    add(root, mesh(cylBetween(0.016, [PIVOT[0], PIVOT[1], sz * 0.215], [PIVOT[0], PIVOT[1], sz * 0.232], 6), M.steel));
  }
  add(root, mesh(cylBetween(0.032, [STEER_HEAD[0] + 0.02, STEER_HEAD[1] - 0.12, 0], [STEER_HEAD[0] - 0.035, STEER_HEAD[1] + 0.005, 0], 32), M.frame, { name: "steeringHead" }));
  // subframe under the seat
  for (const sz of [-1, 1]) {
    add(root, mesh(sweepBox([[-0.17, 0.6, sz * 0.2], [-0.35, 0.72, sz * 0.13], [-0.62, 0.82, sz * 0.08]], 0.016, 0.022, 0.006, 30), M.frame));
    add(root, mesh(sweepBox([[-0.21, 0.42, sz * 0.2], [-0.4, 0.62, sz * 0.12], [-0.6, 0.78, sz * 0.08]], 0.014, 0.018, 0.006, 30), M.frame));
  }

  // ---------- swingarm and shock (part of the drive group) ----------
  for (const sz of [-1, 1]) {
    add(drive, mesh(sweepBox([[PIVOT[0], PIVOT[1], sz * 0.18], [PIVOT[0] - 0.12, PIVOT[1] - 0.004, sz * 0.13], [-0.45, 0.36, sz * 0.122], [REAR_AXLE[0] + 0.03, REAR_AXLE[1] + 0.01, sz * 0.12]], 0.03, 0.08, 0.01, 50), D.frame, { name: "swingarm" }));
    add(drive, mesh(cylBetween(0.02, [REAR_AXLE[0], REAR_AXLE[1], sz * 0.105], [REAR_AXLE[0], REAR_AXLE[1], sz * 0.142], 20), D.steel));
  }
  add(drive, mesh(sweepBox([[-0.33, 0.39, -0.13], [-0.33, 0.41, 0], [-0.33, 0.39, 0.13]], 0.05, 0.05, 0.01, 20), D.frame));
  add(drive, mesh(cylBetween(0.02, [PIVOT[0], PIVOT[1], -0.2], [PIVOT[0], PIVOT[1], 0.2], 20), D.steel));
  const shockA = [-0.31, 0.42, 0];
  const shockB = [-0.215, 0.66, 0];
  add(root, mesh(cylBetween(0.022, shockA, [shockA[0] + (shockB[0] - shockA[0]) * 0.55, shockA[1] + (shockB[1] - shockA[1]) * 0.55, 0], 24), M.frame));
  add(root, mesh(cylBetween(0.013, shockA, shockB, 16), M.chrome));
  {
    const spring = new THREE.TubeGeometry(helixCurve(0.03, 0, 1, 7, 300), 300, 0.0045, 10, false);
    const m = add(root, mesh(spring, M.paint));
    const len = Math.hypot(shockB[0] - shockA[0], shockB[1] - shockA[1]);
    m.scale.set(1, len * 0.62, 1);
    m.position.set(shockA[0] + (shockB[0] - shockA[0]) * 0.25, shockA[1] + (shockB[1] - shockA[1]) * 0.25, 0);
    m.rotation.z = Math.atan2(-(shockB[0] - shockA[0]), shockB[1] - shockA[1]);
  }

  // ---------- tank, airbox, seat, tail, shrouds ----------
  add(root, mesh(bodyLoft([[0.4, 0.82, 0.9, 0.09], [0.33, 0.775, 0.985, 0.16], [0.23, 0.76, 1.0, 0.185], [0.12, 0.76, 0.99, 0.18], [0.02, 0.77, 0.955, 0.15], [-0.07, 0.8, 0.9, 0.11]], 48, 0.42), M.paint, { name: "tank" }));
  add(root, mesh(roundedBox(0.3, 0.08, 0.34, 0.02), M.plastic, { p: [0.11, 0.735, 0], name: "airbox" }));
  add(root, mesh(bodyLoft([[-0.06, 0.8, 0.845, 0.12], [-0.16, 0.8, 0.85, 0.13], [-0.3, 0.81, 0.86, 0.12], [-0.4, 0.83, 0.875, 0.09]], 40, 0.55), M.seat, { name: "seat" }));
  add(root, mesh(bodyLoft([[-0.28, 0.76, 0.83, 0.13], [-0.42, 0.79, 0.885, 0.11], [-0.56, 0.83, 0.92, 0.075], [-0.68, 0.87, 0.93, 0.04], [-0.72, 0.89, 0.925, 0.02]], 40, 0.45), M.paint, { name: "tail" }));
  add(root, mesh(roundedBox(0.012, 0.012, 0.06, 0.005), M.tail, { p: [-0.713, 0.905, 0] }));
  for (const sz of [-1, 1]) {
    // small radiator side cover, kept clear of the engine
    const shroud = extrudeXY([[0.38, 0.62], [0.465, 0.645], [0.49, 0.74], [0.45, 0.8], [0.38, 0.785]], [], -0.005, 0.005, { bevel: 0.003, curveSegments: 2 });
    add(root, mesh(shroud, M.plastic, { p: [0, 0, sz * 0.235], r: [0, 0, 0], name: "shroud" }));
  }
  // radiator, leaning back behind the front wheel
  {
    const core = add(root, mesh(new THREE.BoxGeometry(0.04, 0.34, 0.42), [M.plastic, M.plastic, M.plastic, M.plastic, M.plastic, M.plastic], { name: "radiator" }));
    core.material = [M.rad, M.plastic, M.plastic, M.plastic, M.plastic, M.plastic];
    core.position.set(0.39, 0.58, 0);
    core.rotation.z = 0.2;
  }

  // ---------- exhaust: collector under the engine, muffler on the right ----------
  const ex = [toWorld([0.13, -0.17, -0.02]), [-0.02, 0.15, 0.03], [-0.16, 0.19, 0.11], [-0.27, 0.25, 0.16]];
  add(root, mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(ex.map((p) => V(...p)), false, "centripetal"), 40, 0.028, 16, false), M.pipe));
  add(root, mesh(bodyLoft([[-0.26, 0.21, 0.3, 0.05, 0.17], [-0.3, 0.205, 0.33, 0.065, 0.175], [-0.46, 0.245, 0.37, 0.06, 0.18], [-0.5, 0.26, 0.37, 0.05, 0.18]], 40, 0.25), M.muffler, { name: "muffler" }));

  // footrests
  for (const sz of [-1, 1]) {
    add(root, mesh(cylBetween(0.009, [-0.2, 0.36, sz * 0.22], [-0.2, 0.36, sz * 0.31], 12), M.steel));
    add(root, mesh(roundedBox(0.09, 0.05, 0.012, 0.01), M.frame, { p: [-0.19, 0.4, sz * 0.215] }));
  }

  // ---------- drive chain (left side) ----------
  const loop = chainLoop([
    [OUTPUT[0], OUTPUT[1], SPROCKET.front + 0.0015],
    [REAR_AXLE[0], REAR_AXLE[1], SPROCKET.rear + 0.0015],
  ]);
  const PITCH = 0.015875;
  const links = Math.round(loop.length / PITCH);
  const linkGeo = (() => {
    const p = loop.length / links;
    const plate = roundedBox(p * 1.08, 0.012, 0.0016, 0.0055, 2);
    const parts = [plate.clone().translate(0, 0, 0.0055), plate.clone().translate(0, 0, -0.0055), new THREE.CylinderGeometry(0.0039, 0.0039, 0.011, 10).rotateX(Math.PI / 2).translate(p / 2, 0, 0)];
    return mergeGeometries(parts.map((g) => (g.index ? g.toNonIndexed() : g)));
  })();
  const chain = new THREE.InstancedMesh(linkGeo, D.chain, links);
  chain.castShadow = true;
  chain.frustumCulled = false;
  drive.add(chain);
  parts.push(chain);

  // ---------- ground ----------
  const ground = new THREE.Mesh(new THREE.CircleGeometry(14, 96), lib.make("asphalt", { color: "#8f8f8f", flat: "#3a3b3d", rough: 0.9, ph: { id: "asphalt_pit_lane", repeat: [14, 14], normal: 0.8, diffuse: true }, env: 0.35 }));
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  ground.name = "ground";
  scene.add(ground);

  // ghost twins
  const ghostMat = ghostMaterial(bikeGhostPlane, "#9cc8ff");
  const driveGhostMat = ghostMaterial(driveGhostPlane, "#9cc8ff");
  for (const m of parts) {
    if (m.isInstancedMesh) {
      const g = new THREE.InstancedMesh(m.geometry, driveGhostMat, m.count);
      g.frustumCulled = false;
      g.renderOrder = 5;
      m.userData.ghost = g;
      m.parent.add(g);
      continue;
    }
    const inDrive = (() => {
      let o = m;
      while (o) {
        if (o === drive) return true;
        o = o.parent;
      }
      return false;
    })();
    const g = new THREE.Mesh(m.geometry, inDrive ? driveGhostMat : ghostMat);
    g.renderOrder = 5;
    g.castShadow = false;
    m.add(g);
  }

  const tmp = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const zAxis = new THREE.Vector3(0, 0, 1);
  const pos = new THREE.Vector3();
  const one = new THREE.Vector3(1, 1, 1);
  function update(outputAngle) {
    // rear wheel and sprocket turn with the chain
    const wheelAngle = outputAngle * (SPROCKET.front / SPROCKET.rear);
    rear.rotation.z = wheelAngle;
    rearSprocket.rotation.z = wheelAngle;
    const s0 = outputAngle * (SPROCKET.front + 0.0015);
    for (let k = 0; k < links; k++) {
      const p = loop.sample(s0 + (k * loop.length) / links);
      tmp.compose(pos.set(p.x, p.y, SPROCKET.z), q.setFromAxisAngle(zAxis, p.angle), one);
      chain.setMatrixAt(k, tmp);
      chain.userData.ghost.setMatrixAt(k, tmp);
    }
    chain.instanceMatrix.needsUpdate = true;
    chain.userData.ghost.instanceMatrix.needsUpdate = true;
  }
  update(0);

  const points = {
    chain: new THREE.Vector3(-0.42, 0.42, SPROCKET.z),
    rearWheel: new THREE.Vector3(REAR_AXLE[0], REAR_AXLE[1] + 0.2, -0.1),
  };
  void CYL_Z;
  void bars;
  void spars;
  return { root, drive, ghostMat, driveGhostMat, update, points, mats: { chain: D.chain, sprocket: D.sprocket, rimGlow: D.wheelGlow, lens: M.lens, tail: M.tail }, ground };
}
