#!/usr/bin/env bash
# Builds yct-intro-ko-<voice>.mp4 (1080p, 62.6 s). Usage: ./build.sh [F1|M1]
# Needs python3+numpy+Pillow, node+playwright, ffmpeg, npm, and `pip install supertonic soundfile` for the narration.
set -euo pipefail
cd "$(dirname "$0")"; mkdir -p build/fonts build/nar; V=${1:-F1}
if [ ! -f build/fonts/PretendardVariable.woff2 ]; then
  (cd build && npm pack pretendard --silent && tar xzf pretendard-*.tgz && rm pretendard-*.tgz)
  cp build/package/dist/web/static/woff2/Pretendard-{Medium,Bold,ExtraBold}.woff2 build/package/dist/web/variable/woff2/PretendardVariable.woff2 build/fonts/; rm -rf build/package
fi
[ -f build/ksoe-inside.jpg ] || python3 prep.py build
[ -f "build/nar/${V}_3.wav" ] || python3 narrate.py build/nar "$V"
if [ ! -f build/cap/counts.js ]; then
  python3 -m http.server 8123 -d ../.. >/dev/null 2>&1 & SRV=$!; sleep 1
  node capture-tools.js http://localhost:8123 build/cap build/fonts/PretendardVariable.woff2; kill $SRV
  echo "const NDC=$(ls build/cap/dc | wc -l),NCALC=$(ls build/cap/calc | wc -l);" > build/cap/counts.js
fi
[ -d build/cap/v1 ] || ./ai-frames.sh   # needs the three AI clips in build/ai/
python3 audio.py "$V" "build/mix-$V.wav"
rm -rf build/frames; node render.js build/frames
ffmpeg -v error -y -framerate 30 -i build/frames/f%05d.jpg -i "build/mix-$V.wav" \
  -vf "scale=out_color_matrix=bt709:out_range=tv,format=yuv420p" -colorspace bt709 -color_primaries bt709 -color_trc bt709 \
  -c:v libx264 -preset medium -crf 19 -c:a aac -b:a 192k -movflags +faststart "build/yct-intro-ko-$V.mp4"
rm -rf build/frames
