// Effects: dust in the light, sparks, pulses of light that run through the
// linkage, motion arrows, the scan line, and the lines a single cam draws.
import * as THREE from "three";
import { Dots, hash } from "./dots.js";
import { CASE, PAPER } from "./layout.js";

const V3 = THREE.Vector3;
const add = (mat) => Object.assign(mat, { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false });

export function buildFx(scene) {
  const group = new THREE.Group();
  scene.add(group);
  const dots = new Dots(2600);
  dots.points.renderOrder = 8;
  group.add(dots.points);

  // ---------- scan line: runs across the front of the case ----------
  const H = 0.29;
  const W = 0.16;
  const scan = new THREE.Mesh(
    new THREE.PlaneGeometry(W, H),
    add(new THREE.ShaderMaterial({
      uniforms: { uLevel: { value: 0 }, uTime: { value: 0 } },
      vertexShader: "varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
      fragmentShader: /* glsl */ `
        uniform float uLevel, uTime;
        varying vec2 vUv;
        void main() {
          float back = 1.0 - vUv.x;
          float edge = exp(-back * ${W.toFixed(2)} / 0.0022);
          float glow = exp(-back * 5.5);
          vec2 g = abs(fract(vec2(vUv.x * 16.0, vUv.y * 29.0)) - 0.5);
          float grid = smoothstep(0.455, 0.5, max(g.x, g.y));
          float ends = smoothstep(0.0, 0.03, vUv.y) * smoothstep(1.0, 0.97, vUv.y);
          float k = 1.5 * edge + 0.16 * glow + 0.3 * grid * glow;
          gl_FragColor = vec4(vec3(1.0, 0.72, 0.36) * k * uLevel * ends, 1.0);
        }`,
      side: THREE.DoubleSide,
    })),
  );
  scan.renderOrder = 6;
  scan.visible = false;
  group.add(scan);
  function setScan(x, level, t) {
    scan.visible = level > 0.001;
    scan.position.set(x - W / 2, (CASE.floor - 0.014 + 0.004) / 2, CASE.z1 + 0.014);
    scan.material.uniforms.uLevel.value = level;
    scan.material.uniforms.uTime.value = t;
  }

  // ---------- motion arrows: flat, double-headed, softly lit ----------
  const arrowShape = (half, w, head) => {
    const s = new THREE.Shape();
    const h = head;
    [[-half, 0], [-half + h, h * 0.8], [-half + h, w], [half - h, w], [half - h, h * 0.8], [half, 0], [half - h, -h * 0.8], [half - h, -w], [-half + h, -w], [-half + h, -h * 0.8]].forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y)));
    return new THREE.ShapeGeometry(s);
  };
  const arrows = {};
  for (const [k, color] of [["side", "#ff9a3d"], ["page", "#4fc3ff"], ["lift", "#b6ff6a"]]) {
    const o = new THREE.Mesh(arrowShape(...(k === "lift" ? [0.013, 0.0011, 0.0055] : k === "side" ? [0.052, 0.0034, 0.018] : [0.046, 0.0034, 0.017])), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide, toneMapped: false }));
    o.renderOrder = 7;
    o.visible = false;
    group.add(o);
    arrows[k] = o;
  }
  arrows.side.rotation.x = -Math.PI / 2;
  arrows.page.rotation.set(-Math.PI / 2, 0, Math.PI / 2);
  arrows.lift.rotation.z = Math.PI / 2;

  // ---------- the line one cam draws on its own ----------
  const TN = 420;
  const traceGeo = new THREE.BufferGeometry();
  const tp = new Float32Array(TN * 6);
  traceGeo.setAttribute("position", new THREE.BufferAttribute(tp, 3).setUsage(THREE.DynamicDrawUsage));
  const ti = [];
  for (let i = 0; i < TN - 1; i++) ti.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
  traceGeo.setIndex(ti);
  const trace = new THREE.Mesh(traceGeo, new THREE.MeshBasicMaterial({ color: "#141b38", side: THREE.DoubleSide }));
  trace.frustumCulled = false;
  trace.visible = false;
  group.add(trace);
  function setTrace(points) {
    trace.visible = points.length > 1;
    if (!trace.visible) return;
    const n = Math.min(TN, points.length);
    for (let i = 0; i < n; i++) {
      const a = points[Math.max(0, i - 1)];
      const b = points[Math.min(n - 1, i + 1)];
      const dx = b[0] - a[0];
      const dz = b[1] - a[1];
      const l = Math.hypot(dx, dz) || 1;
      const w = 0.0008;
      const y = PAPER.y + 0.00016;
      tp.set([points[i][0] - (dz / l) * w, y, points[i][1] + (dx / l) * w, points[i][0] + (dz / l) * w, y, points[i][1] - (dx / l) * w], i * 6);
    }
    traceGeo.setDrawRange(0, (n - 1) * 6);
    traceGeo.attributes.position.needsUpdate = true;
  }

  // ---------- light running along a chain of points ----------
  const p = new V3();
  function pulse(chain, color, t, { speed = 0.35, gap = 0.12, size = 0.006, level = 1, tail = 9 } = {}) {
    const lens = [0];
    for (let i = 1; i < chain.length; i++) lens.push(lens[i - 1] + chain[i].distanceTo(chain[i - 1]));
    const total = lens[lens.length - 1];
    const n = Math.ceil(total / gap);
    for (let k = 0; k < n; k++) {
      const head = ((k * gap + t * speed) % (n * gap));
      for (let j = 0; j < tail; j++) {
        const s = head - j * 0.0035;
        if (s < 0 || s > total) continue;
        let i = 1;
        while (i < lens.length - 1 && lens[i] < s) i++;
        p.lerpVectors(chain[i - 1], chain[i], (s - lens[i - 1]) / (lens[i] - lens[i - 1] || 1));
        const f = 1 - j / tail;
        dots.push(p, color, size * (0.45 + 0.55 * f), level * f * f * Math.min(1, (total - s) / 0.02 + 0.3));
      }
    }
  }
  // dust drifting in the window light: a box of specks round `c`
  const MOTE = new THREE.Color("#ffe2b0");
  function motes(camera, c, size, t, count, level, scale = 1) {
    for (let i = 0; i < count; i++) {
      const f = (a, v) => (((hash(i * a) + t * v) % 1) + 1) % 1;
      p.set(c.x + size * (f(1.37, 0.006 + 0.008 * hash(i)) - 0.5) + 0.01 * scale * Math.sin(t * 0.5 + i), c.y + size * (f(2.71, 0.004 * (hash(i * 3) - 0.3)) - 0.5), c.z + size * (f(3.93, 0.005) - 0.5));
      const near = Math.min(1, Math.max(0, p.distanceTo(camera.position) / size - 0.25) * 4); // none in the camera's face
      dots.push(p, MOTE, (0.0009 + 0.0016 * hash(i * 5.1)) * scale, near * level * (0.35 + 0.65 * Math.sin(t * (0.5 + hash(i * 7.7)) + i) ** 2));
    }
  }
  // a small burst of sparks
  const HOT = new THREE.Color("#ffd58a");
  function spark(at, age, level, n = 18, reach = 0.018, color = HOT) {
    if (age < 0 || age > 0.7) return;
    dots.push(at, color, 0.01 + 0.014 * Math.exp(-age / 0.05), level * 1.2 * Math.exp(-age / 0.08));
    for (let i = 0; i < n; i++) {
      const a = hash(i * 1.9 + at.x * 50) * 6.283;
      const r = reach * (0.3 + 0.7 * hash(i * 3.3)) * (1 - Math.exp(-age / 0.13));
      p.set(at.x + r * Math.cos(a), at.y + r * Math.sin(a) * 0.9 - 0.04 * age * age, at.z + 0.4 * r * (hash(i * 7.1) - 0.3));
      dots.push(p, color, 0.0022, level * 1.4 * Math.exp(-age / 0.17) * hash(i * 5.7));
    }
  }
  return { group, dots, setScan, arrows, setTrace, pulse, motes, spark, hash };
}
