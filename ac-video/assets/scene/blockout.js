// Pass 1, blockout: plain grey primitives standing in for each part, placed
// from layout.js, so proportions, camera framing and the cut planes can be
// checked before any real modelling.
import * as THREE from "three";
import { addSection } from "./mats.js";
import { WALL, BASE, IDU, XFAN, ODU, PROP, COMP, ACC, EEV, PATHS, iduX, iduY } from "./layout.js";

export function buildBlockout(scene, planes) {
  const grey = (c, plane) => {
    const m = new THREE.MeshStandardMaterial({ color: c, roughness: 0.9, metalness: 0 });
    if (plane) {
      m.clippingPlanes = [plane];
      addSection(m, "#8d9095");
    }
    return m;
  };
  const box = (x0, x1, y0, y1, z0, z1, m) => {
    const o = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0), m);
    o.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
    o.castShadow = o.receiveShadow = true;
    scene.add(o);
    return o;
  };
  const cylY = (r, y0, y1, x, z, m) => {
    const o = new THREE.Mesh(new THREE.CylinderGeometry(r, r, y1 - y0, 32), m);
    o.position.set(x, (y0 + y1) / 2, z);
    o.castShadow = o.receiveShadow = true;
    scene.add(o);
    return o;
  };
  const w = grey("#b9bcc0", planes.wall);
  const i1 = grey("#d0d2d4", planes.idu);
  const i2 = grey("#9da1a6", planes.idu);
  const o1 = grey("#c4c6c8", planes.odu);
  const o2 = grey("#8c9096", planes.odu);
  const c1 = grey("#6f747a", planes.comp);
  const p1 = grey("#a0a4a8");

  box(WALL.xIn, WALL.xOut, BASE.bottom, WALL.top, -WALL.zHalf, WALL.zHalf, w);
  box(-BASE.half, WALL.xIn, BASE.bottom, BASE.top, -BASE.half, BASE.half, w);
  box(WALL.xOut, BASE.half, BASE.bottom, BASE.top, -BASE.half, BASE.half, w);

  // indoor unit: casing as a hollow box, the fan drum and the coil as a block
  const shell = [
    [iduX(IDU.depth), iduX(IDU.depth - 0.006), iduY(0.04), iduY(0.3)],
    [iduX(IDU.depth), iduX(0), iduY(0.294), iduY(0.3)],
    [iduX(0.006), iduX(0), iduY(0), iduY(0.3)],
  ];
  for (const [x0, x1, y0, y1] of shell) box(x0, x1, y0, y1, -IDU.zHalf, IDU.zHalf, i1);
  const drum = new THREE.Mesh(new THREE.CylinderGeometry(XFAN.r, XFAN.r, XFAN.z1 - XFAN.z0, 24), i2);
  drum.rotation.x = Math.PI / 2;
  drum.position.set(iduX(XFAN.u), iduY(XFAN.v), (XFAN.z0 + XFAN.z1) / 2);
  scene.add(drum);
  box(iduX(0.215), iduX(0.04), iduY(0.19), iduY(0.27), -0.4, 0.4, i2);
  box(iduX(0.222), iduX(0.195), iduY(0.09), iduY(0.19), -0.4, 0.4, i2);

  // outdoor unit: casing walls, coil block, fan disc, compressor and accumulator
  box(ODU.x0, ODU.x1, ODU.y0, ODU.y0 + 0.012, ODU.z0, ODU.z1, o1);
  box(ODU.x0, ODU.x1, ODU.y1 - 0.015, ODU.y1, ODU.z0, ODU.z1, o1);
  box(ODU.x1 - 0.012, ODU.x1, ODU.y0, ODU.y1, ODU.z0, ODU.z1, o1);
  box(ODU.x0, ODU.x1, ODU.y0, ODU.y1, ODU.z1 - 0.012, ODU.z1, o1);
  box(ODU.x0, ODU.x1, ODU.y0, ODU.y1, ODU.part - 0.004, ODU.part + 0.004, o1);
  box(ODU.x0 + 0.015, ODU.x0 + 0.045, 0.11, 0.59, -0.38, 0.13, o2);
  box(ODU.x0 + 0.045, 0.57, 0.11, 0.59, -0.39, -0.36, o2);
  const disc = new THREE.Mesh(new THREE.CylinderGeometry(PROP.r, PROP.r, 0.04, 32), o2);
  disc.rotation.z = Math.PI / 2;
  disc.position.set(PROP.x, PROP.y, PROP.z);
  scene.add(disc);
  cylY(COMP.r, COMP.y0, COMP.y1, COMP.x, COMP.z, c1);
  cylY(ACC.r, ACC.y0, ACC.y1, ACC.x, ACC.z, o2);
  cylY(EEV.r, EEV.y0, EEV.y1 + 0.03, EEV.x, EEV.z, o2);

  for (const pts of Object.values(PATHS)) {
    const curve = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)));
    const o = new THREE.Mesh(new THREE.TubeGeometry(curve, 80, 0.006, 6, false), p1);
    scene.add(o);
  }
  return { update() {} };
}
