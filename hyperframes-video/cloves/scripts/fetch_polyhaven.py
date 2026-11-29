# Download the CC0 Poly Haven assets this short uses (https://polyhaven.com, all CC0) into assets/polyhaven/:
# HDRIs (1k .hdr), texture diffuse maps (1k jpg) and models (1k glTF + bin + textures). Writes CREDITS.md.
import json, os, sys, urllib.request
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "assets", "polyhaven")
HDRIS = ["kloofendal_48d_partly_cloudy_puresky", "golden_bay", "kiara_8_sunset", "dikhololo_night", "chinese_garden"]
TEX = ["thatch_roof_angled", "bamboo_wall", "coral_fort_wall_01", "coast_sand_01", "brown_planks_05", "palm_tree_bark",
       "forest_leaves_02", "leafy_grass", "dark_rock", "clay_roof_tiles", "volcanic_rock_tiles", "wooden_planks"]
MODELS = ["cannon_01", "treasure_chest", "wicker_basket_01", "wicker_basket_02", "brass_pot_01", "ceramic_pot", "chinese_tea_table",
          "chinese_stool", "chinese_console_table", "coast_rocks_01", "coast_rocks_02", "island_tree_01", "island_tree_02",
          "modular_wooden_pier", "wooden_barrels_01", "wooden_crate_01", "shrub_01", "shrub_02", "fern_02", "planter_pot_clay", "rock_moss_set_01"]
UA = {"User-Agent": "Mozilla/5.0 (asset-fetch for a CC0 animation project)"}
api = lambda p: json.load(urllib.request.urlopen(urllib.request.Request("https://api.polyhaven.com/" + p, headers=UA), timeout=60))
def get(url, path):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    if os.path.exists(path) and os.path.getsize(path) > 0: return
    with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=120) as r, open(path, "wb") as f: f.write(r.read())
credits = ["# Poly Haven assets (CC0, https://polyhaven.com)", ""]
for h in HDRIS:
    f = api("files/" + h)["hdri"]["1k"]["hdr"]; get(f["url"], f"{ROOT}/hdri/{h}_1k.hdr"); credits.append(f"- HDRI {h}: https://polyhaven.com/a/{h}")
for t in TEX:
    fs = api("files/" + t); d = fs.get("Diffuse") or fs.get("diffuse") or fs.get("Color")
    get(d["1k"]["jpg"]["url"], f"{ROOT}/tex/{t}_diff_1k.jpg"); credits.append(f"- texture {t}: https://polyhaven.com/a/{t}")
for m in MODELS:
    g = api("files/" + m)["gltf"]["1k"]["gltf"]
    get(g["url"], f"{ROOT}/models/{m}/{m}_1k.gltf")
    for rel, inc in g.get("include", {}).items(): get(inc["url"], f"{ROOT}/models/{m}/{rel}")
    credits.append(f"- model {m}: https://polyhaven.com/a/{m}")
    print("model", m, flush=True)
open(f"{ROOT}/CREDITS.md", "w").write("\n".join(credits) + "\n")
print("done")
