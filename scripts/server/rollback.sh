#!/usr/bin/env bash
# `rollback.sh [version]` (REQ-061, #222, ADR-0030 P10). Goes back to the release before the live one (or the one
# named), with the same health check and switch as a deploy. Exit codes as deploy.sh.
set -euo pipefail
# shellcheck source=lib.sh
. "$(dirname "$0")/lib.sh"

lock
current="$(active_version)"
target="${1:-$(ls -1t "$RELEASES" | grep -v '^\.' | grep -vx "$current" | head -1 || true)}"
[ -n "$target" ] && [ -d "$RELEASES/$target" ] || { say "No earlier release is on the server to go back to."; exit 1; }
say "Going back from ${current:-nothing} to $target."
switch_to "$target"
