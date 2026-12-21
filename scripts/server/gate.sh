#!/usr/bin/env bash
# REQ-060 (#221, ADR-0030 P9): the only thing GitHub's deploy key may run. authorized_keys forces this script,
# and SSH_ORIGINAL_COMMAND says which of four requests it is:
#   copy                    the saved copy of published content, as a tar.gz on stdout, for the build (Q96)
#   receive v2026.12.22-1   a release package on stdin
#   deploy v2026.12.22-1    deploy.sh with that package, then remove the package
#   rollback                rollback.sh
# The build's key is forced to `gate.sh --copy-only` and may only fetch the copy: it has no approval step.
set -euo pipefail
EHW_HOME="${EHW_HOME:-$HOME/emirate-hub-web}"
BIN="$(cd "$(dirname "$0")" && pwd)"
INCOMING="$EHW_HOME/incoming"
VERSION='^v[0-9]{4}\.[0-9]{2}\.[0-9]{2}-[0-9]+$'

read -r action version extra <<<"${SSH_ORIGINAL_COMMAND:-}" || true
if [ -n "${extra:-}" ]; then echo "Refused." >&2; exit 1; fi
if [ "${1:-}" = "--copy-only" ] && [ "$action" != copy ]; then echo "Refused: this key may only fetch the copy." >&2; exit 1; fi
case "$action" in
  copy)
    [ -z "${version:-}" ] || { echo "Refused." >&2; exit 1; }
    exec tar -czf - -C "$EHW_HOME/shared/content-copy" .
    ;;
  receive)
    [[ "${version:-}" =~ $VERSION ]] || { echo "Refused: no such version." >&2; exit 1; }
    mkdir -p "$INCOMING"
    cat >"$INCOMING/release-$version.tar.gz.part"
    mv "$INCOMING/release-$version.tar.gz.part" "$INCOMING/release-$version.tar.gz"
    ;;
  deploy)
    [[ "${version:-}" =~ $VERSION ]] || { echo "Refused: no such version." >&2; exit 1; }
    package="$INCOMING/release-$version.tar.gz"
    [ -f "$package" ] || { echo "No package for $version was received." >&2; exit 1; }
    code=0
    "$BIN/deploy.sh" "$package" || code=$?
    rm -f "$package"
    exit "$code"
    ;;
  rollback)
    [ -z "${version:-}" ] || { echo "Refused." >&2; exit 1; }
    exec "$BIN/rollback.sh"
    ;;
  *)
    echo "Refused." >&2
    exit 1
    ;;
esac
