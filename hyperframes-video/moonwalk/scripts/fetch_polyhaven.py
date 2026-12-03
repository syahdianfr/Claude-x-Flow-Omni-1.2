# Download the CC0 Poly Haven assets this short uses (https://polyhaven.com, all CC0) into assets/polyhaven/:
# HDRIs (1k .hdr), texture diffuse maps (1k jpg) and models (1k glTF + bin + textures). Writes CREDITS.md.
import json, os, sys, urllib.request
ROOT = os.environ.get("PH_ROOT", os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "assets", "polyhaven"))
HDRIS = ["kloofendal_48d_partly_cloudy_puresky"]
TEX = ["leafy_grass", "sparse_grass", "asphalt_02", "white_stucco", "coast_sand_01", "ground_grey", "gravelly_sand", "concrete_floor_02",
       "old_linoleum_flooring_01", "corrugated_iron_02", "painted_plaster_wall", "white_planks_clean", "red_brick_03", "wooden_planks"]
MODELS = ["moon_rock_01", "moon_rock_03", "moon_rock_05", "Television_01", "television_02", "mounted_fluorescent_lights", "metal_office_desk",
          "street_lamp_02", "clipboard", "Camera_01", "steel_frame_shelves_01", "fire_hydrant", "painted_wooden_bench"]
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
