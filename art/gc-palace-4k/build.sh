#!/bin/bash
set -eu
clang++ -fobjc-arc -O2 -std=c++17 -framework Foundation -framework AppKit -framework AVFoundation -framework CoreVideo -framework CoreMedia -framework CoreGraphics -framework CoreText encode.mm -o fly
