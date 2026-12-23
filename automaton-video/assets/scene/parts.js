// Materials and small parts shared by the machine's modules.
import * as THREE from "three";
import { mesh, V } from "./geo.js";
import { extrudeXY, circlePts, gearPts } from "./shapes.js";

export function materials(lib, planes) {
  const m = {};
  // fine turning marks: concentric rings for lathe-turned faces
  const rings = lib.canvas(512, 512, (g) => {
    g.fillStyle = "#808080";
    g.fillRect(0, 0, 512, 512);
    for (let r = 2; r < 360; r += 1.5) {
      const v = 118 + 30 * Math.sin(r * 12.9898) * Math.sin(r * 4.1);
      g.strokeStyle = `rgb(${v},${v},${v})`;
      g.lineWidth = 1.2;
      g.beginPath();
      g.arc(256, 256, r, 0, 7);
      g.stroke();
    }
  }, { srgb: false });
  const smudge = lib.canvas(512, 512, (g) => {
    g.fillStyle = "#9a9a9a";
    g.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 900; i++) {
      const a = Math.abs(Math.sin(i * 12.9898) * 43758.5453) % 1;
      const b = Math.abs(Math.sin(i * 78.233) * 43758.5453) % 1;
      const c = Math.abs(Math.sin(i * 39.425) * 43758.5453) % 1;
      const v = 110 + 90 * c;
      g.fillStyle = `rgba(${v},${v},${v},0.13)`;
      g.beginPath();
      g.ellipse(a * 512, b * 512, 6 + 40 * c, 3 + 14 * a, b * 3.1, 0, 7);
      g.fill();
    }
  }, { srgb: false, repeat: [6, 6] });
  const metal = (name, color, rough, opts = {}) => (m[name] = lib.make(name, { flat: color, color, metal: 1, rough, env: 1.15, roughnessMap: smudge, ...opts }));
  metal("brass", "#bf9657", 0.4);
  metal("plate", "#474c55", 0.5, { env: 0.8 }); // the back plate: dark, so the brass stands out
  metal("brassDark", "#94703a", 0.48);
  metal("brassBright", "#d8b274", 0.28);
  metal("steel", "#c3c8ce", 0.36);
  metal("steelDark", "#7c828a", 0.42);
  metal("spring", "#8fa6c8", 0.34, { side: THREE.DoubleSide });
  metal("blued", "#31508f", 0.34, { env: 1.5 });
  // each cam, lever and rod has its own copy, so one set can fade while another works
  metal("camSide", "#d4793c", 0.4, { env: 1.25 });
  metal("camPage", "#4377bd", 0.36, { env: 1.3 });
  metal("camLift", "#dcab45", 0.4, { env: 1.2 });
  for (const k of ["Side", "Page", "Lift"]) {
    metal(`arm${k}`, "#cbd0d6", 0.34);
    metal(`wheel${k}`, "#e9edf2", 0.22);
  }
  m.ruby = lib.make("ruby", { flat: "#b3123a", color: "#c2143f", rough: 0.12, metal: 0, physical: true, clearcoat: 1, env: 1.6 });
  m.rings = rings;
  return m;
}

// a pin or arbor along Z
export const rodZ = (r, z0, z1, mat, x = 0, y = 0, seg = 24) => mesh(new THREE.CylinderGeometry(r, r, z1 - z0, seg), mat, { p: [x, y, (z0 + z1) / 2], r: [Math.PI / 2, 0, 0] });

// a wheel with teeth, a rim, spokes and a hub; faces +Z, centred on z = 0
export function wheel(r, teeth, thick, mat, { spokes = 5, hub = 0.22, rim = 0.8, depth = null } = {}) {
  const d = depth ?? (2 * r * Math.PI) / teeth * 0.72;
  const holes = [];
  const ri = r * hub;
  const ro = r * rim;
  const w = 0.055 * r + 0.0012; // half a spoke's width
  for (let k = 0; k < spokes; k++) {
    const a0 = (k / spokes) * Math.PI * 2;
    const a1 = ((k + 1) / spokes) * Math.PI * 2;
    const pts = [];
    const oi = Math.asin(w / ro);
    const ii = Math.asin(Math.min(0.9, w / ri));
    for (let i = 0; i <= 14; i++) pts.push([ro * Math.cos(a0 + oi + ((a1 - a0 - 2 * oi) * i) / 14), ro * Math.sin(a0 + oi + ((a1 - a0 - 2 * oi) * i) / 14)]);
    for (let i = 6; i >= 0; i--) pts.push([ri * Math.cos(a0 + ii + ((a1 - a0 - 2 * ii) * i) / 6), ri * Math.sin(a0 + ii + ((a1 - a0 - 2 * ii) * i) / 6)]);
    holes.push(pts);
  }
  const g = new THREE.Group();
  g.add(mesh(extrudeXY(gearPts(r, teeth, d), spokes ? holes : [], -thick / 2, thick / 2, { bevel: Math.min(0.0003, thick * 0.12) }), mat));
  return g;
}

// a flat bar between two points in the XY plane, rounded ends, centred on z
export function bar(p, q, w, thick, z, mat, eye = 0) {
  const a = Math.atan2(q[1] - p[1], q[0] - p[0]);
  const pts = [...circlePts(p[0], p[1], w / 2, 12, a + Math.PI / 2, a + (3 * Math.PI) / 2), ...circlePts(q[0], q[1], w / 2, 12, a - Math.PI / 2, a + Math.PI / 2)];
  void eye;
  return mesh(extrudeXY(pts, [], z - thick / 2, z + thick / 2, { bevel: 0.0005 }), mat);
}

// a thin round rod whose ends are set every frame
export class Rod {
  constructor(r, mat, ball = 0) {
    this.group = new THREE.Group();
    this.body = mesh(new THREE.CylinderGeometry(r, r, 1, 14), mat);
    this.group.add(this.body);
    this.balls = ball ? [0, 1].map(() => mesh(new THREE.SphereGeometry(ball, 20, 14), mat)) : [];
    for (const b of this.balls) this.group.add(b);
    this.a = V(0, 0, 0);
    this.b = V(0, 1, 0);
  }
  set(p, q) {
    this.a.set(...p);
    this.b.set(...q);
    const d = this.b.clone().sub(this.a);
    this.body.position.copy(this.a).addScaledVector(d, 0.5);
    this.body.scale.y = d.length();
    this.body.quaternion.setFromUnitVectors(UP, d.normalize());
    this.balls[0]?.position.copy(this.a);
    this.balls[1]?.position.copy(this.b);
  }
}
const UP = V(0, 1, 0);
