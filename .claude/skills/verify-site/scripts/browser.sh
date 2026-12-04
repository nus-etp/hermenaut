#!/usr/bin/env bash
set -euo pipefail

run_dir="${1:?usage: browser.sh RUN_DIR [path]}"
path="${2:-/}"
base_url="$(cat "$run_dir/base_url")"
cdt="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)/cdt.sh"

if "$cdt" "$run_dir" status 2>/dev/null | grep -qi 'not running'; then
  "$cdt" "$run_dir" start --headless --isolated >/dev/null 2>&1
  echo "started headless chrome-devtools daemon for session $(basename "$run_dir")"
fi
"$cdt" "$run_dir" new_page "$base_url$path"
