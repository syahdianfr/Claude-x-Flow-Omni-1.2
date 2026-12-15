#!/usr/bin/env python3
# Usage: glitch_scan.py video.mp4 shots.json  -- one-frame glitches (mid-shot) and broken first frames at cuts.
# A "cut glitch" listed AT a shot start frame is a broken frame; listed one frame BEFORE a shot start it is a normal cut.
# list one-frame glitches: frames that differ strongly from BOTH neighbours while the neighbours are close-ish to each other
import json, subprocess, sys
import numpy as np
video, shots = sys.argv[1], json.load(open(sys.argv[2]))
W, H = 90, 160
raw = subprocess.run(["ffmpeg", "-v", "error", "-i", video, "-vf", f"scale={W}:{H}", "-f", "rawvideo", "-pix_fmt", "gray", "-"], capture_output=True, check=True).stdout
F = np.frombuffer(raw, np.uint8).reshape(-1, H, W).astype(np.float32)
n = len(F)
d = np.abs(np.diff(F, axis=0)).mean(axis=(1, 2))  # d[i] = |F[i+1]-F[i]|
out = []
for i in range(1, n - 1):
    a, b = d[i - 1], d[i]                       # into i, out of i
    skip = np.abs(F[i + 1] - F[i - 1]).mean()   # neighbours to each other
    if min(a, b) > 12 and min(a, b) > 2.5 * skip:
        out.append((i, round(float(a), 1), round(float(b), 1), round(float(skip), 1)))
starts = [s["a"] for s in shots["shots"]]
print("frames", n)
for i, a, b, s in out:
    print(f"glitch {i}: in {a} out {b} skip {s}  {'shot start' if i in starts else ''}")
# frame 0 vs 1
print("f0 vs f1", round(float(d[0]), 1), "f1 vs f2", round(float(d[1]), 1))
# cut glitches: the first frame of a shot unlike the frames after it
xf = shots.get("xfade", [])
bad = []
for s in shots["shots"]:
    for a in range(max(0, s["a"] - 6), min(n - 2, s["a"] + 2)):
        if d[a] > 8 and d[a] > 4 * (d[a + 1] + 0.5):
            bad.append(a)
print("cut glitches", sorted(set(bad)))
