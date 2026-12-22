#!/bin/sh
# Everything, in independent parts, three at a time.
cd "$(dirname "$0")/.." && printf '%s\n' "bots.js" "e2e.js touch 4801" "e2e.js run 4802" "e2e.js shop 4803" "e2e.js saves 4804" "e2e.js long 4805" | xargs -P 3 -I{} sh -c 'timeout 90 node tools/{} 2>&1 || echo "FAILED {}"'
