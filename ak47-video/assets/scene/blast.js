// Fire, gas and smoke. Hot gas inside the cut parts is a glowing sheet on the
// cutaway plane that follows the inside of the case, bore, port and cylinder;
// the muzzle flash is a few crossed flames; smoke is soft billboards. Every
// value comes from the timeline: nothing here keeps time of its own.
import * as THREE from "three";
import { BORE, CASE, GASBLOCK, PORT, PISTON, MUZZLE, BULLET } from "./layout.js";
import { Dots, hash } from "./dots.js";

const NOISE = /* glsl */ `
  float h21(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
  float vnoise(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(h21(i), h21(i + vec2(1, 0)), f.x), mix(h21(i + vec2(0, 1)), h21(i + vec2(1, 1)), f.x), f.y);
  }
  float fbm(vec2 p) { return 0.55 * vnoise(p) + 0.3 * vnoise(p * 2.1 + 7.3) + 0.15 * vnoise(p * 4.3 + 1.7); }`;

// aS: metres along the flow, aV: -1..1 across it
function gasMaterial() {
  return new THREE.ShaderMaterial({
    uniforms: { uFront: { value: 0 }, uTail: { value: -1 }, uLevel: { value: 0 }, uHeat: { value: 1 }, uTime: { value: 0 }, uSpeed: { value: 0.12 }, uScale: { value: 170 } },
    vertexShader: /* glsl */ `
      attribute float aS;
      attribute float aV;
      varying float vS;
      varying float vV;
      void main() {
        vS = aS;
        vV = aV;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: /* glsl */ `
      uniform float uFront, uTail, uLevel, uHeat, uTime, uSpeed, uScale;
      varying float vS;
      varying float vV;
      ${NOISE}
      void main() {
        if (vS > uFront || vS < uTail || uLevel < 0.002) discard;
        float round_ = sqrt(max(0.0, 1.0 - vV * vV));
        float x = vS - uTime * uSpeed;
        float n = fbm(vec2(x * uScale, vV * 1.7 + 3.0 * vnoise(vec2(x * uScale * 0.4, 4.0))));
        float n2 = fbm(vec2(x * uScale * 2.3 + 9.0, vV * 3.1 - uTime * 0.7));
        float head = exp(-max(0.0, uFront - vS) / 0.012);
        float k = clamp((0.25 + 0.95 * n + 0.35 * (n2 - 0.4)) * (0.45 + 0.55 * round_) + 0.35 * head, 0.0, 1.4) * uHeat;
        vec3 deep = vec3(1.0, 0.16, 0.02);
        vec3 mid = vec3(1.9, 0.62, 0.08);
        vec3 hot = vec3(3.2, 2.0, 0.85);
        vec3 c = mix(deep * 0.75, mid, smoothstep(0.2, 0.62, k));
        c = mix(c, hot, smoothstep(0.66, 1.15, k));
        float a = clamp(0.55 + 0.6 * k, 0.0, 0.97) * uLevel * smoothstep(0.0, 0.2, round_);
        gl_FragColor = vec4(c * a, a);
      }`,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.CustomBlending,
    blendSrc: THREE.OneFactor,
    blendDst: THREE.OneMinusSrcAlphaFactor,
    toneMapped: false,
  });
}
// a sheet from rows of [x, y, s] centre points, with the across direction and half width of each
function sheet(rows, material) {
  const pos = [];
  const s = [];
  const v = [];
  const index = [];
  const K = 6;
  rows.forEach(([x, y, dist, nx, ny, w], j) => {
    for (let i = 0; i <= K; i++) {
      const f = (i / K) * 2 - 1;
      pos.push(x + nx * w * f, y + ny * w * f, 0.00012);
      s.push(dist);
      v.push(f);
      if (j < rows.length - 1 && i < K) {
        const a = j * (K + 1) + i;
        index.push(a, a + 1, a + K + 1, a + 1, a + K + 2, a + K + 1);
      }
    }
  });
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute("aS", new THREE.Float32BufferAttribute(s, 1));
  geo.setAttribute("aV", new THREE.Float32BufferAttribute(v, 1));
  geo.setIndex(index);
  const m = new THREE.Mesh(geo, material);
  m.frustumCulled = false;
  m.renderOrder = 8;
  m.visible = false;
  return m;
}

function cloudTexture() {
  const c = document.createElement("canvas");
  c.width = c.height = 192;
  const g = c.getContext("2d");
  for (let i = 0; i < 46; i++) {
    const a = hash(i * 1.9) * Math.PI * 2;
    const d = 50 * Math.sqrt(hash(i * 3.7));
    const r = 18 + 26 * hash(i * 5.1);
    const x = 96 + d * Math.cos(a);
    const y = 96 + d * Math.sin(a);
    const grad = g.createRadialGradient(x, y, 0, x, y, r);
    const k = 0.1 + 0.12 * hash(i * 7.7);
    grad.addColorStop(0, `rgba(255,255,255,${k})`);
    grad.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = grad;
    g.fillRect(0, 0, 192, 192);
  }
  return new THREE.CanvasTexture(c);
}

// soft smoke puffs that face the camera
class Puffs {
  constructor(capacity) {
    this.capacity = capacity;
    const quad = new THREE.PlaneGeometry(1, 1);
    const geo = new THREE.InstancedBufferGeometry();
    geo.index = quad.index;
    geo.setAttribute("position", quad.attributes.position);
    geo.setAttribute("uv", quad.attributes.uv);
    this.a = new Float32Array(capacity * 4); // centre, size
    this.b = new Float32Array(capacity * 4); // turn, opacity, warmth, -
    geo.setAttribute("aA", new THREE.InstancedBufferAttribute(this.a, 4).setUsage(THREE.DynamicDrawUsage));
    geo.setAttribute("aB", new THREE.InstancedBufferAttribute(this.b, 4).setUsage(THREE.DynamicDrawUsage));
    const material = new THREE.ShaderMaterial({
      uniforms: { uMap: { value: cloudTexture() } },
      vertexShader: /* glsl */ `
        attribute vec4 aA;
        attribute vec4 aB;
        varying vec2 vUv;
        varying vec2 vB;
        varying float vUp;
        void main() {
          vUv = uv;
          vB = aB.yz;
          float c = cos(aB.x), s = sin(aB.x);
          vec2 p = mat2(c, s, -s, c) * position.xy;
          vUp = p.y;
          vec4 mv = modelViewMatrix * vec4(aA.xyz, 1.0);
          mv.xy += p * aA.w;
          gl_Position = projectionMatrix * mv;
        }`,
      fragmentShader: /* glsl */ `
        uniform sampler2D uMap;
        varying vec2 vUv;
        varying vec2 vB;
        varying float vUp;
        void main() {
          float a = texture2D(uMap, vUv).a * vB.x;
          if (a < 0.004) discard;
          vec3 c = mix(vec3(0.52, 0.53, 0.56), vec3(0.98, 0.95, 0.9), smoothstep(-0.35, 0.4, vUp));
          c = mix(c, vec3(2.4, 1.05, 0.35), vB.y);
          gl_FragColor = vec4(c, a);
        }`,
      transparent: true,
      depthWrite: false,
      toneMapped: false,
    });
    this.mesh = new THREE.Mesh(geo, material);
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 9;
    this.geo = geo;
  }
  begin() {
    this.n = 0;
  }
  push(x, y, z, size, turn, alpha, warm = 0) {
    if (this.n >= this.capacity || alpha < 0.004) return;
    const k = this.n++ * 4;
    this.a.set([x, y, z, size], k);
    this.b.set([turn, alpha, warm, 0], k);
  }
  end() {
    this.geo.instanceCount = this.n;
    this.mesh.visible = this.n > 0;
    this.geo.attributes.aA.needsUpdate = true;
    this.geo.attributes.aB.needsUpdate = true;
  }
}

// one flame picture: a tongue along +X with torn edges (grey levels; colour comes from the material)
function flameTexture(seed) {
  const W = 256;
  const H = 128;
  const c = document.createElement("canvas");
  c.width = W;
  c.height = H;
  const g = c.getContext("2d");
  g.globalCompositeOperation = "lighter";
  for (let i = 0; i < 90; i++) {
    const s = hash(seed + i * 1.3);
    const x = 14 + 215 * s ** 1.25;
    const open = 6 + 34 * Math.sin(Math.PI * Math.min(1, s * 1.15)) * (1 - 0.35 * s);
    const y = 64 + (hash(seed + i * 2.9) * 2 - 1) * open;
    const r = (30 - 17 * s) * (0.5 + 0.7 * hash(seed + i * 4.1));
    const grad = g.createRadialGradient(x, y, 0, x, y, r);
    const k = (0.34 - 0.22 * s) * (0.5 + hash(seed + i * 6.7));
    grad.addColorStop(0, `rgba(255,255,255,${k})`);
    grad.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = grad;
    g.fillRect(0, 0, W, H);
  }
  return new THREE.CanvasTexture(c);
}
function flameMaterial(map) {
  return new THREE.ShaderMaterial({
    uniforms: { uMap: { value: map }, uLevel: { value: 0 } },
    vertexShader: "varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
    fragmentShader: /* glsl */ `
      uniform sampler2D uMap;
      uniform float uLevel;
      varying vec2 vUv;
      void main() {
        float a = texture2D(uMap, vUv).a;
        float k = a * uLevel;
        if (k < 0.004) discard;
        vec3 c = mix(vec3(1.5, 0.32, 0.03), vec3(3.4, 1.9, 0.62), smoothstep(0.12, 0.6, k));
        c = mix(c, vec3(5.2, 4.4, 3.2), smoothstep(0.62, 1.0, k));
        gl_FragColor = vec4(c * k, 1.0);
      }`,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    toneMapped: false,
  });
}

// see-through cone of squeezed air, brightest along its silhouette
function shockCone(length, halfAngle, color, power = 5) {
  const geo = new THREE.ConeGeometry(length * Math.tan(halfAngle), length, 72, 1, true);
  geo.rotateZ(Math.PI / 2); // the tip points to -X... turned to +X below
  geo.rotateY(Math.PI);
  geo.translate(-length / 2, 0, 0);
  const m = new THREE.Mesh(
    geo,
    new THREE.ShaderMaterial({
      uniforms: { uLevel: { value: 1 }, uColor: { value: new THREE.Color(color) }, uLen: { value: length }, uPow: { value: power } },
      vertexShader: /* glsl */ `
        varying float vX;
        varying vec3 vN;
        varying vec3 vV;
        void main() {
          vX = position.x;
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          vN = normalize(normalMatrix * normal);
          vV = normalize(-mv.xyz);
          gl_Position = projectionMatrix * mv;
        }`,
      fragmentShader: /* glsl */ `
        uniform float uLevel, uLen, uPow;
        uniform vec3 uColor;
        varying float vX;
        varying vec3 vN;
        varying vec3 vV;
        void main() {
          float s = clamp(-vX / uLen, 0.0, 1.0);
          float rim = pow(1.0 - abs(dot(normalize(vN), normalize(vV))), uPow);
          float k = (0.05 + rim) * (1.0 - s) * (1.0 - s) * uLevel;
          gl_FragColor = vec4(uColor * k, 1.0);
        }`,
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      toneMapped: false,
    }),
  );
  m.renderOrder = 10;
  return m;
}

export function buildBlast(gun, scene) {
  // ---------- gas on the cut ----------
  const inner = (x) => {
    if (x < 0.0305) return CASE.body - CASE.wall - ((CASE.body - CASE.shoulder) * x) / 0.0305;
    if (x < 0.0344) return CASE.shoulder - CASE.wall + ((x - 0.0305) / 0.0039) * (CASE.neck - 0.00035 - (CASE.shoulder - CASE.wall));
    if (x < CASE.len) return CASE.neck - 0.00035;
    return BORE.r;
  };
  const boreRows = [];
  const X0 = 0.0038;
  const X1 = MUZZLE.x1;
  for (let j = 0; j <= 220; j++) {
    const f = j / 220;
    const x = X0 + (X1 - X0) * (f < 0.4 ? f * 0.25 : 0.1 + ((f - 0.4) / 0.6) * 0.9);
    boreRows.push([x, 0, x, 0, 1, inner(x)]);
  }
  const bore = sheet(boreRows, gasMaterial());
  // the port, then the space ahead of the piston
  const dx = PORT.to[0] - PORT.from[0];
  const dy = PORT.to[1] - PORT.from[1];
  const L = Math.hypot(dx, dy);
  const portRows = [];
  for (let j = 0; j <= 10; j++) {
    const f = j / 10;
    portRows.push([PORT.from[0] + dx * f, PORT.from[1] + dy * f, L * f, -dy / L, dx / L, PORT.r * 0.92]);
  }
  const portMat = gasMaterial();
  portMat.uniforms.uSpeed.value = 0.05;
  portMat.uniforms.uScale.value = 260;
  const port = sheet(portRows, portMat);
  // cylinder: a grid whose left edge follows the piston
  const NX = 26;
  const NY = 10;
  const room = new THREE.BufferGeometry();
  const rp = new Float32Array((NX + 1) * (NY + 1) * 3);
  const rs = new Float32Array((NX + 1) * (NY + 1));
  const rv = new Float32Array((NX + 1) * (NY + 1));
  {
    const index = [];
    for (let j = 0; j < NX; j++)
      for (let i = 0; i < NY; i++) {
        const a = j * (NY + 1) + i;
        index.push(a, a + 1, a + NY + 1, a + 1, a + NY + 2, a + NY + 1);
      }
    room.setIndex(index);
    room.setAttribute("position", new THREE.BufferAttribute(rp, 3).setUsage(THREE.DynamicDrawUsage));
    room.setAttribute("aS", new THREE.BufferAttribute(rs, 1).setUsage(THREE.DynamicDrawUsage));
    room.setAttribute("aV", new THREE.BufferAttribute(rv, 1).setUsage(THREE.DynamicDrawUsage));
  }
  const cyl = new THREE.Mesh(room, portMat);
  cyl.frustumCulled = false;
  cyl.renderOrder = 8;
  const setRoom = (c) => {
    const x0 = PISTON.head1 - c + 0.0002;
    const x1 = GASBLOCK.front - 0.0002;
    const [px, py] = PORT.to;
    for (let j = 0; j <= NX; j++)
      for (let i = 0; i <= NY; i++) {
        const k = j * (NY + 1) + i;
        const x = x0 + ((x1 - x0) * j) / NX;
        const v = (i / NY) * 2 - 1;
        const r = x > GASBLOCK.x0 ? GASBLOCK.rIn : 0.0084;
        const y = PISTON.y + v * r;
        rp.set([x, y, 0.00012], k * 3);
        rs[k] = L + Math.hypot(x - px, y - py) * 0.9;
        rv[k] = v * 0.96;
      }
    room.attributes.position.needsUpdate = room.attributes.aS.needsUpdate = room.attributes.aV.needsUpdate = true;
  };
  gun.add(bore, port, cyl);

  // ---------- muzzle flash ----------
  const flash = new THREE.Group();
  flash.position.x = MUZZLE.x1 - 0.004;
  gun.add(flash);
  const flames = [];
  const maps = [flameTexture(3), flameTexture(41), flameTexture(97)];
  const plane = new THREE.PlaneGeometry(1, 1).translate(0.5, 0, 0);
  for (let i = 0; i < 3; i++) {
    const m = new THREE.Mesh(plane, flameMaterial(maps[i]));
    m.rotation.x = (i * Math.PI) / 3 + 0.4;
    m.frustumCulled = false;
    m.renderOrder = 11;
    flash.add(m);
    flames.push(m);
  }
  // jets thrown sideways at the muzzle
  for (let i = 0; i < 4; i++) {
    const m = new THREE.Mesh(plane, flameMaterial(maps[i % 3]));
    const holder = new THREE.Group();
    holder.rotation.x = (i * Math.PI) / 2 + 0.7;
    m.rotation.z = 0.95;
    m.userData.jet = true;
    m.frustumCulled = false;
    m.renderOrder = 11;
    holder.add(m);
    flash.add(holder);
    flames.push(m);
  }
  const light = new THREE.PointLight("#ffb163", 0, 2.4, 1.6);
  light.position.set(MUZZLE.x1 + 0.09, 0.02, 0.05);
  scene.add(light);
  // level 0..1, size in metres (length of the main tongue), seed varies the shape shot by shot
  const setFlash = (level, size, seed = 0) => {
    flash.visible = level > 0.004;
    light.intensity = level * 2.6 * Math.min(1, size / 0.2);
    if (!flash.visible) return;
    flames.forEach((m, i) => {
      const wob = 0.8 + 0.4 * hash(seed * 3.1 + i * 1.7);
      if (m.userData.jet) m.scale.set(size * 0.42 * wob, size * 0.2, 1);
      else m.scale.set(size * wob, size * 0.62 * wob, 1);
      m.material.uniforms.uLevel.value = level * (m.userData.jet ? 0.75 : 1);
    });
    flash.rotation.x = seed * 1.3;
  };

  // ---------- smoke, sparks, gas specks ----------
  const puffs = new Puffs(64);
  scene.add(puffs.mesh);
  const sparks = new Dots(700);
  gun.add(sparks.points);
  // smoke from the muzzle `age` seconds after a shot, in the film's own time
  const muzzleSmoke = (age, { amount = 1, n = 11, seed = 0, reach = 1, life = 2.6 } = {}) => {
    if (age <= 0 || age > life) return;
    for (let i = 0; i < n; i++) {
      const q = seed * 17 + i;
      const v = (0.5 + 1.3 * hash(q * 1.3)) * reach;
      const drag = 5.5;
      const d = (v * (1 - Math.exp(-drag * age))) / drag;
      const side = hash(q * 2.7) * Math.PI * 2;
      const spread = (0.1 + 0.5 * hash(q * 4.9)) * d;
      const f = age / life;
      puffs.push(
        MUZZLE.x1 + 0.01 + d,
        spread * Math.sin(side) + 0.03 * age * (0.4 + hash(q * 6.1)),
        spread * Math.cos(side) - 0.02 * age,
        0.03 + 0.16 * (1 - Math.exp(-2.2 * age)) * (0.6 + 0.8 * hash(q * 8.3)),
        hash(q * 9.7) * 6.3 + 0.35 * age * (hash(q * 3.3) - 0.5),
        amount * 0.5 * Math.min(1, age * 14) * (1 - f) ** 1.6,
        0.55 * Math.exp(-age / 0.09),
      );
    }
  };

  // ---------- the bullet in flight ----------
  const air = new THREE.Group();
  scene.add(air);
  const nose = BULLET.len / 2;
  const cones = [
    [nose + 0.001, 0.12, 31, "#dfefff", 6, 0.75],
    [-nose * 0.35, 0.09, 25, "#bcd8f2", 7, 0.3],
    [-nose - 0.002, 0.11, 24, "#cfe4fa", 6, 0.5],
  ].map(([x, len, a, colr, pow, level]) => {
    const c = shockCone(len, (a * Math.PI) / 180, colr, pow);
    c.position.x = x;
    c.material.uniforms.uLevel.value = level;
    air.add(c);
    return c;
  });
  // the churned air behind it, and dust streaking by
  const wakeRows = [];
  for (let j = 0; j <= 60; j++) {
    const s = j / 60;
    wakeRows.push([-nose - s * 0.24, 0, s, 0, 1, 0.0032 + 0.006 * Math.sqrt(s)]);
  }
  const wakeMat = new THREE.ShaderMaterial({
    uniforms: { uTime: { value: 0 }, uLevel: { value: 1 } },
    vertexShader: "attribute float aS; attribute float aV; varying vec2 vP; void main() { vP = vec2(aS, aV); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
    fragmentShader: /* glsl */ `
      uniform float uTime, uLevel;
      varying vec2 vP;
      ${NOISE}
      void main() {
        float n = fbm(vec2(vP.x * 26.0 + uTime * 9.0, vP.y * 2.2));
        float edge = 1.0 - smoothstep(0.35, 1.0, abs(vP.y) + 0.5 * (n - 0.45));
        float k = edge * (0.25 + n) * pow(1.0 - vP.x, 1.5) * smoothstep(0.0, 0.03, vP.x) * uLevel;
        gl_FragColor = vec4(vec3(0.95, 0.97, 1.0), 0.5 * k);
      }`,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    toneMapped: false,
  });
  const wake = sheet(wakeRows, wakeMat);
  wake.visible = true;
  const wake2 = wake.clone();
  wake2.rotation.x = Math.PI / 2;
  air.add(wake, wake2);
  const STREAKS = 46;
  const streaks = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ color: "#fff3df", transparent: true, opacity: 0.32, depthWrite: false }), STREAKS);
  streaks.frustumCulled = false;
  streaks.renderOrder = 7;
  air.add(streaks);
  const M = new THREE.Matrix4();
  const setAir = (on, time) => {
    air.visible = on;
    if (!on) return;
    wakeMat.uniforms.uTime.value = time;
    for (let i = 0; i < STREAKS; i++) {
      const v = 1.6 + 1.2 * hash(i * 2.3);
      const ph = (hash(i * 5.9) + time * v) % 1;
      const a = hash(i * 3.7) * Math.PI * 2;
      const r = 0.022 + 0.09 * hash(i * 8.1);
      const len = 0.03 + 0.07 * hash(i * 6.7);
      M.makeScale(len, 0.00016, 0.00016).setPosition(0.28 - 0.62 * ph, r * Math.sin(a), r * Math.cos(a));
      streaks.setMatrixAt(i, M);
    }
    streaks.instanceMatrix.needsUpdate = true;
  };
  setAir(false, 0);
  setFlash(0, 0.2);

  return { bore, port, cyl, setRoom, setFlash, puffs, sparks, muzzleSmoke, setAir, air, cones, light, L };
}
