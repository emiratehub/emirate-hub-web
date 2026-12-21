#!/usr/bin/env bash
# `setup.sh [--yes]` (REQ-060, REQ-061, #221, ADR-0030 P12). Prepares the server for the new site, once.
# Without --yes it only checks, changes nothing and lists what is missing. With --yes it adds what is missing,
# and is safe to run again. It never touches the live apps (frontend, crm-fe, crm-be) or their nginx sites.
#
# Settings for an owner's step, read only when given:
#   EHW_PREVIEW_PASSWORD  the password for new.emiratehub.ae (user: preview)
#   EHW_DEPLOY_PUBKEY     GitHub's deploy key (one line), allowed to run gate.sh only
#   EHW_COPY_PUBKEY       GitHub's build key (one line), allowed to fetch the saved copy only
set -euo pipefail

YES=0
[ "${1:-}" = "--yes" ] && YES=1
HERE="$(cd "$(dirname "$0")" && pwd)"
EHW_HOME="${EHW_HOME:-$HOME/emirate-hub-web}"
ETC="${EHW_ETC:-/etc}"
SWAPFILE="${EHW_SWAPFILE:-/swapfile}"
NODE_DIR="${EHW_NODE_DIR:-$HOME/.local/node-24}"
SSH_DIR="${EHW_SSH_DIR:-$HOME/.ssh}"
SUDO="${EHW_SUDO-sudo -n}"
DOMAIN=new.emiratehub.ae
SITE="$ETC/nginx/sites-available/$DOMAIN"
UPSTREAM="$ETC/nginx/conf.d/ehw-upstream.conf"
HTPASSWD="$ETC/nginx/ehw-preview.htpasswd"
CERT="$ETC/letsencrypt/live/$DOMAIN/fullchain.pem"

missing=0
ok() { printf '  ok       %s\n' "$1"; }
todo() { printf '  missing  %s\n' "$1"; missing=$((missing + 1)); }
owner() { printf '  owner    %s\n' "$1"; missing=$((missing + 1)); }
did() { printf '  added    %s\n' "$1"; }

# Each step: a check, then (with --yes) the change.
step_folders() {
  local all=1 dir
  for dir in releases incoming bin shared/content-copy shared/media shared/logs; do [ -d "$EHW_HOME/$dir" ] || all=0; done
  if [ "$all" = 1 ]; then ok "folders in $EHW_HOME"; return; fi
  [ "$YES" = 1 ] || { todo "folders in $EHW_HOME"; return; }
  mkdir -p "$EHW_HOME"/{releases,incoming,bin,shared/content-copy,shared/media,shared/logs}
  chmod 700 "$EHW_HOME/shared"
  did "folders in $EHW_HOME"
}

step_scripts() {
  local same=1 name
  for name in lib.sh deploy.sh rollback.sh gate.sh; do cmp -s "$HERE/$name" "$EHW_HOME/bin/$name" || same=0; done
  if [ "$same" = 1 ]; then ok "deploy scripts in $EHW_HOME/bin"; return; fi
  [ "$YES" = 1 ] || { todo "deploy scripts in $EHW_HOME/bin (missing or older)"; return; }
  mkdir -p "$EHW_HOME/bin"
  for name in lib.sh deploy.sh rollback.sh gate.sh; do install -m 755 "$HERE/$name" "$EHW_HOME/bin/$name"; done
  did "deploy scripts in $EHW_HOME/bin"
}

step_settings() {
  local env="$EHW_HOME/shared/.env" name empty=()
  if [ ! -f "$env" ]; then
    [ "$YES" = 1 ] || { todo "settings file $env"; return; }
    mkdir -p "$EHW_HOME/shared"
    install -m 600 "$HERE/shared.env.example" "$env"
    did "settings file $env (from shared.env.example)"
  fi
  if [ "$(stat -c %a "$env")" != 600 ]; then
    if [ "$YES" = 1 ]; then chmod 600 "$env" && did "settings file readable by $(id -un) only"; else todo "settings file readable by $(id -un) only"; fi
  fi
  for name in DATABASE_URL PAYLOAD_SECRET REFRESH_SECRET SITE_URL; do
    grep -qE "^$name=.+" "$env" || empty+=("$name")
  done
  if [ "${#empty[@]}" = 0 ]; then ok "settings filled in"; else owner "settings to fill in, in $env: ${empty[*]}"; fi
}

step_node() {
  if [ -x "$NODE_DIR/bin/node" ] && "$NODE_DIR/bin/node" --version | grep -q '^v24\.'; then ok "Node 24 in $NODE_DIR (the live apps keep their own Node)"; return; fi
  [ "$YES" = 1 ] || { todo "Node 24 in $NODE_DIR"; return; }
  local arch base sums file work
  case "$(uname -m)" in x86_64) arch=x64 ;; aarch64) arch=arm64 ;; *) echo "Unknown machine $(uname -m)." >&2; return 1 ;; esac
  base=https://nodejs.org/dist/latest-v24.x
  work="$(mktemp -d)"
  sums="$(curl -fsSL "$base/SHASUMS256.txt")"
  file="$(printf '%s\n' "$sums" | grep -oE "node-v24\.[0-9]+\.[0-9]+-linux-$arch\.tar\.xz$" | head -1)"
  curl -fsSL -o "$work/$file" "$base/$file"
  (cd "$work" && printf '%s\n' "$sums" | grep " $file\$" | sha256sum -c --quiet -)
  mkdir -p "$NODE_DIR"
  tar -xJf "$work/$file" -C "$NODE_DIR" --strip-components=1
  rm -rf "$work"
  did "Node $("$NODE_DIR/bin/node" --version) in $NODE_DIR (checked against nodejs.org's SHA-256)"
}

step_swap() {
  if swapon --show=NAME --noheadings 2>/dev/null | grep -qx "$SWAPFILE"; then ok "2 GB swap at $SWAPFILE"; return; fi
  [ "$YES" = 1 ] || { todo "2 GB swap at $SWAPFILE (Q104)"; return; }
  [ -f "$SWAPFILE" ] || $SUDO fallocate -l 2G "$SWAPFILE"
  $SUDO chmod 600 "$SWAPFILE"
  $SUDO mkswap "$SWAPFILE" >/dev/null
  $SUDO swapon "$SWAPFILE"
  grep -q "^$SWAPFILE " "$ETC/fstab" || echo "$SWAPFILE none swap sw 0 0" | $SUDO tee -a "$ETC/fstab" >/dev/null
  did "2 GB swap at $SWAPFILE, kept after a restart"
}

step_upstream() {
  if [ -f "$UPSTREAM" ]; then ok "nginx upstream $UPSTREAM"; return; fi
  [ "$YES" = 1 ] || { todo "nginx upstream $UPSTREAM"; return; }
  echo 'upstream ehw_upstream { server 127.0.0.1:3010; }' | $SUDO tee "$UPSTREAM" >/dev/null
  did "nginx upstream $UPSTREAM (port 3010)"
}

step_password() {
  if [ -s "$HTPASSWD" ]; then ok "preview password $HTPASSWD"; return; fi
  if [ "$YES" = 1 ] && [ -n "${EHW_PREVIEW_PASSWORD:-}" ]; then
    printf 'preview:%s\n' "$(openssl passwd -apr1 -stdin <<<"$EHW_PREVIEW_PASSWORD")" | $SUDO tee "$HTPASSWD" >/dev/null
    $SUDO chmod 640 "$HTPASSWD"
    $SUDO chgrp www-data "$HTPASSWD" 2>/dev/null || true
    did "preview password $HTPASSWD (user: preview)"
    return
  fi
  owner "preview password: run again with EHW_PREVIEW_PASSWORD set"
}

step_certificate() {
  if $SUDO test -f "$CERT"; then ok "certificate for $DOMAIN"; return; fi
  if ! getent hosts "$DOMAIN" >/dev/null; then owner "DNS: $DOMAIN must point at this server before its certificate"; return; fi
  [ "$YES" = 1 ] || { todo "certificate for $DOMAIN"; return; }
  # certonly: gets the certificate without changing any nginx file. Its own name, so the live one is untouched.
  $SUDO certbot certonly --nginx --non-interactive --keep-until-expiring --cert-name "$DOMAIN" -d "$DOMAIN"
  did "certificate for $DOMAIN (Certbot renews it with the others)"
}

step_site() {
  if cmp -s "$HERE/nginx-new-site.conf" "$SITE" && [ -L "$ETC/nginx/sites-enabled/$DOMAIN" ]; then ok "nginx site $DOMAIN"; return; fi
  if ! $SUDO test -f "$CERT" || [ ! -s "$HTPASSWD" ] || [ ! -f "$UPSTREAM" ]; then todo "nginx site $DOMAIN (after the certificate, password and upstream)"; return; fi
  [ "$YES" = 1 ] || { todo "nginx site $DOMAIN"; return; }
  $SUDO install -m 644 "$HERE/nginx-new-site.conf" "$SITE"
  $SUDO ln -sfn "$SITE" "$ETC/nginx/sites-enabled/$DOMAIN"
  if ! $SUDO nginx -t >/dev/null 2>&1; then
    $SUDO rm -f "$ETC/nginx/sites-enabled/$DOMAIN"
    echo "nginx refused the new site, so it was switched off again. The live sites are unchanged." >&2
    return 1
  fi
  $SUDO systemctl reload nginx
  did "nginx site $DOMAIN"
}

step_logs() {
  if [ -d "$HOME/.pm2/modules/pm2-logrotate" ]; then ok "pm2 log rotation"; return; fi
  [ "$YES" = 1 ] || { todo "pm2 log rotation (10 MB, keep 5; also rotates the live apps' logs)"; return; }
  pm2 install pm2-logrotate >/dev/null
  pm2 set pm2-logrotate:max_size 10M >/dev/null
  pm2 set pm2-logrotate:retain 5 >/dev/null
  did "pm2 log rotation (10 MB, keep 5)"
}

# Adds one of GitHub's keys to authorized_keys, forced to run gate.sh (with $3 as its argument) and nothing else.
add_key() {
  local label="$1" pubkey="$2" gate_args="$3" keys="$SSH_DIR/authorized_keys" line
  if [ -z "$pubkey" ]; then
    if grep -qF "emirate-hub-web/bin/gate.sh${gate_args:+ $gate_args}\"" "$keys" 2>/dev/null; then ok "$label"; else owner "$label: run again with ${4} set"; fi
    return
  fi
  [[ "$pubkey" =~ ^ssh-ed25519\ [A-Za-z0-9+/=]+(\ [^\ ]+)?$ ]] || { echo "${4} isn't one ssh-ed25519 key." >&2; return 1; }
  line="command=\"$EHW_HOME/bin/gate.sh${gate_args:+ $gate_args}\",restrict $pubkey"
  if grep -qxF "$line" "$keys" 2>/dev/null; then ok "$label"; return; fi
  [ "$YES" = 1 ] || { todo "$label"; return; }
  mkdir -p "$SSH_DIR" && chmod 700 "$SSH_DIR"
  printf '%s\n' "$line" >>"$keys"
  chmod 600 "$keys"
  did "$label"
}
step_deploy_key() { add_key "GitHub deploy key (gate.sh only)" "${EHW_DEPLOY_PUBKEY:-}" "" EHW_DEPLOY_PUBKEY; }
step_copy_key() { add_key "GitHub build key (fetches the saved copy only)" "${EHW_COPY_PUBKEY:-}" "--copy-only" EHW_COPY_PUBKEY; }

[ "$YES" = 1 ] && echo "Setting up the new site (changes are listed as 'added'):" || echo "Checking only; nothing is changed. Run with --yes to add what is missing:"
for step in folders scripts settings node swap upstream password certificate site logs deploy_key copy_key; do "step_$step"; done
if [ "$missing" = 0 ]; then echo "Everything is in place."; else echo "$missing to do (owner: needs a value or a step from the owner)."; fi
[ "$missing" = 0 ]
