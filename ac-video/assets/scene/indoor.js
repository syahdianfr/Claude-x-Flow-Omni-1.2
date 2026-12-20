// The indoor unit of a split air conditioner, modelled from its cross-section:
// casing, top intake grille, filter, a three-slab evaporator (copper tubes
// through aluminium fins) wrapped over a cross-flow fan, drain pans under the
// coil, the scroll that leads the air to the outlet, and the louver. The
// section is the same all along the unit, so every part is an outline in
// (u, v) extruded along Z. Casing parts are closed solids, so where the X-ray
// plane cuts them only the cut rim shows its section colour.
import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { extrudeXY, bandPts, smoothPts, roundRectPts, circlePts } from "./shapes.js";
import { mesh } from "./geo.js";
import { FinStack } from "./finstack.js";
import { IDU, XFAN, SLABS, SLAB_DEPTH, COIL_Z, slabTubes, iduX, iduY, iduP, ZC } from "./layout.js";

const toXY = (list) => list.map(([u, v]) => [iduX(u), iduY(v)]);
// the front of the casing, bottom lip to the top front edge
const FRONT = smoothPts([[0.2, 0.046], [0.224, 0.082], [0.234, 0.15], [0.234, 0.225], [0.227, 0.276], [0.208, 0.297], [0.188, 0.3]], 40);
export const frontU = (v) => {
  let best = FRONT[0];
  for (const p of FRONT) if (Math.abs(p[1] - v) < Math.abs(best[1] - v)) best = p;
  return best[0];
};

export function coreMaterial(plane) {
  // the refrigerant inside a tube, seen where the tube is cut: a flat colour
  // set from the timeline (blue boiling liquid -> cyan gas, red hot gas ...)
  return new THREE.ShaderMaterial({
    uniforms: { uColor: { value: new THREE.Color("#2f7dff") }, uColor2: { value: new THREE.Color("#2f7dff") }, uLevel: { value: 1 }, uSplit: { value: 2 }, uAxis: { value: new THREE.Vector3(0, 1, 0) } },
    vertexShader: /* glsl */ `
      #include <clipping_planes_pars_vertex>
      attribute float aState;
      varying float vState;
      void main() {
        vState = aState;
        vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
        gl_Position = projectionMatrix * mvPosition;
        #include <clipping_planes_vertex>
      }`,
    fragmentShader: /* glsl */ `
      #include <clipping_planes_pars_fragment>
      uniform vec3 uColor, uColor2;
      uniform float uLevel, uSplit;
      varying float vState;
      void main() {
        #include <clipping_planes_fragment>
        vec3 c = mix(uColor, uColor2, smoothstep(uSplit - 0.15, uSplit + 0.15, vState));
        gl_FragColor = vec4(c * (0.35 + 0.95 * uLevel), 1.0);
      }`,
    side: THREE.DoubleSide,
    clipping: true,
    clippingPlanes: plane ? [plane] : [],
    toneMapped: false,
  });
}

export function buildIndoor(scene, lib, { plane }) {
  const clip = [plane];
  const group = new THREE.Group();
  group.name = "indoor";
  scene.add(group);
  const Z0 = -IDU.zHalf + 0.006;
  const Z1 = IDU.zHalf - 0.006;

  const shell = lib.make("iduShell", { clip, section: true, sectionColor: "#c4cacf", clay: "#d2d4d6", flat: "#f1f2f0", color: "#f4f5f3", rough: 0.32, env: 0.8, physical: true, clearcoat: 0.25, clearcoatRough: 0.4 });
  const chassis = lib.make("iduChassis", { clip, section: true, sectionColor: "#b7bdc2", flat: "#dfe2e3", color: "#e3e6e7", rough: 0.5, env: 0.6 });
  const fanMat = lib.make("iduFan", { clip, section: true, sectionColor: "#9fb0bf", flat: "#c3cfd9", color: "#c9d4dd", rough: 0.45, env: 0.6 });
  const finMat = lib.make("evapFin", { flat: "#c4ced8", color: "#c3ccd6", metal: 0.85, rough: 0.38, env: 1.0 });
  const sheetMat = lib.make("tubeSheet", { clip, section: true, sectionColor: "#aab2b9", flat: "#b7bec4", color: "#b9c0c6", metal: 0.8, rough: 0.4, env: 0.9 });
  const copper = lib.make("evapCopper", { clip, section: true, sectionColor: "#e09a66", clay: "#c4b6aa", flat: "#c47b4b", color: "#c97f52", metal: 1, rough: 0.32, env: 1.1 });
  const filterMat = lib.make("filter", { clip, section: true, sectionColor: "#7f8a94", flat: "#8c97a1", color: "#8d98a2", rough: 0.8, env: 0.3 });
  const panMat = lib.make("drainPan", { clip, section: true, sectionColor: "#b1b7bc", flat: "#d4d8da", color: "#d8dcde", rough: 0.55, env: 0.5 });
  const motorMat = lib.make("iduMotor", { clip, section: true, sectionColor: "#6c7278", flat: "#55595e", color: "#4c5055", metal: 0.4, rough: 0.5, env: 0.6 });

  const band = (path, t, mat, name, z0 = Z0, z1 = Z1) => {
    const g = extrudeXY(toXY(bandPts(path, t)), [], z0, z1, { curveSegments: 4 });
    const m = mesh(g, mat, { name });
    group.add(m);
    return m;
  };

  // ---------- casing ----------
  band(FRONT, 0.004, shell, "front");
  band([[0.004, 0.297], [0.034, 0.298]], 0.004, shell, "topBack");
  // top intake grille: bars running the length of the unit
  for (let k = 0; k < 10; k++) {
    const u = 0.043 + k * 0.0158;
    const g = extrudeXY(toXY(roundRectPts(u - 0.0042, 0.288, u + 0.0042, 0.3, 0.002, 3)), [], Z0, Z1, { curveSegments: 4 });
    group.add(mesh(g, shell, { name: "grilleBar" }));
  }
  // back chassis down the wall, curving under into the outlet's rear lip
  band(smoothPts([[0.004, 0.296], [0.004, 0.05], [0.016, 0.018], [0.05, 0.005], [0.105, 0.0]], 30), 0.004, chassis, "back");
  // scroll: the rear wall of the outlet duct, hugging the fan
  band(smoothPts([[0.034, 0.192], [0.041, 0.14], [0.051, 0.096], [0.069, 0.052], [0.089, 0.023], [0.107, 0.005]], 30), 0.004, chassis, "scroll");
  // stabiliser (tongue) in front of the fan, forming the outlet's top wall
  band(smoothPts([[0.17, 0.092], [0.163, 0.075], [0.172, 0.062], [0.19, 0.052], [0.201, 0.047]], 20), 0.004, chassis, "tongue");
  // drain pans: under the front slab, and under the rear slab's low end
  band([[0.171, 0.097], [0.172, 0.08], [0.223, 0.08], [0.226, 0.094]], 0.003, panMat, "panFront");
  band([[0.029, 0.212], [0.031, 0.19], [0.068, 0.188], [0.071, 0.2]], 0.003, panMat, "panRear");
  // filter: a fine mesh under the grille
  band([[0.036, 0.2825], [0.192, 0.2825], [0.214, 0.272]], 0.0015, filterMat, "filter");
  // end panels, the full outline of the section
  const side = toXY([[0.0, 0.03], [0.018, 0.008], [0.06, -0.001], [0.105, -0.004], ...FRONT, [0.0, 0.3]]);
  for (const [z0, z1] of [[-IDU.zHalf, Z0], [Z1, IDU.zHalf]]) group.add(mesh(extrudeXY(side, [], z0, z1, { curveSegments: 4 }), shell, { name: "endPanel" }));

  // louver: one long flap across the outlet, turning on a pivot along Z
  const louver = new THREE.Group();
  louver.position.set(iduX(0.152), iduY(0.022), 0);
  const blade = [];
  for (let k = 0; k <= 16; k++) {
    const s = -0.043 + (0.086 * k) / 16;
    blade.push([-s, 0.006 * (1 - (s / 0.043) ** 2)]); // along -X (into the room), slight camber
  }
  louver.add(mesh(extrudeXY(bandPts(blade, 0.003), [], -0.395, 0.395, { curveSegments: 4 }), shell, { name: "louver" }));
  group.add(louver);

  // ---------- cross-flow fan ----------
  const fan = new THREE.Group();
  fan.position.set(iduX(XFAN.u), iduY(XFAN.v), 0);
  const shapes = [];
  for (let k = 0; k < XFAN.blades; k++) {
    const a0 = (k / XFAN.blades) * Math.PI * 2;
    const line = [];
    for (let i = 0; i <= 6; i++) {
      const s = i / 6;
      const r = XFAN.rIn + (XFAN.r - XFAN.rIn) * s;
      const a = a0 + 0.42 * s * s;
      line.push([r * Math.cos(a), r * Math.sin(a)]);
    }
    shapes.push(bandPts(line, 0.0012));
  }
  // blades in bays between support discs
  const discs = [];
  const bay = 0.074;
  for (let z = XFAN.z0; z < XFAN.z1 - 0.01; z += bay) discs.push(z);
  discs.push(XFAN.z1);
  const bladeGeos = [];
  for (let i = 0; i < discs.length - 1; i++) {
    for (const s of shapes) bladeGeos.push(extrudeXY(s, [], discs[i] + 0.002, discs[i + 1] - 0.0005, { curveSegments: 2 }));
  }
  fan.add(mesh(mergeGeometries(bladeGeos), fanMat, { name: "fanBlades" }));
  const discGeos = discs.map((z, i) =>
    extrudeXY(circlePts(0, 0, XFAN.r + 0.0012, 48), i === 0 || i === discs.length - 1 ? [] : [circlePts(0, 0, XFAN.rIn - 0.002, 40)], z, z + 0.0025),
  );
  fan.add(mesh(mergeGeometries(discGeos), fanMat, { name: "fanDiscs" }));
  group.add(fan);
  // fan motor at the right-hand end
  group.add(mesh(extrudeXY(circlePts(iduX(XFAN.u), iduY(XFAN.v), 0.032, 40), [], XFAN.z1 + 0.005, Z1 - 0.004), motorMat, { name: "fanMotor" }));

  // ---------- evaporator ----------
  const tubes = [];
  const finGeos = [];
  const sheetGeos = [];
  for (const slab of SLABS) {
    const [x0, y0] = slab.p0;
    const [x1, y1] = slab.p1;
    const len = Math.hypot(x1 - x0, y1 - y0);
    const n = [-(y1 - y0) / len, (x1 - x0) / len];
    const outline = toXY([slab.p0, slab.p1, [x1 + n[0] * SLAB_DEPTH, y1 + n[1] * SLAB_DEPTH], [x0 + n[0] * SLAB_DEPTH, y0 + n[1] * SLAB_DEPTH]]);
    finGeos.push(extrudeXY(outline, [], 0, 0.0003, { curveSegments: 1 }));
    for (const z of [-COIL_Z - 0.004, COIL_Z]) sheetGeos.push(extrudeXY(outline, [], z, z + 0.004, { curveSegments: 1 }));
    tubes.push(...slabTubes(slab));
  }
  // fins: thin plates every 4 mm along the coil, one instanced mesh per slab
  const PITCH = 0.004;
  const count = Math.floor((2 * COIL_Z) / PITCH);
  const tmp = new THREE.Object3D();
  const finStacks = [];
  finGeos.forEach((g, i) => {
    const fins = new THREE.InstancedMesh(g, finMat, count);
    const mats = [];
    for (let k = 0; k < count; k++) {
      tmp.position.set(0, 0, -COIL_Z + PITCH * (k + 0.5));
      tmp.updateMatrix();
      mats.push(tmp.matrix.clone());
    }
    finStacks.push(new FinStack(fins, mats, plane)); // cut per plate, not per pixel
    fins.name = `fins-${SLABS[i].id}`;
    fins.castShadow = false;
    fins.receiveShadow = true;
    group.add(fins);
  });
  group.add(mesh(mergeGeometries(sheetGeos), sheetMat, { name: "tubeSheets" }));

  // copper tubes, and the refrigerant core inside each (its colour is set per frame)
  const R_OUT = 0.0036;
  const R_IN = 0.0027;
  const tubeGeos = [];
  const coreGeos = [];
  tubes.forEach((t, i) => {
    const g = new THREE.CylinderGeometry(R_OUT, R_OUT, 2 * COIL_Z + 0.012, 14, 1, true);
    g.rotateX(Math.PI / 2);
    g.translate(iduX(t.u), iduY(t.v), 0);
    tubeGeos.push(g);
    const c = new THREE.CylinderGeometry(R_IN, R_IN, 2 * COIL_Z + 0.006, 14, 1, true);
    c.rotateX(Math.PI / 2);
    c.translate(iduX(t.u), iduY(t.v), 0);
    c.setAttribute("aState", new THREE.BufferAttribute(new Float32Array(c.attributes.position.count).fill(i / tubes.length), 1));
    coreGeos.push(c);
    // a filled disc just behind the X-ray cut: the fin plate 3 mm further in
    // would otherwise hide the inside of the tube. When the cut is deeper the
    // disc sits inside the closed copper tube; when it is shallower it is clipped.
    const cap = new THREE.CircleGeometry(R_IN, 18);
    cap.translate(iduX(t.u), iduY(t.v), ZC - 0.0002);
    cap.setAttribute("aState", new THREE.BufferAttribute(new Float32Array(cap.attributes.position.count).fill(i / tubes.length), 1));
    coreGeos.push(cap);
  });
  group.add(mesh(mergeGeometries(tubeGeos), copper, { name: "evapTubes" }));
  const coreMat = coreMaterial(plane);
  const cores = new THREE.Mesh(mergeGeometries(coreGeos), coreMat);
  cores.name = "evapCores";
  group.add(cores);

  // set-temperature display on the front, lower right: a small dark window
  // with the number drawn in code
  const dispCanvas = document.createElement("canvas");
  dispCanvas.width = 256;
  dispCanvas.height = 96;
  const dispTex = new THREE.CanvasTexture(dispCanvas);
  dispTex.colorSpace = THREE.SRGBColorSpace;
  let shown = null;
  function setDisplay(temp, glow = 1) {
    const key = `${temp}:${glow.toFixed(2)}`;
    if (key === shown) return;
    shown = key;
    const g = dispCanvas.getContext("2d");
    g.fillStyle = "#15191d";
    g.fillRect(0, 0, 256, 96);
    g.fillStyle = `rgba(150, 215, 255, ${0.35 + 0.65 * glow})`;
    g.font = "700 76px Inter, sans-serif";
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillText(`${temp}°`, 128, 52);
    dispTex.needsUpdate = true;
  }
  setDisplay(24);
  const dispMat = lib.pbr || lib.pass === "texture"
    ? new THREE.MeshBasicMaterial({ map: dispTex, toneMapped: false, clippingPlanes: clip })
    : lib.make("displayFlat", { clip, flat: "#22272c", color: "#22272c" });
  const dv = 0.118;
  const disp = new THREE.Mesh(new THREE.PlaneGeometry(0.052, 0.0195), dispMat);
  disp.position.set(iduX(frontU(dv) + 0.0026), iduY(dv), 0.27);
  disp.rotation.y = -Math.PI / 2;
  disp.name = "display";
  group.add(disp);

  const pick = (slab, row, k) => tubes.find((t) => t.slab === slab && t.row === row && t.k === k);
  const tB = pick("B", 0, 2);
  const points = {
    iduFan: new THREE.Vector3(...iduP(XFAN.u, XFAN.v, ZC)),
    iduCoil: new THREE.Vector3(...iduP(0.19, 0.236, ZC)),
    refrigerant: new THREE.Vector3(...iduP(tB.u, tB.v, ZC)),
    drainPan: new THREE.Vector3(...iduP(0.2, 0.084, ZC)),
    iduOutlet: new THREE.Vector3(...iduP(0.16, 0.01, ZC)),
    iduCentre: new THREE.Vector3(...iduP(0.12, 0.15, 0)),
  };

  return {
    group,
    finStacks,
    fan,
    louver,
    cores,
    coreMat,
    tubes,
    points,
    setDisplay,
    update({ fanAngle, louverAngle }) {
      fan.rotation.z = fanAngle;
      louver.rotation.z = louverAngle;
    },
  };
}
