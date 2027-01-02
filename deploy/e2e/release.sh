#!/usr/bin/env bash
# Runs ON Yazhi Two (the E2E server): release one immutable yazhi-dev image.
#
#   yazhi-deploy-gate: release yazhi-dev sha-abc1234   # how CI reaches it
#   sudo deploy/e2e/release.sh <registry>/yazhi-lem/yazhi-dev:sha-abc1234 < pull-token
#   sudo deploy/e2e/release.sh --rollback
#   deploy/e2e/release.sh --rollback-target            # print what --rollback would pick
#
# CI never ships this file: yazhi-api's deploy gate takes it out of the image
# being released (/deploy) and runs it as root from /opt/yazhi-dev/deploy.
# A pull token given on stdin by hand goes into a throwaway Docker config for
# this run only. Needs: Docker + Compose, the yazhi-front network and sites
# folder (yazhi-api's release with --with front), and $APP_DIR/.env.production.
#
# releases.log lines are `<time> <image> release|rollback`. A rollback pops one
# release off that history, so a second rollback goes further back, never
# forward to the release that was rolled back.
set -euo pipefail

APP_DIR="${APP_DIR:-/opt/yazhi-dev}"
SITES_DIR="${YAZHI_FRONT_SITES:-/opt/yazhi-front/sites}"
NETWORK="${YAZHI_FRONT_NETWORK:-yazhi-front}"
HERE="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
LOG="$APP_DIR/releases.log"
COMPOSE=(docker compose -p yazhi-dev -f "$HERE/compose.yml")

log() { printf '[yazhi-dev] %s\n' "$*"; }
die() { printf '[yazhi-dev] error: %s\n' "$*" >&2; exit 1; }

# The release history as a stack: a release pushes its image, a rollback pops
# the top (the image it left). Prints "<current> <previous>" from the top.
# Lines with only two fields are releases from before this format.
history_top() {
  [ -s "$LOG" ] || return 0
  awk '
    NF >= 2 && ($3 == "" || $3 == "release") { stack[++n] = $2; next }
    NF >= 3 && $3 == "rollback" { if (n > 0) n--; next }
    END { if (n >= 1) printf "%s %s\n", stack[n], (n >= 2 ? stack[n-1] : "") }
  ' "$LOG"
}

image="${1:-}"
kind=release
[ -n "$image" ] || die "usage: release.sh <image> | --rollback | --rollback-target"
if [ "$image" = "--rollback-target" ]; then
  read -r _ previous <<<"$(history_top)"
  printf '%s\n' "${previous:-}"
  exit 0
fi
if [ "$image" = "--rollback" ]; then
  read -r current previous <<<"$(history_top)"
  [ -n "${current:-}" ] || die "no release history at $LOG"
  [ -n "${previous:-}" ] || die "no earlier release than $current"
  image="$previous"
  kind=rollback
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
    # A pull-only token for the forge registry, kept in a Docker config that
    # lives only for this run, so it is never left in /root/.docker.
    install -d -m 700 /run/yazhi-dev-release
    rm -rf /run/yazhi-dev-release/docker
    install -d -m 700 /run/yazhi-dev-release/docker
    export DOCKER_CONFIG=/run/yazhi-dev-release/docker
    trap 'rm -rf /run/yazhi-dev-release/docker' EXIT
    printf '%s' "$token" | docker login "${image%%/*}" -u "${REGISTRY_USER:?REGISTRY_USER is not set}" --password-stdin >/dev/null
    unset token
  fi
fi

export YAZHI_DEV_IMAGE="$image" YAZHI_FRONT_NETWORK="$NETWORK" APP_DIR
"${COMPOSE[@]}" config --quiet || die "compose config does not render"
# A sha- tag never changes, so an image already on this machine (always the
# case for a rollback) is used as it is. That keeps `rollback`, which the gate
# runs with no registry login, from failing at a pull it does not need.
if docker image inspect "$image" >/dev/null 2>&1; then
  log "using $image, already on this machine"
else
  "${COMPOSE[@]}" pull --quiet
fi
read -r running _ <<<"$(history_top)"
if ! "${COMPOSE[@]}" up -d --wait --wait-timeout 120; then
  if [ -n "${running:-}" ] && [ "$running" != "$image" ]; then
    log "$image did not become healthy; starting $running again"
    export YAZHI_DEV_IMAGE="$running"
    "${COMPOSE[@]}" up -d --wait --wait-timeout 120 || die "$running did not come back either: the site is down"
    die "$kind of $image failed its health check; $running is serving again"
  fi
  die "$image did not become healthy"
fi
log "web is healthy on $image"

# Record it now that this image is what runs, so releases.log always matches
# the running container, even if the front-door check below fails and someone
# rolls back from there.
printf '%s %s %s\n' "$(date -u +%FT%TZ)" "$image" "$kind" >> "$LOG"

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

# Through the front door, the way a visitor reaches it.
if [ -n "$tls" ]; then
  ok=0
  for _ in 1 2 3 4 5 6; do
    if curl -fsS -o /dev/null --max-time 5 --resolve "yazhi.dev:443:127.0.0.1" https://yazhi.dev/api/health; then ok=1; break; fi
    sleep 5
  done
  [ "$ok" = 1 ] || die "https://yazhi.dev/api/health did not answer through Caddy after release: check the front door, or run --rollback"
  log "https://yazhi.dev/api/health answers through Caddy"
fi

if [ "$kind" = rollback ]; then log "rolled back to $image"; else log "released $image"; fi
