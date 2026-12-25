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

# Skills by others, fixed to the versions that were reviewed. Only the listed paths are fetched.
skill() {
  local repo=$1 commit=$2; shift 2
  local dir=skills/$(basename "$repo")
  [ -d "$dir" ] && return
  git init -q "$dir.part"
  git -C "$dir.part" sparse-checkout set --no-cone "$@"
  git -C "$dir.part" fetch -q --depth 1 --filter=blob:none "https://github.com/$repo" "$commit"
  git -C "$dir.part" config remote.origin.url "https://github.com/$repo"
  git -C "$dir.part" config remote.origin.promisor true
  git -C "$dir.part" checkout -q FETCH_HEAD
  mv "$dir.part" "$dir"
}
skill lemomo-ai/lemo-opuscar 439b98af08b04400f8fd8a8dd19cd773c0c96532 '/styles/*/STYLE.md' /styles/README.md
skill wheresryan22/anatomy 1482e8469b0a9e0d8cc18ea2740a01423d29ae80 /SKILL.md /kit/ /references/ /examples/dial-indicator/build.mjs
skill CloudAI-X/threejs-skills 9dd1234d3a3bbc23be6d0d46bce63c2962b940c6 /skills/
skill Jakeschincariol/instagram-agent-skill d03c56bb598be770c60b201f94237e5d1a4268a6 /skills/ig-reel/

wait $npm_pid
