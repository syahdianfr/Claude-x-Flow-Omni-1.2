// What moves through the system, drawn as light on top of the model:
//   flow lines  - glowing tubes with dashes drifting along them, for air
//                 streams and for the refrigerant in the pipes; a line can
//                 change colour part way (warm air -> cool air at the coil)
//   dots        - camera-facing glows placed in code each frame: heat riding
//                 the refrigerant, bubbles in the boiling tubes, water drops,
//                 the spray out of the expansion valve
// Everything is set from plain numbers given by the timeline (no clock).
import * as THREE from "three";
import { V } from "./geo.js";
import { iduP, ZC, ZF, PROP, ODU, EEV, SLABS, SLAB_DEPTH } from "./layout.js";

export const COLORS = {
  warmAir: "#ffa64d",
  coolAir: "#5cc8ff",
  outsideAir: "#ffe2a6",
  hotAir: "#ff4b26",
  cold: "#2f7dff", // boiling, low pressure: just above freezing
  gas: "#3fe0ff", // cool gas on its way out
  hot: "#ff3a1c", // hot gas from the compressor
  warmLiquid: "#ffb02e", // condensed, still warm
  heat: "#ff5a1f",
  water: "#9fdcff",
};

// ---------- flow lines ----------
export function flowLine(curve, radius, color, { color2 = null, split = 2, segments = 160, radial = 8, spacing = 0.035, speed = 0.12, planes = null, dash = 1 } = {}) {
  const geometry = new THREE.TubeGeometry(curve, segments, radius, radial, false);
  const length = curve.getLength();
  const material = new THREE.ShaderMaterial({
    uniforms: {
      uColor: { value: new THREE.Color(color) },
      uColor2: { value: new THREE.Color(color2 ?? color) },
      uSplit: { value: split },
      uFront: { value: 0 },
      uTail: { value: 0 },
      uLevel: { value: 0 },
      uTime: { value: 0 },
      uLen: { value: length },
      uSpacing: { value: spacing },
      uSpeed: { value: speed },
      uDash: { value: dash },
    },
    vertexShader: /* glsl */ `
      #include <clipping_planes_pars_vertex>
      varying vec2 vUv;
      varying vec3 vN;
      varying vec3 vV;
      void main() {
        vUv = uv;
        vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
        vN = normalize(normalMatrix * normal);
        vV = normalize(-mvPosition.xyz);
        gl_Position = projectionMatrix * mvPosition;
        #include <clipping_planes_vertex>
      }`,
    fragmentShader: /* glsl */ `
      #include <clipping_planes_pars_fragment>
      uniform vec3 uColor, uColor2;
      uniform float uSplit, uFront, uTail, uLevel, uTime, uLen, uSpacing, uSpeed, uDash;
      varying vec2 vUv;
      varying vec3 vN;
      varying vec3 vV;
      void main() {
        #include <clipping_planes_fragment>
        float u = vUv.x;
        float inside = smoothstep(uTail - 0.01, uTail + 0.01, u) * (1.0 - smoothstep(uFront - 0.01, uFront + 0.01, u));
        if (inside <= 0.001 || uLevel <= 0.001) discard;
        float metres = u * uLen;
        float d = fract(metres / uSpacing - uTime * uSpeed / uSpacing);
        float dash = smoothstep(0.0, 0.25, d) * (1.0 - smoothstep(0.45, 0.8, d));
        float facing = abs(dot(normalize(vN), normalize(vV)));
        float core = 0.3 + 0.7 * facing * facing;
        // fade in at the start and out at the end of the line
        float ends = smoothstep(0.0, 0.06, u) * (1.0 - smoothstep(0.9, 1.0, u));
        vec3 c = mix(uColor, uColor2, smoothstep(uSplit - 0.03, uSplit + 0.03, u));
        float k = inside * uLevel * core * ends * (0.35 + uDash * 0.95 * dash + (1.0 - uDash) * 0.6);
        gl_FragColor = vec4(c * k, 1.0);
      }`,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    clipping: true,
    clippingPlanes: planes ?? [],
    side: THREE.DoubleSide,
    fog: false,
    toneMapped: false,
  });
  const mesh = new THREE.Mesh(geometry, material);
  mesh.renderOrder = 10;
  mesh.frustumCulled = false;
  mesh.visible = false;
  return {
    mesh,
    length,
    curve,
    material,
    set(front, level, time, tail = 0) {
      material.uniforms.uFront.value = front;
      material.uniforms.uTail.value = tail;
      material.uniforms.uLevel.value = level;
      material.uniforms.uTime.value = time;
      mesh.visible = level > 0.001 && front > tail;
    },
  };
}

// the fraction of a curve's length at the sample nearest a point
function fractionAt(curve, p) {
  const n = 300;
  let best = 0;
  let dist = Infinity;
  for (let k = 0; k <= n; k++) {
    const d = curve.getPointAt(k / n).distanceTo(p);
    if (d < dist) {
      dist = d;
      best = k / n;
    }
  }
  return best;
}

// ---------- dots ----------
function dotTexture(kind) {
  const c = document.createElement("canvas");
  c.width = c.height = 64;
  const g = c.getContext("2d");
  if (kind === "ring") {
    const grad = g.createRadialGradient(32, 32, 14, 32, 32, 31);
    grad.addColorStop(0, "rgba(255,255,255,0.15)");
    grad.addColorStop(0.55, "rgba(255,255,255,0.95)");
    grad.addColorStop(0.8, "rgba(255,255,255,0.4)");
    grad.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = grad;
  } else {
    const grad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    grad.addColorStop(0, "rgba(255,255,255,1)");
    grad.addColorStop(0.3, "rgba(255,255,255,0.7)");
    grad.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = grad;
  }
  g.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(c);
}

export class Dots {
  constructor(capacity, { kind = "glow", depthTest = true } = {}) {
    this.capacity = capacity;
    this.pos = new Float32Array(capacity * 3);
    this.col = new Float32Array(capacity * 3);
    this.size = new Float32Array(capacity);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(this.pos, 3).setUsage(THREE.DynamicDrawUsage));
    geo.setAttribute("aColor", new THREE.BufferAttribute(this.col, 3).setUsage(THREE.DynamicDrawUsage));
    geo.setAttribute("aSize", new THREE.BufferAttribute(this.size, 1).setUsage(THREE.DynamicDrawUsage));
    this.material = new THREE.ShaderMaterial({
      uniforms: { uMap: { value: dotTexture(kind) }, uScale: { value: 1000 } },
      vertexShader: /* glsl */ `
        attribute vec3 aColor;
        attribute float aSize;
        uniform float uScale;
        varying vec3 vColor;
        void main() {
          vColor = aColor;
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          gl_PointSize = aSize * uScale / max(0.001, -mv.z);
          gl_Position = projectionMatrix * mv;
        }`,
      fragmentShader: /* glsl */ `
        uniform sampler2D uMap;
        varying vec3 vColor;
        void main() {
          float a = texture2D(uMap, gl_PointCoord).a;
          if (a < 0.01) discard;
          gl_FragColor = vec4(vColor * a, 1.0);
        }`,
      transparent: true,
      depthWrite: false,
      depthTest,
      blending: THREE.AdditiveBlending,
      toneMapped: false,
    });
    this.points = new THREE.Points(geo, this.material);
    this.points.frustumCulled = false;
    this.points.renderOrder = 12;
    this.n = 0;
  }
  begin() {
    this.n = 0;
  }
  push(p, color, size, level = 1) {
    if (this.n >= this.capacity || level <= 0.002 || size <= 0) return;
    const i = this.n++;
    this.pos.set([p.x, p.y, p.z], i * 3);
    this.col.set([color.r * level, color.g * level, color.b * level], i * 3);
    this.size[i] = size;
  }
  end() {
    const g = this.points.geometry;
    g.setDrawRange(0, this.n);
    g.attributes.position.needsUpdate = true;
    g.attributes.aColor.needsUpdate = true;
    g.attributes.aSize.needsUpdate = true;
    this.points.visible = this.n > 0;
  }
}

// a small repeatable hash in 0..1, for placing dots without randomness
export const hash = (n) => {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
};

// ---------- the scene's flows ----------
const P = (u, v, z) => V(...iduP(u, v, z));

export function buildFlows(scene, { indoor, outdoor, pipes, planes }) {
  const group = new THREE.Group();
  group.name = "flows";
  scene.add(group);
  const add = (line) => {
    group.add(line.mesh);
    return line;
  };

  // air through the indoor unit, drawn on the cut (in front of it)
  const ZS = ZC + 0.006;
  const sectionPaths = [
    { pts: [[0.05, 0.43], [0.062, 0.31], [0.075, 0.262], [0.09, 0.2], [0.1, 0.14], [0.115, 0.075], [0.14, 0.035], [0.175, 0.012], [0.24, -0.03], [0.33, -0.1]], at: [0.083, 0.222] },
    { pts: [[0.11, 0.44], [0.112, 0.31], [0.118, 0.27], [0.122, 0.225], [0.125, 0.16], [0.13, 0.09], [0.15, 0.04], [0.19, 0.012], [0.27, -0.04], [0.37, -0.12]], at: [0.12, 0.245] },
    { pts: [[0.21, 0.43], [0.18, 0.31], [0.172, 0.276], [0.15, 0.235], [0.14, 0.17], [0.145, 0.1], [0.16, 0.05], [0.2, 0.016], [0.29, -0.05], [0.4, -0.15]], at: [0.161, 0.252] },
    { pts: [[0.08, 0.42], [0.088, 0.31], [0.095, 0.27], [0.105, 0.212], [0.112, 0.15], [0.12, 0.085], [0.145, 0.038], [0.182, 0.012], [0.255, -0.035], [0.35, -0.11]], at: [0.1, 0.232] },
    { pts: [[0.16, 0.44], [0.145, 0.31], [0.142, 0.285], [0.135, 0.245], [0.132, 0.17], [0.137, 0.095], [0.155, 0.045], [0.195, 0.014], [0.28, -0.045], [0.38, -0.13]], at: [0.137, 0.255] },
  ];
  const airIn = sectionPaths.map(({ pts, at }, i) => {
    const curve = new THREE.CatmullRomCurve3(pts.map(([u, v]) => P(u, v, ZS + 0.0015 * i)), false, "centripetal");
    const split = fractionAt(curve, P(at[0], at[1], ZS));
    return add(flowLine(curve, 0.0028, COLORS.warmAir, { color2: COLORS.coolAir, split, segments: 200, spacing: 0.03, speed: 0.11 }));
  });

  // air in the room: warm air drawn into the top, cool air spilling from the outlet
  const roomOut = [];
  const roomIn = [];
  [-0.34, -0.22, -0.1, 0.02, 0.14, 0.26, 0.36].forEach((z, i) => {
    const dz = (i - 3) * 0.02;
    const pts = [[0.15, 0.03, z], [0.21, -0.008, z + dz * 0.2], [0.32, -0.08, z + dz * 0.6], [0.5, -0.24, z + dz * 1.2], [0.74, -0.55, z + dz * 2], [0.92, -0.95, z + dz * 2.8]];
    const curve = new THREE.CatmullRomCurve3(pts.map(([u, v, zz]) => P(u, v + 0.012 * Math.sin(i * 1.7), zz)), false, "centripetal");
    roomOut.push(add(flowLine(curve, 0.005, COLORS.coolAir, { segments: 120, spacing: 0.07, speed: 0.22 })));
  });
  [-0.3, -0.1, 0.1, 0.3].forEach((z) => {
    const curve = new THREE.CatmullRomCurve3([P(0.5, 0.62, z), P(0.33, 0.46, z), P(0.19, 0.35, z), P(0.12, 0.302, z)], false, "centripetal");
    roomIn.push(add(flowLine(curve, 0.0045, COLORS.warmAir, { segments: 80, spacing: 0.07, speed: 0.16 })));
  });

  // hot air out of the outdoor unit's front, rising a little as it spreads
  const hotOut = [];
  for (let ring = 0; ring < 2; ring++) {
    for (let k = 0; k < 8; k++) {
      const a = (k / 8) * Math.PI * 2 + ring * 0.4;
      const r = ring ? 0.14 : 0.07;
      const pt = (x, spread, rise) => V(x, PROP.y + r * spread * Math.sin(a) + rise, PROP.z + r * spread * Math.cos(a));
      const curve = new THREE.CatmullRomCurve3([pt(ODU.x1 + 0.01, 1, 0), pt(0.75, 1.25, 0.01), pt(1.0, 1.7, 0.05), pt(1.3, 2.3, 0.14), pt(1.6, 2.9, 0.28)], false, "centripetal");
      hotOut.push(add(flowLine(curve, 0.0055, COLORS.hotAir, { segments: 100, spacing: 0.08, speed: 0.3 })));
    }
  }

  // outside air through the condenser and the fan, drawn on the fan cut
  const condAir = [0.17, 0.25, 0.33, 0.41, 0.49, 0.56].map((y, i) => {
    const toward = PROP.y + (y - PROP.y) * 0.55;
    const zz = ZF - 0.006 - 0.0015 * i;
    const curve = new THREE.CatmullRomCurve3(
      [V(0.1, y, zz), V(0.22, y, zz), V(0.33, y, zz), V(0.4, y + (toward - y) * 0.35, zz), V(0.47, toward, zz), V(0.56, toward, zz), V(0.66, toward + (toward - PROP.y) * 0.4, zz), V(0.85, toward + (toward - PROP.y) * 1.0, zz), V(1.05, toward + (toward - PROP.y) * 1.6 + 0.04, zz)],
      false,
      "centripetal",
    );
    const split = fractionAt(curve, V(0.345, y, zz));
    return add(flowLine(curve, 0.003, COLORS.outsideAir, { color2: COLORS.hotAir, split, segments: 200, spacing: 0.04, speed: 0.2 }));
  });

  // refrigerant in the pipes: a glowing sleeve over each copper pipe
  const pipeColor = {
    suctionOut: COLORS.gas,
    suctionIn: COLORS.gas,
    accOut: COLORS.gas,
    discharge: COLORS.hot,
    condOut: COLORS.warmLiquid,
    liquidIn: COLORS.cold,
    liquidOut: COLORS.cold,
  };
  const pipePlanes = { suctionIn: planes.odu, condOut: planes.odu, liquidIn: planes.odu, accOut: planes.comp, discharge: planes.comp };
  const pipeR = { suctionOut: 0.0048, suctionIn: 0.0048, accOut: 0.0048, discharge: 0.0032, condOut: 0.0032, liquidIn: 0.0032, liquidOut: 0.0032 };
  const pipeFlow = {};
  for (const [name, color] of Object.entries(pipeColor)) {
    const curve = pipes.curves[name];
    const segs = Math.min(400, Math.max(30, Math.round(curve.getLength() / 0.006)));
    pipeFlow[name] = add(flowLine(curve, pipeR[name] + 0.0022, color, { segments: segs, spacing: 0.05, speed: 0.16, planes: pipePlanes[name] ? [pipePlanes[name]] : null }));
  }
  // through the expansion valve: warm liquid in, squeezed through the orifice, cold out
  const eevCurve = new THREE.CatmullRomCurve3(
    [V(0.326, 0.455, EEV.z), V(0.338, 0.455, EEV.z), V(0.345, 0.4545, EEV.z), V(0.3495, 0.4515, EEV.z), V(EEV.x, EEV.orifice + 0.0015, EEV.z), V(EEV.x, EEV.orifice - 0.0015, EEV.z), V(EEV.x, EEV.orifice - 0.008, EEV.z), V(EEV.x, EEV.y0 + 0.004, EEV.z), V(EEV.x, EEV.y0 - 0.006, EEV.z)],
    false,
    "centripetal",
  );
  const eevFlow = add(flowLine(eevCurve, 0.0009, COLORS.warmLiquid, { color2: COLORS.cold, split: fractionAt(eevCurve, V(EEV.x, EEV.orifice - 0.0008, EEV.z)), segments: 160, spacing: 0.006, speed: 0.018 }));
  // condensate down the drain hose
  const drainFlow = add(flowLine(pipes.curves.drain, 0.0085, COLORS.water, { segments: 300, spacing: 0.06, speed: 0.14 }));

  // dots
  const heat = new Dots(900);
  const heatOver = new Dots(400, { depthTest: false }); // heat seen through the wall in the opening shots
  const bubbles = new Dots(300, { kind: "ring" });
  const water = new Dots(200);
  const spray = new Dots(260);
  for (const d of [heat, heatOver, bubbles, water, spray]) group.add(d.points);

  // the outer-face normal of each evaporator slab, for heat dots coming in with the air
  const slabNormal = Object.fromEntries(
    SLABS.map((s) => {
      const dx = s.p1[0] - s.p0[0];
      const dy = s.p1[1] - s.p0[1];
      const l = Math.hypot(dx, dy);
      return [s.id, [dy / l, -dx / l]]; // out of the slab, toward the incoming air
    }),
  );
  void SLAB_DEPTH;

  return {
    group,
    airIn,
    roomOut,
    roomIn,
    hotOut,
    condAir,
    pipeFlow,
    eevFlow,
    drainFlow,
    heat,
    heatOver,
    bubbles,
    water,
    spray,
    slabNormal,
    dots: [heat, heatOver, bubbles, water, spray],
    all: [...airIn, ...roomOut, ...roomIn, ...hotOut, ...condAir, ...Object.values(pipeFlow), eevFlow, drainFlow],
  };
}
