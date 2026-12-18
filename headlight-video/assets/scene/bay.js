// Engine bay: inner fenders (aprons) with strut towers, firewall, radiator and
// its support, the engine with alternator and belt, air box, coolant tank,
// brake booster. None of it is cut by the cutaway plane.
import * as THREE from "three";
import { PARTS } from "./layout.js";
import { V, roundedBox, mesh, tubeAlong, ribbedTube } from "./geo.js";

// the left inner fender is cut level so the battery and fuse box can be seen from the side
export const BAY_CUT_Y = 0.56;
const bayClip = new THREE.Plane(new THREE.Vector3(0, -1, 0), BAY_CUT_Y);

function bayMaterials(lib) {
  lib.make("bayPaint", { color: "#1d4c8f", rough: 0.42, metal: 0.45, physical: true, clearcoat: 0.6, clearcoatRough: 0.15, side: THREE.DoubleSide, env: 0.35 });
  lib.make("bayPaintCut", { color: "#1d4c8f", rough: 0.42, metal: 0.45, physical: true, clearcoat: 0.6, clearcoatRough: 0.15, side: THREE.DoubleSide, clip: [bayClip], env: 0.35 });
  lib.make("steelCut", { color: "#7d8288", rough: 0.4, metal: 1, clip: [bayClip] });
  lib.make("castAlu", { color: "#7c8188", flat: "#8a8f95", rough: 0.6, metal: 0.8, ph: { id: "asphalt_pit_lane", repeat: [6, 6], normal: 0.25, rough: false } });
  lib.make("engineCover", { color: "#1b1c1f", rough: 0.5, ph: { id: "rubberized_track", repeat: [4, 4], normal: 0.15, rough: false } });
  lib.make("blackPlastic", { color: "#161719", rough: 0.6, ph: { id: "rubberized_track", repeat: [5, 5], normal: 0.12, rough: false } });
  lib.make("rubberHose", { color: "#121314", rough: 0.75 });
  lib.make("radiatorCore", { color: "#3c4046", rough: 0.6, metal: 0.7 });
  lib.make("steel", { color: "#7d8288", rough: 0.4, metal: 1 });
  lib.make("coolantTank", { color: "#e8e6df", glass: true, opacity: 0.55, rough: 0.35, physical: true, depthWrite: false });
  lib.make("coolant", { color: "#e0457b", rough: 0.2, opacity: 0.85, glass: true, physical: true });
  lib.make("yellowCap", { color: "#e6b820", rough: 0.45 });
  lib.make("belt", { color: "#141415", rough: 0.7 });
  lib.make("heatShield", { color: "#b5b8bc", rough: 0.35, metal: 1 });
}

function apron(lib, sx) {
  const g = new THREE.Group();
  const paint = sx < 0 ? lib.m.bayPaintCut : lib.m.bayPaint;
  const steel = sx < 0 ? lib.m.steelCut : lib.m.steel;
  const x = sx * Math.abs(PARTS.apronX);
  // inner fender: a vertical panel from the firewall to the radiator support
  const shape = new THREE.Shape();
  shape.moveTo(-0.27, 0.36);
  shape.lineTo(0.7, 0.36);
  shape.lineTo(0.7, 0.74);
  shape.quadraticCurveTo(0.45, 0.79, 0.2, 0.8);
  shape.lineTo(-0.27, 0.86);
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, { depth: 0.012, bevelEnabled: true, bevelThickness: 0.004, bevelSize: 0.004, bevelSegments: 2 });
  const panel = mesh(geo, paint, { name: "apron" });
  panel.rotation.y = -Math.PI / 2; // shape x -> world z, extrude -> world x
  panel.position.x = x + (sx < 0 ? 0.006 : -0.006);
  g.add(panel);
  // strut tower dome and the strut top
  const tower = mesh(new THREE.CylinderGeometry(0.075, 0.095, 0.3, 32), paint);
  tower.position.set(sx * 0.69, 0.66, 0.0);
  g.add(tower);
  const top = mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.02, 32), paint);
  top.position.set(sx * 0.69, 0.81, 0.0);
  g.add(top);
  for (let k = 0; k < 3; k++) {
    const a = (k / 3) * Math.PI * 2;
    g.add(mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.016, 6), steel, { p: [sx * 0.69 + Math.cos(a) * 0.05, 0.825, Math.sin(a) * 0.05] }));
  }
  g.add(mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.03, 16), steel, { p: [sx * 0.69, 0.83, 0] }));
  return g;
}

function engine(lib) {
  const g = new THREE.Group();
  const E = PARTS.engine;
  const [ex, ey, ez] = E.p;
  // block and head
  g.add(mesh(roundedBox(0.54, 0.3, 0.4, 0.035), lib.m.castAlu, { p: [ex, 0.53, ez], name: "block" }));
  g.add(mesh(roundedBox(0.5, 0.1, 0.3, 0.03), lib.m.castAlu, { p: [ex, 0.73, ez - 0.02] }));
  // engine cover with ribs and an oil cap
  g.add(mesh(roundedBox(0.48, 0.07, 0.28, 0.03), lib.m.engineCover, { p: [ex, 0.81, ez - 0.03], name: "engineCover" }));
  for (let k = 0; k < 7; k++) {
    g.add(mesh(roundedBox(0.36, 0.012, 0.012, 0.005), lib.m.engineCover, { p: [ex + 0.03, 0.85, ez - 0.13 + k * 0.03] }));
  }
  g.add(mesh(new THREE.CylinderGeometry(0.026, 0.028, 0.025, 24), lib.m.yellowCap, { p: [ex - 0.19, 0.855, ez - 0.1] }));
  // intake: plenum behind the head and four runners
  g.add(mesh(roundedBox(0.44, 0.09, 0.1, 0.035), lib.m.blackPlastic, { p: [ex, 0.69, ez - 0.29] }));
  for (let k = 0; k < 4; k++) {
    const x = ex - 0.15 + k * 0.1;
    const { geometry } = tubeAlong([[x, 0.68, ez - 0.17], [x, 0.74, ez - 0.22], [x, 0.71, ez - 0.27]], 0.022, 24, 12);
    g.add(mesh(geometry, lib.m.blackPlastic));
  }
  // exhaust heat shield at the front
  const shield = mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.46, 24, 1, true, 0, Math.PI), lib.m.heatShield);
  shield.rotation.set(0, 0, Math.PI / 2);
  shield.position.set(ex, 0.6, ez + 0.21);
  g.add(shield);
  // alternator on the left front corner, with pulleys and belt
  const alt = new THREE.Group();
  alt.position.set(ex - 0.3, 0.62, ez + 0.16);
  const body = mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.12, 32), lib.m.castAlu, { name: "alternator" });
  body.rotation.z = Math.PI / 2;
  alt.add(body);
  for (let k = 0; k < 10; k++) {
    const fin = mesh(new THREE.BoxGeometry(0.11, 0.006, 0.124), lib.m.castAlu);
    fin.rotation.x = (k / 10) * Math.PI;
    alt.add(fin);
  }
  const pulley = mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.02, 24), lib.m.steel);
  pulley.rotation.z = Math.PI / 2;
  pulley.position.x = 0.07;
  alt.add(pulley);
  g.add(alt);
  const crank = mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.025, 32), lib.m.steel);
  crank.rotation.z = Math.PI / 2;
  crank.position.set(ex - 0.23 + 0.0, 0.43, ez + 0.12);
  g.add(crank);
  const belt = tubeAlong([[ex - 0.23, 0.65, ez + 0.16], [ex - 0.23, 0.6, ez + 0.2], [ex - 0.23, 0.47, ez + 0.2], [ex - 0.23, 0.38, ez + 0.13], [ex - 0.23, 0.42, ez + 0.05], [ex - 0.23, 0.6, ez + 0.12], [ex - 0.23, 0.65, ez + 0.16]], 0.006, 80, 8);
  g.add(mesh(belt.geometry, lib.m.belt));
  return g;
}

function front(lib) {
  const g = new THREE.Group();
  // radiator support: upper bar and side posts
  g.add(mesh(roundedBox(1.2, 0.05, 0.06, 0.015), lib.m.blackPlastic, { p: [0, 0.83, 0.74], name: "coreSupport" }));
  for (const sx of [-1, 1]) g.add(mesh(roundedBox(0.05, 0.45, 0.05, 0.015), lib.m.blackPlastic, { p: [sx * 0.43, 0.6, 0.74] }));
  // radiator: tanks and the finned core
  const finTex = lib.canvas(32, 256, (c, w, h) => {
    c.fillStyle = "#808080";
    c.fillRect(0, 0, w, h);
    c.fillStyle = "#1a1a1a";
    for (let y = 0; y < h; y += 4) c.fillRect(0, y, w, 1);
    c.fillStyle = "#ffffff";
    c.fillRect(14, 0, 4, h);
  }, { srgb: false, repeat: [24, 3] });
  lib.make("radiatorFins", { color: "#3c4046", rough: 0.55, metal: 0.6, bumpMap: finTex, bumpScale: 2 });
  g.add(mesh(new THREE.BoxGeometry(0.78, 0.32, 0.035), lib.m.radiatorFins, { p: [0, 0.6, 0.735], name: "radiator" }));
  g.add(mesh(roundedBox(0.8, 0.05, 0.06, 0.012), lib.m.blackPlastic, { p: [0, 0.785, 0.735] }));
  g.add(mesh(roundedBox(0.8, 0.05, 0.06, 0.012), lib.m.blackPlastic, { p: [0, 0.415, 0.735] }));
  // fan shroud behind
  g.add(mesh(roundedBox(0.7, 0.3, 0.05, 0.03), lib.m.blackPlastic, { p: [0, 0.6, 0.69] }));
  // upper hose to the engine
  const hose = tubeAlong([[0.25, 0.79, 0.7], [0.27, 0.8, 0.6], [0.2, 0.78, 0.52]], 0.018, 30, 12);
  g.add(mesh(hose.geometry, lib.m.rubberHose));
  // coolant tank (right front) with pink coolant inside
  g.add(mesh(roundedBox(0.12, 0.13, 0.1, 0.025), lib.m.coolantTank, { p: [0.52, 0.76, 0.52], name: "coolantTank" }));
  g.add(mesh(roundedBox(0.11, 0.07, 0.09, 0.02), lib.m.coolant, { p: [0.52, 0.73, 0.52] }));
  g.add(mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.02, 20), lib.m.blackPlastic, { p: [0.52, 0.835, 0.52] }));
  // air box (right) with its intake duct
  g.add(mesh(roundedBox(0.28, 0.14, 0.3, 0.04), lib.m.blackPlastic, { p: [0.5, 0.72, 0.12], name: "airbox" }));
  const duct = ribbedTube(new THREE.CatmullRomCurve3([V(0.38, 0.75, 0.1), V(0.3, 0.82, 0.05), V(0.2, 0.82, 0.02)]), 0.035, 60, 0.004, 80, 14);
  g.add(mesh(duct, lib.m.rubberHose));
  // brake booster and master cylinder (right-hand drive: on the right of the firewall)
  const booster = mesh(new THREE.CylinderGeometry(0.115, 0.115, 0.1, 40), lib.m.blackPlastic, { name: "booster" });
  booster.rotation.x = Math.PI / 2;
  booster.position.set(0.42, 0.72, -0.22);
  g.add(booster);
  const master = mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.16, 20), lib.m.steel);
  master.rotation.x = Math.PI / 2;
  master.position.set(0.42, 0.72, -0.1);
  g.add(master);
  g.add(mesh(roundedBox(0.08, 0.06, 0.06, 0.015), lib.m.coolantTank, { p: [0.42, 0.78, -0.1] }));
  g.add(mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.02, 16), lib.m.blackPlastic, { p: [0.42, 0.82, -0.1] }));
  return g;
}

export function buildBay(scene, lib) {
  bayMaterials(lib);
  const g = new THREE.Group();
  g.name = "bay";
  g.add(apron(lib, -1), apron(lib, 1));
  // firewall with a lip at the cowl
  g.add(mesh(new THREE.BoxGeometry(1.5, 0.58, 0.02), lib.m.bayPaint, { p: [0, 0.63, PARTS.firewallZ], name: "firewall" }));
  g.add(mesh(new THREE.BoxGeometry(1.5, 0.02, 0.06), lib.m.bayPaint, { p: [0, 0.92, PARTS.firewallZ + 0.03] }));
  // bay floor / subframe
  g.add(mesh(roundedBox(1.1, 0.06, 1.0, 0.02), lib.m.blackPlastic, { p: [0, 0.32, 0.25] }));
  g.add(engine(lib));
  g.add(front(lib));
  scene.add(g);
  return g;
}
