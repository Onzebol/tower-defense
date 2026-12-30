#!/usr/bin/env bash
# Regenera los PNG de docs/img a partir de los HTML de esta carpeta.
# Uso: bash docs/img/fuentes/generar.sh   (necesita Chrome)
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd -W 2>/dev/null || pwd)"
chrome="${CHROME:-/c/Program Files/Google/Chrome/Application/chrome.exe}"
render() { # nombre ancho alto
  "$chrome" --headless=new --disable-gpu --hide-scrollbars --force-device-scale-factor=2 \
    --window-size="$2,$3" --screenshot="$here/../$1.png" "file:///$here/$1.html" >/dev/null 2>&1
  echo "  $1.png"
}
render arquitectura-capas 1280 680
render impacto-filtros 1280 520
render pantalla-juego 1280 880
render mapa-y-camino 1280 640
render sprites-vista 1280 540
render pantalla-movil 1280 944
[ -f "$here/plan-de-hitos.html" ] && render plan-de-hitos 1280 760
exit 0
