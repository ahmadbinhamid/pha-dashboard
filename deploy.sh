#!/usr/bin/env bash
# Production deploy: back up, build one image at a time, wait for healthy.
set -euo pipefail
cd ~/pha-dashboard

APP_URL="https://app.partsmanager.com.au"
PROXY=autopartspro-proxy-nginx-1

git pull --ff-only

# Abort before anything changes if the backup came out empty.
BACKUP="backup-$(date +%Y%m%d-%H%M%S).archive.gz"
docker compose exec -T mongo mongodump --archive --gzip > "$BACKUP"
[ -s "$BACKUP" ] || { echo "Backup is empty, aborting"; rm -f "$BACKUP"; exit 1; }
echo "Backup OK: $BACKUP ($(du -h "$BACKUP" | cut -f1))"

if [ -n "${BACKUP_BUCKET:-}" ]; then
  gsutil cp "$BACKUP" "gs://${BACKUP_BUCKET}/mongo-backups/"
fi
ls -t backup-*.archive.gz | tail -n +6 | xargs -r rm --

if grep -q 'autopartspro\.au' server/.env.production; then
  echo "server/.env.production still references autopartspro.au, aborting"
  exit 1
fi

# One at a time: parallel builds beside the live stack exhausted host RAM.
time docker compose build backend
time docker compose build dashboard-web

# --wait blocks until every healthcheck passes and fails if one never does.
time docker compose up -d --remove-orphans --wait --wait-timeout 180

# The shared proxy resolves upstream IPs once at start, so reload it.
docker exec "$PROXY" nginx -t && docker exec "$PROXY" nginx -s reload \
  || echo "WARNING: proxy reload failed, expect 502s until it's fixed"

# 401 means the API is up and asking for a login.
curl -fsS -o /dev/null "$APP_URL/" \
  || { echo "DEPLOY CHECK FAILED: $APP_URL not reachable"; exit 1; }
API_CODE=$(curl -s -o /dev/null -w '%{http_code}' "$APP_URL/api/v1/notification")
[ "$API_CODE" = "401" ] \
  || { echo "DEPLOY CHECK FAILED: API returned $API_CODE, expected 401"; exit 1; }
echo "Smoke test OK: $APP_URL"

docker compose ps -a

# No -a: that also wiped the npm cache mounts, so the next build was cold.
docker builder prune -f --filter "until=168h"
docker image prune -f

echo "Follow logs with: docker compose logs -f --tail=50 backend worker-channels"
