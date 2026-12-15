#!/usr/bin/env bash
set -euo pipefail

HERE="$(cd "$(dirname "$0")/.." && pwd)"
SERVICE="$HERE/services/shortvideo-engine"
PY="$SERVICE/python-runtime/bin/python3"
if [[ ! -x "$PY" ]]; then
  PY="$SERVICE/python-runtime/bin/python3.12"
fi
if [[ ! -x "$PY" ]]; then
  echo "缺少 Python 3.12：请将目标架构的 python-build-standalone 解压到 $SERVICE/python-runtime" >&2
  exit 1
fi

"$PY" -I -m pip install --disable-pip-version-check -r "$SERVICE/upstream/requirements.txt"
PLAYWRIGHT_BROWSERS_PATH="$SERVICE/browsers" "$PY" -I -m patchright install chromium
RUNTIME_PLATFORM="$(uname -s | tr '[:upper:]' '[:lower:]')" \
RUNTIME_ARCH="$(uname -m)" node "$HERE/scripts/prepare-runtime.mjs"
echo "平台运行时准备完成：$RUNTIME_PLATFORM/$RUNTIME_ARCH"
