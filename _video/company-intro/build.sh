#!/usr/bin/env bash
# Builds yct-intro-ko.mp4 (1080p, 47 s). Needs python3+numpy+Pillow, node+playwright, ffmpeg, npm.
# Preview without rendering: open index.html#play after the first two steps.
set -euo pipefail
cd "$(dirname "$0")"; mkdir -p build/fonts
if [ ! -f build/fonts/Pretendard-Bold.woff2 ]; then
  (cd build && npm pack pretendard --silent && tar xzf pretendard-*.tgz && rm pretendard-*.tgz)
  cp build/package/dist/web/static/woff2/Pretendard-{Medium,Bold,ExtraBold}.woff2 build/fonts/; rm -rf build/package
fi
python3 prep.py build
rm -rf build/frames; node render.js build/frames
# last 47 s of the theme song, so the music ends naturally with the closing card
ffmpeg -v error -y -framerate 30 -i build/frames/f%05d.jpg -ss 123.80 -t 47 -i ../../audio/yct-theme.m4a \
  -af "afade=t=in:d=0.1,afade=t=out:st=46.2:d=0.8,loudnorm=I=-15:TP=-1.5:LRA=11,aresample=48000" \
  -vf "scale=out_color_matrix=bt709:out_range=tv,format=yuv420p" -colorspace bt709 -color_primaries bt709 -color_trc bt709 \
  -c:v libx264 -preset slow -crf 19 -c:a aac -b:a 192k -movflags +faststart -t 47 build/yct-intro-ko.mp4
rm -rf build/frames
