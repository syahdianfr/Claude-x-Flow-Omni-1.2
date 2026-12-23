#!/bin/sh
# Chrome for `hyperframes render` in Claude Code cloud containers.
#
# HyperFrames starts Chrome with a trimmed environment. That drops
# CHROMIUM_WEBGL_RENDERER, which the container's headless-shell wrapper reads to
# pick its faster SwiftShader build (/opt/swiftshader-llvm-fast); without it the
# 3D draw falls back to Chrome's stock SwiftShader and runs about 3x slower.
# This puts those settings back and starts the same wrapper. Pictures are the
# same; only the speed changes.
#
#   HYPERFRAMES_BROWSER_PATH="$PWD/tools/chrome-render.sh" npx hyperframes render ...
export CHROMIUM_WEBGL_RENDERER="${CHROMIUM_WEBGL_RENDERER:-swiftshader-llvm-fast}"
export SWIFTSHADER_THREADS="${SWIFTSHADER_THREADS:-0}"
exec /opt/pw-browsers/chromium_headless_shell-1243/chrome-headless-shell-linux64/chrome-headless-shell "$@"
