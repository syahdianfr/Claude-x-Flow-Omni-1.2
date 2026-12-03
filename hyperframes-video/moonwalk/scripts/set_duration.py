# Sync every duration in the HyperFrames files to the VO timing (assets/data/sentences.json): the root, the world host,
# the audio clip and the world stage get TOTAL/30 s (same rule as src/story.ts), and render_chunks.sh gets six even
# chunk edges on frame boundaries.
import json, math, os, re
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
st = json.load(open(os.path.join(ROOT, "assets/data/sentences.json")))
total = math.ceil((st[-1]["e"] + 0.9) * 30)
dur = f"{total / 30:.4f}".rstrip("0").rstrip(".")
def edit(rel, fn):
    p = os.path.join(ROOT, rel); s = open(p).read(); n = fn(s); open(p, "w").write(n)
edit("index.html", lambda s: re.sub(r'data-duration="[0-9.]+"', f'data-duration="{dur}"', s).replace("<title>What If Britain Won</title>", "<title>Walked to the Moon</title>"))
edit("compositions/world.html", lambda s: re.sub(r'(id="world-stage"[^>]*data-duration=")[0-9.]+', rf'\g<1>{dur}', s))
edges = [round(total * k / 6) / 30 for k in range(7)]
es = " ".join(f"{e:.4f}".rstrip("0").rstrip(".") if e else "0" for e in edges)
edit("scripts/render_chunks.sh", lambda s: re.sub(r"EDGES=\([^)]*\)", f"EDGES=({es})", s).replace("what_if_britain_won_2k", "walked_to_the_moon_2k"))
print("TOTAL", total, "frames =", dur, "s; edges", es)
