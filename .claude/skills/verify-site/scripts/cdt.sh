#!/usr/bin/env bash
set -uo pipefail

run_dir="${1:?usage: cdt.sh RUN_DIR <chrome-devtools command> [args...]}"
shift
[[ -f "$run_dir/base_url" ]] || { echo "FAIL: $run_dir is not a launch.sh run dir" >&2; exit 2; }
[[ $# -gt 0 ]] || { echo "usage: cdt.sh RUN_DIR <chrome-devtools command> [args...]" >&2; exit 2; }

touch "$run_dir/browser_session"
chrome-devtools "$@" --sessionId "$(basename "$run_dir")" \
  2> >(grep -v -E 'ExperimentalWarning|trace-warnings|Update available|npm install -g|^$' >&2)
