// Poly Haven CC0 assets embedded in the bundle (no fetch at render time): texture diffuse maps (data URLs, decoded at
// init), simplified GLB models (scripts/fetch_polyhaven.py + the gltf-transform prep) restyled to the two-tone toon
// material so they sit in the cartoon world, and the HDRI used for the sea reflection.
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { HDRLoader } from "three/examples/jsm/loaders/HDRLoader.js";
import { twoTone } from "./shade";
import grass from "../assets/polyhaven/tex/leafy_grass_diff_1k.jpg";
import sgrass from "../assets/polyhaven/tex/sparse_grass_diff_1k.jpg";
import asphalt from "../assets/polyhaven/tex/asphalt_02_diff_1k.jpg";
import stucco from "../assets/polyhaven/tex/white_stucco_diff_1k.jpg";
import sand from "../assets/polyhaven/tex/coast_sand_01_diff_1k.jpg";
import regolith from "../assets/polyhaven/tex/ground_grey_diff_1k.jpg";
import gsand from "../assets/polyhaven/tex/gravelly_sand_diff_1k.jpg";
import concrete from "../assets/polyhaven/tex/concrete_floor_02_diff_1k.jpg";
import lino from "../assets/polyhaven/tex/old_linoleum_flooring_01_diff_1k.jpg";
import corr from "../assets/polyhaven/tex/corrugated_iron_02_diff_1k.jpg";
import plaster from "../assets/polyhaven/tex/painted_plaster_wall_diff_1k.jpg";
import clap from "../assets/polyhaven/tex/white_planks_clean_diff_1k.jpg";
import brick from "../assets/polyhaven/tex/red_brick_03_diff_1k.jpg";
import wood from "../assets/polyhaven/tex/wooden_planks_diff_1k.jpg";
import hdrDay from "../assets/polyhaven/hdri/kloofendal_48d_partly_cloudy_puresky_1k.hdr";
import rock1 from "../assets/models/moon_rock_01.glb";
import rock3 from "../assets/models/moon_rock_03.glb";
import rock5 from "../assets/models/moon_rock_05.glb";
import tv1 from "../assets/models/Television_01.glb";
import tv2 from "../assets/models/television_02.glb";
import fluo from "../assets/models/mounted_fluorescent_lights.glb";
import desk from "../assets/models/metal_office_desk.glb";
import lamp2 from "../assets/models/street_lamp_02.glb";
import clipboard from "../assets/models/clipboard.glb";
import camera from "../assets/models/Camera_01.glb";
import shelves from "../assets/models/steel_frame_shelves_01.glb";
import hydrant from "../assets/models/fire_hydrant.glb";
import bench from "../assets/models/painted_wooden_bench.glb";

const TEX_SRC = { grass, sgrass, asphalt, stucco, sand, regolith, gsand, concrete, lino, corr, plaster, clap, brick, wood };
const MODEL_SRC = { rock1, rock3, rock5, tv1, tv2, fluo, desk, lamp2, clipboard, camera, shelves, hydrant, bench };
export type TexName = keyof typeof TEX_SRC;
export type ModelName = keyof typeof MODEL_SRC;
export const PH = { tex: {} as Record<TexName, THREE.Texture>, model: {} as Record<ModelName, THREE.Object3D>, env: null as THREE.DataTexture | null };

const u8buf = (u8: Uint8Array) => u8.buffer.slice(u8.byteOffset, u8.byteOffset + u8.byteLength) as ArrayBuffer;
const toonMats = new Map<THREE.Material, THREE.Material>();
/** restyle a Poly Haven model: two-tone Lambert with the base-colour map (alpha cut-out kept for leaves), shadows on */
const toonify = (root: THREE.Object3D, sat = 1.0) => {
  root.traverse((o) => {
    const m = o as THREE.Mesh;
    if (!m.isMesh) return;
    const src = m.material as THREE.MeshStandardMaterial;
    let t = toonMats.get(src);
    if (!t) {
      const cut = !!src.map && (src.alphaTest > 0 || src.transparent || src.alphaMap !== null);
      t = twoTone(new THREE.MeshLambertMaterial({ map: src.map ?? null, color: src.color?.clone().multiplyScalar(sat) ?? new THREE.Color(1, 1, 1),
        alphaTest: cut ? 0.5 : 0, side: cut || src.side === THREE.DoubleSide ? THREE.DoubleSide : THREE.FrontSide }));
      if (src.map) src.map.colorSpace = THREE.SRGBColorSpace;
      toonMats.set(src, t);
    }
    m.material = t; m.castShadow = true; m.receiveShadow = true;
  });
  return root;
};

/** ground textures become neutral detail (luminance around 0.82, contrast eased): the tint alone sets the colour, so
 *  Poly Haven's brown leaf litter and warm concrete can be painted cartoon green, cool grey or lunar grey */
const GREY = new Set(["grass", "sgrass", "asphalt", "concrete", "regolith", "lino", "corr", "gsand", "sand"]);
const greyOf = (img: HTMLImageElement) => {
  const c = document.createElement("canvas"); c.width = img.width; c.height = img.height;
  const g = c.getContext("2d")!; g.drawImage(img, 0, 0);
  const d = g.getImageData(0, 0, c.width, c.height), a = d.data;
  let sum = 0; for (let i = 0; i < a.length; i += 4) sum += 0.299 * a[i] + 0.587 * a[i + 1] + 0.114 * a[i + 2];
  const mean = sum / (a.length / 4) || 1;
  for (let i = 0; i < a.length; i += 4) {
    const l = 0.299 * a[i] + 0.587 * a[i + 1] + 0.114 * a[i + 2], v = Math.max(0, Math.min(255, 255 * (0.82 + 0.82 * 0.6 * (l / mean - 1))));
    a[i] = a[i + 1] = a[i + 2] = v;
  }
  g.putImageData(d, 0, 0);
  return c;
};
export const loadAssets = async () => {
  await Promise.all(Object.entries(TEX_SRC).map(([k, url]) => new Promise<void>((res) => {
    const img = new Image();
    img.onload = () => { const t = new THREE.Texture(GREY.has(k) ? greyOf(img) : img); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; t.needsUpdate = true; PH.tex[k as TexName] = t; res(); };
    img.onerror = () => res();
    img.src = url as unknown as string;
  })));
  const gl = new GLTFLoader();
  await Promise.all(Object.entries(MODEL_SRC).map(async ([k, bin]) => {
    try { const g = await gl.parseAsync(u8buf(bin as unknown as Uint8Array), ""); PH.model[k as ModelName] = toonify(g.scene); }
    catch (e) { console.warn("model", k, (e as Error).message); PH.model[k as ModelName] = new THREE.Group(); }
  }));
  try {
    const tex = new HDRLoader().parse(u8buf(hdrDay as unknown as Uint8Array));
    const dt = new THREE.DataTexture(tex.data as Uint16Array, tex.width, tex.height, THREE.RGBAFormat, tex.type);
    dt.mapping = THREE.EquirectangularReflectionMapping; dt.minFilter = THREE.LinearFilter; dt.magFilter = THREE.LinearFilter; dt.generateMipmaps = false; dt.needsUpdate = true;
    PH.env = dt;
  } catch { PH.env = null; }
};
/** a placed copy of a Poly Haven model (shares geometry + materials), uniform scale s, yaw */
export const place = (name: ModelName, parent: THREE.Object3D, x: number, y: number, z: number, s = 1, yaw = 0) => {
  const c = PH.model[name].clone(true);
  c.position.set(x, y, z); c.scale.setScalar(s); c.rotation.y = yaw; parent.add(c);
  return c;
};
/** tiled two-tone material from a Poly Haven texture (repeat in world metres via geometry UVs / rep) */
const texMats = new Map<string, THREE.Material>();
export const phMat = (name: TexName, rx = 1, ry = 1, tint = "#ffffff", side: THREE.Side = THREE.FrontSide) => {
  const key = `${name}|${rx}|${ry}|${tint}|${side}`;
  let m = texMats.get(key);
  if (!m) {
    const t = PH.tex[name]?.clone(); if (t) { t.repeat.set(rx, ry); t.needsUpdate = true; }
    m = twoTone(new THREE.MeshLambertMaterial({ map: t ?? null, color: tint, side }));
    texMats.set(key, m);
  }
  return m;
};
