// What happens inside the cylinders: the fuel-air mist, the flame after the
// spark, the exhaust gas, the flows through the ports, the injector spray and
// the swept volume of each piston. Everything is driven by numbers set from
// the timeline (no clock).
import * as THREE from "three";
import { BORE, RIDGE, CYL_Z, VALVES, DECK } from "./layout.js";
import { flowTube, glowSprite } from "./fx.js";

const NOISE = /* glsl */ `
  float hash3(vec3 p) {
    p = fract(p * 0.3183099 + 0.1);
    p *= 17.0;
    return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
  }
  float noise3(vec3 x) {
    vec3 i = floor(x);
    vec3 f = fract(x);
    f = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(mix(hash3(i), hash3(i + vec3(1, 0, 0)), f.x), mix(hash3(i + vec3(0, 1, 0)), hash3(i + vec3(1, 1, 0)), f.x), f.y),
      mix(mix(hash3(i + vec3(0, 0, 1)), hash3(i + vec3(1, 0, 1)), f.x), mix(hash3(i + vec3(0, 1, 1)), hash3(i + vec3(1, 1, 1)), f.x), f.y),
      f.z);
  }
  float fbm3(vec3 p) {
    float a = 0.5;
    float s = 0.0;
    for (int k = 0; k < 4; k++) { s += a * noise3(p); p *= 2.03; a *= 0.5; }
    return s;
  }`;

// The space between the piston crown and the pent roof, as a cylinder whose
// top follows the roof and whose bottom follows the crown.
function chamberMaterial(plane, additive) {
  return new THREE.ShaderMaterial({
    uniforms: {
      uCrown: { value: DECK - 0.01 },
      uRidge: { value: RIDGE },
      uTanIn: { value: Math.tan(VALVES.in.angle) },
      uTanEx: { value: Math.tan(VALVES.ex.angle) },
      uColor: { value: new THREE.Color("#5ab0ff") },
      uLevel: { value: 0 },
      uTime: { value: 0 },
      uFlameR: { value: 0 },
      uPlug: { value: new THREE.Vector3(0, RIDGE - 0.003, 0) },
    },
    vertexShader: /* glsl */ `
      #include <clipping_planes_pars_vertex>
      uniform float uCrown, uRidge, uTanIn, uTanEx;
      varying vec3 vLocal;
      varying vec3 vN;
      varying vec3 vV;
      void main() {
        vec3 p = position;
        float roof = uRidge - abs(p.x) * (p.x < 0.0 ? uTanIn : uTanEx);
        p.y = mix(uCrown + 0.0005, roof - 0.0005, position.y);
        vLocal = p;
        vec4 mvPosition = modelViewMatrix * vec4(p, 1.0);
        vN = normalize(normalMatrix * normal);
        vV = normalize(-mvPosition.xyz);
        gl_Position = projectionMatrix * mvPosition;
        #include <clipping_planes_vertex>
      }`,
    fragmentShader: /* glsl */ `
      #include <clipping_planes_pars_fragment>
      uniform vec3 uColor;
      uniform float uLevel, uTime, uFlameR;
      uniform vec3 uPlug;
      varying vec3 vLocal;
      varying vec3 vN;
      varying vec3 vV;
      ${NOISE}
      void main() {
        #include <clipping_planes_fragment>
        float n = fbm3(vLocal * 85.0 + vec3(uTime * 0.6, -uTime * 1.7, uTime * 0.9));
        float facing = abs(dot(normalize(vN), normalize(vV)));
        float rim = pow(1.0 - facing, 2.0);
        ${
          additive
            ? `float d = distance(vLocal, uPlug);
        float inside = 1.0 - smoothstep(uFlameR - 0.01, uFlameR, d);
        float core = 1.0 - smoothstep(0.0, uFlameR * 0.7 + 0.001, d);
        float k = uLevel * inside * (0.45 + 0.9 * n + 0.6 * core);
        gl_FragColor = vec4(uColor * k, 1.0);`
            : `float a = uLevel * (0.3 + 0.7 * n) * (0.6 + 0.4 * rim);
        gl_FragColor = vec4(uColor * (0.75 + 0.5 * n), a);`
        }
      }`,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending,
    clipping: true,
    clippingPlanes: [plane],
    toneMapped: !additive,
    fog: false,
  });
}

// The volume one piston sweeps, drawn as a glowing column with level lines.
function traceMaterial(plane) {
  return new THREE.ShaderMaterial({
    uniforms: { uY0: { value: 0 }, uY1: { value: 0 }, uLevel: { value: 0 }, uColor: { value: new THREE.Color("#57b6ff") } },
    vertexShader: /* glsl */ `
      #include <clipping_planes_pars_vertex>
      uniform float uY0, uY1;
      varying float vY;
      varying vec3 vN;
      varying vec3 vV;
      void main() {
        vec3 p = position;
        p.y = mix(uY0, uY1, position.y);
        vY = p.y;
        vec4 mvPosition = modelViewMatrix * vec4(p, 1.0);
        vN = normalize(normalMatrix * normal);
        vV = normalize(-mvPosition.xyz);
        gl_Position = projectionMatrix * mvPosition;
        #include <clipping_planes_vertex>
      }`,
    fragmentShader: /* glsl */ `
      #include <clipping_planes_pars_fragment>
      uniform float uLevel, uY0, uY1;
      uniform vec3 uColor;
      varying float vY;
      varying vec3 vN;
      varying vec3 vV;
      void main() {
        #include <clipping_planes_fragment>
        float facing = abs(dot(normalize(vN), normalize(vV)));
        float rim = pow(1.0 - facing, 1.5);
        float line = 1.0 - smoothstep(0.0, 0.0009, abs(fract(vY / 0.0055) - 0.5) * 0.0055);
        float ends = 1.0 - smoothstep(0.0, 0.0015, min(abs(vY - uY0), abs(vY - uY1)));
        float k = uLevel * (0.16 + 0.55 * rim + 0.35 * line + 1.2 * ends);
        gl_FragColor = vec4(uColor * k, 1.0);
      }`,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    clipping: true,
    clippingPlanes: [plane],
    toneMapped: false,
    fog: false,
  });
}

// A fine cone of fuel from the injector tip.
function sprayCone(length, radius) {
  const geometry = new THREE.CylinderGeometry(radius, radius * 0.12, length, 24, 8, true);
  geometry.translate(0, length / 2, 0);
  const material = new THREE.ShaderMaterial({
    uniforms: { uLevel: { value: 0 }, uLen: { value: length }, uTime: { value: 0 } },
    vertexShader: /* glsl */ `
      varying float vAlong;
      varying vec3 vN;
      varying vec3 vV;
      varying vec3 vP;
      void main() {
        vAlong = position.y;
        vP = position;
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        vN = normalize(normalMatrix * normal);
        vV = normalize(-mv.xyz);
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: /* glsl */ `
      uniform float uLevel, uLen, uTime;
      varying float vAlong;
      varying vec3 vN;
      varying vec3 vV;
      varying vec3 vP;
      ${NOISE}
      void main() {
        float s = clamp(vAlong / uLen, 0.0, 1.0);
        float fade = pow(1.0 - s, 1.4) * smoothstep(0.0, 0.08, s);
        float facing = abs(dot(normalize(vN), normalize(vV)));
        float n = noise3(vP * 900.0 + vec3(0.0, -uTime * 30.0, 0.0));
        gl_FragColor = vec4(vec3(0.75, 0.9, 1.0) * uLevel * fade * (0.3 + 0.7 * facing) * (0.5 + n), 1.0);
      }`,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    toneMapped: false,
    fog: false,
  });
  const mesh = new THREE.Mesh(geometry, material);
  mesh.renderOrder = 9;
  mesh.visible = false;
  return {
    mesh,
    set(level, time) {
      material.uniforms.uLevel.value = level;
      material.uniforms.uTime.value = time;
      mesh.visible = level > 0.001;
    },
  };
}

// The moment of ignition in cylinder 1: a thin bright shock front growing from
// the plug tip, and a burst of sparks that fly out and die within a few tenths
// of a second. `set(since)` takes seconds since the spark (design time).
function ignitionBurst(plane, tip) {
  const shockMat = new THREE.ShaderMaterial({
    uniforms: { uLevel: { value: 0 }, uColor: { value: new THREE.Color("#ffe0a6") } },
    vertexShader: /* glsl */ `
      #include <clipping_planes_pars_vertex>
      varying vec3 vN;
      varying vec3 vV;
      void main() {
        vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
        vN = normalize(normalMatrix * normal);
        vV = normalize(-mvPosition.xyz);
        gl_Position = projectionMatrix * mvPosition;
        #include <clipping_planes_vertex>
      }`,
    fragmentShader: /* glsl */ `
      #include <clipping_planes_pars_fragment>
      uniform vec3 uColor;
      uniform float uLevel;
      varying vec3 vN;
      varying vec3 vV;
      void main() {
        #include <clipping_planes_fragment>
        float rim = pow(1.0 - abs(dot(normalize(vN), normalize(vV))), 3.0);
        gl_FragColor = vec4(uColor * uLevel * (0.06 + 1.5 * rim), 1.0);
      }`,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    clipping: true,
    clippingPlanes: [plane],
    toneMapped: false,
    fog: false,
  });
  const shock = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 24), shockMat);
  shock.position.copy(tip);
  shock.renderOrder = 8;
  shock.visible = false;

  // sparks: fixed directions and speeds from a seeded generator
  let seed = 20261220;
  const rnd = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  const N = 40;
  const dirs = [];
  for (let k = 0; k < N; k++) {
    const a = rnd() * Math.PI * 2;
    const y = -0.15 - 0.85 * rnd(); // mostly down and out, away from the roof
    const r = Math.sqrt(1 - y * y);
    dirs.push({ d: new THREE.Vector3(r * Math.cos(a), y, r * Math.sin(a)), v: 0.18 + 0.32 * rnd(), life: 0.12 + 0.2 * rnd(), hot: rnd() });
  }
  const pos = new Float32Array(N * 3);
  const colr = new Float32Array(N * 3);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  geo.setAttribute("color", new THREE.BufferAttribute(colr, 3));
  const c = document.createElement("canvas");
  c.width = c.height = 64;
  const g = c.getContext("2d");
  const grad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  grad.addColorStop(0, "rgba(255,255,255,1)");
  grad.addColorStop(0.35, "rgba(255,255,255,0.6)");
  grad.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = grad;
  g.fillRect(0, 0, 64, 64);
  const sparkMat = new THREE.PointsMaterial({
    size: 0.0065,
    map: new THREE.CanvasTexture(c),
    vertexColors: true,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    sizeAttenuation: true,
    clippingPlanes: [plane],
    toneMapped: false,
    fog: false,
  });
  const sparks = new THREE.Points(geo, sparkMat);
  sparks.renderOrder = 12;
  sparks.frustumCulled = false;
  sparks.visible = false;
  const hot = new THREE.Color("#fff1c4");
  const warm = new THREE.Color("#ff8a2a");
  const tmp = new THREE.Color();

  return {
    group: [shock, sparks],
    set(since) {
      const on = since >= 0 && since < 0.4;
      shock.visible = on && since < 0.24;
      sparks.visible = on;
      if (!on) return;
      const k = since / 0.24;
      shock.scale.setScalar(0.004 + 0.05 * (1 - (1 - Math.min(1, k)) ** 3));
      shockMat.uniforms.uLevel.value = 1.6 * (1 - Math.min(1, k)) ** 2;
      for (let n = 0; n < N; n++) {
        const s = dirs[n];
        const f = Math.max(0, 1 - since / s.life);
        const tau = 0.07;
        const dist = s.v * tau * (1 - Math.exp(-since / tau));
        pos[3 * n] = tip.x + s.d.x * dist;
        pos[3 * n + 1] = tip.y + s.d.y * dist - 0.12 * since * since;
        pos[3 * n + 2] = tip.z + s.d.z * dist;
        tmp.copy(warm).lerp(hot, f * (0.5 + 0.5 * s.hot)).multiplyScalar(3.2 * f ** 1.3);
        colr[3 * n] = tmp.r;
        colr[3 * n + 1] = tmp.g;
        colr[3 * n + 2] = tmp.b;
      }
      geo.attributes.position.needsUpdate = true;
      geo.attributes.color.needsUpdate = true;
    },
  };
}

export function buildGas(engine, { castPlane }) {
  const group = engine.group;
  const geo = new THREE.CylinderGeometry(BORE / 2 - 0.0006, BORE / 2 - 0.0006, 1, 56, 4, false);
  geo.translate(0, 0.5, 0);
  const traceGeo = new THREE.CylinderGeometry(BORE / 2 - 0.0012, BORE / 2 - 0.0012, 1, 56, 1, false);
  traceGeo.translate(0, 0.5, 0);

  const cyl = CYL_Z.map((z) => {
    const mistMat = chamberMaterial(castPlane, false);
    const flameMat = chamberMaterial(castPlane, true);
    const mist = new THREE.Mesh(geo, mistMat);
    const flame = new THREE.Mesh(geo, flameMat);
    for (const m of [mist, flame]) {
      m.position.z = z;
      m.frustumCulled = false;
      m.visible = false;
      group.add(m);
    }
    mist.renderOrder = 6;
    flame.renderOrder = 7;
    const spark = glowSprite("#cfe8ff", 0.05);
    spark.sprite.position.set(0, RIDGE - 0.004, z);
    spark.sprite.material.depthTest = false; // the plug tip sits behind the valve heads
    group.add(spark.sprite);
    const traceMat = traceMaterial(castPlane);
    const trace = new THREE.Mesh(traceGeo, traceMat);
    trace.position.z = z;
    trace.renderOrder = 8;
    trace.visible = false;
    trace.frustumCulled = false;
    group.add(trace);
    return {
      spark,
      setCrown(y, time) {
        for (const m of [mistMat, flameMat]) {
          m.uniforms.uCrown.value = y;
          m.uniforms.uTime.value = time;
        }
      },
      setMist(color, level) {
        mistMat.uniforms.uColor.value.set(color);
        mistMat.uniforms.uLevel.value = level;
        mist.visible = level > 0.002;
      },
      setFlame(color, level, radius) {
        flameMat.uniforms.uColor.value.set(color);
        flameMat.uniforms.uLevel.value = level;
        flameMat.uniforms.uFlameR.value = radius;
        flame.visible = level > 0.002 && radius > 0.001;
      },
      setTrace(y0, y1, level) {
        traceMat.uniforms.uY0.value = y0;
        traceMat.uniforms.uY1.value = y1;
        traceMat.uniforms.uLevel.value = level;
        trace.visible = level > 0.002 && y1 > y0 + 0.0005;
      },
    };
  });

  // port flows, cylinder 1, along the near valve of each pair
  const V = (p) => new THREE.Vector3(p[0], p[1], p[2]);
  const vi = VALVES.in;
  const ve = VALVES.ex;
  const z1 = CYL_Z[0];
  const zi = z1 - vi.dz;
  const ze = z1 - ve.dz;
  const along = (v, s, z) => V([v.seat[0] + v.u[0] * s, v.seat[1] + v.u[1] * s, z]);
  const { tbBase, tbDir } = engine.intake;
  const tb = (s, z) => V([tbBase[0] + tbDir[0] * s, tbBase[1] + tbDir[1] * s, z]);
  const intakeCurve = new THREE.CatmullRomCurve3(
    [tb(0.13, zi), tb(0.075, zi), tb(0.02, zi), V([-0.074, 0.214, zi]), V([-0.048, 0.2, zi]), along(vi, 0.014, zi), along(vi, -0.002, zi), V([-0.006, DECK - 0.006, zi + 0.004])],
    false,
    "centripetal",
  );
  const intakeFlow = flowTube(intakeCurve, 0.0058, "#6cc4ff", { spacing: 0.018, speed: 0.22 });
  const exhaustCurve = new THREE.CatmullRomCurve3(
    [V([0.006, DECK - 0.004, ze + 0.004]), along(ve, -0.002, ze), along(ve, 0.013, ze), V([0.044, 0.19, ze + 0.002]), V([0.078, 0.188, z1 - 0.004]), V([0.1, 0.19, z1]), V([0.15, 0.17, z1 * 0.9]), V([0.19, 0.1, z1 * 0.75]), V([0.2, 0.0, z1 * 0.55]), V([0.18, -0.09, z1 * 0.32])],
    false,
    "centripetal",
  );
  const exhaustFlow = flowTube(exhaustCurve, 0.0065, "#ff9a52", { spacing: 0.02, speed: 0.3 });
  group.add(intakeFlow.mesh, exhaustFlow.mesh);

  // injector spray into the throttle body
  const spray = sprayCone(0.034, 0.0085);
  const { injTip, injDir } = engine.intake;
  spray.mesh.position.set(injTip[0], injTip[1], z1);
  spray.mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(injDir[0], injDir[1], 0).normalize());
  group.add(spray.mesh);

  // one warm light that follows whichever chamber is burning
  const light = new THREE.PointLight("#ff8a3a", 0, 0.32, 2);
  light.position.set(0, RIDGE - 0.01, z1);
  group.add(light);

  // the ignition burst in cylinder 1 (the four-strokes close-up)
  const ignition = ignitionBurst(castPlane, new THREE.Vector3(0, RIDGE - 0.005, z1));
  group.add(...ignition.group);

  return { cyl, intakeFlow, exhaustFlow, spray, light, ignition };
}
