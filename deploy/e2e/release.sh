#!/usr/bin/env bash
# Runs ON the E2E VM: release one immutable yazhi-dev image.
#
#   sudo deploy/e2e/release.sh registry.e2enetworks.net/yazhi/yazhi-dev:sha-abc1234 < pull-token
#   sudo deploy/e2e/release.sh --rollback
#
# The deploy workflow ships this folder to $APP_DIR/deploy and calls it with the
# registry pull token on stdin (read once, handed to `docker login`, never written).
# Needs: Docker + Compose, the yazhi-front network and sites folder (made by the
# yazhi-api release with --with front), and $APP_DIR/.env.production.
set -euo pipefail

APP_DIR="${APP_DIR:-/opt/yazhi-dev}"
SITES_DIR="${YAZHI_FRONT_SITES:-/opt/yazhi-front/sites}"
NETWORK="${YAZHI_FRONT_NETWORK:-yazhi-front}"
HERE="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
LOG="$APP_DIR/releases.log"
COMPOSE=(docker compose -p yazhi-dev -f "$HERE/compose.yml")

log() { printf '[yazhi-dev] %s\n' "$*"; }
die() { printf '[yazhi-dev] error: %s\n' "$*" >&2; exit 1; }

image="${1:-}"
[ -n "$image" ] || die "usage: release.sh <image> | --rollback"
if [ "$image" = "--rollback" ]; then
  [ -s "$LOG" ] || die "no release history at $LOG"
  current="$(tail -n 1 "$LOG" | awk '{print $2}')"
  image="$(awk -v cur="$current" '$2 != cur {prev=$2} END {print prev}' "$LOG")"
  [ -n "$image" ] || die "no earlier image than $current"
  log "rolling back from $current to $image"
fi
case "${image##*/}" in
  *@sha256:*|*:sha-*) ;;
  *) die "refusing a mutable or untagged image: $image" ;;
esac

[ -f "$APP_DIR/.env.production" ] || die "$APP_DIR/.env.production is missing (copy deploy/e2e/env.example and fill it)"
docker network inspect "$NETWORK" >/dev/null 2>&1 \
  || die "network $NETWORK not found: release yazhi-api with --with tls --with front first"
[ -d "$SITES_DIR" ] || die "$SITES_DIR not found: release yazhi-api with --with front first"

if [ ! -t 0 ]; then
  token="$(cat)"
  if [ -n "$token" ]; then
    # The image ref's host is the registry (E2E's, in India); a pull-only token.
    printf '%s' "$token" | docker login "${image%%/*}" -u "${REGISTRY_USER:?REGISTRY_USER is not set}" --password-stdin >/dev/null
    unset token
  fi
fi

export YAZHI_DEV_IMAGE="$image" YAZHI_FRONT_NETWORK="$NETWORK" APP_DIR
"${COMPOSE[@]}" config --quiet || die "compose config does not render"
"${COMPOSE[@]}" pull --quiet
"${COMPOSE[@]}" up -d --wait --wait-timeout 120
log "web is healthy on $image"

# Hand Caddy the site only once the container answers, then reload it in place.
install -m 644 "$HERE/yazhi-dev.caddy" "$SITES_DIR/yazhi-dev.caddy"
tls="$(docker ps -q --filter label=com.docker.compose.project=yazhi-production \
  --filter label=com.docker.compose.service=tls | head -n 1)"
if [ -n "$tls" ]; then
  docker exec "$tls" caddy reload --config /etc/caddy/Caddyfile --adapter caddyfile
  log "front door reloaded"
else
  log "warning: no yazhi-production tls unit running; the site is up but not routed yet"
fi

printf '%s %s\n' "$(date -u +%FT%TZ)" "$image" >> "$LOG"
log "released $image"
