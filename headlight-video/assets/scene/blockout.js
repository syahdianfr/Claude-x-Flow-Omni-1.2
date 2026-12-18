// Pass 1: blockout. Plain grey primitives at real scale so the layout, the
// wire routes and every camera can be judged before any modelling.
import * as THREE from "three";
import { CAR, PARTS, WIRES } from "./blockout-layout.js";

const grey = (c = "#b9bbbe") => new THREE.MeshStandardMaterial({ color: c, roughness: 0.85, metalness: 0 });

export function buildBlockout(scene) {
  const M = {
    body: grey("#c4c6c9"),
    part: grey("#9ea2a8"),
    dark: grey("#6d7178"),
    ghost: new THREE.MeshStandardMaterial({ color: "#c4c6c9", roughness: 0.85, transparent: true, opacity: 0.18, depthWrite: false }),
    power: new THREE.MeshStandardMaterial({ color: "#d84a3a", roughness: 0.6 }),
    control: new THREE.MeshStandardMaterial({ color: "#e2b93b", roughness: 0.6 }),
    ground: new THREE.MeshStandardMaterial({ color: "#2b2d31", roughness: 0.6 }),
  };

  const box = (p, s, m, name) => {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(...s), m);
    mesh.position.set(...p);
    mesh.name = name ?? "";
    mesh.castShadow = mesh.receiveShadow = true;
    scene.add(mesh);
    return mesh;
  };

  // floor
  const floor = new THREE.Mesh(new THREE.CircleGeometry(12, 64), grey("#8d9096"));
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  scene.add(floor);

  // body: fenders, bumper, grille panel, cowl; the hood is a ghost (cut away)
  const W = CAR.halfWidth;
  // cutaway: the left (passenger) side panels are sliced off and shown as a ghost
  for (const sx of [-1, 1]) {
    const m = sx < 0 ? M.ghost : M.body;
    box([sx * (W - 0.02), 0.66, 0.3], [0.04, 0.42, 1.25], m, "fender");
    box([sx * (W - 0.02), 0.6, -0.75], [0.04, 0.55, 0.9], m, "door");
  }
  box([0, 0.45, CAR.bumperZ - 0.06], [2 * W, 0.3, 0.12], M.body, "bumper");
  box([0, 0.66, 0.9], [0.72, 0.16, 0.04], M.dark, "grille");
  box([0, CAR.hoodY, 0.3], [2 * W - 0.06, 0.02, 1.25], M.ghost, "hood");
  box([0, 0.3, 0.2], [2 * W, 0.04, 1.6], M.dark, "subframe");

  // wheels
  for (const sx of [-1, 1]) {
    const wheel = new THREE.Mesh(new THREE.CylinderGeometry(CAR.wheelR, CAR.wheelR, CAR.wheelW, 40), M.dark);
    wheel.rotation.z = Math.PI / 2;
    wheel.position.set(sx * CAR.wheelX, CAR.wheelR, 0);
    wheel.castShadow = true;
    scene.add(wheel);
  }

  // engine bay and cabin
  box(PARTS.engine.p, PARTS.engine.s, M.part, "engine");
  box(PARTS.radiator.p, PARTS.radiator.s, M.part, "radiator");
  box(PARTS.firewall.p, PARTS.firewall.s, M.body, "firewall");
  box(PARTS.dash.p, PARTS.dash.s, M.part, "dash");
  const wheelRim = new THREE.Mesh(new THREE.TorusGeometry(PARTS.steering.r, 0.018, 12, 48), M.dark);
  wheelRim.position.set(...PARTS.steering.p);
  wheelRim.rotation.x = -0.35;
  scene.add(wheelRim);
  const column = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.04, 0.24, 16), M.dark);
  column.position.set(0.37, 0.93, -0.66);
  column.rotation.x = Math.PI / 2 - 0.35;
  scene.add(column);
  const stalk = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.01, 0.16, 12), M.control);
  stalk.position.set(...PARTS.stalk.p);
  stalk.rotation.z = Math.PI / 2;
  stalk.name = "stalk";
  scene.add(stalk);

  // the circuit's parts
  box(PARTS.battery.p, PARTS.battery.s, M.part, "battery");
  for (const [t, m] of [[PARTS.batteryPlus, M.power], [PARTS.batteryMinus, M.ground]]) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.014, 0.03, 16), m);
    post.position.set(...t);
    scene.add(post);
  }
  box(PARTS.fuseBox.p, PARTS.fuseBox.s, M.dark, "fuseBox");
  box(PARTS.fuse.p, PARTS.fuse.s, M.power, "fuse");
  box(PARTS.relay.p, PARTS.relay.s, M.control, "relay");
  // left lamp is cut open: ghost housing, a reflector bowl and the bulb inside
  box(PARTS.headlampL.p, PARTS.headlampL.s, M.ghost, "headlampL");
  box(PARTS.headlampR.p, PARTS.headlampR.s, M.part, "headlampR");
  const bowl = new THREE.Mesh(new THREE.SphereGeometry(0.085, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), M.part);
  bowl.material = M.part.clone();
  bowl.material.side = THREE.DoubleSide;
  bowl.rotation.x = -Math.PI / 2;
  bowl.position.set(PARTS.bulbL[0], PARTS.bulbL[1], PARTS.bulbL[2] + 0.09);
  scene.add(bowl);
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.018, 16, 12), M.control);
  bulb.position.set(...PARTS.bulbL);
  scene.add(bulb);

  // wires
  const tube = (pts, r, m) => {
    const curve = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)));
    const mesh = new THREE.Mesh(new THREE.TubeGeometry(curve, 80, r, 10, false), m);
    mesh.castShadow = true;
    scene.add(mesh);
    return curve;
  };
  const curves = {
    battToFuse: tube(WIRES.battToFuse, 0.007, M.power),
    fuseToRelay: tube(WIRES.fuseToRelay, 0.004, M.power),
    relayToLampL: tube(WIRES.relayToLampL, 0.004, M.power),
    relayToLampR: tube(WIRES.relayToLampR, 0.004, M.power),
    control: tube(WIRES.control, 0.0025, M.control),
    groundLamp: tube(WIRES.groundLamp, 0.004, M.ground),
    groundBatt: tube(WIRES.groundBatt, 0.007, M.ground),
  };
  return { curves };
}
