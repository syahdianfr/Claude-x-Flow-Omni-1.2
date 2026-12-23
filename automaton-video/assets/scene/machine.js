// What is inside the case: the spring in its barrel, the gears, the fan, the
// three cams on their shaft, and the levers that read them.
import * as THREE from "three";
import { mesh, lathe, roundedBox, V } from "./geo.js";
import { extrudeXY, circlePts, roundRectPts, bandPts } from "./shapes.js";
import { PLANE, SHAFT, ROLLER, CAM_T, LEVER, GEAR, BARREL, TRAIN, BACK, KEY, CASE } from "./layout.js";
import { LEVERS, camProfiles, BARREL_PER_CAM } from "./mech.js";
import { wheel, rodZ, bar } from "./parts.js";

const KEYS = ["side", "page", "lift"];
const Cap = (k) => k[0].toUpperCase() + k.slice(1);
export const GLOW = { side: "#ff9a3d", page: "#4fc3ff", lift: "#b6ff6a" };

export function buildMachine(lib, m) {
  const group = new THREE.Group();
  group.name = "machine";
  const add = (o, to = group) => (to.add(o), o);

  // back plate, with the bearings in it
  add(mesh(extrudeXY(roundRectPts(-0.2, -0.25, 0.09, -0.024, 0.012), [], BACK - 0.004, BACK, { bevel: 0.0006 }), m.plate));
  for (const [x, y] of [[-0.19, -0.24], [-0.19, -0.034], [0.08, -0.24], [0.08, -0.034]]) {
    add(mesh(lathe([[0, 0.003], [0.0035, 0.0026], [0.005, 0.0012], [0.005, 0]], 24), m.blued, { p: [x, y, BACK], r: [Math.PI / 2, 0, 0] }));
    add(mesh(new THREE.BoxGeometry(0.0085, 0.0009, 0.0012), m.steelDark, { p: [x, y, BACK + 0.003], r: [0, 0, x * 40] }));
  }
  const bearing = (x, y, r = 0.0055) => {
    add(mesh(new THREE.TorusGeometry(r * 1.5, r * 0.32, 12, 32), m.brassBright, { p: [x, y, BACK + 0.0006] }));
    add(mesh(new THREE.CylinderGeometry(r * 1.35, r * 1.35, 0.0016, 28), m.ruby, { p: [x, y, BACK + 0.0008], r: [Math.PI / 2, 0, 0] }));
  };

  // ---------- spring barrel ----------
  const barrel = add(new THREE.Group());
  barrel.position.set(BARREL.x, BARREL.y, 0);
  const rG = (GEAR.module * GEAR.teethBarrel) / 2;
  const rC = (GEAR.module * GEAR.teethCam) / 2;
  const great = wheel(rG, GEAR.teethBarrel, 0.007, m.brass, { spokes: 0 });
  great.position.z = GEAR.z;
  barrel.add(great);
  const R = BARREL.r;
  // the drum, open at the front
  barrel.add(mesh(new THREE.LatheGeometry([[0.0065, BARREL.z0 - 0.004], [R, BARREL.z0 - 0.004], [R, BARREL.z1], [R - 0.0012, BARREL.z1 + 0.0012], [R - 0.0034, BARREL.z1], [R - 0.0034, BARREL.z0], [0.0065, BARREL.z0]].map(([r, z]) => new THREE.Vector2(r, z)), 96), m.brass, { r: [Math.PI / 2, 0, 0] }));
  for (const z of [0.018, 0.049]) barrel.add(mesh(new THREE.TorusGeometry(R + 0.0002, 0.0009, 8, 96), m.brassBright, { p: [0, 0, z] }));
  for (let k = 0; k < 8; k++) {
    const a = (k / 8) * Math.PI * 2;
    barrel.add(rodZ(0.0022, GEAR.z + 0.003, GEAR.z + 0.0056, m.blued, 0.0565 * Math.cos(a), 0.0565 * Math.sin(a), 16));
  }
  // the spring, redrawn each frame: coils crowd round the arbor when it is wound
  const SN = 1400;
  const springGeo = new THREE.BufferGeometry();
  const sp = new Float32Array((SN + 1) * 4 * 3);
  const sn = new Float32Array((SN + 1) * 4 * 3);
  const idx = [];
  for (let i = 0; i < SN; i++) for (const [p, q] of [[0, 1], [1, 2], [2, 3]]) idx.push(i * 4 + p, i * 4 + q, i * 4 + 4 + p, i * 4 + q, i * 4 + 4 + q, i * 4 + 4 + p);
  springGeo.setAttribute("position", new THREE.BufferAttribute(sp, 3).setUsage(THREE.DynamicDrawUsage));
  springGeo.setAttribute("normal", new THREE.BufferAttribute(sn, 3).setUsage(THREE.DynamicDrawUsage));
  springGeo.setAttribute("uv", new THREE.BufferAttribute(new Float32Array((SN + 1) * 8), 2));
  springGeo.setIndex(idx);
  const spring = mesh(springGeo, m.spring);
  spring.frustumCulled = false;
  spring.position.set(BARREL.x, BARREL.y, 0);
  add(spring);
  const zs = [BARREL.z0 + 0.003, BARREL.z1 - 0.004];
  function setSpring(inner, outer) {
    // inner and outer: angles of its two ends (the key's arbor and the drum).
    // The key turns clockwise and adds coils; the drum follows clockwise and lets them out.
    const total = outer - inner;
    const wound = Math.min(1, Math.max(0, (total / (2 * Math.PI) - 9) / 4)); // 9 to 13 turns
    const rIn = 0.0105;
    const rOut = R - 0.0042;
    const half = 0.00042;
    for (let i = 0; i <= SN; i++) {
      const u = i / SN;
      const p = 0.42 + 1.9 * wound;
      const tail = Math.max(0, (u - 0.93) / 0.07); // the last bend runs out to the drum
      const r = rIn + (rOut - rIn) * ((1 - 0.32 * wound) * u ** p + 0.32 * wound * tail * tail * (3 - 2 * tail));
      const a = inner + total * u;
      const c = Math.cos(a);
      const s = Math.sin(a);
      const k = i * 12;
      const put = (o, rr, z, nx, ny, nz) => {
        sp[k + o] = rr * c;
        sp[k + o + 1] = rr * s;
        sp[k + o + 2] = z;
        sn[k + o] = nx * c;
        sn[k + o + 1] = nx * s;
        sn[k + o + 2] = nz;
        void ny;
      };
      put(0, r - half, zs[0], -1, 0, 0);
      put(3, r - half, zs[1], -0.6, 0, 0.8);
      put(6, r + half, zs[1], 0.6, 0, 0.8);
      put(9, r + half, zs[0], 1, 0, 0);
    }
    springGeo.attributes.position.needsUpdate = true;
    springGeo.attributes.normal.needsUpdate = true;
    springGeo.computeBoundingSphere();
  }
  {
    // the hook that ties the spring's outer end to the drum
    const h = Math.atan2(BARREL.y - SHAFT.y, BARREL.x - SHAFT.x) + Math.PI - (0.925 * Math.PI * 2) / GEAR.teethBarrel;
    const hook = mesh(new THREE.BoxGeometry(0.0062, 0.007, BARREL.z1 - BARREL.z0 - 0.004), m.blued, { p: [(R - 0.0052) * Math.cos(-h), (R - 0.0052) * Math.sin(-h), (BARREL.z0 + BARREL.z1) / 2 - 0.002], r: [0, 0, -h] });
    barrel.add(hook);
  }
  // arbor, ratchet and key
  const arbor = add(new THREE.Group());
  arbor.position.set(BARREL.x, BARREL.y, 0);
  arbor.add(rodZ(0.0058, BACK, 0.066, m.steel), rodZ(0.0088, BARREL.z0, BARREL.z1 + 0.0015, m.steelDark), rodZ(0.0042, 0.066, KEY.z + 0.004, m.steel));
  arbor.add(mesh(new THREE.BoxGeometry(0.0045, 0.006, BARREL.z1 - BARREL.z0 - 0.008), m.blued, { p: [0.0088, 0, (BARREL.z0 + BARREL.z1) / 2] }));
  bearing(BARREL.x, BARREL.y);
  {
    const k = new THREE.Group();
    k.position.z = KEY.z;
    k.add(rodZ(0.0062, -0.012, 0.012, m.brassBright));
    for (const z of [-0.011, 0.0, 0.011]) k.add(mesh(new THREE.TorusGeometry(0.0062, 0.0011, 10, 28), m.brass, { p: [0, 0, z] }));
    // the bow: two rings and a small one on top
    for (const s of [-1, 1]) k.add(mesh(new THREE.TorusGeometry(0.0115, 0.0024, 14, 44), m.brassBright, { p: [s * 0.0165, 0, 0.0165] }));
    k.add(mesh(new THREE.SphereGeometry(0.0058, 24, 18), m.brassBright, { p: [0, 0, 0.0165] }));
    for (const s of [-1, 1]) k.add(mesh(new THREE.SphereGeometry(0.0032, 18, 14), m.brass, { p: [s * 0.0302, 0, 0.0165] }));
    arbor.add(k);
  }

  // ---------- cam shaft ----------
  const shaft = add(new THREE.Group());
  shaft.position.set(SHAFT.x, SHAFT.y, 0);
  shaft.add(rodZ(0.0052, BACK, 0.098, m.steel));
  bearing(SHAFT.x, SHAFT.y);
  const camWheel = wheel(rC, GEAR.teethCam, 0.006, m.brass, { spokes: 6, hub: 0.2, rim: 0.82 });
  camWheel.position.z = GEAR.z;
  shaft.add(camWheel);
  shaft.add(rodZ(0.0105, GEAR.z + 0.003, 0.0235, m.brassDark));
  // spacers and the nut that holds the cams
  shaft.add(rodZ(0.0085, 0.0338, 0.0512, m.brassDark), rodZ(0.0085, 0.0588, 0.0762, m.brassDark));
  const nut = new THREE.Group();
  nut.add(mesh(extrudeXY(circlePts(0, 0, 0.0105, 6), [], 0.0838, 0.0905, { bevel: 0.0008 }), m.blued), rodZ(0.0078, 0.0905, 0.0945, m.brassBright));
  shaft.add(nut);

  // cams: a set for each thing the machine can write
  const camSets = {};
  for (const program of ["hello", "ship"]) {
    const profiles = camProfiles(program);
    const set = new THREE.Group();
    const parts = {};
    for (const k of KEYS) {
      const cam = new THREE.Group();
      const holes = [circlePts(0, 0, 0.0052, 28)];
      const min = Math.min(...profiles[k].map((p) => Math.hypot(...p)));
      const n = 5;
      for (let i = 0; i < n; i++) holes.push(circlePts((min * 0.6) * Math.cos((i / n) * 6.283 + 0.3), (min * 0.6) * Math.sin((i / n) * 6.283 + 0.3), min * 0.19, 28));
      const mat = m[`cam${Cap(k)}`];
      cam.add(mesh(extrudeXY(profiles[k], holes, -CAM_T / 2, CAM_T / 2, { bevel: 0.0004 }), mat));
      cam.add(mesh(new THREE.TorusGeometry(0.0125, 0.0008, 10, 40), mat, { p: [0, 0, CAM_T / 2] }));
      cam.add(mesh(new THREE.TorusGeometry(min * 0.86, 0.00045, 8, 72), mat, { p: [0, 0, CAM_T / 2] }));
      // a line of light along the edge
      const curve = new THREE.CatmullRomCurve3(profiles[k].filter((_, i) => i % 2 === 0).map(([x, y]) => V(x, y, 0)), true);
      const edge = new THREE.Mesh(
        new THREE.TubeGeometry(curve, 900, 0.0009, 6, true),
        new THREE.ShaderMaterial({
          uniforms: { uColor: { value: new THREE.Color(GLOW[k]) }, uLevel: { value: 0 }, uHead: { value: -1 } },
          vertexShader: "varying float vS; void main() { vS = uv.x; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
          fragmentShader: `uniform vec3 uColor; uniform float uLevel, uHead; varying float vS;
            void main() { float d = fract(uHead - vS); float tail = uHead < 0.0 ? 0.0 : exp(-d * 9.0) * 1.6; gl_FragColor = vec4(uColor * uLevel * (0.55 + tail), 1.0); }`,
          transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false,
        }),
      );
      edge.scale.set(1.002, 1.002, 1);
      edge.position.z = CAM_T / 2 + 0.0002;
      edge.renderOrder = 4;
      cam.add(edge);
      cam.position.z = PLANE[k];
      set.add(cam);
      parts[k] = { cam, edge };
    }
    shaft.add(set);
    camSets[program] = { group: set, parts, profiles };
  }

  // ---------- the fan's gear train ----------
  const { m1, m2, fly, module: mod, pinion } = TRAIN;
  const arb = (x, y, z0, z1, r) => {
    const g = add(new THREE.Group());
    g.position.set(x, y, 0);
    g.add(rodZ(r, z0, z1, m.steel));
    bearing(x, y, r * 1.5);
    return g;
  };
  const g1 = arb(m1.x, m1.y, BACK, 0.012, 0.0026);
  const p1 = wheel(GEAR.module * 4, pinion, 0.011, m.steelDark, { spokes: 0 });
  p1.position.z = GEAR.z;
  const w1 = wheel(mod * 30, m1.teeth, 0.0035, m.brassBright, { spokes: 5, hub: 0.24 });
  w1.position.z = m1.z;
  g1.add(p1, w1);
  const g2 = arb(m2.x, m2.y, BACK, 0.004, 0.0022);
  const p2 = wheel(mod * 4, pinion, 0.008, m.steelDark, { spokes: 0 });
  p2.position.z = m1.z;
  const w2 = wheel(mod * 25, m2.teeth, 0.003, m.brassBright, { spokes: 5, hub: 0.24 });
  w2.position.z = m2.z;
  g2.add(p2, w2);
  const g3 = arb(fly.x, fly.y, BACK, fly.z1 + 0.006, 0.0019);
  const p3 = wheel(mod * 4, pinion, 0.007, m.steelDark, { spokes: 0 });
  p3.position.z = m2.z;
  g3.add(p3);
  // the fan: two thin brass vanes on a sleeve, with faint copies trailing when it spins
  const vaneGeo = roundedBox(fly.r - 0.003, 0.0009, fly.z1 - fly.z0, 0.0004, 1);
  vaneGeo.translate((fly.r + 0.003) / 2, 0, (fly.z0 + fly.z1) / 2);
  const fan = new THREE.Group();
  const vaneMat = m.brassBright;
  const vane = (mat) => {
    const g = new THREE.Group();
    for (const s of [0, Math.PI]) {
      const v = mesh(vaneGeo, mat);
      v.rotation.z = s;
      g.add(v);
    }
    return g;
  };
  fan.add(vane(vaneMat), rodZ(0.0036, fly.z0 - 0.002, fly.z1 + 0.002, m.brass));
  const ghosts = [];
  for (let k = 1; k <= 7; k++) {
    const mat = new THREE.MeshBasicMaterial({ color: "#ffdf9a", transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide });
    const v = vane(mat);
    v.traverse((o) => (o.castShadow = false));
    ghosts.push({ v, mat, k });
    fan.add(v);
  }
  g3.add(fan);
  // a slim cock carries the fan's front end
  add(bar([fly.x, fly.y], [fly.x, -0.0235], 0.0062, 0.003, fly.z1 + 0.0065, m.brass));
  add(rodZ(0.0028, BACK, fly.z1 + 0.006, m.brass, fly.x, -0.0235));

  // ---------- follower levers ----------
  const lever = (k) => {
    const g = add(new THREE.Group());
    g.position.set(LEVER.x, LEVER.y, PLANE[k]);
    const L = LEVERS[k];
    const mat = m[`arm${Cap(k)}`];
    const zz = -0.0062; // the lever runs just behind its wheel
    const elbow = [L.roller[0] + 0.012, L.roller[1] * 0.35 - 0.012];
    const path = [[0, 0], [L.roller[0] - 0.022, -0.003], elbow, [L.end[0] - 0.02, L.end[1] - 0.001], L.end];
    const curve = new THREE.SplineCurve(path.map((p) => new THREE.Vector2(...p))).getSpacedPoints(48).map((p) => [p.x, p.y]);
    g.add(mesh(extrudeXY(bandPts(curve, 0.0085), [], zz - 0.0018, zz + 0.0018, { bevel: 0.0005 }), mat));
    g.add(bar(elbow.map((v, i) => v + [-0.01, 0.0015][i]), L.roller, 0.0085, 0.0036, zz, mat));
    for (const [p, r] of [[[0, 0], 0.0072], [L.end, 0.0056]]) g.add(mesh(new THREE.CylinderGeometry(r, r, 0.0056, 30), mat, { p: [p[0], p[1], zz], r: [Math.PI / 2, 0, 0] }));
    g.add(rodZ(0.0021, zz - 0.002, 0.0032, m.blued, L.end[0], L.end[1]));
    // the wheel
    const w = new THREE.Group();
    w.position.set(L.roller[0], L.roller[1], 0);
    roller(w, m[`wheel${Cap(k)}`], m);
    g.add(w);
    // return spring under the lever
    return { g, w, L };
  };
  const levers = { page: lever("page"), lift: lever("lift") };
  // their common pivot, on two posts
  add(rodZ(0.0042, BACK, 0.09, m.steel, LEVER.x, LEVER.y));
  add(mesh(new THREE.SphereGeometry(0.0055, 24, 16), m.brassBright, { p: [LEVER.x, LEVER.y, 0.09] }));
  add(mesh(roundedBox(0.013, LEVER.y - CASE.floor + 0.006, 0.006, 0.002), m.brassDark, { p: [LEVER.x, (LEVER.y + CASE.floor + 0.006) / 2, 0.0655] }));
  // springs that hold the wheels up against the cams
  const coil = new THREE.CatmullRomCurve3(Array.from({ length: 200 }, (_, i) => V(0.0052 * Math.cos((i / 199) * 6 * 6.283), i / 199, 0.0052 * Math.sin((i / 199) * 6 * 6.283))));
  const returns = {};
  for (const k of ["page", "lift"]) returns[k] = add(mesh(coilGeo(coil), m.steelDark));
  function setReturns(l) {
    for (const k of ["page", "lift"]) {
      const g = k === "page" ? l.gPage : l.gLift;
      const x = LEVER.x + 0.047;
      const y = LEVER.y - 0.008 + 0.047 * Math.sin(g);
      returns[k].position.set(x, CASE.floor + 0.002, PLANE[k] - 0.0062);
      returns[k].scale.set(1, y - CASE.floor - 0.002, 1);
    }
  }

  // case floor plate the small posts stand on
  function pose(l, turn, { spring: wind, fanSpeed = 1 }) {
    const rad = (turn * Math.PI) / 180;
    shaft.rotation.z = rad;
    const a = Math.atan2(BARREL.y - SHAFT.y, BARREL.x - SHAFT.x); // from the shaft to the barrel
    const wb = (Math.PI * 2) / GEAR.teethBarrel;
    const wc = (Math.PI * 2) / GEAR.teethCam;
    camWheel.rotation.z = a - 0.425 * wc;
    const drive = -rad * BARREL_PER_CAM;
    barrel.rotation.z = a + Math.PI - 0.925 * wb + drive;
    arbor.rotation.z = wind.key;
    setSpring(wind.key, drive);
    // train up to the fan
    const mesh2 = (g, child, dirDeg, teeth, fromAngle, fromTeeth) => {
      const d = (dirDeg * Math.PI) / 180;
      const wA = (Math.PI * 2) / fromTeeth;
      const wB = (Math.PI * 2) / teeth;
      const phase = ((d - fromAngle) / wA - 0.425) * wB; // how far the driver is past a tooth
      g.rotation.z = d + Math.PI - 0.925 * wB + phase;
      void child;
      return g.rotation.z;
    };
    const r1 = mesh2(g1, p1, m1.dir, pinion, shaft.rotation.z + camWheel.rotation.z, GEAR.teethCam);
    const r2 = mesh2(g2, p2, m2.dir, pinion, r1, m1.teeth);
    mesh2(g3, p3, fly.dir, pinion, r2, m2.teeth);
    // the fan itself turns too fast to follow: draw it at a rate the eye reads as a spin
    fan.rotation.z = -g3.rotation.z + wind.fan;
    ghosts.forEach(({ v, mat, k }) => {
      v.rotation.z = (-k * 0.16) * fanSpeed;
      mat.opacity = fanSpeed * 0.2 * (1 - k / 8);
    });
    levers.page.g.rotation.z = l.gPage;
    levers.lift.g.rotation.z = l.gLift;
    // a wheel rolls on the edge it follows
    for (const k of ["page", "lift"]) levers[k].w.rotation.z = -rad * (0.05 / ROLLER) - levers[k].g.rotation.z;
    setReturns(l);
  }

  // points along a lever's front face, from its wheel to its rod: where the light runs
  function leverLine(k, l) {
    const { L } = levers[k];
    const g = k === "page" ? l.gPage : l.gLift;
    const e = [L.roller[0] + 0.012, L.roller[1] * 0.35 - 0.012];
    return [L.roller, e, [(e[0] + L.end[0]) / 2, (e[1] + L.end[1]) / 2 - 0.004], [L.end[0] - 0.02, L.end[1] - 0.001]].map(([x, y]) => V(LEVER.x + x * Math.cos(g) - y * Math.sin(g), LEVER.y + x * Math.sin(g) + y * Math.cos(g), PLANE[k] - 0.0035));
  }

  return { group, pose, leverLine, camSets, shaft, nut, levers, barrel, arbor, fan, great, rodMat: m.armPage };
}

function coilGeo(curve) {
  return new THREE.TubeGeometry(curve, 260, 0.0008, 6, false);
}
// a follower's wheel: steel tyre, brass hub, blued pin, and a dot that shows it turn
export function roller(g, mat, m) {
  g.add(mesh(new THREE.LatheGeometry([[0.0016, -0.0034], [ROLLER - 0.0005, -0.0034], [ROLLER, -0.0028], [ROLLER, 0.0028], [ROLLER - 0.0005, 0.0034], [0.0016, 0.0034]].map(([r, z]) => new THREE.Vector2(r, z)), 48), mat, { r: [Math.PI / 2, 0, 0] }));
  g.add(rodZ(0.0017, -0.0085, 0.0044, m.blued));
  for (let k = 0; k < 3; k++) g.add(rodZ(0.00065, 0.0033, 0.0037, m.steelDark, 0.003 * Math.cos(k * 2.094), 0.003 * Math.sin(k * 2.094), 12));
}
