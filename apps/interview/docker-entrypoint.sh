#!/bin/sh
# Put the mounted CLIs on PATH (an empty mount is one this machine doesn't have), check the one-time setup,
# then start the app.
set -eu

mkdir -p "$HOME/bin"
for cli in claude agy; do
    if [ -s "/opt/cli/$cli" ]; then
        ln -sf "/opt/cli/$cli" "$HOME/bin/$cli"
    fi
done
command -v claude > /dev/null || command -v agy > /dev/null || echo "warning: neither claude nor agy is installed on this machine"

missing=""
[ -s models/kokoro-v1.0.int8.onnx ] || missing="$missing the Kokoro voice model,"
[ -s static/vendor/excalidraw/excalidraw.production.min.js ] || missing="$missing the whiteboard,"
[ -f .env ] || missing="$missing apps/interview/.env,"
if [ -n "$missing" ]; then
    echo "warning: missing${missing%,}: run make interview-setup once on this machine"
fi

exec "$@"
