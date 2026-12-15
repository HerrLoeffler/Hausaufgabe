#!/bin/sh
# Usage: sh run.sh /path/to/frames score.wav /path/to/output
set -eu
HERE=$(CDPATH= cd -- "$(dirname -- "$0")" && pwd)
EXTRA="$HERE/../../../analysis/GC-PEDAGOGY-KB-01/.audio-runtime/lib/python3.12/site-packages"
RUNTIME="$HOME/.cache/codex-runtimes/codex-primary-runtime/dependencies/python/bin/python3"
if [ -z "${PYTHON:-}" ] && [ -x "$RUNTIME" ] && [ -d "$EXTRA/av" ]; then
    PYTHON="$RUNTIME"
    export PYTHONPATH="$EXTRA${PYTHONPATH:+:$PYTHONPATH}"
fi
exec "${PYTHON:-python3}" -B -u "$HERE/master.py" "$@"
