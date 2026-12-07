// Painted ocean (from the Midway short): painted-water shader with marks scrolling and a soft fresnel reflection of
// a Poly Haven CC0 HDRI; two-tone lit like the rest of the world.
import * as THREE from "three";
import { waterMarks } from "./paint";
import { LFB } from "./shade";
// ---------------- ocean ----------------
const WATER_DECL = `#include <common>
varying vec3 vWP;
uniform vec3 wNearC, wMidC, wFarC, wCrest, wTrough, wGlint, wShade, wFog;
uniform sampler2D wNearTex, wFarTex, wEnv;
uniform float wTime, wEnvK;
uniform vec2 wScroll;`;
const WATER_COL = `
  vec3 wV = vWP - cameraPosition;
  float wd = length(wV);
  float wDep = asin(clamp(-wV.y / wd, 0.0, 1.0));
  float wf = 1.0 - smoothstep(0.0, 0.5, wDep);
  vec3 wc = mix(mix(wNearC, wMidC, smoothstep(0.0, 0.55, wf)), wFarC, smoothstep(0.55, 1.0, wf));
  vec2 wp = vWP.xz + wScroll;
  float scale = 1.0 + cameraPosition.y / 60.0;                       // marks scale with altitude so they stay painterly
  vec4 mk = mix(texture2D(wNearTex, wp / (10.0 * scale)), texture2D(wFarTex, wp / (46.0 * scale) + 0.37), smoothstep(30.0 * scale, 110.0 * scale, wd));
  vec4 mk2 = texture2D(wNearTex, (wp + vec2(wTime * 0.7, -wTime * 0.4)) / (17.0 * scale) + 0.53);
  wc = mix(wc, wTrough, max(mk.g, mk2.g) * 0.55);
  wc = mix(wc, wCrest, max(mk.r, mk2.r * 0.7) * 0.75);
  // soft sky reflection from the HDRI at grazing angles (fresnel), kept low so the water stays painted
  vec3 rd = reflect(normalize(wV), normalize(vec3((mk.r - 0.5) * 0.08, 1.0, (mk.g - 0.5) * 0.08)));
  vec2 euv = vec2(atan(rd.z, rd.x) / 6.2831853 + 0.5, asin(clamp(rd.y, -1.0, 1.0)) / 3.14159265 + 0.5);
  vec3 env = texture2D(wEnv, euv).rgb;
  float fres = pow(1.0 - clamp(-wV.y / wd, 0.0, 1.0), 5.0);
  wc = mix(wc, env / (1.0 + env), fres * wEnvK);
  wc = mix(wc, wGlint, mk.b * (0.3 + 0.5 * wf));
  diffuseColor.rgb = wc;`;
export class Ocean {
  mesh: THREE.Mesh;
  U: Record<string, THREE.IUniform>;
  constructor(parent: THREE.Object3D, env: THREE.Texture | null) {
    const near = waterMarks("seaNear", 34, 6), far = waterMarks("seaFar", 240, 34);
    for (const t of [near, far]) { t.colorSpace = THREE.NoColorSpace; t.anisotropy = 16; t.needsUpdate = true; }
    const blank = new THREE.DataTexture(new Uint8Array([128, 160, 200, 255]), 1, 1); blank.needsUpdate = true;
    this.U = {
      wNearC: { value: new THREE.Color() }, wMidC: { value: new THREE.Color() }, wFarC: { value: new THREE.Color() },
      wCrest: { value: new THREE.Color() }, wTrough: { value: new THREE.Color() }, wGlint: { value: new THREE.Color() }, wFog: { value: new THREE.Color() },
      wShade: { value: new THREE.Vector3(0.5, 0.56, 0.72) }, wNearTex: { value: near }, wFarTex: { value: far }, wTime: { value: 0 },
      wEnv: { value: env ?? blank }, wEnvK: { value: env ? 0.35 : 0 }, wScroll: { value: new THREE.Vector2() },
    };
    const m = new THREE.MeshLambertMaterial({ color: 0xffffff });
    m.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, this.U);
      sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vWP;")
        .replace("#include <project_vertex>", "#include <project_vertex>\nvWP = (modelMatrix * vec4(transformed, 1.0)).xyz;");
      sh.fragmentShader = sh.fragmentShader.replace("#include <common>", WATER_DECL).replace("#include <map_fragment>", WATER_COL)
        .replace("#include <lights_fragment_begin>", "float sunVis = 1.0;\n" + LFB)
        .replace("#include <lights_fragment_end>", "#include <lights_fragment_end>\n  reflectedLight.directDiffuse = diffuseColor.rgb * mix(wShade, vec3(1.0), sunVis);\n  reflectedLight.indirectDiffuse = vec3(0.0);");
    };
    m.customProgramCacheKey = () => "ocean1";
    const g = new THREE.PlaneGeometry(16000, 16000); g.rotateX(-Math.PI / 2);
    this.mesh = new THREE.Mesh(g, m);
    this.mesh.receiveShadow = true;
    parent.add(this.mesh);
  }
}

