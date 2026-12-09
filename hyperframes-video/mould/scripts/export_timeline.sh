#!/bin/sh
# writes assets/data/timeline.json (shot spans, walker timings, word times) for shorts/electric/audio
cd "$(dirname "$0")/.."
NM=../../remotion-video/node_modules
$NM/.bin/esbuild scripts/export_timeline.ts --bundle --platform=node --format=cjs --loader:.json=json --outfile=/tmp/claude-0/export_timeline.cjs --log-level=warning && node /tmp/claude-0/export_timeline.cjs > assets/data/timeline.json && echo "timeline.json written"
