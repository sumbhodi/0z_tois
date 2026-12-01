#!/bin/bash
DIR="$(cd "$(dirname "$0")" && pwd)"
LIB="${LEO_LIB:-$HOME/Library/Application Support/0z Leonardo beta}"
P="${HEARTH_PORT:-7970}"
curl -s -m 2 "http://127.0.0.1:$P/state" >/dev/null 2>&1 && { echo "Assistant server already running on :$P"; exit 0; }
PY=""
for c in ${LEO_PY:+"$LEO_PY"} "$DIR/.venv/bin/python" "$LIB/assistant/.venv/bin/python" python3 /opt/homebrew/bin/python3 /usr/bin/python3; do
  command -v "$c" >/dev/null 2>&1 && { PY="$c"; break; }
done
[ -z "$PY" ] && { echo "no python found"; exit 1; }
HEART="voice not installed (Setup → install voice)"; "$PY" -c "import kokoro" >/dev/null 2>&1 && HEART="voice ready"
HF_HUB_OFFLINE=1 TRANSFORMERS_OFFLINE=1 LEO_LIB="$LIB" nohup "$PY" -u "$DIR/server.py" > "$LIB/assistant/server.log" 2>&1 &
echo "Assistant server started (pid $!) · $HEART"
