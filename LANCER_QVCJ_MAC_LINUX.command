#!/bin/bash
cd "$(dirname "$0")"
if command -v python3 >/dev/null 2>&1; then
  (sleep 1; (open http://localhost:8080 || xdg-open http://localhost:8080) >/dev/null 2>&1) &
  python3 server.py
else
  echo "Python absent : mode autonome."
  (open index.html || xdg-open index.html)
fi
