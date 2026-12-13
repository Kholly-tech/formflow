#!/bin/bash
set -euo pipefail

COMPOSE_FILE="docker-compose.prod.yml"
VERSION_FILE="/opt/formflow/current_version"
PREVIOUS_FILE="/opt/formflow/previous_version"

echo "Deploying image tag: $IMAGE_TAG"

# 1. Save current version as previous (for rollback)
if [ -f "$VERSION_FILE" ]; then
  cp "$VERSION_FILE" "$PREVIOUS_FILE"
fi

# 2. Pull new images
docker compose -f "$COMPOSE_FILE" pull

# 3. Bring up new containers
docker compose -f "$COMPOSE_FILE" up -d --remove-orphans

# 4. Health check with retry loop — do NOT assume up -d means ready
for i in $(seq 1 30); do
  if curl -fsS http://localhost/health/ready > /dev/null; then
    echo "Health check passed on attempt $i"
    echo "$IMAGE_TAG" > "$VERSION_FILE"
    echo "Deployment successful: $IMAGE_TAG"
    exit 0
  fi
  echo "Health check attempt $i failed, retrying in 3s..."
  sleep 3
done

echo "Health check failed after 30 attempts — rolling back"
# 5. Automatic rollback to previous version
if [ -f "$PREVIOUS_FILE" ]; then
  PREV_TAG=$(cat "$PREVIOUS_FILE")
  export IMAGE_TAG="$PREV_TAG"
  docker compose -f "$COMPOSE_FILE" pull
  docker compose -f "$COMPOSE_FILE" up -d --remove-orphans
  echo "Rolled back to $PREV_TAG"
  exit 1
else
  echo "No previous version to roll back to"
  exit 1
fi