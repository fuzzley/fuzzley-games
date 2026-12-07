#!/bin/bash
# Prints a row every two seconds of what the machine has left, to set beside
# the runs `queue-lanes.mjs` times: the time in seconds since 1970, the MB
# free (`MemAvailable`), the cores busy since the last row, the one-minute
# load, the places taken in the machine's queue, and how many Vitests,
# Chromes and runs of `verify-changed.mjs` are alive.
#
#   docs/agent-efficiency-audit/scripts/queue-lanes-sample.sh > samples.tsv &
#
# Run it from anywhere in the repository, and stop it with `kill`.
queue="$(git rev-parse --path-format=absolute --git-common-dir)/fz-verify-queue"
cores=$(nproc)
read -r _ user nice system idle iowait irq softirq steal _ < /proc/stat
before=$((user + nice + system + idle + iowait + irq + softirq + steal))
idle_before=$((idle + iowait))
while sleep 2; do
  read -r _ user nice system idle iowait irq softirq steal _ < /proc/stat
  now=$((user + nice + system + idle + iowait + irq + softirq + steal))
  idle_now=$((idle + iowait))
  busy=$(awk -v cores="$cores" -v all=$((now - before)) -v idle=$((idle_now - idle_before)) \
    'BEGIN { printf "%.1f", cores * (all - idle) / all }')
  before=$now
  idle_before=$idle_now
  free=$(awk '/MemAvailable/ { print int($2 / 1024) }' /proc/meminfo)
  load=$(cut -d' ' -f1 /proc/loadavg)
  places=$(find "$queue" -type f 2> /dev/null | wc -l)
  vitests=$(pgrep -fc 'vitest.mjs run')
  chromes=$(pgrep -fc 'chrome --headless')
  runs=$(pgrep -fc 'verify-changed.mjs')
  echo "$(date +%s) $free $busy $load $places $vitests $chromes $runs"
done
