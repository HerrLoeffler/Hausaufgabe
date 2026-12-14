#!/bin/bash
set -euo pipefail
./fly | python3 convert.py
