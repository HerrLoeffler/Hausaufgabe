set -eu
cd "$(dirname "$0")"
PY=${PYTHON:-python3}
clang++ -std=c++17 -dynamiclib -O3 -ffast-math grade.cpp -o grade.dylib
"$PY" finish.py
"$PY" ../audio/mux.py film-silent.mp4 GradeCrew-Reise-4K.mp4
"$PY" ../docs/verify.py GradeCrew-Reise-4K.mp4
