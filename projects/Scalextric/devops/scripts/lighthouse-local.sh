#!/usr/bin/env bash
# Ensayo local de DO-4: build con la base de Pages + `vite preview` + smoke + Lighthouse CI.
# No toca nada del despliegue real. Requiere Chrome/Chromium (CHROME_PATH o google-chrome).
#
# Uso (desde cualquier carpeta):
#   projects/Scalextric/devops/scripts/lighthouse-local.sh [directorio_frontend]
#   directorio_frontend por defecto: projects/Scalextric/frontend (debe tener node_modules)
# Variables: SKIP_BUILD=1 para reutilizar dist/, PORT (por defecto 4173), LHCI_VERSION

set -euo pipefail

HERE="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
DEVOPS="$(cd "$HERE/.." && pwd)"
FRONTEND="$(cd "${1:-$DEVOPS/../frontend}" && pwd)"
PORT="${PORT:-4173}"
BASE_PATH="/ai-studio/scalextric/"
URL="http://localhost:${PORT}${BASE_PATH}"
LHCI_VERSION="${LHCI_VERSION:-0.16.1}"

export CHROME_PATH="${CHROME_PATH:-$(command -v google-chrome || command -v chromium || true)}"
if [[ -z "$CHROME_PATH" ]]; then
  echo "ERROR: no se encuentra Chrome; define CHROME_PATH" >&2
  exit 1
fi

cd "$FRONTEND"
if [[ "${SKIP_BUILD:-0}" != "1" ]]; then
  VITE_BASE="$BASE_PATH" npm run build
fi
# build-info.json como en el workflow de Pages
printf '{"sha":"local","builtAt":"%s"}\n' "$(date -u +%FT%TZ)" > dist/build-info.json

# vite preview sirve dist/ bajo la misma base que producción
VITE_BASE="$BASE_PATH" npx vite preview --port "$PORT" --strictPort > /tmp/scalextric-preview.log 2>&1 &
PREVIEW_PID=$!
trap 'kill $PREVIEW_PID 2>/dev/null || true' EXIT

for _ in $(seq 1 30); do
  curl -fs -o /dev/null "$URL" && break
  sleep 1
done

SMOKE_ATTEMPTS=3 SMOKE_INTERVAL=1 bash "$HERE/smoke.sh" "$URL" local

# Lighthouse CI con la config del proyecto, apuntando a la URL local
cd "$DEVOPS"
npx --yes "@lhci/cli@${LHCI_VERSION}" autorun \
  --config=./lighthouserc.json \
  --collect.url="$URL" \
  --collect.chromePath="$CHROME_PATH"
