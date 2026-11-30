# Download the CC0 Poly Haven assets this short uses (https://polyhaven.com, all CC0) into assets/polyhaven/:
# HDRIs (1k .hdr), texture diffuse maps (1k jpg) and models (1k glTF + bin + textures). Writes CREDITS.md.
import json, os, sys, urllib.request
ROOT = os.environ.get("PH_ROOT", os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "assets", "polyhaven"))
HDRIS = ["kloofendal_48d_partly_cloudy_puresky"]
TEX = ["red_brick_03", "cobblestone_floor_01", "snow_02", "roof_slates_02", "white_planks_clean", "asphalt_02", "grass_path_2",
       "forest_ground_04", "white_stucco", "sparse_grass", "wooden_planks", "brown_planks_05", "leafy_grass", "dark_rock", "forest_leaves_02", "coast_sand_01"]
MODELS = ["street_lamp_01", "wooden_lantern_01", "wooden_bucket_01", "barrel_03", "fir_tree_01", "pine_tree_01", "tree_stump_01",
          "painted_wooden_bench", "fire_hydrant", "spinning_wheel_01", "Rockingchair_01", "wooden_crate_02", "wooden_barrels_01", "wooden_crate_01", "cannon_01",
          "shrub_01", "rock_moss_set_02", "modular_wooden_pier"]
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
