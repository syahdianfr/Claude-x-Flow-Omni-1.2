// Car body (lofted shell with wheel arches), greenhouse glass, wheels,
// interior (dash, wheel, column, stalks, seats) and the road set.
// The body panels share one clipping plane: sliding it across the car is the
// cutaway. A ghost copy, clipped the other way, keeps the removed half's outline.
import * as THREE from "three";
import { CAR, PARTS } from "./layout.js";
import { V, loft, roundedBox, lathe, mesh } from "./geo.js";
import { ghostMaterial } from "./mats.js";

const linerCut = new THREE.Plane(new THREE.Vector3(0, -1, 0), 0.56);

const ZF = CAR.front;
const ZR = CAR.rear;
const W = CAR.halfWidth;
const ZW = [0, -CAR.wheelbase]; // wheel centres
const ARCH_R = 0.375;
const ARCH_Y = 0.33;

const smooth = (a, b, x) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

// ---------- body profile functions ----------
// z of the front surface at height of the lamps, for a given x (lens follows it)
export function frontZ(x) {
  const rf = 0.28;
  const ax = Math.abs(x);
  const flat = W - rf;
  if (ax <= flat) return ZF;
  return ZF - rf + Math.sqrt(Math.max(0, rf * rf - (ax - flat) ** 2));
}

function planHalfWidth(z) {
  const rf = 0.28;
  const rr = 0.2;
  let w = W;
  if (z > ZF - rf) w = W - rf + Math.sqrt(Math.max(0, rf * rf - (z - (ZF - rf)) ** 2));
  if (z < ZR + rr) w = W - rr + Math.sqrt(Math.max(0, rr * rr - (z - (ZR + rr)) ** 2));
  return w;
}

// top of the lower body along the centre line: hood, cowl, rear deck
function topY(z) {
  let y;
  if (z > CAR.cowlZ) y = 0.82 + ((ZF - z) / (ZF - CAR.cowlZ)) * 0.115; // hood rises to the cowl
  else if (z > -2.72) y = CAR.belt + (CAR.cowlZ - z) * 0.012;
  else y = 1.0;
  const rn = 0.03;
  if (z > ZF - rn) y -= rn - Math.sqrt(Math.max(0, rn * rn - (z - (ZF - rn)) ** 2));
  const rt = 0.09;
  if (z < ZR + rt) y -= rt - Math.sqrt(Math.max(0, rt * rt - (z - (ZR + rt)) ** 2));
  return y;
}

function bottomY(z) {
  let y = CAR.sill;
  if (z > 0.5) y = 0.27;
  if (z < -2.85) y = 0.33;
  for (const zw of ZW) {
    const d = z - zw;
    if (Math.abs(d) < ARCH_R) y = Math.max(y, ARCH_Y + Math.sqrt(ARCH_R * ARCH_R - d * d));
  }
  return y;
}

// how far in from the side the top surface runs: to the centre over the hood
// and trunk, only a narrow shoulder along the cabin opening
function topInnerX(z, hw) {
  const cabin = smooth(CAR.cowlZ + 0.005, CAR.cowlZ - 0.015, z) * smooth(-2.78, -2.76, z);
  return -(hw - 0.12) * cabin; // 0 = centre line
}

const SIDE_N = 16;
const ARC_N = 8;
const TOP_N = 16;

// one ring of the left half (x <= 0): bottom of the side, up, round the shoulder, across the top
function bodyRing(z) {
  const hw = planHalfWidth(z);
  const yb = bottomY(z);
  const yt = topY(z);
  const rc = Math.min(0.1, (yt - yb) * 0.45);
  const pts = [];
  const ySide0 = yb;
  const ySide1 = yt - rc;
  const crease = 0.012;
  for (let k = 0; k < SIDE_N; k++) {
    const s = k / SIDE_N;
    const y = ySide0 + (ySide1 - ySide0) * s;
    const u = (y - 0.62) / 0.36;
    const bulge = 1 - 0.035 * u * u;
    const tuck = y < 0.42 ? (0.42 - y) * 0.25 : 0;
    const shoulderLine = y > 0.84 ? crease * smooth(0.84, 0.9, y) : 0;
    pts.push(V(-(hw * bulge - tuck - shoulderLine), y, z));
  }
  for (let k = 0; k < ARC_N; k++) {
    const a = (k / ARC_N) * (Math.PI / 2);
    const cx = -(hw - rc);
    pts.push(V(cx - Math.cos(a) * (rc - crease * 0.5), yt - rc + Math.sin(a) * rc, z));
  }
  const xIn = topInnerX(z, hw);
  const x0 = -(hw - rc);
  for (let k = 0; k <= TOP_N; k++) {
    const s = k / TOP_N;
    const x = x0 + (xIn - x0) * s;
    const crown = 0.022 * (1 - (x / (hw - rc)) ** 2);
    pts.push(V(x, yt + crown * (1 - smooth(CAR.cowlZ, CAR.cowlZ - 0.02, z) * smooth(-2.76, -2.78, z)), z));
  }
  return pts;
}

function bodyStations() {
  const zs = [];
  let z = ZF;
  while (z > ZR) {
    zs.push(z);
    const nearArch = ZW.some((zw) => Math.abs(z - zw) < ARCH_R + 0.05);
    const nearEnd = z > ZF - 0.3 || z < ZR + 0.25 || Math.abs(z - CAR.cowlZ) < 0.04 || Math.abs(z + 2.77) < 0.04;
    z -= nearArch || nearEnd ? 0.012 : 0.045;
  }
  zs.push(ZR);
  return zs;
}

// flat cap closing the shell at the front or the rear
function endCap(ring) {
  const shape = new THREE.Shape();
  shape.moveTo(0, ring[0].y);
  ring.forEach((p) => shape.lineTo(p.x, p.y));
  shape.lineTo(0, ring[0].y);
  return new THREE.ShapeGeometry(shape, 4);
}

// ---------- greenhouse ----------
function roofY(z) {
  const zA = CAR.cowlZ - 0.02; // windshield base
  const zB = -1.12; // windshield top
  const zC = -2.08; // rear window top
  const zD = -2.76; // rear window base
  const yBase = CAR.belt + 0.005;
  const yRoof = 1.44;
  if (z >= zA) return yBase;
  if (z > zB) {
    const s = (zA - z) / (zA - zB);
    return yBase + (yRoof - yBase) * Math.sin((s * Math.PI) / 2) ** 0.85;
  }
  if (z > zC) return yRoof + 0.012 * Math.sin(((z - zB) / (zC - zB)) * Math.PI);
  if (z > zD) {
    const s = (zC - z) / (zC - zD);
    return yRoof - (yRoof - yBase) * s ** 1.25;
  }
  return yBase;
}

const G_SIDE = 10;
const G_ARC = 7;
const G_TOP = 12;

function glassRing(z) {
  const hwBase = planHalfWidth(z) - 0.1;
  const yb = CAR.belt + 0.005;
  const yr = roofY(z);
  const h = Math.max(0.0005, yr - yb);
  const hwTop = hwBase - 0.17 * Math.min(1, h / 0.45);
  const rc = Math.min(0.09, h * 0.4);
  const pts = [];
  for (let k = 0; k < G_SIDE; k++) {
    const s = k / G_SIDE;
    const y = yb + (h - rc) * s;
    pts.push(V(-(hwBase + (hwTop - hwBase) * s), y, z));
  }
  for (let k = 0; k < G_ARC; k++) {
    const a = (k / G_ARC) * (Math.PI / 2);
    pts.push(V(-(hwTop - rc) - Math.cos(a) * rc, yb + h - rc + Math.sin(a) * rc, z));
  }
  for (let k = 0; k <= G_TOP; k++) {
    const s = k / G_TOP;
    const x = -(hwTop - rc) * (1 - s);
    pts.push(V(x, yr + 0.02 * (1 - (x / Math.max(0.01, hwTop)) ** 2) * Math.min(1, h / 0.3), z));
  }
  return pts;
}

// ---------- wheels ----------
function buildWheel(lib, side) {
  const g = new THREE.Group();
  const R = CAR.wheelR;
  const hw = CAR.wheelW / 2;
  // tyre cross-section, from inner bead round the tread to the outer bead
  const prof = [];
  const rim = 0.205;
  const sec = [
    [rim, -hw + 0.012], [rim + 0.012, -hw + 0.004], [rim + 0.04, -hw - 0.002], [0.262, -hw - 0.004],
    [0.288, -hw + 0.004], [0.302, -hw + 0.016], [R, -hw + 0.03],
  ];
  sec.forEach((p) => prof.push(p));
  for (let k = 1; k < 8; k++) prof.push([R, -hw + 0.03 + ((2 * hw - 0.06) * k) / 8]);
  [...sec].reverse().forEach(([r, y]) => prof.push([r, -y]));
  const tyre = mesh(lathe(prof, 72), lib.m.tyre, { name: "tyre" });
  tyre.rotation.z = Math.PI / 2;
  g.add(tyre);
  // alloy rim: barrel, dish, five spokes, hub
  const barrel = mesh(lathe([[0.19, -hw + 0.01], [0.203, -hw + 0.012], [0.206, -hw + 0.02], [0.19, -hw + 0.03], [0.185, hw - 0.03], [0.198, hw - 0.012], [0.2, hw - 0.008]], 64), lib.m.rim);
  barrel.material = lib.m.rim;
  barrel.rotation.z = Math.PI / 2;
  g.add(barrel);
  const face = new THREE.Group();
  const spokeShape = new THREE.Shape();
  spokeShape.moveTo(-0.018, 0.055);
  spokeShape.lineTo(-0.03, 0.182);
  spokeShape.quadraticCurveTo(0, 0.192, 0.03, 0.182);
  spokeShape.lineTo(0.018, 0.055);
  spokeShape.quadraticCurveTo(0, 0.05, -0.018, 0.055);
  const spokeGeo = new THREE.ExtrudeGeometry(spokeShape, { depth: 0.022, bevelEnabled: true, bevelThickness: 0.006, bevelSize: 0.006, bevelSegments: 3, curveSegments: 6 });
  for (let k = 0; k < 5; k++) {
    const sp = mesh(spokeGeo, lib.m.rim);
    sp.rotation.z = (k / 5) * Math.PI * 2;
    face.add(sp);
  }
  const hub = mesh(new THREE.CylinderGeometry(0.062, 0.07, 0.03, 40), lib.m.rim);
  hub.rotation.x = Math.PI / 2;
  hub.position.z = 0.012;
  face.add(hub);
  const cap = mesh(new THREE.CylinderGeometry(0.03, 0.034, 0.012, 32), lib.m.rimDark);
  cap.rotation.x = Math.PI / 2;
  cap.position.z = 0.03;
  face.add(cap);
  for (let k = 0; k < 4; k++) {
    const a = (k / 4) * Math.PI * 2 + Math.PI / 4;
    const nut = mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.014, 6), lib.m.chrome);
    nut.rotation.x = Math.PI / 2;
    nut.position.set(Math.cos(a) * 0.045, Math.sin(a) * 0.045, 0.028);
    face.add(nut);
  }
  // the face sits toward the outside of the car
  face.rotation.y = side < 0 ? -Math.PI / 2 : Math.PI / 2;
  face.position.x = side * (hw - 0.045);
  g.add(face);
  // brake disc and caliper
  const disc = mesh(new THREE.CylinderGeometry(0.135, 0.135, 0.022, 48), lib.m.disc);
  disc.rotation.z = Math.PI / 2;
  disc.position.x = side * 0.0;
  g.add(disc);
  const caliper = mesh(roundedBox(0.05, 0.09, 0.06, 0.012), lib.m.caliper);
  caliper.position.set(side * 0.012, 0.09, -0.08);
  caliper.rotation.x = 0.7;
  g.add(caliper);
  return g;
}

// ---------- interior ----------
function buildInterior(lib, clip) {
  const g = new THREE.Group();
  // dashboard: a soft profile (side view) run across the car
  const dash = new THREE.Shape();
  const pts = [[0.36, 0.97], [0.5, 0.985], [0.62, 0.965], [0.69, 0.9], [0.7, 0.82], [0.66, 0.66], [0.6, 0.58], [0.34, 0.56], [0.3, 0.7], [0.33, 0.94]];
  dash.moveTo(pts[0][0], pts[0][1]);
  pts.slice(1).forEach(([a, b]) => dash.lineTo(a, b));
  dash.closePath();
  const dashGeo = new THREE.ExtrudeGeometry(dash, { depth: 1.52, bevelEnabled: true, bevelThickness: 0.025, bevelSize: 0.02, bevelSegments: 4, curveSegments: 4 });
  const dashMesh = mesh(dashGeo, lib.m.dash, { name: "dash" });
  dashMesh.rotation.y = Math.PI / 2; // shape x = -z, extrude depth = +x
  dashMesh.position.x = -0.76;
  g.add(dashMesh);
  // instrument binnacle hood in front of the steering wheel
  g.add(mesh(roundedBox(0.32, 0.05, 0.13, 0.02), lib.m.dash, { p: [0.37, 1.035, -0.6], name: "binnacle" }));
  const cluster = mesh(new THREE.PlaneGeometry(0.26, 0.09), lib.m.cluster, { name: "cluster", shadow: false });
  cluster.position.set(0.37, 0.985, -0.662);
  cluster.rotation.set(0.35, Math.PI, 0);
  g.add(cluster);
  const telltale = mesh(new THREE.PlaneGeometry(0.022, 0.016), lib.m.telltale, { name: "telltale", shadow: false });
  telltale.position.set(0.37, 0.985, -0.665);
  telltale.rotation.set(0.35, Math.PI, 0);
  g.add(telltale);
  // centre console
  g.add(mesh(roundedBox(0.2, 0.22, 0.8, 0.04), lib.m.trim, { p: [0, 0.45, -1.0] }));
  // steering wheel, column, shroud, stalks
  const sw = PARTS.steering;
  const wheel = new THREE.Group();
  wheel.position.set(...sw.p);
  wheel.rotation.x = sw.tilt;
  const rimMesh = mesh(new THREE.TorusGeometry(sw.r, 0.017, 16, 72), lib.m.leather, { name: "steering" });
  wheel.add(rimMesh);
  const hubMesh = mesh(new THREE.CylinderGeometry(0.075, 0.08, 0.05, 32), lib.m.trim);
  hubMesh.rotation.x = Math.PI / 2;
  hubMesh.position.z = -0.01;
  wheel.add(hubMesh);
  for (const a of [0, Math.PI, -Math.PI / 2]) {
    const spoke = mesh(roundedBox(sw.r - 0.06, 0.03, 0.014, 0.006), lib.m.trim);
    spoke.position.set(Math.cos(a) * (sw.r / 2 + 0.03), Math.sin(a) * (sw.r / 2 + 0.03), -0.004);
    spoke.rotation.z = a;
    wheel.add(spoke);
  }
  g.add(wheel);
  const colDir = new THREE.Vector3(0, -Math.sin(sw.tilt), Math.cos(sw.tilt)).normalize();
  const column = mesh(new THREE.CylinderGeometry(0.028, 0.032, 0.32, 20), lib.m.trim);
  column.position.set(...sw.p).addScaledVector(colDir, 0.2);
  column.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), colDir);
  g.add(column);
  const shroud = mesh(roundedBox(0.12, 0.1, 0.16, 0.03), lib.m.trim);
  shroud.position.set(...sw.p).addScaledVector(colDir, 0.11);
  shroud.position.y -= 0.02;
  shroud.rotation.x = sw.tilt;
  g.add(shroud);
  // light switch stalk (right) and wiper stalk (left)
  const stalk = new THREE.Group();
  stalk.name = "stalk";
  stalk.position.set(...PARTS.stalkRoot);
  stalk.rotation.z = 0.12;
  const arm = mesh(new THREE.CylinderGeometry(0.0075, 0.0095, 0.1, 18), lib.m.trim);
  arm.rotation.z = -Math.PI / 2;
  arm.position.x = 0.05;
  stalk.add(arm);
  const collar = new THREE.Group();
  collar.name = "collar";
  collar.position.x = 0.112;
  const collarMesh = mesh(new THREE.CylinderGeometry(0.0118, 0.0118, 0.03, 32), lib.m.collar, { name: "collarMesh" });
  collarMesh.rotation.z = -Math.PI / 2;
  collar.add(collarMesh);
  stalk.add(collar);
  const tip = mesh(new THREE.SphereGeometry(0.012, 24, 16), lib.m.trim);
  tip.scale.set(0.7, 1, 1);
  tip.position.x = 0.133;
  stalk.add(tip);
  const mark = mesh(new THREE.BoxGeometry(0.006, 0.0015, 0.0025), lib.m.markWhite, { shadow: false });
  mark.position.set(0.094, 0.0102, 0);
  stalk.add(mark);
  g.add(stalk);
  const wiper = mesh(new THREE.CylinderGeometry(0.0075, 0.0095, 0.13, 18), lib.m.trim);
  wiper.rotation.z = Math.PI / 2 + 0.12;
  wiper.position.set(PARTS.stalkRoot[0] - 0.19, PARTS.stalkRoot[1], PARTS.stalkRoot[2]);
  g.add(wiper);
  // seats
  for (const x of [-0.37, 0.37]) {
    g.add(mesh(roundedBox(0.5, 0.13, 0.52, 0.05), lib.m.seat, { p: [x, 0.47, -1.32] }));
    const back = mesh(roundedBox(0.5, 0.62, 0.12, 0.05), lib.m.seat, { p: [x, 0.82, -1.62] });
    back.rotation.x = -0.18;
    g.add(back);
    g.add(mesh(roundedBox(0.24, 0.15, 0.09, 0.04), lib.m.seat, { p: [x, 1.2, -1.7] }));
  }
  g.add(mesh(roundedBox(1.36, 0.14, 0.5, 0.05), lib.m.seat, { p: [0, 0.48, -2.25] }));
  const rearBack = mesh(roundedBox(1.36, 0.55, 0.12, 0.05), lib.m.seat, { p: [0, 0.8, -2.5] });
  rearBack.rotation.x = -0.2;
  g.add(rearBack);
  // floor carpet and door trims (trims belong to the cut-away body)
  g.add(mesh(new THREE.BoxGeometry(1.5, 0.02, 2.45), lib.m.carpet, { p: [0, 0.33, -1.55] }));
  for (const sx of [-1, 1]) {
    const trim = mesh(roundedBox(0.04, 0.5, 2.2, 0.015), lib.m.doorTrim, { p: [sx * 0.79, 0.68, -1.5] });
    g.add(trim);
  }
  return g;
}

// ---------- the road set ----------
function buildRoad(lib) {
  const g = new THREE.Group();
  const road = mesh(new THREE.PlaneGeometry(9, 22), lib.m.asphalt, { name: "road", shadow: false });
  road.rotation.x = -Math.PI / 2;
  road.position.set(0.3, 0, 2.5);
  g.add(road);
  // lane markings: dashed centre line on the right, solid edge line on the left
  for (let k = -3; k < 7; k++) {
    const dashMesh = mesh(new THREE.PlaneGeometry(0.12, 1.6), lib.m.paintLine, { shadow: false });
    dashMesh.rotation.x = -Math.PI / 2;
    dashMesh.position.set(1.75, 0.002, k * 2.8);
    g.add(dashMesh);
  }
  const edge = mesh(new THREE.PlaneGeometry(0.12, 22), lib.m.paintLine, { shadow: false });
  edge.rotation.x = -Math.PI / 2;
  edge.position.set(-1.85, 0.002, 2.5);
  g.add(edge);
  return g;
}

// ---------- materials used here ----------
function bodyMaterials(lib, clip, lampHoles) {
  const paintSpec = {
    color: "#1d4c8f",
    rough: 0.38,
    metal: 0.5,
    physical: true,
    clearcoat: 0.55,
    clearcoatRough: 0.12,
    env: 0.16,
    side: THREE.DoubleSide,
    holes: lampHoles,
  };
  lib.make("paint", { ...paintSpec, clip: [clip] });
  lib.make("paintStatic", { ...paintSpec, holes: undefined });
  lib.make("glass", { color: "#1b2730", glass: true, opacity: 0.38, rough: 0.22, metal: 0, physical: true, side: THREE.DoubleSide, clip: [clip], env: 0.3 });
  lib.make("blackTrim", { color: "#121315", rough: 0.55, side: THREE.DoubleSide, clip: [clip] });
  lib.make("grilleBar", { color: "#c3c8ce", flat: "#9aa0a6", rough: 0.3, metal: 1, clip: [clip] });
  lib.make("tailLens", { color: "#8e1016", rough: 0.15, physical: true, clearcoat: 1, clip: [clip] });
  const tread = lib.canvas(64, 512, (c, w, h) => {
    c.fillStyle = "#808080";
    c.fillRect(0, 0, w, h);
    c.fillStyle = "#000000";
    for (const x of [14, 30, 46]) c.fillRect(x - 3, 0, 6, h);
    c.fillStyle = "#303030";
    for (let y = 0; y < h; y += 16) {
      c.fillRect(0, y, 12, 4);
      c.fillRect(52, y + 8, 12, 4);
    }
  }, { srgb: false, repeat: [1, 6] });
  lib.make("tyre", { color: "#18191b", rough: 0.88, ph: { id: "rubberized_track", repeat: [8, 1], normal: 0.4 }, bumpMap: tread, bumpScale: 0.6, env: 0.5 });
  lib.make("rim", { color: "#c3c8ce", rough: 0.3, metal: 1, env: 1.1 });
  lib.make("rimDark", { color: "#2b2e33", rough: 0.4, metal: 0.6 });
  lib.make("chrome", { color: "#e8e8e8", rough: 0.12, metal: 1 });
  lib.make("disc", { color: "#8a8d91", rough: 0.42, metal: 1 });
  lib.make("caliper", { color: "#3a3d42", rough: 0.5, metal: 0.4 });
  lib.make("liner", { color: "#141516", rough: 0.85, ph: { id: "rubberized_track", repeat: [3, 3], normal: 0.6 }, side: THREE.DoubleSide });
  lib.make("linerCut", { color: "#141516", rough: 0.85, ph: { id: "rubberized_track", repeat: [3, 3], normal: 0.6 }, side: THREE.DoubleSide, clip: [linerCut] });
  lib.make("underbody", { color: "#1a1b1d", rough: 0.8 });
  // interior
  lib.make("dash", { color: "#2a2c31", rough: 0.72, ph: { id: "fabric_leather_02", repeat: [12, 12], normal: 0.15, rough: false } });
  lib.make("trim", { color: "#1d1f22", rough: 0.6 });
  lib.make("leather", { color: "#17181a", rough: 0.55, ph: { id: "fabric_leather_02", repeat: [6, 1], normal: 0.6 } });
  lib.make("seat", { color: "#2c2f34", rough: 0.9, physical: true, sheen: 0.6, sheenColor: "#8890a0", ph: { id: "fabric_leather_02", repeat: [3, 3], normal: 0.25, rough: true } });
  lib.make("carpet", { color: "#1b1c1f", rough: 0.95 });
  lib.make("doorTrim", { color: "#2a2c30", rough: 0.7, clip: [clip] });
  lib.make("markWhite", { color: "#f2f2f2", rough: 0.4, emissive: "#ffffff", emissiveIntensity: 0.2 });
  const collarTex = lib.canvas(512, 128, (c, w, h) => {
    c.fillStyle = "#1d1f22";
    c.fillRect(0, 0, w, h);
    c.strokeStyle = "#eef2f6";
    c.fillStyle = "#eef2f6";
    c.lineWidth = 5;
    c.font = "bold 44px Arial, sans-serif";
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.fillText("OFF", 64, h / 2);
    // parking lamps: two small half-discs with rays
    const park = (x) => {
      for (const dx of [-16, 16]) {
        c.beginPath();
        c.arc(x + dx, h / 2, 12, Math.PI / 2, -Math.PI / 2, dx < 0);
        c.stroke();
      }
    };
    park(192);
    // low-beam symbol: a D shape with slanted rays
    const beam = (x) => {
      c.beginPath();
      c.moveTo(x + 6, h / 2 - 22);
      c.quadraticCurveTo(x + 40, h / 2, x + 6, h / 2 + 22);
      c.closePath();
      c.stroke();
      for (let k = -1; k <= 1; k++) {
        c.beginPath();
        c.moveTo(x - 2, h / 2 + k * 14 - 2);
        c.lineTo(x - 26, h / 2 + k * 14 + 8);
        c.stroke();
      }
    };
    beam(330);
  }, { repeat: null });
  lib.make("collar", { color: "#ffffff", flat: "#1d1f22", map: collarTex, rough: 0.5 });
  const clusterTex = lib.canvas(512, 180, (c, w, h) => {
    c.fillStyle = "#050607";
    c.fillRect(0, 0, w, h);
    c.strokeStyle = "#5c6670";
    c.lineWidth = 4;
    for (const x of [130, 382]) {
      c.beginPath();
      c.arc(x, 96, 70, Math.PI * 0.8, Math.PI * 2.2);
      c.stroke();
      for (let k = 0; k <= 10; k++) {
        const a = Math.PI * 0.8 + (k / 10) * Math.PI * 1.4;
        c.beginPath();
        c.moveTo(x + Math.cos(a) * 60, 96 + Math.sin(a) * 60);
        c.lineTo(x + Math.cos(a) * 70, 96 + Math.sin(a) * 70);
        c.stroke();
      }
    }
  });
  lib.make("cluster", { color: "#ffffff", flat: "#0a0b0c", map: clusterTex, rough: 0.2, emissive: "#9fb8ff", emissiveIntensity: 0.05 });
  const tellTex = lib.canvas(128, 96, (c, w, h) => {
    c.fillStyle = "#000000";
    c.fillRect(0, 0, w, h);
    c.strokeStyle = "#ffffff";
    c.lineWidth = 8;
    c.beginPath();
    c.moveTo(70, 14);
    c.quadraticCurveTo(122, 48, 70, 82);
    c.closePath();
    c.stroke();
    for (let k = -1; k <= 1; k++) {
      c.beginPath();
      c.moveTo(56, 48 + k * 24 - 4);
      c.lineTo(14, 48 + k * 24 + 10);
      c.stroke();
    }
  });
  lib.make("telltale", { color: "#ffffff", flat: "#0b1a10", map: tellTex, rough: 0.3, emissive: "#2cff6a", emissiveIntensity: 0 });
  lib.m.telltale.emissiveMap = tellTex;
  lib.make("asphalt", { color: "#9a9a9a", flat: "#3a3b3d", rough: 0.9, ph: { id: "asphalt_pit_lane", repeat: [3, 7.3], normal: 1, diffuse: true }, env: 0.4 });
  lib.make("paintLine", { color: "#d8d6cf", rough: 0.7, polygonOffset: true, env: 0.4 });
}

export function buildBody(scene, lib) {
  const clip = new THREE.Plane(new THREE.Vector3(1, 0, 0), 5); // keeps x >= -5 (nothing cut)
  const ghostPlane = new THREE.Plane(new THREE.Vector3(-1, 0, 0), -5);
  const L = PARTS.lamp;
  const lampHoles = [-1, 1].map((sx) => ({
    min: [sx * L.x - L.hx, L.y - L.hy, 0.8],
    max: [sx * L.x + L.hx, L.y + L.hy, 1.2],
  }));
  bodyMaterials(lib, clip, lampHoles);
  const ghost = ghostMaterial(ghostPlane);

  const group = new THREE.Group();
  group.name = "body";
  scene.add(group);

  // lower body shell, left half, mirrored for the right half
  const zs = bodyStations();
  const rings = zs.map(bodyRing);
  const shellGeo = loft(rings);
  const capF = endCap(rings[0]);
  capF.translate(0, 0, ZF);
  const capR = endCap(rings[rings.length - 1]);
  capR.translate(0, 0, ZR);
  const halves = [];
  for (const sx of [-1, 1]) {
    const half = new THREE.Group();
    half.scale.x = sx < 0 ? 1 : -1; // geometry is built on the left (x<0); the right half is its mirror
    half.add(mesh(shellGeo, lib.m.paint, { name: "shell" }));
    half.add(mesh(capF, lib.m.paint, { name: "fascia" }));
    half.add(mesh(capR, lib.m.paint, { name: "tail" }));
    group.add(half);
    halves.push(half);
  }

  // greenhouse: glass with body-coloured roof and pillars (material groups)
  const gz = [];
  for (let z = CAR.cowlZ - 0.02; z > -2.76; z -= 0.025) gz.push(z);
  gz.push(-2.76);
  const gRings = gz.map(glassRing);
  const nSide = G_SIDE;
  const nArc = G_ARC;
  const greenGeo = loft(gRings, {
    groups: 2,
    groupOf: (i, j) => {
      const z = (gz[j] + gz[j + 1]) / 2;
      if (i < nSide) {
        // side glass between the A and C pillars, minus the B pillar and the lowest band
        const win = z < CAR.cowlZ - 0.3 && z > -2.45 && !(z < -1.5 && z > -1.62) && i > 0;
        return win ? 1 : 0;
      }
      if (i < nSide + nArc) return 0; // roof rails and pillars
      const shield = z > -1.08 && z < CAR.cowlZ - 0.05;
      const rearWin = z < -2.14 && z > -2.72;
      return shield || rearWin ? 1 : 0;
    },
  });
  for (const sx of [-1, 1]) {
    const gh = mesh(greenGeo, [lib.m.paint, lib.m.glass], { name: "greenhouse" });
    gh.scale.x = sx < 0 ? 1 : -1;
    group.add(gh);
  }

  // headlamp surrounds are in circuit.js; grille, bumper slot, tail lamps, mirrors here
  const grille = mesh(roundedBox(0.66, 0.1, 0.03, 0.02), lib.m.blackTrim, { p: [0, 0.72, ZF - 0.005], name: "grille" });
  group.add(grille);
  for (let k = 0; k < 4; k++) {
    group.add(mesh(new THREE.BoxGeometry(0.62, 0.006, 0.012), lib.m.grilleBar, { p: [0, 0.69 + k * 0.02, ZF + 0.008] }));
  }
  group.add(mesh(roundedBox(0.9, 0.08, 0.03, 0.02), lib.m.blackTrim, { p: [0, 0.4, ZF - 0.008], name: "lowerGrille" }));
  for (const sx of [-1, 1]) {
    group.add(mesh(roundedBox(0.2, 0.09, 0.05, 0.02), lib.m.tailLens, { p: [sx * 0.68, 0.86, ZR + 0.035] }));
    const mirror = new THREE.Group();
    mirror.position.set(sx * 0.9, 1.04, -0.45);
    mirror.add(mesh(roundedBox(0.09, 0.03, 0.05, 0.012), lib.m.paint, { p: [-sx * 0.04, -0.02, 0] }));
    mirror.add(mesh(roundedBox(0.12, 0.09, 0.07, 0.03), lib.m.paint));
    mirror.add(mesh(new THREE.PlaneGeometry(0.1, 0.07), lib.m.blackTrim, { p: [0, 0, -0.036], r: [0, Math.PI, 0] }));
    group.add(mirror);
    // door handles
    group.add(mesh(roundedBox(0.012, 0.022, 0.11, 0.008), lib.m.blackTrim, { p: [sx * 0.865, 0.9, -0.95] }));
    group.add(mesh(roundedBox(0.012, 0.022, 0.11, 0.008), lib.m.blackTrim, { p: [sx * 0.865, 0.9, -1.85] }));
  }
  // cowl panel under the windshield base
  const cowl = mesh(roundedBox(1.52, 0.02, 0.09, 0.008), lib.m.blackTrim, { p: [0, 0.952, CAR.cowlZ - 0.035], name: "cowl" });
  cowl.rotation.x = -0.35;
  group.add(cowl);
  // underbody pan (not cut, keeps the floor of the bay and cabin)
  scene.add(mesh(new THREE.BoxGeometry(1.5, 0.02, 3.6), lib.m.underbody, { p: [0, 0.29, -0.95], name: "underbody", shadow: false }));

  // wheel-well liners (not cut) and wheels
  for (const zw of ZW) {
    for (const sx of [-1, 1]) {
      const linerMat = sx < 0 && zw === 0 ? lib.m.linerCut : lib.m.liner;
      const liner = mesh(new THREE.CylinderGeometry(ARCH_R - 0.005, ARCH_R - 0.005, 0.27, 40, 1, true, -Math.PI * 0.55, Math.PI * 1.1), linerMat, { name: "liner" });
      liner.position.set(sx * (CAR.wheelX - 0.01), ARCH_Y, zw);
      liner.rotation.set(-Math.PI / 2, 0, Math.PI / 2); // axis along x, open side down
      scene.add(liner);
      const wheel = buildWheel(lib, sx);
      wheel.position.set(sx * CAR.wheelX, CAR.wheelR, zw);
      scene.add(wheel);
    }
  }

  const interior = buildInterior(lib, clip);
  scene.add(interior);
  scene.add(buildRoad(lib));

  // ghost outline of the removed left half
  const ghostGroup = new THREE.Group();
  ghostGroup.add(new THREE.Mesh(shellGeo, ghost));
  ghostGroup.add(new THREE.Mesh(capF, ghost));
  ghostGroup.add(new THREE.Mesh(greenGeo, ghost));
  ghostGroup.renderOrder = 5;
  ghostGroup.children.forEach((c) => (c.renderOrder = 5));
  scene.add(ghostGroup);

  return {
    clip,
    ghostPlane,
    ghost,
    stalkCollar: interior.getObjectByName("collar"),
    telltale: lib.m.telltale,
    setCut(x) {
      // keep x >= cut on the solid body, x <= cut on the ghost
      clip.constant = -x;
      ghostPlane.constant = x;
    },
  };
}
