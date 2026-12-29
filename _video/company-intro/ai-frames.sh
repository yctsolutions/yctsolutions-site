#!/usr/bin/env bash
# Unpacks build/ai/v1..v3.mp4 (24 fps AI clips made in Canva) to 30 fps frames, played 1.25x so every frame is used once.
set -euo pipefail; cd "$(dirname "$0")/build"
for v in v1 v2 v3; do rm -rf "cap/$v"; mkdir -p "cap/$v"
  ffmpeg -v error -i "ai/$v.mp4" -an -vf "setpts=N/30/TB,crop=iw:iw*9/16,scale=1920:1080:flags=lanczos,unsharp=5:5:0.35" -r 30 -start_number 0 -q:v 2 "cap/$v/f%04d.jpg" & done; wait
c(){ ls "cap/$1" | wc -l; }
echo "const NDC=$(c dc),NCALC=$(c calc),NAI={v1:$(c v1),v2:$(c v2),v3:$(c v3)};" > cap/counts.js; cat cap/counts.js
