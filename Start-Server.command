#!/bin/bash
# Starts the Siqaiah demo server (needs Node.js 18+ from https://nodejs.org) and opens the store.
cd "$(dirname "$0")"
if ! command -v node >/dev/null 2>&1; then
  echo "Node.js is not installed. Install it from https://nodejs.org, or just double-click index.html instead."
  read -r -p "Press Enter to close."
  exit 1
fi
(sleep 1; open http://localhost:8080) &
node server.js
