// The headlight circuit: battery, fuse box (fuses, relays), our 15 A fuse and
// our relay with its working parts, wiring, ground points and both
// headlamps (housing, chrome reflector, H4 halogen bulb, lens).
import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { PARTS, WIRES } from "./layout.js";
import { V, loft, roundedBox, lathe, mesh, tubeAlong, ribbedTube, helixCurve } from "./geo.js";
import { frontZ } from "./body.js";
import { flowTube, glowSprite, beamCone } from "./fx.js";

const AMBER = "#ffab3d";
const CYAN = "#45d4ff";

function circuitMaterials(lib, lampClip) {
  // battery
  lib.make("batteryCase", { color: "#1c1d20", rough: 0.45, physical: true, clearcoat: 0.3, opacity: 1, depthWrite: true, ph: { id: "rubberized_track", repeat: [2, 2], normal: 0.08, rough: false } });
  lib.m.batteryCase.transparent = true;
  lib.m.batteryCase.depthWrite = true;
  lib.make("batteryLid", { color: "#2b2d31", rough: 0.5, opacity: 1 });
  lib.m.batteryLid.transparent = true;
  lib.m.batteryLid.depthWrite = true;
  lib.make("lead", { color: "#8d9095", rough: 0.55, metal: 0.8 });
  lib.make("redBoot", { color: "#c2262b", rough: 0.55, physical: true, clearcoat: 0.2 });
  lib.make("blackBoot", { color: "#1a1a1c", rough: 0.6 });
  lib.make("brass", { color: "#c7a052", rough: 0.32, metal: 1 });
  lib.make("silver", { color: "#dadde0", rough: 0.22, metal: 1 });
  lib.make("copper", { color: "#c4703a", rough: 0.32, metal: 1 });
  lib.make("coilCopper", { color: "#c4703a", rough: 0.32, metal: 1, emissive: CYAN, emissiveIntensity: 0 });
  lib.make("coilCopperDark", { color: "#9c5528", rough: 0.42, metal: 1, emissive: CYAN, emissiveIntensity: 0 });
  lib.make("busbar", { color: "#c97a44", rough: 0.3, metal: 1 });
  lib.make("ironCore", { color: "#6e7379", rough: 0.38, metal: 1 });
  lib.make("cellPlate", { color: "#4a4d52", rough: 0.6, metal: 0.4, emissive: "#ff8418", emissiveIntensity: 0 });
  // fuse box
  lib.make("fuseBox", { color: "#18191b", rough: 0.55, ph: { id: "rubberized_track", repeat: [2, 2], normal: 0.08, rough: false } });
  lib.make("fuseDeck", { color: "#26282c", rough: 0.6 });
  lib.make("relayCover", { color: "#1b1c1f", rough: 0.42, physical: true, clearcoat: 0.25, opacity: 1 });
  lib.m.relayCover.transparent = true;
  lib.m.relayCover.depthWrite = true;
  lib.make("relayStatic", { color: "#1b1c1f", rough: 0.42, physical: true, clearcoat: 0.25 });
  lib.make("relayBase", { color: "#2a2c30", rough: 0.6 });
  lib.make("zinc", { color: "#b9bcc0", rough: 0.35, metal: 1, emissive: AMBER, emissiveIntensity: 0 });
  const fuseCols = { blue: "#2a64d8", red: "#d42b27", yellow: "#efbf12", green: "#249944", tan: "#c49a62", brown: "#7b4a28" };
  for (const [k, c] of Object.entries(fuseCols)) {
    lib.make(`fuse_${k}`, { color: c, rough: 0.22, physical: true, clearcoat: 0.6, opacity: 0.78, depthWrite: true });
  }
  // wires
  lib.make("wireRed", { color: "#c4221d", rough: 0.42, physical: true, clearcoat: 0.3 });
  lib.make("wireYellow", { color: "#e6be19", rough: 0.42, physical: true, clearcoat: 0.3 });
  lib.make("wireBlack", { color: "#151516", rough: 0.45, physical: true, clearcoat: 0.3 });
  lib.make("loom", { color: "#121213", rough: 0.6 });
  // headlamps (left one is cut along its middle)
  for (const [suffix, clip] of [["L", [lampClip]], ["R", undefined]]) {
    lib.make(`lampHousing${suffix}`, { color: "#111214", rough: 0.6, side: THREE.DoubleSide, clip });
    lib.make(`reflector${suffix}`, { color: "#f2f3f5", flat: "#d9dbde", rough: 0.06, metal: 1, side: THREE.DoubleSide, clip, env: 0.32 });
    lib.make(`bezel${suffix}`, { color: "#1b1c1f", rough: 0.35, metal: 0.6, side: THREE.DoubleSide, clip });
    lib.make(`lens${suffix}`, { color: "#e9f1f8", glass: true, opacity: 0.16, rough: 0.03, physical: true, clearcoat: 1, side: THREE.DoubleSide, clip, env: 0.2 });
  }
  lib.make("bulbGlass", { color: "#f4f6f8", glass: true, opacity: 0.22, rough: 0.02, physical: true, clearcoat: 1 });
  lib.make("bulbCap", { color: "#111111", rough: 0.4 });
  lib.make("tungsten", { color: "#7b7e82", rough: 0.45, metal: 1, emissive: "#ff7a26", emissiveIntensity: 0 });
  lib.make("bulbBase", { color: "#c9ccd0", rough: 0.3, metal: 1 });
}

// ---------- battery ----------
function battery(lib, fx) {
  const g = new THREE.Group();
  g.name = "battery";
  const B = PARTS.battery;
  const [bx, by, bz] = B.p;
  const [sw, , sd] = B.s;
  const yBottom = by - B.s[1] / 2;
  // tray under the battery
  g.add(mesh(roundedBox(sw + 0.03, 0.02, sd + 0.03, 0.006), lib.m.steel, { p: [bx, yBottom - 0.01, bz] }));
  // case and lid
  const caseH = 0.17;
  g.add(mesh(roundedBox(sw, caseH, sd, 0.01), lib.m.batteryCase, { p: [bx, yBottom + caseH / 2, bz], name: "batteryCase" }));
  const lid = mesh(roundedBox(sw + 0.004, 0.028, sd + 0.004, 0.008), lib.m.batteryLid, { p: [bx, yBottom + caseH + 0.014, bz], name: "batteryLid" });
  g.add(lid);
  // vent strip with six cell caps
  g.add(mesh(roundedBox(sw - 0.05, 0.006, 0.03, 0.003), lib.m.batteryLid, { p: [bx, yBottom + caseH + 0.031, bz - 0.04] }));
  // label on the front face
  const labelTex = lib.canvas(512, 256, (c, w, h) => {
    const grad = c.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, "#1f2a36");
    grad.addColorStop(1, "#0f151c");
    c.fillStyle = grad;
    c.fillRect(0, 0, w, h);
    c.fillStyle = "#e9eef3";
    c.font = "bold 120px Arial, sans-serif";
    c.textBaseline = "middle";
    c.fillText("12V", 36, 112);
    c.font = "bold 34px Arial, sans-serif";
    c.fillStyle = "#9fb1c2";
    c.fillText("45 Ah · 360 A", 40, 200);
    c.fillStyle = "#e04a3c";
    c.font = "bold 90px Arial, sans-serif";
    c.fillText("+", 400, 90);
    c.fillStyle = "#e9eef3";
    c.fillText("−", 404, 178);
  });
  lib.make("batteryLabel", { color: "#ffffff", flat: "#1f2a36", map: labelTex, rough: 0.5, opacity: 1 });
  lib.m.batteryLabel.transparent = true;
  const label = mesh(new THREE.PlaneGeometry(0.17, 0.085), lib.m.batteryLabel, { p: [bx - 0.01, yBottom + 0.09, bz + sd / 2 + 0.0012], name: "batteryLabel", shadow: false });
  g.add(label);
  // cells inside (seen when the case turns see-through): six groups of plates
  const cells = [];
  const cellW = (sw - 0.02) / 6;
  for (let k = 0; k < 6; k++) {
    const cx = bx - sw / 2 + 0.01 + cellW * (k + 0.5);
    const plates = [];
    for (let j = 0; j < 5; j++) {
      const geo = new THREE.BoxGeometry(0.0028, caseH - 0.04, sd - 0.03);
      geo.translate(cx - cellW / 2 + 0.006 + j * ((cellW - 0.012) / 4), yBottom + caseH / 2 - 0.005, bz);
      plates.push(geo);
    }
    const mat = lib.m.cellPlate.clone();
    lib.m[`cell${k}`] = mat;
    const cell = mesh(mergeGeometries(plates), mat, { name: `cell${k}`, shadow: false });
    cell.visible = false;
    g.add(cell);
    cells.push(cell);
    if (k > 0) {
      const wall = mesh(new THREE.BoxGeometry(0.002, caseH - 0.02, sd - 0.01), lib.m.batteryCase, { p: [cx - cellW / 2, yBottom + caseH / 2, bz], shadow: false });
      wall.visible = false;
      g.add(wall);
      cells.push(wall);
    }
  }
  // posts and clamps
  const post = (p, boot) => {
    const pg = new THREE.Group();
    pg.position.set(...p);
    pg.add(mesh(new THREE.CylinderGeometry(0.0085, 0.0105, 0.02, 24), lib.m.lead, { p: [0, 0.01, 0] }));
    pg.add(mesh(new THREE.TorusGeometry(0.0125, 0.004, 10, 28), lib.m.lead, { p: [0, 0.012, 0], r: [Math.PI / 2, 0, 0] }));
    pg.add(mesh(roundedBox(0.012, 0.01, 0.024, 0.003), lib.m.lead, { p: [0, 0.012, 0.018] }));
    pg.add(mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.03, 10), lib.m.steel, { p: [0.008, 0.012, 0.018], r: [0, 0, Math.PI / 2] }));
    if (boot) {
      const b = mesh(new THREE.SphereGeometry(0.022, 24, 16, 0, Math.PI * 2, 0, Math.PI / 2), boot, { name: "boot" });
      b.scale.set(1, 1.1, 1.3);
      b.position.set(0, 0.008, 0.008);
      pg.add(b);
    }
    return pg;
  };
  g.add(post(PARTS.batteryPlus, lib.m.redBoot));
  g.add(post(PARTS.batteryMinus, null));
  // + and - marks moulded in the lid
  // hold-down bar
  g.add(mesh(roundedBox(sw + 0.05, 0.006, 0.026, 0.002), lib.m.steel, { p: [bx, yBottom + caseH + 0.031, bz - 0.06] }));
  for (const sx of [-1, 1]) {
    g.add(mesh(new THREE.CylinderGeometry(0.0035, 0.0035, caseH + 0.05, 10), lib.m.steel, { p: [bx + sx * (sw / 2 + 0.022), yBottom + caseH / 2 + 0.005, bz - 0.06] }));
    g.add(mesh(new THREE.CylinderGeometry(0.007, 0.007, 0.008, 6), lib.m.steel, { p: [bx + sx * (sw / 2 + 0.022), yBottom + caseH + 0.037, bz - 0.06] }));
  }
  fx.cells = cells;
  return g;
}

// ---------- blade fuses ----------
function bladeFuse(lib, colour, { hero = false } = {}) {
  const g = new THREE.Group();
  const bodyMat = lib.m[`fuse_${colour}`];
  g.add(mesh(roundedBox(0.0191, 0.0085, 0.0051, 0.0012), bodyMat, { p: [0, 0.00425, 0], shadow: false }));
  g.add(mesh(roundedBox(0.0191, 0.0038, 0.0056, 0.0013), bodyMat, { p: [0, 0.0102, 0], shadow: false }));
  for (const sx of [-1, 1]) {
    g.add(mesh(new THREE.BoxGeometry(0.0028, 0.0085, 0.0006), lib.m.silver, { p: [sx * 0.0055, 0.00125, 0], shadow: false }));
  }
  // the fusible strip between the blades, with its narrow neck
  const strip = tubeAlong([[-0.0055, 0.0052, 0], [-0.0038, 0.0068, 0], [-0.0012, 0.0058, 0], [0, 0.0058, 0], [0.0012, 0.0058, 0], [0.0038, 0.0068, 0], [0.0055, 0.0052, 0]], 0.0005, 40, 8);
  const el = mesh(strip.geometry, lib.m.zinc, { shadow: false });
  el.scale.z = 0.45;
  g.add(el);
  if (hero) {
    const numTex = lib.canvas(128, 64, (c, w, h) => {
      c.fillStyle = "#2a64d8";
      c.fillRect(0, 0, w, h);
      c.fillStyle = "#ffffff";
      c.font = "bold 48px Arial, sans-serif";
      c.textAlign = "center";
      c.textBaseline = "middle";
      c.fillText("15", w / 2, h / 2 + 2);
    });
    lib.make("fuseNumber", { color: "#ffffff", flat: "#2a64d8", map: numTex, rough: 0.3 });
    g.add(mesh(new THREE.PlaneGeometry(0.012, 0.0045), lib.m.fuseNumber, { p: [0, 0.01215, 0], r: [-Math.PI / 2, 0, 0], shadow: false }));
    g.userData.strip = strip.curve;
  }
  return g;
}

function maxiFuse(lib, colour) {
  const g = new THREE.Group();
  g.add(mesh(roundedBox(0.029, 0.017, 0.0085, 0.002), lib.m[`fuse_${colour}`], { p: [0, 0.0085, 0], shadow: false }));
  g.add(mesh(roundedBox(0.029, 0.006, 0.01, 0.002), lib.m[`fuse_${colour}`], { p: [0, 0.019, 0], shadow: false }));
  return g;
}

// ---------- relay ----------
function relay(lib, { hero = false } = {}) {
  const g = new THREE.Group();
  g.add(mesh(roundedBox(0.026, 0.003, 0.026, 0.001), lib.m.relayBase, { p: [0, 0.0015, 0] }));
  const cover = mesh(roundedBox(0.028, 0.025, 0.028, 0.0025), hero ? lib.m.relayCover : lib.m.relayStatic, { p: [0, 0.0128, 0], name: hero ? "relayCover" : "relay" });
  g.add(cover);
  if (!hero) return g;
  cover.renderOrder = 4;
  const parts = new THREE.Group();
  parts.name = "relayParts";
  const coilX = -0.0035;
  // bobbin flanges, winding, core
  for (const y of [0.0045, 0.0175]) parts.add(mesh(new THREE.CylinderGeometry(0.0062, 0.0062, 0.0008, 32), lib.m.relayBase, { p: [coilX, y, 0] }));
  parts.add(mesh(new THREE.CylinderGeometry(0.0055, 0.0055, 0.0122, 32), lib.m.coilCopperDark, { p: [coilX, 0.011, 0], name: "winding" }));
  const helix = helixCurve(0.0057, 0.0051, 0.0169, 18, 900);
  const wire = mesh(new THREE.TubeGeometry(helix, 900, 0.00028, 6, false), lib.m.coilCopper, { name: "coilWire" });
  wire.position.x = coilX;
  parts.add(wire);
  parts.add(mesh(new THREE.CylinderGeometry(0.0024, 0.0024, 0.0162, 20), lib.m.ironCore, { p: [coilX, 0.0111, 0] }));
  // yoke: under the coil and up its side
  parts.add(mesh(new THREE.BoxGeometry(0.0112, 0.0012, 0.007), lib.m.ironCore, { p: [0.0006, 0.0036, 0] }));
  parts.add(mesh(new THREE.BoxGeometry(0.0012, 0.0168, 0.007), lib.m.ironCore, { p: [0.0061, 0.0114, 0] }));
  // armature on a hinge at the top of the yoke; carries the moving contact
  const arm = new THREE.Group();
  arm.name = "armature";
  arm.position.set(0.0061, 0.0204, 0);
  arm.add(mesh(new THREE.BoxGeometry(0.0196, 0.0009, 0.0068), lib.m.ironCore, { p: [-0.0088, 0, 0] }));
  arm.add(mesh(new THREE.CylinderGeometry(0.0013, 0.0013, 0.0008, 20), lib.m.silver, { p: [-0.0178, -0.00085, 0] }));
  arm.add(mesh(new THREE.BoxGeometry(0.0025, 0.0007, 0.004), lib.m.ironCore, { p: [0.0018, 0.0005, 0] }));
  parts.add(arm);
  // return spring behind the hinge
  const spring = mesh(new THREE.TubeGeometry(helixCurve(0.0007, 0.0, 0.0042, 7, 200), 200, 0.00016, 5, false), lib.m.steel);
  spring.position.set(0.0078, 0.0166, 0);
  parts.add(spring);
  // fixed (normally open) contact on a brass post
  const contactX = 0.0061 - 0.0178;
  parts.add(mesh(new THREE.BoxGeometry(0.0016, 0.0158, 0.004), lib.m.brass, { p: [contactX, 0.0107, 0] }));
  parts.add(mesh(new THREE.CylinderGeometry(0.0013, 0.0013, 0.0008, 20), lib.m.silver, { p: [contactX, 0.0189, 0], name: "fixedContact" }));
  // coil leads
  for (const z of [-0.0025, 0.0025]) {
    const lead = tubeAlong([[coilX + 0.005, 0.005, z], [coilX + 0.0065, 0.0035, z * 1.4], [coilX + 0.007, 0.0025, z * 1.8]], 0.00022, 12, 5);
    parts.add(mesh(lead.geometry, lib.m.copper));
  }
  g.add(parts);
  // magnetic field: loops up through the core and round the outside of the coil
  const loops = [];
  for (let k = 0; k < 6; k++) {
    const phi = (k / 6) * Math.PI * 2 + 0.3;
    const pts = [];
    for (let s = 0; s <= 64; s++) {
      const t = Math.PI - (s / 64) * Math.PI * 2; // inner side runs upward first
      const r = 0.0078 + 0.0064 * Math.cos(t);
      const y = 0.0112 + 0.0108 * Math.sin(-t + Math.PI);
      pts.push(V(coilX + r * Math.cos(phi), y, r * Math.sin(phi)));
    }
    loops.push(new THREE.CatmullRomCurve3(pts, true));
  }
  g.userData.fieldLoops = loops;
  g.userData.contactX = contactX;
  return g;
}

// ---------- fuse box ----------
function fuseBox(lib, fx) {
  const g = new THREE.Group();
  g.name = "fuseBox";
  const F = PARTS.fuseBox;
  const top = F.p[1] + F.s[1] / 2;
  g.add(mesh(roundedBox(...F.s, 0.012), lib.m.fuseBox, { p: F.p, name: "fuseBoxBody" }));
  g.add(mesh(roundedBox(F.s[0] - 0.012, 0.003, F.s[2] - 0.012, 0.0015), lib.m.fuseDeck, { p: [F.p[0], top + 0.0005, F.p[2]] }));
  // mounting tabs
  for (const sx of [-1, 1]) g.add(mesh(roundedBox(0.03, 0.006, 0.03, 0.003), lib.m.fuseBox, { p: [F.p[0] + sx * 0.11, F.p[1] - 0.03, F.p[2]] }));
  // input stud with nut
  const [ix, iy, iz] = PARTS.fuseInput;
  // the main input stud sits under a red rubber cap, the battery cable enters it
  g.add(mesh(new THREE.CylinderGeometry(0.01, 0.011, 0.004, 24), lib.m.brass, { p: [ix, iy + 0.002, iz] }));
  const cap = mesh(new THREE.SphereGeometry(0.014, 28, 14, 0, Math.PI * 2, 0, Math.PI / 2), lib.m.redBoot, { p: [ix, iy + 0.003, iz], name: "inputCap" });
  cap.scale.set(1, 1.15, 1.1);
  g.add(cap);
  // fuses: row behind, our fuse, row in front, two maxi fuses
  const place = (obj, x, z, yaw = 0) => {
    obj.position.set(x, top, z);
    obj.rotation.y = yaw;
    g.add(obj);
    return obj;
  };
  ["tan", "red", "yellow", "green"].forEach((c, k) => place(bladeFuse(lib, c), -0.53 + k * 0.0215, 0.255));
  const hero = place(bladeFuse(lib, "blue", { hero: true }), PARTS.fuse[0], PARTS.fuse[2]);
  hero.name = "heroFuse";
  ["red", "blue"].forEach((c, k) => place(bladeFuse(lib, c), -0.48 + k * 0.0215, 0.348));
  place(maxiFuse(lib, "yellow"), -0.548, 0.345);
  place(maxiFuse(lib, "green"), -0.513, 0.345);
  // relays: ours, plus two more behind it
  const heroRelay = place(relay(lib, { hero: true }), PARTS.relay[0], PARTS.relay[2], PARTS.relayYaw);
  heroRelay.name = "heroRelay";
  place(relay(lib), -0.42, 0.262, 0.0);
  place(relay(lib), -0.386, 0.262, 0.0);
  fx.heroFuse = hero;
  fx.heroRelay = heroRelay;
  return g;
}

// ---------- headlamp ----------
function headlamp(lib, side) {
  const S = side < 0 ? "L" : "R";
  const L = PARTS.lamp;
  const cx = side * L.x;
  const cy = L.y;
  const g = new THREE.Group();
  g.name = `headlamp${S}`;
  // lens: follows the body's front corner, slightly domed
  const rings = [];
  const ny = 9;
  const nx = 28;
  for (let j = 0; j <= ny; j++) {
    const y = cy - L.hy - 0.004 + ((2 * L.hy + 0.008) * j) / ny;
    const dome = 0.006 * Math.sin((j / ny) * Math.PI);
    const ring = [];
    for (let i = 0; i <= nx; i++) {
      const x = cx - L.hx - 0.004 + ((2 * L.hx + 0.008) * i) / nx;
      ring.push(V(x, y, frontZ(x) + 0.004 + dome * Math.sin((i / nx) * Math.PI)));
    }
    rings.push(ring);
  }
  const lens = mesh(loft(rings), lib.m[`lens${S}`], { name: `lens${S}`, shadow: false });
  lens.renderOrder = 6;
  g.add(lens);
  // housing: an open-fronted black box behind the lens
  const depthFront = 0.875;
  const hd = depthFront - L.backZ;
  const housingGeo = new THREE.BoxGeometry(2 * L.hx, 2 * L.hy + 0.006, hd);
  const hidden = new THREE.MeshBasicMaterial({ visible: false });
  const H = lib.m[`lampHousing${S}`];
  g.add(mesh(housingGeo, [H, H, H, H, hidden, H], { p: [cx, cy, L.backZ + hd / 2], name: `housing${S}` }));
  // bezel with a round opening for the reflector
  const bez = new THREE.Shape();
  bez.moveTo(-L.hx, -L.hy);
  bez.lineTo(L.hx, -L.hy);
  bez.lineTo(L.hx, L.hy);
  bez.lineTo(-L.hx, L.hy);
  bez.closePath();
  const hole = new THREE.Path();
  hole.absarc(0, 0, L.mouthR + 0.002, 0, Math.PI * 2, true);
  bez.holes.push(hole);
  g.add(mesh(new THREE.ShapeGeometry(bez, 32), lib.m[`bezel${S}`], { p: [cx, cy, L.mouthZ + 0.002], shadow: false }));
  // reflector: paraboloid around the bulb
  const f = L.focusZ - L.vertexZ;
  const prof = [];
  for (let k = 0; k <= 24; k++) {
    const r = 0.012 + ((L.mouthR - 0.012) * k) / 24;
    prof.push([r, (r * r) / (4 * f)]);
  }
  const refl = mesh(lathe(prof, 72), lib.m[`reflector${S}`], { name: `reflector${S}` });
  refl.rotation.x = Math.PI / 2;
  refl.position.set(cx, cy, L.vertexZ);
  g.add(refl);
  // H4 halogen bulb
  const bulb = new THREE.Group();
  bulb.name = `bulb${S}`;
  bulb.position.set(cx, cy, 0);
  const flange = mesh(new THREE.CylinderGeometry(0.0145, 0.0145, 0.0018, 36), lib.m.bulbBase);
  flange.rotation.x = Math.PI / 2;
  flange.position.z = L.vertexZ - 0.004;
  bulb.add(flange);
  for (let k = 0; k < 3; k++) {
    const a = (k / 3) * Math.PI * 2 + 0.4;
    const tab = mesh(new THREE.BoxGeometry(0.006, 0.004, 0.0016), lib.m.bulbBase);
    tab.position.set(Math.cos(a) * 0.016, Math.sin(a) * 0.016, L.vertexZ - 0.004);
    tab.rotation.z = a;
    bulb.add(tab);
  }
  const skirt = mesh(new THREE.CylinderGeometry(0.0078, 0.0085, 0.018, 28), lib.m.bulbBase);
  skirt.rotation.x = Math.PI / 2;
  skirt.position.z = L.vertexZ - 0.002;
  bulb.add(skirt);
  const capsuleLen = L.focusZ + 0.012 - (L.vertexZ + 0.005);
  const glass = mesh(new THREE.CylinderGeometry(0.0056, 0.0056, capsuleLen, 28, 1, true), lib.m.bulbGlass, { shadow: false });
  glass.rotation.x = Math.PI / 2;
  glass.position.z = L.vertexZ + 0.005 + capsuleLen / 2;
  glass.renderOrder = 7;
  bulb.add(glass);
  const dome = mesh(new THREE.SphereGeometry(0.0056, 28, 14, 0, Math.PI * 2, 0, Math.PI / 2), lib.m.bulbGlass, { shadow: false });
  dome.rotation.x = Math.PI / 2;
  dome.position.z = L.focusZ + 0.012;
  dome.renderOrder = 7;
  bulb.add(dome);
  const tipCap = mesh(new THREE.SphereGeometry(0.0057, 24, 8, 0, Math.PI * 2, 0, 0.75), lib.m.bulbCap, { shadow: false });
  tipCap.rotation.x = Math.PI / 2;
  tipCap.position.z = L.focusZ + 0.012;
  bulb.add(tipCap);
  // tungsten filament along the axis at the focus, with its support wires and shield cup
  const fil = helixCurve(0.00085, -0.0028, 0.0028, 9, 300);
  const filament = mesh(new THREE.TubeGeometry(fil, 300, 0.00018, 5, false), lib.m.tungsten, { name: `filament${S}`, shadow: false });
  filament.rotation.x = Math.PI / 2;
  filament.position.z = L.focusZ;
  bulb.add(filament);
  for (const yy of [0.0018, -0.0018]) {
    const w = tubeAlong([[0, yy, L.vertexZ + 0.004], [0, yy * 1.1, L.focusZ - 0.004], [0, yy * 0.5, L.focusZ - 0.0028]], 0.00022, 12, 5);
    bulb.add(mesh(w.geometry, lib.m.bulbBase, { shadow: false }));
  }
  const cup = mesh(new THREE.CylinderGeometry(0.0021, 0.0021, 0.0075, 20, 1, true, Math.PI * 0.5, Math.PI), lib.m.bulbBase, { shadow: false });
  cup.rotation.x = Math.PI / 2;
  cup.position.set(0, -0.0006, L.focusZ);
  bulb.add(cup);
  g.add(bulb);
  // connector plug at the back of the housing
  g.add(mesh(roundedBox(0.03, 0.022, 0.026, 0.004), lib.m.blackBoot, { p: [cx, cy, L.backZ - 0.012] }));
  g.userData.filament = filament;
  return g;
}

// ---------- wires ----------
function wires(lib, scene) {
  const curves = {};
  const add = (key, radius, mat, { loomed = false } = {}) => {
    const { curve, geometry } = tubeAlong(WIRES[key], radius, 160, 10);
    curves[key] = curve;
    scene.add(mesh(geometry, mat, { name: key }));
    if (loomed) {
      const loom = ribbedTube(curve, radius + 0.0045, 260, 0.0012, 420, 12);
      scene.add(mesh(loom, lib.m.loom, { name: `${key}Loom` }));
    }
  };
  add("battToFuse", 0.0055, lib.m.wireRed);
  add("busIn", 0.0011, lib.m.busbar);
  add("busOut", 0.0011, lib.m.busbar);
  add("relayToLampL", 0.0022, lib.m.wireRed);
  add("relayToLampR", 0.0022, lib.m.wireRed, { loomed: true });
  add("control", 0.0016, lib.m.wireYellow);
  add("groundLamp", 0.0022, lib.m.wireBlack);
  add("groundBatt", 0.0048, lib.m.wireBlack);
  // the body itself carries the return current: no wire, only the glow (fx)
  curves.groundPath = new THREE.CatmullRomCurve3(WIRES.groundPath.map((p) => V(...p)), false, "centripetal");
  // ring terminals and bolts at the ground points
  for (const p of [PARTS.groundFront, PARTS.groundBody]) {
    const t = mesh(new THREE.TorusGeometry(0.008, 0.0025, 8, 20), lib.m.copper, { p: [p[0] + 0.004, p[1], p[2]], r: [0, Math.PI / 2, 0] });
    scene.add(t);
    const bolt = mesh(new THREE.CylinderGeometry(0.0075, 0.0075, 0.006, 6), lib.m.steel, { p: [p[0] + 0.008, p[1], p[2]], r: [0, 0, Math.PI / 2] });
    scene.add(bolt);
  }
  return curves;
}

export function buildCircuit(scene, lib) {
  const lampClip = new THREE.Plane(new THREE.Vector3(1, 0, 0), 5);
  circuitMaterials(lib, lampClip);
  const fx = {};
  const g = new THREE.Group();
  g.name = "circuit";
  g.add(battery(lib, fx));
  g.add(fuseBox(lib, fx));
  const lampL = headlamp(lib, -1);
  const lampR = headlamp(lib, 1);
  g.add(lampL, lampR);
  scene.add(g);
  const curves = wires(lib, scene);

  // ---- light effects (only drawn in the materials pass) ----
  const fxGroup = new THREE.Group();
  fxGroup.name = "fx";
  scene.add(fxGroup);
  const flows = {};
  const addFlow = (key, curve, radius, colour, opts) => {
    flows[key] = flowTube(curve, radius, colour, opts);
    fxGroup.add(flows[key].mesh);
  };
  addFlow("battToFuse", curves.battToFuse, 0.0075, AMBER, { spacing: 0.05, speed: 0.16 });
  addFlow("busIn", curves.busIn, 0.0024, AMBER, { spacing: 0.02, speed: 0.05 });
  addFlow("busOut", curves.busOut, 0.0024, AMBER, { spacing: 0.02, speed: 0.05 });
  addFlow("relayToLampL", curves.relayToLampL, 0.0042, AMBER, { spacing: 0.04, speed: 0.14 });
  addFlow("relayToLampR", curves.relayToLampR, 0.0085, AMBER, { spacing: 0.05, speed: 0.14 });
  addFlow("control", curves.control, 0.0032, CYAN, { spacing: 0.04, speed: 0.12 });
  addFlow("groundLamp", curves.groundLamp, 0.0042, AMBER, { spacing: 0.03, speed: 0.1 });
  addFlow("groundPath", curves.groundPath, 0.0085, AMBER, { spacing: 0.05, speed: 0.12 });
  addFlow("groundBatt", curves.groundBatt, 0.0068, AMBER, { spacing: 0.04, speed: 0.12 });
  // our fuse's strip and the relay's coil field
  scene.updateMatrixWorld(true);
  const stripCurve = new THREE.CatmullRomCurve3(fx.heroFuse.userData.strip.points.map((p) => p.clone().applyMatrix4(fx.heroFuse.matrixWorld)));
  addFlow("fuseStrip", stripCurve, 0.0011, AMBER, { spacing: 0.004, speed: 0.012, segments: 60 });
  const relayM = fx.heroRelay.matrixWorld;
  const fieldFlows = fx.heroRelay.userData.fieldLoops.map((loop, k) => {
    const c = new THREE.CatmullRomCurve3(loop.points.map((p) => p.clone().applyMatrix4(relayM)), true);
    const f = flowTube(c, 0.00018, CYAN, { spacing: 0.006, speed: 0.01, segments: 120, radial: 6 });
    fxGroup.add(f.mesh);
    flows[`field${k}`] = f;
    return f;
  });
  // contact spark, bulb glows, beams, lamp lights
  const contactWorld = new THREE.Vector3(fx.heroRelay.userData.contactX, 0.0192, 0).applyMatrix4(relayM);
  const spark = glowSprite("#bfeaff", 0.012);
  spark.sprite.position.copy(contactWorld);
  fxGroup.add(spark.sprite);
  const lampFx = [-1, 1].map((side) => {
    const L = PARTS.lamp;
    const pos = new THREE.Vector3(side * L.x, L.y, L.focusZ);
    const glow = glowSprite("#ffd89a", 0.05);
    glow.sprite.position.copy(pos);
    fxGroup.add(glow.sprite);
    const lensGlow = glowSprite("#fff0d0", 0.36);
    lensGlow.sprite.position.set(side * L.x, L.y, frontZ(side * L.x) + 0.03);
    fxGroup.add(lensGlow.sprite);
    const beam = beamCone(6, 1.25);
    beam.mesh.position.set(side * L.x, L.y, frontZ(side * L.x) + 0.01);
    beam.mesh.rotation.x = 0.11;
    beam.mesh.rotation.y = side * 0.04;
    fxGroup.add(beam.mesh);
    const spot = new THREE.SpotLight("#fff1d8", 0, 0, 0.42, 0.65, 2);
    spot.position.set(side * L.x, L.y, frontZ(side * L.x) + 0.02);
    spot.target.position.set(side * L.x * 1.2, 0, 7.5);
    scene.add(spot, spot.target);
    const inner = new THREE.PointLight("#ffc98a", 0, 0.3, 2);
    inner.position.copy(pos);
    scene.add(inner);
    return { glow, lensGlow, beam, spot, inner };
  });
  return {
    g,
    lampClip,
    flows,
    fieldFlows,
    spark,
    lampFx,
    cells: fx.cells,
    armature: fx.heroRelay.getObjectByName("armature"),
    filaments: [lampL.userData.filament, lampR.userData.filament],
    fxGroup,
    points: {
      relay: new THREE.Vector3(0, 0.0125, 0).applyMatrix4(relayM),
      contact: contactWorld,
      coil: new THREE.Vector3(-0.0035, 0.011, 0).applyMatrix4(relayM),
      fuse: new THREE.Vector3(0, 0.008, 0).applyMatrix4(fx.heroFuse.matrixWorld),
    },
  };
}
