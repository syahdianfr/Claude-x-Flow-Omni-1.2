// Pass 1, blockout: plain grey primitives standing in for each part, placed
// from layout.js, so proportions, camera framing and the moving pistons can be
// checked before any real modelling.
import * as THREE from "three";
import { addSection } from "./mats.js";
import { TILT, CRANK, BORE, CYL_Z, DECK, COVER_TOP, HEAD_TOP, BLOCK, FRONT_AXLE, REAR_AXLE, WHEEL, STEER_HEAD, RAKE, PIVOT, PHASE, PIN_TO_CROWN, slider, toLocal, INPUT, OUTPUT, SPROCKET } from "./layout.js";

// The blockout is cut open by the same planes as the finished model, so the
// cutaway shots can be framed on it: castings by the engine plane, the bike by
// the bike plane, the swingarm, chain and rear wheel by the drive plane.
export function buildBlockout(scene, { castPlane, bikePlane, drivePlane } = {}) {
  const grey = (c, plane) => {
    const m = new THREE.MeshStandardMaterial({ color: c, roughness: 0.9, metalness: 0 });
    if (plane) {
      m.clippingPlanes = [plane];
      m.side = THREE.DoubleSide;
      addSection(m, "#8d9095");
    }
    return m;
  };
  const g1 = grey("#b9bcc0", bikePlane);
  const g2 = grey("#9da1a6", bikePlane);
  const g3 = grey("#7f8389", bikePlane);
  const e1 = grey("#b9bcc0", castPlane);
  const e2 = grey("#9da1a6", castPlane);
  const e3 = grey("#7f8389", castPlane);
  const d3 = grey("#7f8389", drivePlane);
  const d2 = grey("#9da1a6", drivePlane);
  const moving = grey("#7f8389");
  const box = (w, h, d, m, p, r = [0, 0, 0], parent = scene) => {
    const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
    o.position.set(...p);
    o.rotation.set(...r);
    o.castShadow = o.receiveShadow = true;
    parent.add(o);
    return o;
  };
  const cyl = (r, h, m, p, r3 = [0, 0, 0], parent = scene, seg = 32) => {
    const o = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, seg), m);
    o.position.set(...p);
    o.rotation.set(...r3);
    o.castShadow = o.receiveShadow = true;
    parent.add(o);
    return o;
  };
  const floor = new THREE.Mesh(new THREE.CircleGeometry(14, 64), grey("#8d9096"));
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  scene.add(floor);

  // engine: block, head, cover, crankcase, gearbox as boxes in the engine frame
  const engine = new THREE.Group();
  engine.position.set(...CRANK);
  engine.rotation.z = TILT;
  scene.add(engine);
  const zc = (BLOCK.z0 + BLOCK.z1) / 2;
  const zl = BLOCK.z1 - BLOCK.z0;
  box(0.124, DECK - BLOCK.bottom, zl, e1, [0, (DECK + BLOCK.bottom) / 2, zc], [0, 0, 0], engine);
  box(0.18, HEAD_TOP - DECK, zl, e1, [0, (HEAD_TOP + DECK) / 2, zc], [0, 0, 0], engine);
  box(0.18, COVER_TOP - HEAD_TOP, zl, e3, [0, (COVER_TOP + HEAD_TOP) / 2, zc], [0, 0, 0], engine);
  box(0.16, 0.2, zl, e2, [0.01, -0.035, zc], [0, 0, 0], engine);
  const inL = toLocal(INPUT);
  const outL = toLocal(OUTPUT);
  box(0.12, 0.13, 0.35, e2, [(inL[0] + outL[0]) / 2, (inL[1] + outL[1]) / 2, 0.04], [0, 0, 0], engine);
  // pistons as discs that move with the crank
  const pistons = CYL_Z.map((z) => cyl(BORE / 2, 0.04, moving, [0, 0.12, z], [0, 0, 0], engine));
  pistons.forEach((p) => (p.visible = true));

  // bike: wheels, fork, frame, tank, seat, tail, swingarm
  for (const [a, R] of [[FRONT_AXLE, WHEEL.front], [REAR_AXLE, WHEEL.rear]]) cyl(R, R === WHEEL.front ? 0.12 : 0.19, R === WHEEL.front ? g3 : d3, [a[0], a[1], 0], [Math.PI / 2, 0, 0], scene, 48);
  for (const z of [-0.105, 0.105]) {
    const len = 0.66;
    const dx = -Math.sin(RAKE) * len;
    const dy = Math.cos(RAKE) * len;
    cyl(0.025, len, g2, [FRONT_AXLE[0] + dx / 2, FRONT_AXLE[1] + dy / 2, z], [0, 0, RAKE]);
  }
  for (const z of [-0.24, 0.24]) {
    const a = [STEER_HEAD[0], STEER_HEAD[1] - 0.05];
    const b = [PIVOT[0], PIVOT[1] + 0.1];
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    box(len, 0.09, 0.034, g2, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, z], [0, 0, Math.atan2(b[1] - a[1], b[0] - a[0])]);
  }
  box(0.45, 0.22, 0.34, g1, [0.17, 0.88, 0]);
  box(0.36, 0.06, 0.24, g2, [-0.23, 0.84, 0]);
  box(0.42, 0.1, 0.14, g1, [-0.5, 0.86, 0], [0, 0, 0.15]);
  for (const z of [-0.125, 0.125]) {
    const len = Math.hypot(REAR_AXLE[0] - PIVOT[0], REAR_AXLE[1] - PIVOT[1]);
    box(len, 0.07, 0.03, d2, [(PIVOT[0] + REAR_AXLE[0]) / 2, (PIVOT[1] + REAR_AXLE[1]) / 2, z], [0, 0, Math.atan2(REAR_AXLE[1] - PIVOT[1], REAR_AXLE[0] - PIVOT[0])]);
  }
  box(0.6, 0.012, 0.012, d3, [(OUTPUT[0] + REAR_AXLE[0]) / 2, (OUTPUT[1] + REAR_AXLE[1]) / 2 + 0.07, SPROCKET.z]);
  box(0.04, 0.34, 0.42, g3, [0.39, 0.58, 0], [0, 0, 0.2]);

  return {
    update(theta) {
      CYL_Z.forEach((z, i) => {
        const s = slider(((theta - PHASE[i]) * Math.PI) / 180);
        pistons[i].position.y = s.pinY + PIN_TO_CROWN - 0.02;
      });
    },
  };
}
