#!/bin/bash
# Local use with a trusted, disposable test checkout and its installed dependencies.
set -eu
[ "$#" -eq 3 ] || { echo "Usage: bash verify-local.sh SCAN_ROOT OCR_ROOT WILMA_ROOT"; exit 2; }
here="$(cd "$(dirname "$0")" && pwd)"
work="$(mktemp -d)"
trap 'rm -rf -- "$work"' EXIT
node "$here/assemble.mjs" "$1" "$2" "$3" "$work/delta"
mkdir -p "$work/test/scan" "$work/test/wilma"
cp -R "$1/lib" "$work/test/scan/"
cp -R "$3/lib" "$work/test/wilma/"
cp -R "$work/delta/." "$work/test/"
if [ -n "${SCHOOL_TEST_MODULES:-}" ]; then
  ln -s "$SCHOOL_TEST_MODULES" "$work/test/node_modules"
fi
for p in scan/lib/scan-service.js ocr/scan-recognition.js wilma/lib/wilma/runtime.mjs; do
  node --check "$work/test/$p"
done
node "$here/check.mjs" "$work/test"
if node "$here/assemble.mjs" "$1" "$2" "$3" "$work/delta" >/dev/null 2>&1; then
  echo 'Expected existing destination rejection'; exit 1
fi
if node "$here/assemble.mjs" "$work/test/scan" "$2" "$3" "$work/unrecognized" >/dev/null 2>&1; then
  echo 'Expected changed input rejection'; exit 1
fi
test ! -e "$work/unrecognized"
cmp <(sed -n '/^exports.deleteScanEvidenceForQuiz=/,$p' "$2/scan-recognition.js") <(sed -n '/^exports.deleteScanEvidenceForQuiz=/,$p' "$work/test/ocr/scan-recognition.js")
echo "PASS: three syntax checks, unchanged cleanup, unknown input and existing destination rejected."
