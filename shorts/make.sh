#!/usr/bin/env bash
# Script + scenes -> build/<slug>.mp4, plus build/<slug>.jpg: a contact sheet for checking the picture.
set -euo pipefail
cd "$(dirname "$0")"
video=$1  # <channel>/<slug>
slug=${video#*/}
mkdir -p build

.venv/bin/python voice.py "$video"
npx tsc
timeout 900 npx remotion render src/index.ts Short build/raw.mp4 --codec h264 --crf 18 --concurrency 100% --gl swangle --log error \
  --browser-executable /opt/pw-browsers/chromium_headless_shell --chrome-mode headless-shell

ffmpeg -v error -y -i build/raw.mp4 -c:v copy -af loudnorm=I=-14:TP=-1.5:LRA=11 -ar 48000 -c:a aac -b:a 192k \
  -movflags +faststart "build/$slug.mp4"
ffmpeg -v error -y -i "build/$slug.mp4" -vf "fps=1/3,scale=270:-1,tile=6x4" -frames:v 1 "build/$slug.jpg"
ffprobe -v error -show_entries stream=codec_name,width,height:format=duration,size -of compact "build/$slug.mp4"
