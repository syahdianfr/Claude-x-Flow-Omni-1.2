// Material library with one switch for the build pass:
//   blockout  - grey primitives standing in for each part (layout only)
//   model     - the real geometry, every surface the same grey clay
//   color     - flat base colours, no maps, no shine
//   texture   - base colours plus Poly Haven maps and code-drawn markings
//   materials - full PBR: metal, roughness, clearcoat paint, rubber, light
// Every model module asks the library for its materials by name, so the
// model, color, texture and materials passes render the very same geometry.
import * as THREE from "three";

export const PASSES = ["blockout", "model", "color", "texture", "materials"];
const CLAY = "#bdbfc2";

export function readPass() {
  // ?pass=model in the page address overrides it, for quick previews
  let pass = new URLSearchParams(location.search).get("pass") || undefined;
  if (!pass) {
    try {
      pass = window.__hyperframes?.getVariables?.()?.pass;
    } catch {
      pass = undefined;
    }
  }
  if (!pass) {
    try {
      const vars = JSON.parse(document.documentElement.dataset.compositionVariables || "[]");
      pass = vars.find((v) => v.id === "pass")?.default;
    } catch {
      pass = undefined;
    }
  }
  return PASSES.includes(pass) ? pass : "materials";
}

// Poly Haven texture sets (CC0), 1k JPGs in assets/tex, and the maps used of each
const PH_SETS = {
  wood_table_001: ["diff", "nor_gl", "rough"], // the case
  olive_veneer: ["diff", "nor_gl", "rough"], // the hand and forearm
  leather_red_03: ["nor_gl", "rough"], // the desk's inlay
};

// Where a cutaway plane slices a solid, its inside shows as a flat section
// colour (the back faces of the casting), as in a technical cutaway drawing.
export function addSection(material, color) {
  const c = new THREE.Color(color);
  const v = `vec3(${c.r.toFixed(4)}, ${c.g.toFixed(4)}, ${c.b.toFixed(4)})`;
  material.side = THREE.DoubleSide;
  material.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      "#include <opaque_fragment>",
      `#include <opaque_fragment>\nif (!gl_FrontFacing) gl_FragColor = vec4(${v} * (0.82 + 0.18 * normalize(vViewPosition).y * -1.0), 1.0);`,
    );
  };
  material.customProgramCacheKey = () => `section:${v}`;
}

export async function createLibrary(pass, renderer) {
  const aniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  const usesMaps = pass === "texture" || pass === "materials";
  const pbr = pass === "materials";
  const ph = {};
  if (usesMaps) {
    const loader = new THREE.TextureLoader();
    await Promise.all(
      Object.entries(PH_SETS).flatMap(([id, kinds]) =>
        kinds.map(async (kind) => {
          const t = await loader.loadAsync(`assets/tex/${id}_${kind}_1k.jpg`);
          t.wrapS = t.wrapT = THREE.RepeatWrapping;
          t.anisotropy = aniso;
          if (kind === "diff") t.colorSpace = THREE.SRGBColorSpace;
          (ph[id] ??= {})[kind] = t;
        }),
      ),
    );
  }

  const repeated = (tex, repeat) => {
    const t = tex.clone();
    t.repeat.set(repeat[0], repeat[1]);
    t.needsUpdate = true;
    return t;
  };

  const lib = { pass, usesMaps, pbr, m: {} };

  // A texture drawn in code (markings, tread). Returned in every pass;
  // materials only use it from the texture pass on.
  lib.canvas = (w, h, draw, { srgb = true, repeat = null } = {}) => {
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    draw(c.getContext("2d"), w, h);
    const t = new THREE.CanvasTexture(c);
    if (srgb) t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = aniso;
    if (repeat) {
      t.wrapS = t.wrapT = THREE.RepeatWrapping;
      t.repeat.set(repeat[0], repeat[1]);
    }
    return t;
  };

  lib.make = (name, spec = {}) => {
    if (lib.m[name]) return lib.m[name];
    const glass = !!spec.glass;
    const p = { side: spec.side ?? THREE.FrontSide };
    if (spec.clip) Object.assign(p, { clippingPlanes: spec.clip, clipIntersection: true }); // cut away only where every plane cuts
    let mat;
    if (pass === "blockout" || pass === "model") {
      Object.assign(p, { color: spec.clay ?? CLAY, roughness: 0.85, metalness: 0 });
      if (glass || spec.opacity < 1) Object.assign(p, { transparent: true, opacity: glass ? 0.28 : spec.opacity, depthWrite: false });
      mat = new THREE.MeshStandardMaterial(p);
    } else if (pass === "color") {
      Object.assign(p, { color: spec.flat ?? spec.color ?? "#888888", roughness: 0.8, metalness: 0 });
      if (glass || spec.opacity < 1) Object.assign(p, { transparent: true, opacity: glass ? 0.32 : spec.opacity, depthWrite: false });
      mat = new THREE.MeshStandardMaterial(p);
    } else {
      p.color = spec.color ?? "#888888";
      if (spec.map) p.map = spec.map;
      if (spec.ph && ph[spec.ph.id]) {
        const set = ph[spec.ph.id];
        const rep = spec.ph.repeat ?? [1, 1];
        if (spec.ph.diffuse && set.diff) p.map = repeated(set.diff, rep);
        p.normalMap = repeated(set.nor_gl, rep);
        p.normalScale = new THREE.Vector2(spec.ph.normal ?? 1, spec.ph.normal ?? 1);
        if (spec.ph.rough !== false) p.roughnessMap = repeated(set.rough, rep);
      }
      if (spec.normalMap) {
        p.normalMap = spec.normalMap;
        p.normalScale = new THREE.Vector2(spec.normalScale ?? 1, spec.normalScale ?? 1);
      }
      if (spec.bumpMap) {
        p.bumpMap = spec.bumpMap;
        p.bumpScale = spec.bumpScale ?? 1;
      }
      if (spec.roughnessMap) p.roughnessMap = spec.roughnessMap;
      if (spec.alphaMap) p.alphaMap = spec.alphaMap;
      if (!pbr) {
        Object.assign(p, { roughness: 0.8, metalness: 0 });
        if (glass || spec.opacity < 1 || spec.alphaMap) Object.assign(p, { transparent: true, opacity: glass ? 0.32 : spec.opacity ?? 1, depthWrite: false });
        mat = new THREE.MeshStandardMaterial(p);
      } else {
        Object.assign(p, {
          roughness: spec.rough ?? 0.6,
          metalness: spec.metal ?? 0,
          envMapIntensity: spec.env ?? 1,
        });
        if (spec.emissive) {
          p.emissive = new THREE.Color(spec.emissive);
          p.emissiveIntensity = spec.emissiveIntensity ?? 0;
        }
        if (glass || spec.opacity < 1 || spec.alphaMap) {
          Object.assign(p, { transparent: true, opacity: spec.opacity ?? 0.2, depthWrite: spec.depthWrite ?? false });
        }
        if (spec.physical || glass) {
          if (spec.clearcoat != null) p.clearcoat = spec.clearcoat;
          if (spec.clearcoatRough != null) p.clearcoatRoughness = spec.clearcoatRough;
          if (spec.ior != null) p.ior = spec.ior;
          if (spec.specularIntensity != null) p.specularIntensity = spec.specularIntensity;
          mat = new THREE.MeshPhysicalMaterial(p);
        } else {
          mat = new THREE.MeshStandardMaterial(p);
        }
      }
    }
    if (spec.section) addSection(mat, pass === "blockout" || pass === "model" ? "#8d9095" : spec.sectionColor ?? "#b5452f");
    if (spec.polygonOffset) {
      mat.polygonOffset = true;
      mat.polygonOffsetFactor = -1;
      mat.polygonOffsetUnits = -1;
    }
    if (spec.clip) mat.clipShadows = true; // the half that is cut away must not shade the inside
    mat.name = name;
    mat.userData.env = spec.env ?? 0.7;
    lib.m[name] = mat;
    return mat;
  };

  return lib;
}

// A see-through ghost: a soft rim light along the edges of a part that has
// been cut away. `plane` keeps the ghost on the side the solid part has left.
export function ghostMaterial(plane, color = "#9cc8ff") {
  return new THREE.ShaderMaterial({
    uniforms: { uColor: { value: new THREE.Color(color) }, uOpacity: { value: 0.0 } },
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
      uniform float uOpacity;
      varying vec3 vN;
      varying vec3 vV;
      void main() {
        #include <clipping_planes_fragment>
        float f = 1.0 - abs(dot(normalize(vN), normalize(vV)));
        f = pow(clamp(f, 0.0, 1.0), 3.0);
        gl_FragColor = vec4(uColor * (0.2 + 0.9 * f), uOpacity * (0.05 + 0.6 * f));
      }`,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    clipping: true,
    clippingPlanes: plane ? [plane] : [],
    fog: false,
  });
}
