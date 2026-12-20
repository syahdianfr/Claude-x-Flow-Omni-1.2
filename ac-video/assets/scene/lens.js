// The last pass, on the finished picture (display colours, after tone mapping):
// a zoom kick with a colour fringe on cuts and impacts (punch), a radial speed
// blur toward a point on screen (blur), a short warm flash, and a vignette.
// Every value is set per frame from the timeline (no clock).
import * as THREE from "three";
import { ShaderPass } from "three/addons/postprocessing/ShaderPass.js";

export function lensPass(aspect) {
  const pass = new ShaderPass({
    uniforms: {
      tDiffuse: { value: null },
      uPunch: { value: 0 },
      uBlur: { value: 0 },
      uFlash: { value: 0 },
      uFlashColor: { value: new THREE.Color("#ffd2a0") },
      uVignette: { value: 0.3 },
      uCenter: { value: new THREE.Vector2(0.5, 0.5) },
      uAspect: { value: aspect },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: /* glsl */ `
      uniform sampler2D tDiffuse;
      uniform float uPunch, uBlur, uFlash, uVignette, uAspect;
      uniform vec3 uFlashColor;
      uniform vec2 uCenter;
      varying vec2 vUv;
      void main() {
        vec2 uv = uCenter + (vUv - uCenter) * (1.0 - 0.03 * uPunch);
        vec2 dir = uv - uCenter;
        vec3 col;
        if (uBlur > 0.001) {
          // streaks away from the centre, strongest at the edges
          vec3 acc = vec3(0.0);
          float wsum = 0.0;
          for (int i = 0; i < 12; i++) {
            float s = float(i) / 11.0;
            float w = 1.0 - 0.7 * s;
            acc += texture2D(tDiffuse, uv - dir * (s * 0.075 * uBlur)).rgb * w;
            wsum += w;
          }
          col = acc / wsum;
        } else if (uPunch > 0.001) {
          float ca = 0.012 * uPunch;
          col.r = texture2D(tDiffuse, uv + dir * ca).r;
          col.g = texture2D(tDiffuse, uv).g;
          col.b = texture2D(tDiffuse, uv - dir * ca).b;
        } else {
          col = texture2D(tDiffuse, uv).rgb;
        }
        vec2 p = (vUv - 0.5) * vec2(uAspect, 1.0);
        col *= 1.0 - uVignette * smoothstep(0.24, 0.62, length(p));
        col += uFlashColor * uFlash;
        gl_FragColor = vec4(col, 1.0);
      }`,
  });
  return pass;
}

// Small camera turns (radians) from a sum of sines: deterministic "noise".
export function wobble(t, seed) {
  return [
    0.6 * Math.sin(t * 61.0 + seed) + 0.4 * Math.sin(t * 97.3 + 2.1 * seed),
    0.6 * Math.sin(t * 53.7 + 1.7 * seed) + 0.4 * Math.sin(t * 89.1 + 0.6 * seed),
    0.5 * Math.sin(t * 43.9 + 2.9 * seed) + 0.5 * Math.sin(t * 71.3 + 1.3 * seed),
  ];
}

// An impulse that starts at `at` and dies away with time constant `tau`.
export const kick = (t, at, tau) => (t >= at ? Math.exp(-(t - at) / tau) : 0);
