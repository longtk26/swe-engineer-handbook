#!/usr/bin/env bash
# One-time setup for the interview app (F07): Python env, Kokoro voice model, and the
# system design whiteboard (F09).
# Safe to run again; it skips what's already there.
set -euo pipefail
cd "$(dirname "$0")/.."

command -v uv > /dev/null || { echo "uv not found: https://docs.astral.sh/uv/"; exit 1; }
command -v claude > /dev/null || command -v agy > /dev/null || { echo "need claude or agy on PATH"; exit 1; }

uv sync -q

# Kokoro-82M as ONNX (Apache 2.0), int8: ~90 MB, runs ~3x faster than real time on a laptop CPU.
mkdir -p models
base=https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0
for f in kokoro-v1.0.int8.onnx voices-v1.0.bin; do
  [ -s "models/$f" ] || { echo "downloading $f"; curl -fSL --progress-bar -o "models/$f.part" "$base/$f" && mv "models/$f.part" "models/$f"; }
done

# The system design whiteboard: Excalidraw and React, checked against pinned checksums, into static/vendor/.
python3 -I scripts/vendor.py

[ -f .env ] || { cp .env.example .env; echo "created apps/interview/.env: set INTERVIEW_ENABLED=true to turn the feature on"; }
echo "setup done: run make interview"
