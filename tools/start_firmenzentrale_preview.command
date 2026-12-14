#!/bin/zsh
set -e
cd -- "${0:A:h}/.."
echo 'Firmenzentrale: isolierte lokale Vorschau'
echo 'Im Browser öffnen: http://127.0.0.1:8894'
echo 'Terminal offen lassen. Beenden mit Ctrl+C.'
exec python3 tools/serve_firmenzentrale.py --offline-preview --port 8894
