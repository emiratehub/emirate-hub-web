#!/usr/bin/env bash
# REQ-061 (#222, ADR-0030 P7, P10): shared steps for deploy.sh and rollback.sh. The new site runs as ehw-blue
# (port 3010) or ehw-green (port 3011). nginx sends visitors to whichever is in $EHW_HOME/active.
set -euo pipefail

EHW_HOME="${EHW_HOME:-$HOME/emirate-hub-web}"
RELEASES="$EHW_HOME/releases"
SHARED="$EHW_HOME/shared"
ACTIVE_FILE="$EHW_HOME/active"
UPSTREAM_FILE="${EHW_UPSTREAM_FILE:-/etc/nginx/conf.d/ehw-upstream.conf}"
NODE_BIN="${EHW_NODE:-$HOME/.local/node-24/bin/node}"
SUDO="${EHW_SUDO-sudo -n}"
HEALTH_WAIT="${EHW_HEALTH_WAIT:-60}"
KEEP=3

say() { printf '%s\n' "$*"; }
port_of() { [ "$1" = blue ] && echo 3010 || echo 3011; }
other_of() { [ "$1" = blue ] && echo green || echo blue; }
# "blue v2026.12.22-1", or nothing before the first release.
active_color() { [ -f "$ACTIVE_FILE" ] && cut -d' ' -f1 "$ACTIVE_FILE" || true; }
active_version() { [ -f "$ACTIVE_FILE" ] && cut -d' ' -f2 "$ACTIVE_FILE" || true; }
status_of() { curl -s -o /dev/null -m 10 -w '%{http_code}' "$1" || echo 000; }

lock() {
  if ! mkdir "$EHW_HOME/deploy.lock" 2>/dev/null; then
    say "Another deploy or rollback is running (lock: $EHW_HOME/deploy.lock). Nothing was changed."
    exit 3
  fi
  trap 'rmdir "$EHW_HOME/deploy.lock" 2>/dev/null || true' EXIT
}

# Starts a release on the colour's port, bound to 127.0.0.1 only (P7). Node reads shared/.env itself
# (--env-file), so values are taken literally: an Atlas address with & or ? in it is never run as shell.
start_release() {
  local version="$1" color="$2" port
  port="$(port_of "$color")"
  pm2 delete "ehw-$color" >/dev/null 2>&1 || true
  (
    cd "$RELEASES/$version"
    PORT="$port" HOSTNAME=127.0.0.1 pm2 start "$RELEASES/$version/server.js" --name "ehw-$color" \
      --interpreter "$NODE_BIN" --node-args="--env-file=$SHARED/.env" --update-env --time >/dev/null
  )
}

# Healthy means /api/health, / and /services all answer 200 within $HEALTH_WAIT seconds.
healthy() {
  local port="$1" waited=0
  until [ "$(status_of "http://127.0.0.1:$port/api/health")" = 200 ]; do
    waited=$((waited + 2))
    [ "$waited" -gt "$HEALTH_WAIT" ] && { say "/api/health didn't answer 200 within ${HEALTH_WAIT}s."; return 1; }
    sleep 2
  done
  for page in / /services; do
    local code
    code="$(status_of "http://127.0.0.1:$port$page")"
    [ "$code" = 200 ] || { say "$page answered $code, not 200."; return 1; }
  done
}

# Points nginx at the port, after nginx -t says the new file is fine. On a bad file the old one goes back.
switch_nginx() {
  local port="$1" before
  before="$(cat "$UPSTREAM_FILE" 2>/dev/null || true)"
  printf 'upstream ehw_upstream { server 127.0.0.1:%s; }\n' "$port" | $SUDO tee "$UPSTREAM_FILE" >/dev/null
  if ! $SUDO nginx -t >/dev/null 2>&1; then
    printf '%s\n' "$before" | $SUDO tee "$UPSTREAM_FILE" >/dev/null
    say "nginx refused the new setting, so the old one was put back."
    return 1
  fi
  $SUDO systemctl reload nginx
}

# Clears the site's cache, so content published since the build shows, then opens every sitemap page once.
refresh_and_warm() {
  local port="$1" secret
  secret="$(grep -E '^REFRESH_SECRET=' "$SHARED/.env" | tail -1 | cut -d= -f2- | sed -E "s/^[\"']//; s/[\"']\$//" || true)"
  [ -n "$secret" ] && curl -s -o /dev/null -m 10 -X POST -H "x-refresh-secret: $secret" "http://127.0.0.1:$port/site-refresh" || true
  curl -s -m 10 "http://127.0.0.1:$port/sitemap.xml" | grep -o '<loc>[^<]*</loc>' | sed -E 's#<loc>https?://[^/]+##; s#</loc>##' |
    while read -r page; do status_of "http://127.0.0.1:$port${page:-/}" >/dev/null; done || true
}

# Starts the release on the spare colour, checks it, switches nginx, then stops the old colour.
# Exit 2: the new one failed its check (stopped; the old one still serves). Exit 5: nginx refused the switch.
switch_to() {
  local version="$1" old new port
  old="$(active_color)"
  new="$(other_of "${old:-green}")"
  port="$(port_of "$new")"
  say "Starting $version as ehw-$new on port $port."
  start_release "$version" "$new"
  if ! healthy "$port"; then
    pm2 delete "ehw-$new" >/dev/null 2>&1 || true
    say "Not switched: $version failed its health check. ${old:+ehw-$old ($(active_version)) still serves.}"
    exit 2
  fi
  if ! switch_nginx "$port"; then
    pm2 delete "ehw-$new" >/dev/null 2>&1 || true
    exit 5
  fi
  printf '%s %s\n' "$new" "$version" >"$ACTIVE_FILE"
  refresh_and_warm "$port"
  if [ -n "$old" ]; then
    sleep "${EHW_DRAIN:-5}"
    pm2 delete "ehw-$old" >/dev/null 2>&1 || true
  fi
  pm2 save >/dev/null 2>&1 || true
  say "Live: $version on ehw-$new."
}

# Keeps the newest $KEEP releases, never the active one.
prune() {
  local current
  current="$(active_version)"
  ls -1t "$RELEASES" | grep -v '^\.' | tail -n +$((KEEP + 1)) | while read -r old; do
    [ "$old" = "$current" ] || rm -rf "${RELEASES:?}/$old"
  done
}
