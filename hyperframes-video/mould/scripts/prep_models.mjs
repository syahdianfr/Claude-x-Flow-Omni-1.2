// Poly Haven glTF -> light GLB for software-GL cartoon rendering: keep only the base-colour texture, weld,
// simplify to a triangle budget (meshoptimizer), prune; write assets/models/<id>.glb
import { NodeIO } from "@gltf-transform/core";
import { ALL_EXTENSIONS } from "@gltf-transform/extensions";
import { weld, simplify, prune, dedup } from "@gltf-transform/functions";
import { MeshoptSimplifier } from "meshoptimizer";
import fs from "node:fs"; import path from "node:path";
const src = process.argv[2], out = process.argv[3], budget = { island_tree_01: 9000, island_tree_02: 9000, coast_rocks_01: 2500, coast_rocks_02: 3000, shrub_01: 4000, rock_moss_set_01: 4000, treasure_chest: 6000, modular_wooden_pier: 8000, cannon_01: 5000, moon_rock_01: 3000, moon_rock_03: 3000, moon_rock_05: 3000, Television_01: 4000, television_02: 4000, metal_office_desk: 3000, steel_frame_shelves_01: 3000, Camera_01: 3000, street_lamp_01: 3000, Barrel_01: 2000, wooden_crate_01: 1200, wooden_ladder: 1500, metal_toolbox: 2000, wooden_bucket_01: 2000, cement_bag: 1500, WoodenChair_01: 2500, caged_hanging_light: 1500, sledgehammer_01: 1000, fire_hydrant: 3000, painted_wooden_bench: 3000, clipboard: 1500, bar_chair_round_01: 1500, hanging_picture_frame_01: 600, magnifying_glass_01: 800, potted_plant_01: 2500, vintage_video_camera: 2000, desk_lamp_arm_01: 1500, Shelf_01: 1200 };
await MeshoptSimplifier.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
fs.mkdirSync(out, { recursive: true });
for (const id of fs.readdirSync(src)) {
  const doc = await io.read(path.join(src, id, `${id}_1k.gltf`));
  for (const m of doc.getRoot().listMaterials()) { m.setNormalTexture(null); m.setMetallicRoughnessTexture(null); m.setOcclusionTexture(null); m.setEmissiveTexture(null); }
  let tris = 0; for (const me of doc.getRoot().listMeshes()) for (const p of me.listPrimitives()) tris += (p.getIndices()?.getCount() ?? p.getAttribute("POSITION").getCount()) / 3;
  const target = budget[id] ?? 1e9, ratio = Math.min(1, target / tris);
  await doc.transform(dedup(), weld(), ...(ratio < 1 ? [simplify({ simplifier: MeshoptSimplifier, ratio, error: 0.02 })] : []), prune());
  let t2 = 0; for (const me of doc.getRoot().listMeshes()) for (const p of me.listPrimitives()) t2 += (p.getIndices()?.getCount() ?? p.getAttribute("POSITION").getCount()) / 3;
  await io.write(path.join(out, `${id}.glb`), doc);
  console.log(id, Math.round(tris), "->", Math.round(t2), (fs.statSync(path.join(out, `${id}.glb`)).size / 1e6).toFixed(2) + "MB");
}
