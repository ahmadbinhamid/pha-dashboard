#!/bin/sh
# Volumes made by the old root image keep root-owned files; hand them over.
set -e
if [ "$(id -u)" = "0" ]; then
  for dir in /app/uploads /app/logs; do
    mkdir -p "$dir"
    [ "$(stat -c %U "$dir")" = "node" ] || chown -R node:node "$dir"
  done
  exec su-exec node "$@"
fi
exec "$@"
