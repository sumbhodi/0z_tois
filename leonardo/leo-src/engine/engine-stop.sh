#!/bin/bash
LIB="${LEO_LIB:-$HOME/Library/Application Support/0z Leonardo beta}"
pkill -f "$LIB/engine/engine-server.py" && echo "Image engine stopped. Its memory is free." || echo "Image engine was not running"
