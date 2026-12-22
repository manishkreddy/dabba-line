#!/bin/sh
# Browser tests in independent parts, four at a time. Usage: tools/e2e.sh <screenshot folder>
cd "$(dirname "$0")/.." && n=0
for p in rush basics daily dead saves views levels0-30 levels30-60 levels60-90 levels90-120; do n=$((n+1)); echo "$p $n"; done | xargs -P 4 -L 1 sh -c 'timeout 100 node tools/e2e.js "$0" "$1" "$2" 2>&1 || { echo "FAILED $1"; exit 1; }' "$1"
