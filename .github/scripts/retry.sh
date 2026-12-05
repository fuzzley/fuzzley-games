#!/usr/bin/env bash
# Runs a command up to three times, 15 s apart, as a download fails now and
# then on the runner's network.
#
# Usage: .github/scripts/retry.sh <command> [<argument>...]
set -uo pipefail

for attempt in 1 2 3; do
  "$@" && exit 0
  status=$?
  [ "$attempt" = 3 ] && break
  echo "::warning::$1 failed (exit $status) on try $attempt of 3; trying again in 15 s."
  sleep 15
done
exit "$status"
