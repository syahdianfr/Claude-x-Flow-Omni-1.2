// The parts that move: bolt carrier with its piston, the rotating bolt and
// firing pin, hammer, trigger, recoil spring, and the cartridges. pose(state)
// sets them all from the numbers in mech.js.
import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { extrudeXY, extrudeZY, circlePts, smoothPts } from "./shapes.js";
import { latheX } from "./solid.js";
import { mesh, helixCurve } from "./geo.js";
import { CASE, ROUND_LEN, BULLET, BOLT, SLEEVE, PIN_X, PISTON, HAMMER, TRIGGER, SPRING, MAG, magPoint, TWIST, BORE } from "./layout.js";
import { caseFlight } from "./mech.js";
import { hash } from "./dots.js";

const deg = Math.PI / 180;
const wedge = (r0, r1, a, half, n = 6) => {
  const out = [];
  for (let k = 0; k <= n; k++) {
    const t = (a - half + (2 * half * k) / n) * deg;
    out.push([r1 * Math.cos(t), r1 * Math.sin(t)]);
  }
  for (let k = n; k >= 0; k--) {
    const t = (a - half + (2 * half * k) / n) * deg;
    out.push([r0 * Math.cos(t), r0 * Math.sin(t)]);
  }
  return out; // [z, y]
};

// a coil along X that can be squeezed: the wire keeps its thickness
class Coil {
  constructor(material, { r, wire, turns, y, per = 14, radial = 6 }) {
    Object.assign(this, { r, wire, turns, y, per, radial });
    const rows = turns * per + 1;
    this.rows = rows;
    const geo = new THREE.BufferGeometry();
    this.pos = new Float32Array(rows * radial * 3);
    this.nor = new Float32Array(rows * radial * 3);
    geo.setAttribute("position", new THREE.BufferAttribute(this.pos, 3).setUsage(THREE.DynamicDrawUsage));
    geo.setAttribute("normal", new THREE.BufferAttribute(this.nor, 3).setUsage(THREE.DynamicDrawUsage));
    geo.setAttribute("uv", new THREE.BufferAttribute(new Float32Array(rows * radial * 2), 2));
    const index = [];
    for (let j = 0; j < rows - 1; j++)
      for (let i = 0; i < radial; i++) {
        const a = j * radial + i;
        const b = j * radial + ((i + 1) % radial);
        index.push(a, b, a + radial, b, b + radial, a + radial);
      }
    geo.setIndex(index);
    this.mesh = mesh(geo, material, { name: "spring" });
    this.mesh.frustumCulled = false;
  }
  set(x0, x1) {
    const { r, wire, turns, y, per, radial, rows, pos, nor } = this;
    const slope = (x1 - x0) / (turns * 2 * Math.PI * r);
    const l = Math.hypot(1, slope);
    for (let j = 0; j < rows; j++) {
      const a = (j / per) * 2 * Math.PI;
      const c = Math.cos(a);
      const s = Math.sin(a);
      const x = x0 + ((x1 - x0) * j) / (rows - 1);
      // frame: outward normal (0, c, s) and the binormal
      const bx = 1 / l;
      const by = (slope / l) * s;
      const bz = (-slope / l) * c;
      for (let i = 0; i < radial; i++) {
        const t = (i / radial) * 2 * Math.PI;
        const nx = Math.sin(t) * bx;
        const ny = Math.cos(t) * c + Math.sin(t) * by;
        const nz = Math.cos(t) * s + Math.sin(t) * bz;
        const k = (j * radial + i) * 3;
        pos[k] = x + nx * wire;
        pos[k + 1] = y + c * r + ny * wire;
        pos[k + 2] = s * r + nz * wire;
        nor[k] = nx;
        nor[k + 1] = ny;
        nor[k + 2] = nz;
      }
    }
    this.mesh.geometry.attributes.position.needsUpdate = true;
    this.mesh.geometry.attributes.normal.needsUpdate = true;
  }
}

// ---------- cartridge parts, base at x = 0, pointing +X ----------
const C = CASE;
const caseOuter = [
  [0, 0],
  [0, C.rim - 0.0003],
  [0.0003, C.rim],
  [0.0013, C.rim],
  [0.0014, C.rim - 0.0008],
  [0.0024, C.rim - 0.0008],
  [0.0032, C.body],
  [0.0305, C.shoulder],
  [0.0342, C.neck],
  [C.len, C.neck],
];
const caseGeo = (seg) =>
  latheX([[0, 0.0024], ...caseOuter.slice(1), [C.len, C.neck - 0.00035], [0.0344, C.neck - 0.00035], [0.0306, C.shoulder - C.wall], [0.0045, C.body - C.wall], [0.0036, 0.004], [0.0036, 0.0007], [0.0026, 0.0007], [0.0026, 0.0024], [0, 0.0024]], seg);
const bulletGeo = (seg) => {
  const b = BULLET;
  const pts = [[b.x0, 0], [b.x0, b.r * 0.86], [b.x0 + 0.003, b.r], [b.x0 + 0.0085, b.r], [b.x0 + 0.0088, b.r * 0.95], [b.x0 + 0.0094, b.r * 0.95], [b.x0 + 0.0097, b.r], [b.x0 + 0.0115, b.r]];
  for (let k = 1; k <= 14; k++) {
    const s = k / 14;
    pts.push([b.x0 + 0.0115 + (b.len - 0.0115) * s, b.r * Math.sqrt(Math.max(0, 1 - s ** 2.1)) * (1 - 0.06 * s)]);
  }
  return latheX(pts, seg, { crease: 40 });
};

// a closed outline with its corners rounded off
const soft = (pts, n = 90) => smoothPts([...pts, pts[0]], n).slice(0, -1);

export function buildAction(lib, planes, steels) {
  const g = new THREE.Group();
  g.name = "action";
  const grain = steels.grain;
  const bright = (name, clip, spec = {}) =>
    lib.make(name, { clip: [clip], section: true, sectionColor: "#e08a3c", metal: 1, flat: "#aeb4bb", color: "#aab0b8", rough: 0.36, env: 1.15, roughnessMap: grain, ...spec });
  const m = {
    carrier: bright("carrier", planes.carrier),
    piston: lib.make("piston", { metal: 1, flat: "#c2c6cb", color: "#c9ced5", rough: 0.26, env: 1.25, roughnessMap: grain }),
    bolt: bright("bolt", planes.bolt, { sectionColor: "#5f86ad", color: "#c4c9d0", rough: 0.3 }),
    pin: lib.make("pin", { metal: 1, flat: "#d9c07a", color: "#e3c987", rough: 0.28, env: 1.2 }),
    hammer: lib.make("hammer", { metal: 0.95, flat: "#6f757d", color: "#8b929b", rough: 0.38, env: 1.1, roughnessMap: grain }),
    trigger: lib.make("trigger", { metal: 0.95, flat: "#5b6068", color: "#767d86", rough: 0.4, env: 1.1, roughnessMap: grain }),
    spring: lib.make("spring", { metal: 1, flat: "#c9ccd0", color: "#d3d7dc", rough: 0.25, env: 1.3 }),
    brass: lib.make("brass", { clip: [planes.round], section: true, sectionColor: "#f0c667", metal: 1, flat: "#c8993f", color: "#dcb469", rough: 0.31, env: 1.25 }),
    primer: lib.make("primer", { clip: [planes.round], section: true, sectionColor: "#e8a35c", metal: 1, flat: "#b9783a", color: "#d08a4c", rough: 0.3, env: 1.2 }),
    copper: lib.make("copper", { metal: 1, flat: "#b0653c", color: "#cd7b4e", rough: 0.27, env: 1.25 }),
    powder: lib.make("powder", { metal: 0, flat: "#4c5348", color: "#5d6558", rough: 0.6, env: 0.7 }),
    brassWhole: lib.make("brassWhole", { metal: 1, flat: "#c8993f", color: "#dcb469", rough: 0.31, env: 1.25, side: THREE.DoubleSide }),
  };
  const add = (parent, geo, mat, opts) => {
    const o = mesh(geo, mat, opts);
    parent.add(o);
    return o;
  };

  // ---------- bolt carrier and piston ----------
  const carrier = new THREE.Group();
  g.add(carrier);
  const top = (n = 14) =>
    Array.from({ length: n + 1 }, (_, k) => {
      const a = (k / n) * Math.PI;
      return [0.0126 * Math.sign(Math.cos(a)) * Math.abs(Math.cos(a)) ** 0.7, 0.0225 + 0.0105 * Math.sin(a) ** 0.8];
    });
  const over = [...top(), [-0.0126, 0.0085], [0.0126, 0.0085]];
  const full = [...top(), [-0.0126, -0.006], [-0.0085, -0.0112], [0.0085, -0.0112], [0.0126, -0.006]];
  add(carrier, extrudeZY(over, [circlePts(0, SPRING.y, 0.0058, 32)], -0.1, -0.06202, {}), m.carrier, { name: "carrier rear" });
  add(carrier, extrudeZY(over, [], -0.062, SLEEVE.x0 - 0.00002, {}), m.carrier);
  add(carrier, extrudeZY(full, [circlePts(0, 0, SLEEVE.rIn, 40)], SLEEVE.x0, SLEEVE.x1, {}), m.carrier, { name: "carrier front" });
  add(carrier, latheX([[-0.016, 0], [-0.016, 0.0072], [-0.004, 0.0072], [0.002, PISTON.r], [0.002, 0]], 32, { y: PISTON.y }), m.carrier);
  add(carrier, latheX([[-0.002, 0], [-0.002, PISTON.r], [PISTON.head0, PISTON.r], [PISTON.head0 + 0.001, PISTON.rHead], [PISTON.head0 + 0.0045, PISTON.rHead], [PISTON.head0 + 0.0048, PISTON.rHead - 0.001], [PISTON.head0 + 0.0062, PISTON.rHead - 0.001], [PISTON.head0 + 0.0065, PISTON.rHead], [PISTON.head0 + 0.0095, PISTON.rHead], [PISTON.head0 + 0.0098, PISTON.rHead - 0.001], [PISTON.head0 + 0.0112, PISTON.rHead - 0.001], [PISTON.head0 + 0.0115, PISTON.rHead], [PISTON.head1 - 0.0008, PISTON.rHead], [PISTON.head1, PISTON.rHead - 0.0008], [PISTON.head1, 0]], 40, { y: PISTON.y, crease: 20 }), m.piston, { name: "piston" });
  // charging handle, on the right
  const handle = mergeGeometries([
    new THREE.CapsuleGeometry(0.0043, 0.019, 6, 18).rotateX(Math.PI / 2).translate(-0.031, 0.0155, 0.0225),
    new THREE.SphereGeometry(0.0056, 18, 14).scale(1, 1.05, 0.8).translate(-0.031, 0.0155, 0.034),
  ]);
  add(carrier, handle, m.carrier, { name: "handle" });

  // ---------- bolt ----------
  const bolt = new THREE.Group();
  g.add(bolt);
  add(bolt, latheX([[BOLT.tail, 0.0024], [BOLT.tail, BOLT.rStem - 0.0007], [BOLT.tail + 0.001, BOLT.rStem], [-0.0535, BOLT.rStem], [-0.051, BOLT.rBody], [BOLT.head - 0.001, BOLT.rBody], [BOLT.head, BOLT.rHead], [0.0005, BOLT.rHead], [0.0011, BOLT.rHead - 0.0006], [0.0011, C.rim + 0.0003], [-0.0002, C.rim + 0.0003], [-0.0002, 0.001], [-0.0062, 0.001], [-0.0072, 0.0024], [BOLT.tail, 0.0024]], 56), m.bolt, { name: "bolt" });
  for (const a of [0, 180]) add(bolt, extrudeZY(wedge(BOLT.rHead - 0.0012, BOLT.lug - 0.0008, a, 16), [], BOLT.lugX0, BOLT.lugX1, { bevel: 0.0007 }), m.bolt, { name: "lug" });
  add(bolt, extrudeZY(wedge(BOLT.rBody - 0.001, 0.0132, 90 - 19, 15), [], PIN_X - 0.0045, PIN_X + 0.0045, { bevel: 0.0007 }), m.bolt, { name: "cam" });
  add(bolt, extrudeXY([[-0.026, 0.0098], [0.0015, 0.0112], [0.0021, 0.0106], [0.0021, 0.0062], [0.0014, 0.0058], [0.001, 0.0088], [-0.026, 0.0085]], [], -0.002, 0.002, { bevel: 0.0004 }).rotateX(-62 * deg), m.pin, { name: "extractor" });

  const pin = add(g, latheX([[-0.0906, 0], [-0.0906, 0.0017], [-0.0898, 0.0021], [-0.0225, 0.0021], [-0.02, 0.0015], [-0.0085, 0.0015], [-0.0066, 0.0008], [-0.0024, 0.0008], [-0.0019, 0.0004], [-0.0018, 0]], 20), m.pin, { name: "firing pin" });

  // ---------- hammer and trigger (simplified) ----------
  const hammer = new THREE.Group();
  hammer.position.set(HAMMER.x, HAMMER.y, 0);
  g.add(hammer);
  add(hammer, extrudeXY(soft([[-0.0066, 0.001], [-0.0056, 0.012], [-0.0062, 0.024], [-0.0075, 0.0335], [-0.004, 0.0368], [0.0046, 0.0368], [0.0068, 0.0345], [0.0068, 0.0272], [0.0036, 0.0232], [0.0042, 0.012], [0.0068, 0.003], [0.0058, -0.004], [0, -0.0068], [-0.0052, -0.0044]]), [circlePts(0, 0, 0.0031, 24)], -0.0048, 0.0048, { bevel: 0.0008 }), m.hammer, { name: "hammer" });
  add(g, new THREE.CylinderGeometry(0.003, 0.003, 0.0285, 20), m.spring, { p: [HAMMER.x, HAMMER.y, 0], r: [Math.PI / 2, 0, 0] });
  for (const s of [-1, 1]) {
    const coil = new THREE.TubeGeometry(helixCurve(0.0062, 0.0062, 0.0128, 3.6, 120), 120, 0.00085, 7);
    coil.rotateX((s * Math.PI) / 2);
    add(g, coil, m.spring, { p: [HAMMER.x, HAMMER.y, 0] });
  }
  const trigger = new THREE.Group();
  trigger.position.set(TRIGGER.x, TRIGGER.y, 0);
  g.add(trigger);
  add(trigger, extrudeXY(soft([[-0.0065, 0.004], [0.004, 0.0048], [0.0105, 0.0072], [0.0122, 0.0112], [0.0098, 0.0118], [0.0088, 0.0092], [0.0064, 0.0086], [0.0106, -0.0006], [0.006, -0.0042], [0.0042, -0.01], [0.0036, -0.018], [0.0052, -0.025], [0.0078, -0.0292], [0.0062, -0.0312], [0.0018, -0.027], [-0.001, -0.019], [-0.0012, -0.0095], [-0.0052, -0.0044]], 130), [circlePts(0, 0, 0.0027, 20)], -0.0034, 0.0034, { bevel: 0.0007 }), m.trigger, { name: "trigger" });
  add(g, new THREE.CylinderGeometry(0.0026, 0.0026, 0.0285, 20), m.spring, { p: [TRIGGER.x, TRIGGER.y, 0], r: [Math.PI / 2, 0, 0] });

  // ---------- recoil spring ----------
  const coil = new Coil(m.spring, { r: SPRING.r, wire: 0.00062, turns: 25, y: SPRING.y });
  g.add(coil.mesh);

  // ---------- the chambered round ----------
  const spent = new THREE.Group(); // case and primer; carries on as the empty case
  g.add(spent);
  const caseCut = add(spent, caseGeo(56), m.brass, { name: "case" });
  add(spent, latheX([[0.0001, 0], [0.0001, 0.0021], [0.0004, 0.00235], [0.0025, 0.00235], [0.0025, 0.0018], [0.0009, 0.0018], [0.0009, 0]], 28), m.primer, { name: "primer cup" });
  void caseCut;
  const bullet = new THREE.Group();
  g.add(bullet);
  add(bullet, bulletGeo(48), m.copper, { name: "bullet" });
  // rifling marks, so the spin can be seen
  {
    const marks = [];
    for (let k = 0; k < BORE.count; k++) {
      const pts = [];
      for (let i = 0; i <= 10; i++) {
        const x = BULLET.x0 + 0.0032 + (0.0082 * i) / 10;
        const a = (k / BORE.count) * Math.PI * 2 + ((x - BULLET.x0) / BORE.pitch) * Math.PI * 2;
        pts.push(new THREE.Vector3(x, Math.cos(a) * BULLET.r * 0.99, Math.sin(a) * BULLET.r * 0.99));
      }
      marks.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 12, 0.00042, 5));
    }
    const mk = add(bullet, mergeGeometries(marks), lib.make("marks", { metal: 1, flat: "#6d3d24", color: "#7c4630", rough: 0.45, env: 0.8 }), { name: "marks", shadow: false });
    bullet.userData.marks = mk;
  }

  // powder: grains in the back half of the case, up to the cut
  const GRAINS = 420;
  const grainGeo = new THREE.CylinderGeometry(0.00042, 0.00042, 0.0011, 7);
  const powder = new THREE.InstancedMesh(grainGeo, m.powder, GRAINS);
  powder.frustumCulled = false;
  powder.castShadow = false;
  powder.receiveShadow = true;
  const grains = [];
  for (let i = 0; i < GRAINS; i++) {
    const x = 0.0046 + 0.0252 * hash(i * 1.7 + 0.3);
    const rad = x < 0.03 ? C.body - C.wall - 0.0007 - ((C.body - C.shoulder) * x) / 0.0305 : 0.004;
    const front = i < GRAINS * 0.62; // most of them on the cut face, where they are seen
    let y;
    let z;
    if (front) {
      y = (hash(i * 3.1) * 2 - 1) * rad;
      z = -0.0002 - 0.0006 * hash(i * 5.3);
    } else {
      const a = Math.PI + Math.PI * hash(i * 2.3);
      const r = rad * Math.sqrt(hash(i * 7.9));
      y = Math.cos(a) * r;
      z = -Math.abs(Math.sin(a)) * r - 0.0004;
    }
    grains.push({ x, y, z, q: new THREE.Quaternion().setFromEuler(new THREE.Euler(hash(i) * 6.3, hash(i + 0.5) * 6.3, hash(i + 0.7) * 6.3)), when: 0.06 + 0.7 * ((x - 0.0046) / 0.0252) + 0.14 * hash(i * 9.1) });
  }
  spent.add(powder);
  const M = new THREE.Matrix4();
  const S = new THREE.Vector3();
  const P = new THREE.Vector3();
  const COLD = new THREE.Color("#ffffff");
  const HOT = new THREE.Color(9, 3.4, 0.7);
  const col = new THREE.Color();
  let burnShown = -1;
  const setPowder = (burn) => {
    powder.visible = burn < 1;
    if (!powder.visible || burn === burnShown) return;
    burnShown = burn;
    grains.forEach((q, i) => {
      const f = Math.min(1, Math.max(0, (burn - q.when * 0.75) / 0.25)); // 0 cold .. 1 gone
      const push = burn * 0.004 * hash(i * 4.4); // stirred up by the flame
      P.set(Math.min(0.0315, q.x + push), q.y, q.z);
      S.setScalar(f <= 0 ? 1 : Math.max(0.001, 1 - f * f));
      M.compose(P, q.q, S);
      powder.setMatrixAt(i, M);
      col.copy(COLD).lerp(HOT, Math.min(1, f * 5));
      powder.setColorAt(i, col);
    });
    powder.instanceMatrix.needsUpdate = true;
    if (powder.instanceColor) powder.instanceColor.needsUpdate = true;
  };
  setPowder(0);

  // ---------- magazine contents ----------
  const simple = [latheX([...caseOuter, [C.len, 0]], 20), bulletGeo(18)];
  const next = new THREE.Group();
  next.add(mesh(latheX([...caseOuter, [C.len, 0]], 48), m.brassWhole, { name: "next case" }), mesh(bulletGeo(40), m.copper, { name: "next bullet" }), mesh(new THREE.CylinderGeometry(0.0023, 0.0023, 0.0004, 24).rotateZ(Math.PI / 2), m.primer, { p: [0.0001, 0, 0] }));
  g.add(next);
  const stackMeshes = [new THREE.InstancedMesh(simple[0], m.brassWhole, MAG.rounds), new THREE.InstancedMesh(simple[1], m.copper, MAG.rounds)];
  for (const s of stackMeshes) {
    s.frustumCulled = false;
    s.castShadow = s.receiveShadow = true;
    g.add(s);
  }
  const E = new THREE.Euler();
  const Q = new THREE.Quaternion();
  const ONE = new THREE.Vector3(1, 1, 1);
  // follower and zigzag spring below the stack
  const follower = add(g, extrudeXY([[-0.028, -0.004], [0.028, -0.004], [0.028, 0.001], [0.02, 0.0025], [-0.028, 0.0025]], [], -0.0108, 0.0108, { bevel: 0.0008 }), m.trigger, { name: "follower" });
  const zig = [];
  {
    const s0 = MAG.rounds * MAG.pitch + 0.004;
    const s1 = 0.181;
    const n = 7;
    for (let k = 0; k <= n; k++) {
      const { x, y, a } = magPoint(s0 + ((s1 - s0) * k) / n);
      const e = k % 2 ? 0.024 : -0.024;
      zig.push(new THREE.Vector3(x + e * Math.cos(a), y + e * Math.sin(a), k % 2 ? 0.004 : -0.004));
    }
    add(g, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(zig, false, "catmullrom", 0.12), 120, 0.0009, 7), m.spring, { name: "mag spring" });
  }
  let liftShown = -1;
  const setStack = (lift) => {
    if (lift === liftShown) return;
    liftShown = lift;
    for (let i = 0; i < MAG.rounds; i++) {
      const s = (i + 1 - lift) * MAG.pitch;
      const { x, y, a } = magPoint(s);
      const z = MAG.stagger * (i % 2 ? 1 : -1);
      E.set(0, 0, a);
      Q.setFromEuler(E);
      P.set(x - (ROUND_LEN / 2) * Math.cos(a), y - (ROUND_LEN / 2) * Math.sin(a), z);
      M.compose(P, Q, ONE);
      for (const st of stackMeshes) st.setMatrixAt(i, M);
    }
    for (const st of stackMeshes) st.instanceMatrix.needsUpdate = true;
    const f = magPoint((MAG.rounds + 1 - lift) * MAG.pitch - 0.0015);
    follower.position.set(f.x, f.y, 0);
    follower.rotation.z = f.a;
  };
  setStack(0);

  // ---------- whole pose ----------
  // ground: height the thrown case lands at, in the rifle's own coordinates
  function pose(s, { spin = 0, ground = -1, showBullet = true } = {}) {
    carrier.position.x = -s.c;
    bolt.position.x = -s.bolt;
    bolt.rotation.x = -(TWIST - s.twist); // locked: lugs turned up out of their slots
    pin.position.x = -s.bolt + 0.002 * s.pin;
    hammer.rotation.z = s.hammerAngle - 0.055 * s.pin;
    trigger.rotation.z = s.triggerAngle;
    coil.set(SPRING.x0, -0.0635 - s.c);
    bullet.position.x = s.s;
    bullet.rotation.x = -spin;
    bullet.visible = showBullet;
    setPowder(s.burn);
    if (s.flight < 0) {
      spent.position.set(s.caseX, 0, 0);
      spent.rotation.set(0, 0, 0);
    } else placeCase(spent, s.flight, ground);
    const side = 1;
    const k = Math.min(1, Math.max(0, (s.feed.x + 0.05) / 0.034));
    next.position.set(s.feed.x, s.feed.y, side * MAG.stagger * (1 - k * k * (3 - 2 * k)));
    next.rotation.set(0, 0, s.feed.tilt);
    setStack(s.lift);
  }
  pose.reset = () => {};
  return { group: g, m, carrier, bolt, pin, hammer, trigger, coil, spent, bullet, powder, next, stackMeshes, pose };
}

const half = CASE.len / 2;
const qa = new THREE.Quaternion();
const qb = new THREE.Quaternion();
const AX = new THREE.Vector3(0.12, 0.95, -0.28).normalize();
const off = new THREE.Vector3();
// puts a case (base at its own origin) on its flight path, tumbling about its middle
export function placeCase(obj, t, ground) {
  const f = caseFlight(t, ground);
  qa.setFromAxisAngle(AX, -f.spin);
  if (!f.air) {
    qb.setFromEuler(new THREE.Euler(0, 0.6, 0));
    qa.copy(qb);
  }
  obj.quaternion.copy(qa);
  off.set(half, 0, 0).applyQuaternion(qa);
  obj.position.set(f.x - off.x, f.y - off.y, f.z - off.z);
}
