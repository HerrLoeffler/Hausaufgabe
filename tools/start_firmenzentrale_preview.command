#!/bin/zsh
set -e
cd -- "${0:A:h}/.."
echo 'Firmenzentrale: isolierte lokale Vorschau'
echo 'Adresse wird erst nach erfolgreicher exklusiver Startprüfung ausgegeben.'
echo 'Terminal offen lassen. Beenden mit Ctrl+C.'
exec python3 tools/serve_firmenzentrale.py --offline-preview --port 8916
