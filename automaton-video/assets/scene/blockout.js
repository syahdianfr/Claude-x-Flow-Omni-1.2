// Pass 1: grey primitives where each part will stand.
import * as THREE from "three";
import { CASE, SHAFT, PLANE, CAM_T, BARREL, ROCKER, ELBOW_Y, ARM, PAPER, TABLE_Y, TRAIN, LEVER, KEY } from "./layout.js";

export function buildBlockout(scene) {
  const g = new THREE.Group();
  const mat = (color, opacity = 1) => new THREE.MeshStandardMaterial({ color, roughness: 0.9, transparent: opacity < 1, opacity, depthWrite: opacity === 1 });
  const add = (geo, m, x, y, z, r) => {
    const o = new THREE.Mesh(geo, m);
    o.position.set(x, y, z);
    if (r) o.rotation.set(...r);
    o.castShadow = o.receiveShadow = true;
    g.add(o);
  };
  const grey = mat("#b9bcc0");
  const dark = mat("#8b9096");
  const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
  const disc = (r, h) => new THREE.CylinderGeometry(r, r, h, 40);
  const lie = [Math.PI / 2, 0, 0];
  const { x0, x1, z0, z1, floor } = CASE;
  const w = x1 - x0;
  add(box(w, 0.016, z1 - z0), grey, (x0 + x1) / 2, -0.008, (z0 + z1) / 2);
  add(box(w, -floor, 0.012), grey, (x0 + x1) / 2, floor / 2, z0);
  add(box(w, 0.012, z1 - z0), grey, (x0 + x1) / 2, floor, (z0 + z1) / 2);
  for (const x of [x0, x1]) add(box(0.012, -floor, z1 - z0), grey, x, floor / 2, (z0 + z1) / 2);
  add(box(w, -floor, 0.004), mat("#c9ccd0", 0.16), (x0 + x1) / 2, floor / 2, z1);
  for (const k of ["side", "page", "lift"]) add(disc(0.055, CAM_T), dark, SHAFT.x, SHAFT.y, PLANE[k], lie);
  add(disc(0.005, 0.14), grey, SHAFT.x, SHAFT.y, 0.03, lie);
  add(disc(BARREL.r, 0.045), dark, BARREL.x, BARREL.y, 0.034, lie);
  add(box(0.055, 0.02, 0.006), grey, KEY.x, KEY.y, KEY.z + 0.016);
  add(disc(TRAIN.fly.r, 0.03), dark, TRAIN.fly.x, TRAIN.fly.y, 0.06, lie);
  for (const k of [0, 1]) add(box(0.01, ROCKER.len, 0.005), grey, ROCKER.x + k * ROCKER.gap, ROCKER.y + ROCKER.len / 2, 0.022);
  add(box(0.21, 0.008, 0.02), dark, LEVER.x + 0.1, LEVER.y, 0.068);
  const reach = ARM.fore + ARM.hx;
  const a = -0.38;
  add(new THREE.CylinderGeometry(0.01, 0.01, ARM.fore, 24), grey, ROCKER.x - (ARM.fore / 2) * Math.cos(a), ELBOW_Y, PLANE.lift + (ARM.fore / 2) * Math.sin(a), [0, a, Math.PI / 2]);
  add(box(0.075, 0.03, 0.05), dark, ROCKER.x - (reach - 0.04) * Math.cos(a), ELBOW_Y - 0.02, PLANE.lift + (reach - 0.04) * Math.sin(a), [0, a, 0.4]);
  add(new THREE.ConeGeometry(0.006, 0.2, 12), grey, PAPER.x + 0.04, 0.09, PAPER.z - 0.03, [0.2, 0, 2.6]);
  add(box(PAPER.w, 0.001, PAPER.h), mat("#e6e7e9"), PAPER.x, PAPER.y, PAPER.z);
  add(new THREE.CylinderGeometry(0.7, 0.7, 0.04, 64), mat("#a4a7ab"), 0.02, TABLE_Y - 0.02, -0.06);
  scene.add(g);
  return g;
}
