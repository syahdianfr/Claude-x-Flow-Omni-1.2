// Light effects drawn on top of the model: current flowing in a wire, the
// magnetic field of the relay coil, spark and bulb glows, headlight beams.
// All are driven by plain numbers set from the timeline (no clock).
import * as THREE from "three";

// A glowing sleeve around a wire. `front` (0..1) is how far the current has
// reached along the wire, `level` its brightness; dashes drift along it at
// `speed` metres per second of timeline time.
export function flowTube(curve, radius, color, { segments = 160, radial = 10, spacing = 0.035, speed = 0.12 } = {}) {
  const geometry = new THREE.TubeGeometry(curve, segments, radius, radial, false);
  const length = curve.getLength();
  const material = new THREE.ShaderMaterial({
    uniforms: {
      uColor: { value: new THREE.Color(color) },
      uFront: { value: 0 },
      uTail: { value: 0 },
      uLevel: { value: 0 },
      uTime: { value: 0 },
      uLen: { value: length },
      uSpacing: { value: spacing },
      uSpeed: { value: speed },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      varying vec3 vN;
      varying vec3 vV;
      void main() {
        vUv = uv;
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        vN = normalize(normalMatrix * normal);
        vV = normalize(-mv.xyz);
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor;
      uniform float uFront, uTail, uLevel, uTime, uLen, uSpacing, uSpeed;
      varying vec2 vUv;
      varying vec3 vN;
      varying vec3 vV;
      void main() {
        float u = vUv.x;
        float inside = smoothstep(uTail - 0.004, uTail + 0.004, u) * (1.0 - smoothstep(uFront - 0.004, uFront + 0.004, u));
        if (inside <= 0.001 || uLevel <= 0.001) discard;
        float metres = u * uLen;
        float d = fract(metres / uSpacing - uTime * uSpeed / uSpacing);
        float dash = smoothstep(0.0, 0.25, d) * (1.0 - smoothstep(0.45, 0.8, d));
        float head = exp(-max(0.0, (uFront - u) * uLen) / 0.025) * step(u, uFront + 0.004);
        float facing = abs(dot(normalize(vN), normalize(vV)));
        float core = 0.35 + 0.65 * facing;
        float k = inside * uLevel * core * (0.45 + 0.9 * dash + 2.2 * head);
        gl_FragColor = vec4(uColor * k, 1.0);
      }`,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    fog: false,
    toneMapped: false,
  });
  const mesh = new THREE.Mesh(geometry, material);
  mesh.renderOrder = 10;
  mesh.frustumCulled = false;
  return {
    mesh,
    length,
    set(front, level, time, tail = 0) {
      material.uniforms.uFront.value = front;
      material.uniforms.uTail.value = tail;
      material.uniforms.uLevel.value = level;
      material.uniforms.uTime.value = time;
      mesh.visible = level > 0.001 && front > tail;
    },
  };
}

// A soft round glow that always faces the camera.
export function glowSprite(color, size) {
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const g = c.getContext("2d");
  const grad = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  grad.addColorStop(0, "rgba(255,255,255,1)");
  grad.addColorStop(0.25, "rgba(255,255,255,0.55)");
  grad.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = grad;
  g.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(c);
  const mat = new THREE.SpriteMaterial({ map: tex, color, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, toneMapped: false });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.setScalar(size);
  sprite.renderOrder = 11;
  sprite.visible = false;
  return {
    sprite,
    set(level, scale = 1) {
      mat.opacity = Math.min(1, level);
      mat.color.set(color).multiplyScalar(Math.max(1, level));
      sprite.scale.setScalar(size * scale);
      sprite.visible = level > 0.001;
    },
  };
}

// Headlight beam: a soft cone of light in the air, brightest at the lamp.
export function beamCone(length, radius) {
  const geometry = new THREE.CylinderGeometry(radius, 0.06, length, 48, 24, true);
  geometry.translate(0, -length / 2, 0);
  geometry.rotateX(-Math.PI / 2); // apex at origin, opening toward +Z
  const material = new THREE.ShaderMaterial({
    uniforms: { uLevel: { value: 0 }, uColor: { value: new THREE.Color("#fff1d6") }, uLen: { value: length } },
    vertexShader: /* glsl */ `
      varying float vAlong;
      varying vec3 vN;
      varying vec3 vV;
      void main() {
        vAlong = position.z;
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        vN = normalize(normalMatrix * normal);
        vV = normalize(-mv.xyz);
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: /* glsl */ `
      uniform float uLevel, uLen;
      uniform vec3 uColor;
      varying float vAlong;
      varying vec3 vN;
      varying vec3 vV;
      void main() {
        float s = clamp(vAlong / uLen, 0.0, 1.0);
        float fade = pow(1.0 - s, 2.2) * smoothstep(0.0, 0.04, s);
        float facing = abs(dot(normalize(vN), normalize(vV)));
        float body = pow(facing, 1.6);
        gl_FragColor = vec4(uColor * uLevel * fade * body * 0.22, 1.0);
      }`,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    fog: false,
    toneMapped: false,
  });
  const mesh = new THREE.Mesh(geometry, material);
  mesh.renderOrder = 9;
  mesh.visible = false;
  return {
    mesh,
    set(level) {
      material.uniforms.uLevel.value = level;
      mesh.visible = level > 0.001;
    },
  };
}
