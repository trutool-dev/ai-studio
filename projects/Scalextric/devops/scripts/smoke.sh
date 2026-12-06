#!/usr/bin/env bash
# Smoke test post-despliegue de SlotCircuit (DO-4).
#
# 1. Espera a que GitHub Pages sirva la versión recién publicada (build-info.json con el
#    SHA esperado). Pages tarda ~1 min en reconstruir tras el push a gh-pages y su CDN
#    puede servir la versión anterior un rato.
# 2. Lanza check-pwa.mjs: index, recursos con la base correcta, manifest (campos, iconos
#    192/512, start_url/scope bajo la subruta) y sw.js.
#
# Uso:
#   smoke.sh [base_url] [sha_esperado]
#   base_url     por defecto https://trutool-dev.github.io/ai-studio/scalextric/
#   sha_esperado si se indica, se espera a que build-info.json lo contenga
# Variables: SMOKE_ATTEMPTS (por defecto 30), SMOKE_INTERVAL en s (por defecto 10)

set -euo pipefail

BASE_URL="${1:-https://trutool-dev.github.io/ai-studio/scalextric/}"
EXPECTED_SHA="${2:-}"
ATTEMPTS="${SMOKE_ATTEMPTS:-30}"
INTERVAL="${SMOKE_INTERVAL:-10}"
HERE="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

# La base siempre termina en «/» (las rutas del build son relativas a ella)
[[ "$BASE_URL" == */ ]] || BASE_URL="$BASE_URL/"

echo "Smoke test de $BASE_URL"
for i in $(seq 1 "$ATTEMPTS"); do
  if [[ -n "$EXPECTED_SHA" ]]; then
    # Parámetro anti-caché para saltar la CDN de Pages
    BODY="$(curl -fsS --max-time 10 "${BASE_URL}build-info.json?t=$(date +%s)" 2>/dev/null || true)"
    if [[ "$BODY" == *"\"$EXPECTED_SHA\""* ]]; then
      echo "OK: Pages sirve la versión $EXPECTED_SHA"
      break
    fi
    echo "Intento $i/$ATTEMPTS: todavía no se sirve $EXPECTED_SHA; reintentando en ${INTERVAL}s..."
  else
    STATUS="$(curl -s -o /dev/null -w '%{http_code}' --max-time 10 "$BASE_URL" || echo 000)"
    if [[ "$STATUS" == "200" ]]; then
      echo "OK: $BASE_URL responde 200"
      break
    fi
    echo "Intento $i/$ATTEMPTS: HTTP $STATUS; reintentando en ${INTERVAL}s..."
  fi
  if [[ "$i" == "$ATTEMPTS" ]]; then
    echo "ERROR: la versión esperada no se sirvió tras $((ATTEMPTS * INTERVAL))s" >&2
    exit 1
  fi
  sleep "$INTERVAL"
done

node "$HERE/check-pwa.mjs" "$BASE_URL"
