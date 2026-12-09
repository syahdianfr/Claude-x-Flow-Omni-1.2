#!/bin/bash
# Final 2K render (1440x2560, 30 fps) through HyperFrames in resumable chunks, then concat + mux the mix.
# Usage: scripts/render_chunks.sh [first_chunk [end_chunk]]   (chunks that already exist are skipped; the final
# concat + mux runs once every chunk exists)
set -u
cd "$(dirname "$0")/.."
HF="node $(cd ../.. && pwd)/.claude/skills/hyperframes/scripts/plugin-cli.mjs --cli-version 0.9.104"
OUT=renders/chunks; mkdir -p "$OUT"
# ~5.3 s chunks so a container restart loses little work
EDGES=(0 5.3333 10.6667 16 21.3333 26.6667 32 37.3333 42.6667 48 53.3333 58.6667 64 69.2667)
LAST=$((${#EDGES[@]}-1)); END=${2:-$LAST}
for ((i=${1:-0}; i<END; i++)); do
  f=$OUT/c$(printf %02d $i).mp4
  [ -s "$f" ] && { echo "skip $f"; continue; }
  echo "chunk $i: ${EDGES[$i]} - ${EDGES[$i+1]}  $(date +%T)"
  $HF render --quality delivery --crf 16 --workers 2 --start ${EDGES[$i]} --end ${EDGES[$i+1]} -o "$f.tmp.mp4" \
    --player-ready-timeout 300000 --protocol-timeout 600000 > "$OUT/c$i.log" 2>&1 && mv "$f.tmp.mp4" "$f" || { echo "chunk $i FAILED"; tail -5 "$OUT/c$i.log"; exit 1; }
  # a blank render (world never drawn) encodes to ~300 KB per chunk; a real 2K chunk is many MB: stop early
  [ $(stat -c %s "$f") -gt 2000000 ] || { echo "chunk $i is suspiciously small (blank frames?)"; mv "$f" "$f.blank"; exit 1; }
  grep -E "rendered in" "$OUT/c$i.log"
done
for ((i=0; i<LAST; i++)); do [ -s "$OUT/c$(printf %02d $i).mp4" ] || { echo "chunks missing: not muxing yet"; exit 0; }; done
ls $OUT/c[0-9]*.mp4 | sed 's/^/file /;s/file renders\/chunks\//file /' > $OUT/list.txt
( cd $OUT && ffmpeg -v error -y -f concat -safe 0 -i list.txt -map 0:v:0 -c copy video.mp4 )
ffmpeg -v error -y -i $OUT/video.mp4 -i assets/audio/mix.wav -map 0:v:0 -map 1:a:0 -c:v copy -c:a aac -b:a 256k -shortest renders/mouldy_melon_2k.mp4
ffprobe -v error -show_entries stream=codec_type,width,height,nb_frames:format=duration -of compact renders/mouldy_melon_2k.mp4
echo "Render complete $(date +%T)"
