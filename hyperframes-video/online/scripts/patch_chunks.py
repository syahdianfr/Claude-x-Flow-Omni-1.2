#!/usr/bin/env python3
"""Patch finished HyperFrames render chunks without breaking the lossless concat.

Usage: patch_chunks.py spec.json

spec = {
  "chunks": ["renders/chunks/c00.mp4", ...],     # rendered chunks, in order (paths relative to the spec's "root")
  "root": "hyperframes-video/cloves",            # optional, default: cwd
  "hold": [114, 646, ...],                       # global frames to replace with the next frame (a one-frame hold)
  "splice": [{"from": 805, "to": 877, "file": "/abs/seg10.mp4", "file_frame0": 795}],  # global frames a..b (incl.)
                                                 # taken from a segment render whose frame 0 is global frame file_frame0
  "out_dir": "renders/chunks_fixed",             # patched chunks are written here; untouched ones are copied
  "video": "renders/chunks_fixed/video.mp4",     # concat of all chunks (stream copy)
  "mix": "assets/audio/mix.wav", "final": "renders/x_2k.mp4"   # optional mux
}

Only chunks with edits are re-encoded, with the x264 options HyperFrames uses (read from the chunk's SEI), and the
SPS/PPS of every output chunk is checked against chunk 0's original before the stream-copy concat.
"""
import json, os, re, shutil, subprocess, sys

X264 = ["-c:v", "libx264", "-preset", "fast", "-profile:v", "high", "-bf", "0", "-crf", "16",
        "-x264-params", "aq-mode=3:aq-strength=0.8:threads=2:lookahead-threads=1", "-pix_fmt", "yuv420p",
        "-color_primaries", "bt709", "-color_trc", "bt709", "-colorspace", "bt709", "-video_track_timescale", "15360", "-r", "30"]


def run(cmd):
    subprocess.run(cmd, check=True)


def nframes(f):
    out = subprocess.run(["ffprobe", "-v", "error", "-select_streams", "v", "-count_frames", "-show_entries",
                          "stream=nb_read_frames", "-of", "csv=p=0", f], check=True, capture_output=True, text=True).stdout
    return int(out.strip())


def headers(f):
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", f, "-map", "0:v:0", "-c", "copy", "-bsf:v", "h264_mp4toannexb",
                          "-frames:v", "1", "-f", "h264", "-"], check=True, capture_output=True).stdout
    return [p.hex() for p in re.split(b"\x00\x00\x00\x01|\x00\x00\x01", raw) if p and (p[0] & 31) in (7, 8)]


def main():
    spec = json.load(open(sys.argv[1]))
    os.chdir(spec.get("root", "."))
    chunks = spec["chunks"]
    counts = [nframes(c) for c in chunks]
    starts = [sum(counts[:i]) for i in range(len(chunks))]
    total = sum(counts)
    print("chunks", counts, "total", total)

    def loc(g):  # global frame -> (file, local frame)
        for i in range(len(chunks) - 1, -1, -1):
            if g >= starts[i]:
                return chunks[i], g - starts[i]
        raise ValueError(g)

    # source of every global frame
    src = [loc(g) for g in range(total)]
    for s in spec.get("splice", []):
        for g in range(s["from"], s["to"] + 1):
            src[g] = (s["file"], g - s["file_frame0"])
    for g in spec.get("hold", []):
        src[g] = src[g + 1]

    ref = headers(chunks[0])
    out_dir = spec["out_dir"]
    os.makedirs(out_dir, exist_ok=True)
    outs = []
    for i, c in enumerate(chunks):
        mine = src[starts[i]:starts[i] + counts[i]]
        dst = os.path.join(out_dir, os.path.basename(c))
        outs.append(dst)
        if all(f == c and k == j for j, (f, k) in enumerate(mine)):
            shutil.copyfile(c, dst)
            print(f"{c}: unchanged")
            continue
        # contiguous runs of (file, first, last)
        runs = []
        for f, k in mine:
            if runs and runs[-1][0] == f and runs[-1][2] == k - 1:
                runs[-1][2] = k
            else:
                runs.append([f, k, k])
        files = sorted({r[0] for r in runs}, key=lambda f: (f != c, f))
        idx = {f: n for n, f in enumerate(files)}
        parts = [f"[{idx[f]}:v]trim=start_frame={a}:end_frame={b + 1},setpts=PTS-STARTPTS[r{n}]" for n, (f, a, b) in enumerate(runs)]
        graph = ";".join(parts) + ";" + "".join(f"[r{n}]" for n in range(len(runs))) + f"concat=n={len(runs)}:v=1:a=0[c];[c]setpts=N/(30*TB)[v]"  # one-frame runs carry no duration: renumber or they collide and drop
        cmd = ["ffmpeg", "-v", "error", "-y"]
        for f in files:
            cmd += ["-i", f]
        cmd += ["-filter_complex", graph, "-map", "[v]", "-map", "0:a:0?", *X264, "-c:a", "copy", dst]
        run(cmd)
        n = nframes(dst)
        assert n == counts[i], (dst, n, counts[i])
        print(f"{c}: re-encoded from {len(runs)} runs -> {dst} ({n} frames)")
    for o in outs:
        assert headers(o) == ref, f"SPS/PPS of {o} differ from {chunks[0]}: stream-copy concat would break"
    print("headers match")
    lst = os.path.join(out_dir, "list.txt")
    with open(lst, "w") as fh:
        for o in outs:
            fh.write(f"file '{os.path.abspath(o)}'\n")
    run(["ffmpeg", "-v", "error", "-y", "-f", "concat", "-safe", "0", "-i", lst, "-map", "0:v:0", "-c", "copy", spec["video"]])
    print("video", spec["video"], nframes(spec["video"]), "frames")
    if spec.get("mix"):
        run(["ffmpeg", "-v", "error", "-y", "-i", spec["video"], "-i", spec["mix"], "-map", "0:v:0", "-map", "1:a:0", "-c:v", "copy",
             "-c:a", "aac", "-b:a", "256k", "-shortest", spec["final"]])
        print("final", spec["final"])


if __name__ == "__main__":
    main()
