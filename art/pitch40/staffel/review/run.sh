#!/bin/sh
# sh run.sh           builds and verifies the self-contained studio.
# sh run.sh --test    uses a temporary H.264/AAC stream without touching the deliverable.
set -eu
HERE=$(CDPATH= cd -- "$(dirname -- "$0")" && pwd)
EXTRA="$HERE/../../../../analysis/GC-PEDAGOGY-KB-01/.audio-runtime/lib/python3.12/site-packages"
RUNTIME="$HOME/.cache/codex-runtimes/codex-primary-runtime/dependencies/python/bin/python3"
if [ -z "${PYTHON:-}" ] && [ -x "$RUNTIME" ] && [ -d "$EXTRA/av" ]; then
    PYTHON="$RUNTIME"
    export PYTHONPATH="$EXTRA${PYTHONPATH:+:$PYTHONPATH}"
fi
exec "${PYTHON:-python3}" -B "$HERE/build.py" "$@"
