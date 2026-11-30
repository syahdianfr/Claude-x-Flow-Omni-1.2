// Poly Haven CC0 assets embedded in the bundle (no fetch at render time): texture diffuse maps (data URLs, decoded at
// init), simplified GLB models (scripts/fetch_polyhaven.py + the gltf-transform prep) restyled to the two-tone toon
// material so they sit in the cartoon world, and the HDRI used for the sea reflection.
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { HDRLoader } from "three/examples/jsm/loaders/HDRLoader.js";
import { twoTone } from "./shade";
import brick from "../assets/polyhaven/tex/red_brick_03_diff_1k.jpg";
import cobble from "../assets/polyhaven/tex/cobblestone_floor_01_diff_1k.jpg";
import snow from "../assets/polyhaven/tex/snow_02_diff_1k.jpg";
import slate from "../assets/polyhaven/tex/roof_slates_02_diff_1k.jpg";
import clap from "../assets/polyhaven/tex/white_planks_clean_diff_1k.jpg";
import asphalt from "../assets/polyhaven/tex/asphalt_02_diff_1k.jpg";
import path from "../assets/polyhaven/tex/grass_path_2_diff_1k.jpg";
import forest from "../assets/polyhaven/tex/forest_ground_04_diff_1k.jpg";
import stucco from "../assets/polyhaven/tex/white_stucco_diff_1k.jpg";
import sgrass from "../assets/polyhaven/tex/sparse_grass_diff_1k.jpg";
import wood from "../assets/polyhaven/tex/wooden_planks_diff_1k.jpg";
import planks from "../assets/polyhaven/tex/brown_planks_05_diff_1k.jpg";
import grass from "../assets/polyhaven/tex/leafy_grass_diff_1k.jpg";
import rock from "../assets/polyhaven/tex/dark_rock_diff_1k.jpg";
import leaves from "../assets/polyhaven/tex/forest_leaves_02_diff_1k.jpg";
import sand from "../assets/polyhaven/tex/coast_sand_01_diff_1k.jpg";
import hdrDay from "../assets/polyhaven/hdri/kloofendal_48d_partly_cloudy_puresky_1k.hdr";
import lamp from "../assets/models/street_lamp_01.glb";
import lantern from "../assets/models/wooden_lantern_01.glb";
import bucket from "../assets/models/wooden_bucket_01.glb";
import barrel3 from "../assets/models/barrel_03.glb";
import fir from "../assets/models/fir_tree_01.glb";
import pine from "../assets/models/pine_tree_01.glb";
import stump from "../assets/models/tree_stump_01.glb";
import bench from "../assets/models/painted_wooden_bench.glb";
import hydrant from "../assets/models/fire_hydrant.glb";
import wheel from "../assets/models/spinning_wheel_01.glb";
import rocker from "../assets/models/Rockingchair_01.glb";
import crate2 from "../assets/models/wooden_crate_02.glb";
import barrels from "../assets/models/wooden_barrels_01.glb";
import crate from "../assets/models/wooden_crate_01.glb";
import cannon from "../assets/models/cannon_01.glb";
import shrub1 from "../assets/models/shrub_01.glb";
import mossRocks from "../assets/models/rock_moss_set_02.glb";
import pierM from "../assets/models/modular_wooden_pier.glb";

const TEX_SRC = { brick, cobble, snow, slate, clap, asphalt, path, forest, stucco, sgrass, wood, planks, grass, rock, leaves, sand };
const MODEL_SRC = { lamp, lantern, bucket, barrel3, fir, pine, stump, bench, hydrant, wheel, rocker, crate2, barrels, crate, cannon, shrub1, mossRocks, pierM };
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

export const loadAssets = async () => {
  await Promise.all(Object.entries(TEX_SRC).map(([k, url]) => new Promise<void>((res) => {
    const img = new Image();
    img.onload = () => { const t = new THREE.Texture(img); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; t.needsUpdate = true; PH.tex[k as TexName] = t; res(); };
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
