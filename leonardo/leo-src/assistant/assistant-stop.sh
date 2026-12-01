#!/bin/bash
LIB="${LEO_LIB:-$HOME/Library/Application Support/0z Leonardo beta}"
pkill -f "$LIB/assistant/server.py" && echo "Assistant server stopped. Its memory is free." || echo "Assistant server was not running"
[ -f "$LIB/assistant/mlx-stop.sh" ] && bash "$LIB/assistant/mlx-stop.sh"   # 29 Sep night: its own line of output ("…stopped — RAM released" or "…already quiet")
pkill -f "$LIB/assistant/mouth.py" && echo "Cloned voices stopped. Their memory is free."   # 7 Oct: server.py starts mouth.py on first use; it goes down with it
exit 0   # 29 Sep night: a library with no mlx-stop.sh yet is not a failure of this ■ (the status was the echo's, always 0; kept so)
