// The outdoor unit: sheet-steel casing on two concrete blocks, an L-shaped
// condenser coil along the back and the left side, an axial fan behind the
// front grille, and behind a partition the compressor compartment: a rotary
// compressor (shell, motor, rolling-piston pump) with its accumulator, the
// electronic expansion valve, the service valves and the inverter board.
import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { extrudeXY, extrudeXZ, extrudeZY, circlePts, roundRectPts } from "./shapes.js";
import { V, mesh, lathe } from "./geo.js";
import { ODU, PROP, COND, COMP, PUMP, ACC, EEV, SV, PCB } from "./layout.js";
import { coreMaterial } from "./indoor.js";
import { FinStack } from "./finstack.js";

// a closed solid of revolution from a closed (r, y) loop, centred at (x, z)
const solid = (loop, x, z, segs = 48) => {
  const g = lathe(loop, segs);
  g.translate(x, 0, z);
  return g;
};
const ring = (r0, r1, y0, y1) => [[r0, y0], [r1, y0], [r1, y1], [r0, y1], [r0, y0]];
const disc = (r, y0, y1) => [[0, y0], [r, y0], [r, y1], [0, y1]];

export function pocketMaterial() {
  // the gas between the roller and the bore of the rolling-piston pump, seen
  // from above where the pump is cut: suction side cool, compression side
  // heating up as the pocket shrinks, divided by the vane and the roller's
  // contact line
  return new THREE.ShaderMaterial({
    uniforms: {
      uPhi: { value: 0 },
      uVane: { value: PUMP.vane },
      uE: { value: PUMP.e },
      uRc: { value: PUMP.Rc },
      uRr: { value: PUMP.Rr },
      uCool: { value: new THREE.Color("#38d6ff") },
      uHot: { value: new THREE.Color("#ff3a1c") },
      uLevel: { value: 1 },
    },
    vertexShader: /* glsl */ `
      varying vec2 vP;
      void main() {
        vP = vec2(position.x, -position.z); // the disc lies in XZ; (a, b) = (x, -z)
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: /* glsl */ `
      uniform float uPhi, uVane, uE, uRc, uRr, uLevel;
      uniform vec3 uCool, uHot;
      varying vec2 vP;
      const float TAU = 6.2831853;
      void main() {
        float r = length(vP);
        if (r > uRc) discard;
        float ca = uVane + uPhi;
        vec2 c = uE * vec2(cos(ca), sin(ca));
        if (length(vP - c) < uRr) discard;
        float th = mod(atan(vP.y, vP.x) - uVane + TAU, TAU);
        float phi = mod(uPhi, TAU);
        float k = phi / TAU;
        vec3 col;
        if (th < phi) col = uCool * (0.85 + 0.15 * th / max(phi, 0.01));
        else col = mix(uCool, uHot, smoothstep(0.08, 0.7, k));
        // the vane line and the roller's contact line read as dark seams
        float seam = min(abs(th), abs(th - phi));
        seam = min(seam, abs(TAU - th));
        col *= 0.35 + 0.65 * smoothstep(0.0, 0.05, seam);
        gl_FragColor = vec4(col * uLevel, 1.0);
      }`,
    toneMapped: false,
  });
}

export function buildOutdoor(scene, lib, { plane, compPlane, eevPlane }) {
  const clip = [plane];
  const cclip = [compPlane];
  const group = new THREE.Group();
  group.name = "outdoor";
  scene.add(group);

  const paint = lib.make("oduPaint", { clip, section: true, sectionColor: "#a9afb4", clay: "#cfd1d3", flat: "#dcdcd6", color: "#dcdcd6", rough: 0.46, env: 0.8, physical: true, clearcoat: 0.3, clearcoatRough: 0.35 });
  const galv = lib.make("galvanised", { clip, section: true, sectionColor: "#9aa1a7", flat: "#a7adb2", color: "#aeb4b9", metal: 0.75, rough: 0.42, env: 0.9 });
  const wire = lib.make("grilleWire", { clip, flat: "#26292d", color: "#232629", metal: 0.3, rough: 0.5, env: 0.6 });
  const finMat = lib.make("condFin", { flat: "#c3cbd2", color: "#c8cfd6", metal: 0.85, rough: 0.36, env: 1.0 });
  const copper = lib.make("condCopper", { clip, section: true, sectionColor: "#e09a66", clay: "#c4b6aa", flat: "#c47b4b", color: "#c97f52", metal: 1, rough: 0.32, env: 1.1 });
  const prop = lib.make("propeller", { clip, side: THREE.DoubleSide, flat: "#3d4248", color: "#3a3f45", rough: 0.5, env: 0.6 });
  const motor = lib.make("fanMotorOdu", { clip, section: true, sectionColor: "#6d737a", flat: "#4d5157", color: "#4a4e53", metal: 0.5, rough: 0.45, env: 0.7 });
  const concrete = lib.make("block", { flat: "#9d9992", color: "#a29e97", rough: 0.95, env: 0.25 });
  const rubber = lib.make("rubber", { clip, section: true, sectionColor: "#2b2d30", flat: "#2a2c2f", color: "#26282b", rough: 0.85, env: 0.3 });
  const shellMat = lib.make("compShell", { clip: cclip, section: true, sectionColor: "#80878e", clay: "#9fa2a6", flat: "#24272b", color: "#202326", metal: 0.35, rough: 0.48, env: 0.8 });
  const steel = lib.make("compSteel", { clip: cclip, section: true, sectionColor: "#a3aab1", flat: "#8f969d", color: "#8e959c", metal: 0.85, rough: 0.35, env: 1.0 });
  const iron = lib.make("statorIron", { clip: cclip, section: true, sectionColor: "#7a8189", flat: "#666c72", color: "#62686e", metal: 0.7, rough: 0.5, env: 0.7 });
  const winding = lib.make("winding", { clip: cclip, section: true, sectionColor: "#e8a066", flat: "#c8743f", color: "#c96f39", metal: 0.9, rough: 0.35, env: 1.0 });
  const blackPlastic = lib.make("blackPlastic", { clip: cclip, section: true, sectionColor: "#3b3e42", flat: "#25282b", color: "#222528", rough: 0.6, env: 0.4 });
  const accMat = lib.make("accShell", { clip, section: true, sectionColor: "#80878e", flat: "#26292d", color: "#222528", metal: 0.35, rough: 0.48, env: 0.8 });
  const brass = lib.make("brassOdu", { clip, section: true, sectionColor: "#e2bf6a", flat: "#c39a45", color: "#c9a04a", metal: 1, rough: 0.3, env: 1.1 });
  const brassE = lib.make("brassEev", { clip: [eevPlane], section: true, sectionColor: "#e8c672", flat: "#c39a45", color: "#c9a04a", metal: 1, rough: 0.3, env: 1.1 });
  const needleMat = lib.make("needle", { clip: [eevPlane], section: true, sectionColor: "#cfd5da", flat: "#b9c0c6", color: "#c3c9ce", metal: 1, rough: 0.22, env: 1.2 });
  const coilCase = lib.make("eevCoil", { clip: [eevPlane], section: true, sectionColor: "#44484d", flat: "#2b2e32", color: "#26292c", rough: 0.55, env: 0.5 });
  const can = lib.make("eevCan", { clip: [eevPlane], section: true, sectionColor: "#c3c9ce", flat: "#b2b9bf", color: "#bcc3c9", metal: 1, rough: 0.25, env: 1.1 });
  const board = lib.make("pcb", { clip, section: true, sectionColor: "#2c6b45", flat: "#1f6b3a", color: "#1d6337", rough: 0.55, env: 0.5 });
  const chip = lib.make("chip", { clip, section: true, sectionColor: "#30343a", flat: "#202326", color: "#1c1f22", rough: 0.4, env: 0.6 });
  const capMat = lib.make("capacitor", { clip, section: true, sectionColor: "#3b5f86", flat: "#2c4f7a", color: "#2b4c74", rough: 0.35, env: 0.7 });
  const sink = lib.make("heatsink", { clip, section: true, sectionColor: "#b9c1c8", flat: "#b0b8bf", color: "#b7bec5", metal: 0.85, rough: 0.4, env: 0.9 });

  const add = (geo, mat, name) => {
    const m = mesh(geo, mat, { name });
    group.add(m);
    return m;
  };
  const box = (x0, x1, y0, y1, z0, z1, mat, name) => {
    const g = new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0);
    g.translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
    return add(g, mat, name);
  };

  // ---------- casing ----------
  const T = 0.012; // sheet panels drawn 12 mm thick so their cut edges read
  const top = ODU.y1 - 0.015;
  box(ODU.x0, ODU.x1, ODU.y0, ODU.y0 + 0.013, ODU.z0, ODU.z1, galv, "basePan");
  box(ODU.x0 - 0.002, ODU.x1 + 0.002, top, ODU.y1, ODU.z0 - 0.002, ODU.z1 + 0.002, paint, "topPanel");
  add(
    extrudeZY([[ODU.z0, ODU.y0], [ODU.z1, ODU.y0], [ODU.z1, top], [ODU.z0, top]], [circlePts(PROP.z, PROP.y, PROP.opening, 72)], ODU.x1 - T, ODU.x1),
    paint,
    "frontPanel",
  );
  // a raised bezel round the fan opening
  const bezel = lathe(ring(PROP.opening, PROP.opening + 0.014, 0, 0.008), 72);
  bezel.rotateZ(-Math.PI / 2);
  bezel.translate(ODU.x1, PROP.y, PROP.z);
  add(bezel, paint, "bezel");
  box(ODU.x0, ODU.x1, ODU.y0, top, ODU.z1 - T, ODU.z1, paint, "rightPanel");
  box(ODU.x0, ODU.x0 + T, ODU.y0, top, ODU.part, ODU.z1 - T, paint, "backPanel");
  box(ODU.x1 - 0.03, ODU.x1 - T, ODU.y0, top, ODU.z0, ODU.z0 + T, paint, "frontPost");
  box(ODU.x0, ODU.x0 + 0.016, ODU.y0, top, ODU.z0, ODU.z0 + 0.016, paint, "backPost");
  box(ODU.x0 + T, ODU.x1 - T, ODU.y0 + 0.013, top, ODU.part - 0.004, ODU.part + 0.004, galv, "partition");
  // concrete blocks and feet
  for (const z of [-0.27, 0.27]) {
    const g = new THREE.BoxGeometry(0.4, 0.062, 0.1);
    g.translate((ODU.x0 + ODU.x1) / 2, 0.031, z);
    group.add(mesh(g, concrete, { name: "block" }));
    box(ODU.x0 - 0.01, ODU.x1 + 0.01, 0.062, ODU.y0, z - 0.022, z + 0.022, galv, "foot");
    for (const x of [ODU.x0 + 0.02, ODU.x1 - 0.02]) {
      const pad = lathe(disc(0.012, 0.062, 0.068), 16);
      pad.translate(x, 0, z);
      add(pad, rubber, "pad");
    }
  }
  // wire guards over the coil (back and left side) and the front grille
  const rod = (a, b, r = 0.0016) => {
    const p = V(...a);
    const q = V(...b);
    const len = p.distanceTo(q);
    const g = new THREE.CylinderGeometry(r, r, len, 6, 1, true);
    g.translate(0, len / 2, 0);
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), q.clone().sub(p).normalize()));
    g.translate(p.x, p.y, p.z);
    return g;
  };
  const wires = [];
  for (let z = ODU.z0 + 0.03; z < ODU.part - 0.01; z += 0.045) wires.push(rod([ODU.x0 + 0.004, ODU.y0 + 0.02, z], [ODU.x0 + 0.004, top - 0.01, z]));
  for (const y of [0.16, 0.355, 0.55]) wires.push(rod([ODU.x0 + 0.004, y, ODU.z0 + 0.01], [ODU.x0 + 0.004, y, ODU.part - 0.01]));
  for (let x = ODU.x0 + 0.05; x < ODU.x1 - 0.03; x += 0.045) wires.push(rod([x, ODU.y0 + 0.02, ODU.z0 - 0.004], [x, top - 0.01, ODU.z0 - 0.004]));
  for (const y of [0.16, 0.355, 0.55]) wires.push(rod([ODU.x0 + 0.01, y, ODU.z0 - 0.004], [ODU.x1 - 0.03, y, ODU.z0 - 0.004]));
  // front grille: rings and spokes
  const GX = ODU.x1 + 0.012;
  for (let r = 0.035; r <= PROP.opening + 0.004; r += 0.026) {
    const g = new THREE.TorusGeometry(r, 0.0018, 6, 96);
    g.rotateY(Math.PI / 2);
    g.translate(GX, PROP.y, PROP.z);
    wires.push(g);
  }
  for (let k = 0; k < 8; k++) {
    const a = (k / 8) * Math.PI * 2 + 0.2;
    const r1 = PROP.opening + 0.01;
    wires.push(rod([GX, PROP.y, PROP.z], [GX, PROP.y + r1 * Math.sin(a), PROP.z + r1 * Math.cos(a)], 0.002));
  }
  add(mergeGeometries(wires.map((g) => g.toNonIndexed())), wire, "wires");

  // ---------- condenser ----------
  const [cx, cz] = COND.corner;
  const pitch = (COND.y1 - COND.y0) / COND.rows;
  const rowY = (k) => COND.y1 - pitch * (k + 0.5); // row 0 at the top
  const tubeGeos = [];
  const coreGeos = [];
  const pathOf = (col, y) => {
    const bx = COND.backX[col];
    const r = cx - bx;
    const pts = [];
    for (let z = COND.zEnd; z > cz; z -= 0.02) pts.push(V(bx, y, z));
    for (let k = 0; k <= 10; k++) {
      const a = Math.PI + (k / 10) * (Math.PI / 2);
      pts.push(V(cx + r * Math.cos(a), y, cz + r * Math.sin(a)));
    }
    for (let x = cx + 0.02; x <= COND.xEnd + 1e-6; x += 0.02) pts.push(V(x, y, cz - r));
    pts.push(V(COND.xEnd, y, cz - r));
    return { curve: new THREE.CatmullRomCurve3(pts), sz: cz - r };
  };
  const condCurves = [];
  for (let col = 0; col < 2; col++) {
    for (let k = 0; k < COND.rows; k++) {
      const { curve } = pathOf(col, rowY(k));
      condCurves.push({ col, k, curve });
      tubeGeos.push(new THREE.TubeGeometry(curve, 90, COND.tube, 10, false));
      const core = new THREE.TubeGeometry(curve, 90, COND.tube * 0.74, 10, false);
      core.setAttribute("aState", new THREE.BufferAttribute(new Float32Array(core.attributes.position.count).fill(k / (COND.rows - 1)), 1));
      coreGeos.push(core);
    }
  }
  // return bends: alternate ends, a serpentine down each column
  for (let col = 0; col < 2; col++) {
    const bx = COND.backX[col];
    const sz = cz - (cx - bx);
    for (let k = 0; k < COND.rows - 1; k++) {
      const yMid = (rowY(k) + rowY(k + 1)) / 2;
      const g = new THREE.TorusGeometry(pitch / 2, COND.tube, 8, 14, Math.PI);
      g.rotateZ(-Math.PI / 2); // the half with x > 0
      if (k % 2 === 1) {
        g.rotateY(-Math.PI / 2); // bulging +Z at the back slab's end
        g.translate(bx, yMid, COND.zEnd);
      } else {
        g.translate(COND.xEnd, yMid, sz);
      }
      tubeGeos.push(g);
    }
  }
  add(mergeGeometries(tubeGeos.map((g) => g.toNonIndexed())), copper, "condTubes");
  const condCoreMat = coreMaterial(plane);
  const condCores = new THREE.Mesh(mergeGeometries(coreGeos), condCoreMat);
  condCores.name = "condCores";
  group.add(condCores);
  // fins: plates every 3.5 mm, square to the tubes, following the L
  const finGeo = new THREE.BoxGeometry(0.03, COND.y1 - COND.y0 + 0.02, 0.0003);
  finGeo.translate(0, (COND.y0 + COND.y1) / 2, 0);
  const finMats = [];
  const tmp = new THREE.Object3D();
  const midX = (COND.backX[0] + COND.backX[1]) / 2;
  const midR = cx - midX;
  for (let z = COND.zEnd - 0.002; z > cz; z -= 0.0035) {
    tmp.position.set(midX, 0, z);
    tmp.rotation.set(0, 0, 0);
    tmp.updateMatrix();
    finMats.push(tmp.matrix.clone());
  }
  for (let k = 1; k < 16; k++) {
    const a = Math.PI + (k / 16) * (Math.PI / 2);
    tmp.position.set(cx + midR * Math.cos(a), 0, cz + midR * Math.sin(a));
    tmp.rotation.set(0, -a, 0);
    tmp.updateMatrix();
    finMats.push(tmp.matrix.clone());
  }
  for (let x = cx + 0.002; x < COND.xEnd; x += 0.0035) {
    tmp.position.set(x, 0, cz - midR);
    tmp.rotation.set(0, Math.PI / 2, 0);
    tmp.updateMatrix();
    finMats.push(tmp.matrix.clone());
  }
  const fins = new THREE.InstancedMesh(finGeo, finMat, finMats.length);
  const finStack = new FinStack(fins, finMats, plane); // cut per plate, not per pixel
  fins.name = "condFins";
  fins.receiveShadow = true;
  group.add(fins);
  // tube sheets at both ends
  box(COND.backX[0] - 0.008, COND.backX[1] + 0.008, COND.y0 - 0.01, COND.y1 + 0.01, COND.zEnd - 0.002, COND.zEnd + 0.001, galv, "sheetBack");
  box(COND.xEnd - 0.001, COND.xEnd + 0.002, COND.y0 - 0.01, COND.y1 + 0.01, cz - (cx - COND.backX[0]) - 0.008, cz - (cx - COND.backX[1]) + 0.008, galv, "sheetSide");

  // ---------- axial fan ----------
  const fan = new THREE.Group();
  fan.position.set(PROP.x, PROP.y, PROP.z);
  const bladeGeos = [];
  for (let b = 0; b < 3; b++) {
    const c0 = (b / 3) * Math.PI * 2;
    const outline = [];
    const N = 14;
    // leading edge out to the tip, trailing edge back to the root: a swept blade
    for (let i = 0; i <= N; i++) {
      const s = i / N;
      const r = 0.045 + (PROP.r - 0.045) * s;
      outline.push([r, c0 + 0.42 + 0.38 * s - 0.25 * s * s]);
    }
    for (let i = N; i >= 0; i--) {
      const s = i / N;
      const r = 0.045 + (PROP.r - 0.045) * s;
      outline.push([r, c0 - 0.32 - 0.12 * s + 0.1 * s * s]);
    }
    const g = extrudeXY(outline.map(([r, a]) => [r * Math.cos(a), r * Math.sin(a)]), [], -0.0016, 0.0016, { curveSegments: 2 });
    // twist: pitch the blade about its radius (steep at the root, flat at the tip)
    const pos = g.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const y = pos.getY(i);
      let a = Math.atan2(y, x) - c0;
      a = Math.atan2(Math.sin(a), Math.cos(a));
      pos.setZ(i, pos.getZ(i) + (a - 0.05) * 0.052);
    }
    g.computeVertexNormals();
    bladeGeos.push(g);
  }
  const blades = mergeGeometries(bladeGeos);
  blades.rotateY(Math.PI / 2); // rotor plane XY -> ZY, axis along X
  fan.add(mesh(blades, prop, { name: "propeller" }));
  const hub = lathe([[0, -0.03], [0.044, -0.03], [0.046, 0.0], [0.04, 0.02], [0.022, 0.033], [0, 0.036]], 40);
  hub.rotateZ(-Math.PI / 2);
  fan.add(mesh(hub, prop, { name: "hub" }));
  group.add(fan);
  const fanMotor = lathe(disc(0.048, PROP.x - 0.105, PROP.x - 0.035), 40);
  fanMotor.rotateZ(-Math.PI / 2);
  fanMotor.translate(0, PROP.y, PROP.z); // lathe axis Y -> X
  add(fanMotor, motor, "fanMotor");
  box(PROP.x - 0.118, PROP.x - 0.107, ODU.y0 + 0.013, top, PROP.z - 0.012, PROP.z + 0.012, galv, "motorBracket");

  // ---------- compressor ----------
  const C = COMP;
  const shellLoop = [];
  const domeB = 0.03;
  const domeT = 0.032;
  for (let k = 0; k <= 8; k++) {
    const a = (k / 8) * (Math.PI / 2);
    shellLoop.push([C.r * Math.sin(a), C.y0 + domeB * (1 - Math.cos(a))]);
  }
  for (let k = 0; k <= 8; k++) {
    const a = (k / 8) * (Math.PI / 2);
    shellLoop.push([C.r * Math.cos(a), C.y1 - domeT * (1 - Math.sin(a))]);
  }
  const inner = shellLoop.map(([r, y], i) => [Math.max(0, r - 0.0035), y + (i < 9 ? 0.0035 : -0.0035)]).reverse();
  const compGroup = new THREE.Group();
  compGroup.name = "compressor";
  group.add(compGroup);
  const cadd = (geo, mat, name) => {
    const m = mesh(geo, mat, { name });
    compGroup.add(m);
    return m;
  };
  cadd(solid([...shellLoop, ...inner, shellLoop[0]], C.x, C.z, 56), shellMat, "shell");
  // mounting tabs and rubber grommets
  for (let k = 0; k < 3; k++) {
    const a = (k / 3) * Math.PI * 2 + 0.5;
    const g = new THREE.BoxGeometry(0.035, 0.004, 0.03);
    g.translate(C.r + 0.008, C.y0 + 0.014, 0);
    g.rotateY(a);
    g.translate(C.x, 0, C.z);
    cadd(g, shellMat, "tab");
    const gr = lathe(disc(0.009, ODU.y0 + 0.013, C.y0 + 0.012), 14);
    gr.translate(C.x + (C.r + 0.012) * Math.cos(a), 0, C.z - (C.r + 0.012) * Math.sin(a));
    cadd(gr, rubber, "grommet");
  }
  // terminal cover on the top dome
  const term = lathe(disc(0.016, C.y1 - 0.014, C.y1 + 0.006), 24);
  term.translate(C.x + 0.03, 0, C.z + 0.008);
  cadd(term, blackPlastic, "terminal");
  // motor: stator with its end windings, rotor with balance weights
  cadd(solid(ring(0.0315, 0.0565, 0.19, 0.285), C.x, C.z), iron, "stator");
  for (const y of [0.184, 0.291]) {
    const g = new THREE.TorusGeometry(0.0435, 0.0085, 10, 40);
    g.rotateX(Math.PI / 2);
    g.translate(C.x, y, C.z);
    cadd(g, winding, "endWinding");
  }
  const rotor = new THREE.Group();
  rotor.position.set(C.x, 0, C.z);
  compGroup.add(rotor);
  const radd = (geo, mat, name) => {
    const m = mesh(geo, mat, { name });
    rotor.add(m);
    return m;
  };
  radd(lathe(disc(0.0295, 0.193, 0.282), 40), iron, "rotor");
  radd(lathe(disc(0.008, PUMP.y0 - 0.012, 0.3), 20), steel, "shaft");
  const half = (r0, r1, y0, y1, flip) => {
    const pts = [...circlePts(0, 0, r1, 20, 0, Math.PI), ...circlePts(0, 0, r0, 20, Math.PI, 0)];
    const g = extrudeXZ(pts.map(([a, b]) => [a, flip ? b : -b]), [], y0, y1);
    return g;
  };
  // balance weights, opposite the pump's eccentric (a in the local frame = +X)
  radd(half(0.012, 0.028, 0.282, 0.292, true), steel, "weightTop");
  radd(half(0.012, 0.028, 0.183, 0.193, false), steel, "weightBottom");
  // pump: eccentric on the shaft, roller round it, cylinder block, vane, bearings
  const ecc = lathe(disc(0.0132, PUMP.y0 + 0.0005, PUMP.y1 - 0.0005), 32);
  ecc.translate(PUMP.e, 0, 0);
  radd(ecc, steel, "eccentric");
  const roller = new THREE.Group();
  compGroup.add(roller);
  roller.add(mesh(lathe(ring(0.0136, PUMP.Rr, PUMP.y0 + 0.0008, PUMP.y1 - 0.0008), 48), steel, { name: "roller" }));
  // cylinder block outline with the bore, the vane slot and the suction port
  const holePts = [];
  const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
  for (let k = 0; k < 240; k++) {
    const a = (k / 240) * Math.PI * 2;
    let r = PUMP.Rc;
    if (Math.abs(wrap(a - PUMP.vane)) < 0.075) r = 0.05;
    else if (Math.abs(wrap(a - PUMP.vane - 0.34)) < 0.12) r = 0.053;
    holePts.push([r * Math.cos(a), r * Math.sin(a)]);
  }
  const toXZ = (list) => list.map(([a, b]) => [C.x + a, C.z - b]);
  cadd(extrudeXZ(toXZ(circlePts(0, 0, PUMP.block, 64)), [toXZ(holePts)], PUMP.y0, PUMP.y1), steel, "block");
  cadd(solid([[0.0082, PUMP.y1], [0.054, PUMP.y1], [0.054, PUMP.y1 + 0.008], [0.017, PUMP.y1 + 0.008], [0.017, 0.182], [0.0082, 0.182], [0.0082, PUMP.y1]], C.x, C.z), steel, "upperBearing");
  cadd(solid([[0.0082, PUMP.y0 - 0.012], [0.05, PUMP.y0 - 0.012], [0.05, PUMP.y0], [0.0082, PUMP.y0], [0.0082, PUMP.y0 - 0.012]], C.x, C.z), steel, "lowerBearing");
  cadd(solid([[0.018, PUMP.y1 + 0.008], [0.036, PUMP.y1 + 0.008], [0.036, 0.172], [0.03, 0.18], [0.018, 0.181], [0.018, 0.1785], [0.0285, 0.1775], [0.0335, 0.171], [0.0335, PUMP.y1 + 0.0095], [0.018, PUMP.y1 + 0.0095]], C.x, C.z), steel, "muffler");
  const vane = new THREE.Group();
  vane.position.set(C.x, 0, C.z);
  vane.rotation.y = PUMP.vane;
  compGroup.add(vane);
  const vaneMesh = mesh(new THREE.BoxGeometry(0.022, PUMP.y1 - PUMP.y0 - 0.0016, 0.0042), steel, { name: "vane" });
  vaneMesh.position.y = (PUMP.y0 + PUMP.y1) / 2;
  vane.add(vaneMesh);
  // the gas in the pump, drawn just under the cut
  const pocketMat = pocketMaterial();
  const pocketGeo = new THREE.CircleGeometry(PUMP.Rc, 96);
  pocketGeo.rotateX(-Math.PI / 2);
  const pocket = new THREE.Mesh(pocketGeo, pocketMat);
  pocket.position.set(C.x, PUMP.mid - 0.0012, C.z);
  pocket.name = "pocket";
  pocket.visible = false;
  group.add(pocket);

  // accumulator beside the shell, with its bracket
  const accLoop = [];
  for (let k = 0; k <= 6; k++) {
    const a = (k / 6) * (Math.PI / 2);
    accLoop.push([ACC.r * Math.sin(a), ACC.y0 + 0.012 * (1 - Math.cos(a))]);
  }
  for (let k = 0; k <= 6; k++) {
    const a = (k / 6) * (Math.PI / 2);
    accLoop.push([ACC.r * Math.cos(a), ACC.y1 - 0.012 * (1 - Math.sin(a))]);
  }
  const accIn = accLoop.map(([r, y], i) => [Math.max(0, r - 0.0025), y + (i < 7 ? 0.0025 : -0.0025)]).reverse();
  add(solid([...accLoop, ...accIn, accLoop[0]], ACC.x, ACC.z, 40), accMat, "accumulator");
  box(ACC.x + ACC.r - 0.004, C.x - C.r + 0.004, 0.27, 0.285, ACC.z - 0.01, ACC.z + 0.01, galv, "accBracket");

  // service valves on the back panel
  for (const [name, p] of Object.entries(SV)) {
    const g = new THREE.BoxGeometry(0.03, 0.026, 0.026);
    g.translate(p[0] - 0.015, p[1], p[2]);
    add(g, brass, `sv-${name}`);
    const capG = lathe(disc(0.008, 0, 0.016), 16);
    capG.translate(p[0] - 0.015, p[1] + 0.013, p[2]);
    add(capG, brass, `svCap-${name}`);
    const nut = lathe(disc(0.011, 0, 0.012), 6);
    nut.rotateZ(Math.PI / 2);
    nut.translate(p[0] - 0.03, p[1], p[2]);
    add(nut, brass, `svNut-${name}`);
  }

  // ---------- expansion valve ----------
  const eev = new THREE.Group();
  eev.name = "eev";
  group.add(eev);
  const E = EEV;
  const bodyLoop = [
    [0.0032, E.y0],
    [E.r, E.y0],
    [E.r, E.y1],
    [0.0042, E.y1],
    [0.0042, E.orifice + 0.0035],
    [0.0012, E.orifice + 0.0015],
    [0.0012, E.orifice - 0.0015],
    [0.0052, E.orifice - 0.004],
    [0.0052, E.y0 + 0.006],
    [0.0032, E.y0 + 0.006],
    [0.0032, E.y0],
  ];
  eev.add(mesh(solid(bodyLoop, E.x, E.z, 40), brassE, { name: "eevBody" }));
  // inlet boss on the side the warm liquid comes in
  const boss = lathe(ring(0.0036, 0.006, 0, 0.007), 24);
  boss.rotateZ(Math.PI / 2);
  boss.translate(E.x - E.r + 0.001, 0.455, E.z);
  eev.add(mesh(boss, brassE, { name: "eevBoss" }));
  eev.add(mesh(solid(ring(0.0055, 0.0065, E.y1, E.y1 + 0.036), E.x, E.z, 32), can, { name: "eevCan" }));
  eev.add(mesh(solid(ring(0.0075, 0.0175, E.y1 + 0.002, E.y1 + 0.034), E.x, E.z, 40), coilCase, { name: "eevCoil" }));
  const needle = new THREE.Group();
  needle.position.set(E.x, 0, E.z);
  eev.add(needle);
  needle.add(mesh(lathe([[0, E.orifice - 0.0012], [0.0006, E.orifice - 0.0008], [0.0018, E.orifice + 0.0022], [0.0024, E.orifice + 0.0045], [0.0024, E.y1 + 0.03], [0, E.y1 + 0.03]], 24), needleMat, { name: "needle" }));
  // cable from the coil
  const cable = new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(E.x, E.y1 + 0.02, E.z - 0.016), V(E.x - 0.005, E.y1 + 0.03, E.z - 0.04), V(E.x - 0.02, E.y1 + 0.06, E.z - 0.07), V(E.x + 0.02, E.y1 + 0.075, E.z - 0.1)]), 30, 0.0025, 8, false);
  eev.add(mesh(cable, coilCase, { name: "eevCable" }));

  // ---------- inverter board on the partition ----------
  box(PCB.x0, PCB.x1, PCB.y0, PCB.y1, PCB.z, PCB.z + 0.002, board, "pcb");
  box(0.38, 0.43, 0.43, 0.47, PCB.z + 0.002, PCB.z + 0.008, chip, "ipm");
  box(0.455, 0.48, 0.4, 0.44, PCB.z + 0.002, PCB.z + 0.006, chip, "chip2");
  for (const [x, y, r, h] of [[0.52, 0.46, 0.011, 0.035], [0.548, 0.46, 0.011, 0.035], [0.5, 0.41, 0.007, 0.02], [0.4, 0.405, 0.006, 0.016]]) {
    const g = lathe(disc(r, 0, h), 20);
    g.rotateX(Math.PI / 2);
    g.translate(x, y, PCB.z + 0.002 + h);
    add(g, capMat, "capacitor");
  }
  // its heatsink reaches through the partition into the fan's air stream
  const sinkGeos = [];
  for (let k = 0; k < 9; k++) {
    const g = new THREE.BoxGeometry(0.0015, 0.05, 0.04);
    g.translate(0.385 + k * 0.006, 0.45, ODU.part - 0.024);
    sinkGeos.push(g);
  }
  const base = new THREE.BoxGeometry(0.06, 0.055, 0.006);
  base.translate(0.408, 0.45, ODU.part - 0.004);
  sinkGeos.push(base);
  add(mergeGeometries(sinkGeos), sink, "heatsink");

  const condInlet = V(COND.backX[0], rowY(0), COND.zEnd);
  const points = {
    compressor: V(C.x - 0.01, PUMP.mid, C.z),
    compressorBody: V(C.x, 0.25, C.z),
    condenser: V(COND.backX[0], rowY(4), -0.12),
    oduFan: V(PROP.x - 0.03, PROP.y + 0.09, -0.12),
    eev: V(E.x, E.orifice, E.z),
    eevBody: V(E.x - E.r, 0.455, E.z),
    pcb: V(0.41, 0.45, PCB.z + 0.008),
    oduFront: V(ODU.x1 + 0.02, PROP.y, PROP.z),
    condInlet,
    oduCentre: V((ODU.x0 + ODU.x1) / 2, 0.36, 0),
  };

  // how far the vane is pushed out by the roller, at crank angle phi
  const vaneTip = (phi) => PUMP.e * Math.cos(phi) + Math.sqrt(PUMP.Rr ** 2 - (PUMP.e * Math.sin(phi)) ** 2);

  return {
    group,
    finStacks: [finStack],
    fan,
    rotor,
    condCores,
    condCoreMat,
    condCurves,
    pocket,
    pocketMat,
    needle,
    points,
    rowY,
    update({ fanAngle, phi, needleLift = 0 }) {
      fan.rotation.x = fanAngle;
      const ca = PUMP.vane + phi;
      rotor.rotation.y = ca;
      roller.position.set(C.x + PUMP.e * Math.cos(ca), 0, C.z - PUMP.e * Math.sin(ca));
      vaneMesh.position.x = vaneTip(phi) + 0.011;
      pocketMat.uniforms.uPhi.value = phi;
      needle.position.y = needleLift;
    },
  };
}
