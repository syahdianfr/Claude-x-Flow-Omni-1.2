// Pass 1: grey boxes and cylinders standing in for every part, to settle the
// layout, scale and camera before anything is modelled.
import * as THREE from "three";
import { mesh } from "./geo.js";
import { RECEIVER, PISTON, MAG, magPoint, CRATE } from "./layout.js";

export function buildBlockout(scene) {
  const tone = (c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.9 });
  const [a, b, c, d] = ["#9aa0a8", "#b9bdc3", "#c9b79c", "#7f858d"].map(tone);
  const box = (x0, x1, y0, y1, w, m, r = 0) => scene.add(mesh(new THREE.BoxGeometry(x1 - x0, y1 - y0, w), m, { p: [(x0 + x1) / 2, (y0 + y1) / 2, 0], r: [0, 0, r] }));
  const rod = (x0, x1, y, r, m) => scene.add(mesh(new THREE.CylinderGeometry(r, r, x1 - x0, 24), m, { p: [(x0 + x1) / 2, y, 0], r: [0, 0, Math.PI / 2] }));
  rod(0, 0.425, 0, 0.009, a);
  rod(0.08, 0.25, PISTON.y, 0.0105, b);
  box(0.208, 0.252, -0.012, 0.036, 0.022, d);
  box(0.345, 0.38, 0, 0.052, 0.014, d);
  box(RECEIVER.x0, RECEIVER.x1, RECEIVER.bottom, 0.036, 0.033, b);
  box(0.09, 0.205, -0.026, 0.044, 0.04, c);
  box(-0.17, -0.137, -0.135, -0.043, 0.028, c, -0.35);
  box(-0.434, -0.205, -0.075, 0.0, 0.036, c, 0.18);
  for (let k = 0; k < 6; k++) {
    const p = magPoint(0.02 + k * 0.031);
    scene.add(mesh(new THREE.BoxGeometry(MAG.wOut, 0.033, MAG.tOut), a, { p: [p.x, p.y, 0], r: [0, 0, p.a] }));
  }
  box(0.156, 0.174, CRATE.top, -0.026, 0.1, c);
  box(-0.339, -0.321, CRATE.top, -0.07, 0.1, c);
  box(-0.4, 0.4, CRATE.top - 0.6, CRATE.top, 0.45, d);
  return true;
}
