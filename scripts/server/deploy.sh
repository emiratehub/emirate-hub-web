#!/usr/bin/env bash
# `deploy.sh release-v2026.12.22-1.tar.gz` (REQ-061, #222, ADR-0030). Unpacks the release, starts it beside the
# live one, and switches nginx only if it is healthy. Exit codes: 0 live, 2 failed its health check (the old one
# still serves), 3 another deploy is running, 4 under 2 GB free disk, 5 nginx refused the switch.
set -euo pipefail
# shellcheck source=lib.sh
. "$(dirname "$0")/lib.sh"

package="${1:?Say which package: deploy.sh release-<version>.tar.gz}"
version="$(basename "$package" .tar.gz)"
version="${version#release-}"
[[ "$version" =~ ^v[0-9]{4}\.[0-9]{2}\.[0-9]{2}-[0-9]+$ ]] || { say "\"$version\" isn't like v2026.12.22-1."; exit 1; }

mkdir -p "$RELEASES" "$SHARED"
lock
free_kb="$(df --output=avail -k "$EHW_HOME" | tail -1 | tr -d ' ')"
if [ "$free_kb" -lt $((2 * 1024 * 1024)) ]; then
  say "Only $((free_kb / 1024)) MB free; a deploy needs 2048 MB. Nothing was changed."
  exit 4
fi
[ "$version" = "$(active_version)" ] && { say "$version is already live. Nothing was changed."; exit 0; }

incoming="$RELEASES/.incoming-$$"
rm -rf "$incoming" "${RELEASES:?}/$version"
mkdir -p "$incoming"
tar -xzf "$package" -C "$incoming"
grep -q "\"version\":\"$version\"" "$incoming/release.json" || { rm -rf "$incoming"; say "The package's release.json doesn't say $version."; exit 1; }
mv "$incoming" "$RELEASES/$version"

switch_to "$version"
prune
