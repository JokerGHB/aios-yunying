#!/usr/bin/env bash
set -euo pipefail

HERE="$(cd "$(dirname "$0")/.." && pwd)"
# Node uses darwin/arm64/x64 consistently on all platforms.
exec node "$HERE/scripts/bootstrap-runtime.mjs"
