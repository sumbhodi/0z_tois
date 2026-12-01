#!/bin/bash
DIR="$(cd "$(dirname "$0")" && pwd)"
LIB="${LEO_LIB:-$HOME/Library/Application Support/0z Leonardo beta}"
P="${ENGINE_PORT:-7962}"   # 19 Nov 2026 (leo-0z, piece 4): the port engine-server.py itself reads; a seat's is :8962
curl -s "http://127.0.0.1:$P/health" >/dev/null 2>&1 && { echo "Image engine already running on :$P"; exit 0; }
PY=""
for c in "$LIB/venv/bin/python" python3 /opt/homebrew/bin/python3 /usr/local/bin/python3 /usr/bin/python3; do
  if command -v "$c" >/dev/null 2>&1 && "$c" -c "import torch, diffusers" >/dev/null 2>&1; then PY="$c"; break; fi
done
if [ -z "$PY" ]; then echo "Image engine is not installed. Open Setup and press install / repair."; exit 1; fi
mkdir -p "$LIB"
HF_HUB_OFFLINE=1 TRANSFORMERS_OFFLINE=1 LEO_LIB="$LIB" nohup "$PY" -u "$DIR/engine-server.py" > "$LIB/server.log" 2>&1 &
echo "Image engine started (pid $!). The first image loads the model, about 30 s."
