#!/bin/sh
# bundle the three.js world for the page (three + postprocessing come from the sibling Remotion project's node_modules)
cd "$(dirname "$0")"
NM=../../remotion-video/node_modules
NODE_PATH=$NM $NM/.bin/esbuild src/main.ts --bundle --format=iife --target=es2020 --loader:.hdr=binary --loader:.json=json --loader:.jpg=dataurl --loader:.glb=binary \
  --outfile=assets/js/world.js --log-level=warning "$@"
