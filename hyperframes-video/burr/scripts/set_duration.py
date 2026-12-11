# Sync every duration in the HyperFrames files to the VO timing (assets/data/sentences.json): the root, the world host,
# the audio clip and the world stage get TOTAL/30 s (same rule as src/story.ts), and render_chunks.sh gets ~5.3 s
# chunk edges on frame boundaries.
import json, math, os, re
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
st = json.load(open(os.path.join(ROOT, "assets/data/sentences.json")))
total = math.ceil((st[-1]["e"] + 1.2) * 30)
dur = f"{total / 30:.4f}".rstrip("0").rstrip(".")
def edit(rel, fn):
    p = os.path.join(ROOT, rel); s = open(p).read(); n = fn(s); open(p, "w").write(n)
edit("index.html", lambda s: re.sub(r'data-duration="[0-9.]+"', f'data-duration="{dur}"', s))
edit("compositions/world.html", lambda s: re.sub(r'(id="world-stage"[^>]*data-duration=")[0-9.]+', rf'\g<1>{dur}', s))
NC = max(6, round(total / 160)); edges = [round(total * k / NC) / 30 for k in range(NC + 1)]   # ~5.3 s chunks
es = " ".join(f"{e:.4f}".rstrip("0").rstrip(".") if e else "0" for e in edges)
edit("scripts/render_chunks.sh", lambda s: re.sub(r"EDGES=\([^)]*\)", f"EDGES=({es})", s))
print("TOTAL", total, "frames =", dur, "s; edges", es)
