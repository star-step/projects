#!/usr/bin/env bash
# Installs everything a render needs. Safe to run again.
set -euo pipefail
cd "$(dirname "$0")"

npm install --no-audit --no-fund &
npm_pid=$!

python3 -m venv .venv
.venv/bin/pip install -q -r requirements.txt

mkdir -p models
base=https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0
[ -f models/voices.bin ] || { curl -fsSL -o models/voices.part $base/voices-v1.0.bin && mv models/voices.part models/voices.bin; }
[ -f models/kokoro.onnx ] || { curl -fsSL -o models/raw.onnx $base/kokoro-v1.0.onnx && .venv/bin/python expose_durations.py models/raw.onnx models/kokoro.onnx && rm models/raw.onnx; }

wait $npm_pid
