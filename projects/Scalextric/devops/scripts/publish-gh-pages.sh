#!/usr/bin/env bash
# Publica un directorio estático en una SUBCARPETA de la rama gh-pages (DO-2, ADR-007).
#
# Estrategia del estudio (ver devops/DEPLOY.md): GitHub Pages sirve un único sitio por repo.
# Cada proyecto publica SOLO en su subcarpeta de gh-pages; las carpetas de otros proyectos
# no se tocan nunca. En la raíz solo se regeneran `.nojekyll` e `index.html` (índice de
# proyectos construido a partir de las subcarpetas existentes), de forma idempotente.
#
# Uso:
#   publish-gh-pages.sh <directorio_origen> <subcarpeta_destino>
#   p. ej.: publish-gh-pages.sh projects/Scalextric/frontend/dist scalextric
#
# Variables de entorno:
#   GITHUB_TOKEN       token con contents:write (en Actions: secrets.GITHUB_TOKEN)
#   GITHUB_REPOSITORY  owner/repo (lo define Actions)
#   GITHUB_SHA         commit desplegado (lo define Actions; solo para el mensaje)
#   PAGES_BRANCH       rama de Pages (por defecto gh-pages)
#   PAGES_REMOTE       URL del remoto (por defecto https://github.com/$GITHUB_REPOSITORY.git);
#                      en local puede ser la ruta de un repo bare para probar
#   PAGES_SITE_TITLE   título del índice raíz (por defecto «AI Studio»)
#   MAX_ATTEMPTS       reintentos si otro proyecto empuja a la vez (por defecto 5)

set -euo pipefail

SRC="${1:?Falta el directorio de origen}"
DEST="${2:?Falta la subcarpeta de destino}"
BRANCH="${PAGES_BRANCH:-gh-pages}"
REMOTE="${PAGES_REMOTE:-https://github.com/${GITHUB_REPOSITORY:?Falta GITHUB_REPOSITORY}.git}"
TITLE="${PAGES_SITE_TITLE:-AI Studio}"
MAX_ATTEMPTS="${MAX_ATTEMPTS:-5}"
SHA="${GITHUB_SHA:-local}"

# Validaciones: el destino debe ser un nombre de carpeta simple (nunca la raíz del sitio)
if [[ ! "$DEST" =~ ^[a-z0-9][a-z0-9._-]*$ ]]; then
  echo "ERROR: destino inválido '$DEST' (solo [a-z0-9._-], sin barras; nunca la raíz)" >&2
  exit 1
fi
if [[ ! -f "$SRC/index.html" ]]; then
  echo "ERROR: '$SRC' no contiene index.html" >&2
  exit 1
fi
SRC="$(cd "$SRC" && pwd)"

# Autenticación por cabecera HTTP en el entorno del proceso: el token no queda
# escrito en .git/config ni en la URL del remoto
if [[ -n "${GITHUB_TOKEN:-}" ]]; then
  AUTH="$(printf 'x-access-token:%s' "$GITHUB_TOKEN" | base64 | tr -d '\n')"
  export GIT_CONFIG_COUNT=1
  export GIT_CONFIG_KEY_0="http.https://github.com/.extraheader"
  export GIT_CONFIG_VALUE_0="AUTHORIZATION: basic $AUTH"
fi

GIT_NAME="github-actions[bot]"
GIT_EMAIL="41898282+github-actions[bot]@users.noreply.github.com"

# Regenera el índice raíz a partir de las subcarpetas publicadas (cualquier proyecto
# produce el mismo resultado, así que no hay «dueño» del index.html raíz)
write_root_index() {
  local root="$1"
  {
    printf '<!doctype html>\n<html lang="es">\n<head>\n<meta charset="utf-8">\n'
    printf '<meta name="viewport" content="width=device-width, initial-scale=1">\n'
    printf '<title>%s</title>\n' "$TITLE"
    printf '<style>body{font-family:system-ui,sans-serif;max-width:40rem;margin:3rem auto;padding:0 1rem;line-height:1.5}a{font-size:1.25rem}</style>\n'
    printf '</head>\n<body>\n<h1>%s</h1>\n<ul>\n' "$TITLE"
    local d name
    for d in "$root"/*/; do
      [[ -f "$d/index.html" ]] || continue
      name="$(basename "$d")"
      printf '<li><a href="./%s/">%s</a></li>\n' "$name" "$name"
    done
    printf '</ul>\n</body>\n</html>\n'
  } > "$root/index.html"
}

attempt() {
  local work
  work="$(mktemp -d)"
  # shellcheck disable=SC2064
  trap "rm -rf '$work'" RETURN

  if git ls-remote --exit-code --heads "$REMOTE" "$BRANCH" >/dev/null 2>&1; then
    git clone --quiet --depth 1 --branch "$BRANCH" --single-branch "$REMOTE" "$work"
  else
    # Primer despliegue: la rama no existe todavía, se crea huérfana
    echo "La rama $BRANCH no existe: se crea"
    git init --quiet "$work"
    git -C "$work" checkout --quiet --orphan "$BRANCH"
    git -C "$work" remote add origin "$REMOTE"
  fi

  # Sustituye SOLO la subcarpeta del proyecto (los archivos borrados del build desaparecen)
  rm -rf "${work:?}/$DEST"
  mkdir -p "$work/$DEST"
  cp -a "$SRC/." "$work/$DEST/"

  # Sin Jekyll: se sirve tal cual (más rápido y respeta archivos con «_»)
  touch "$work/.nojekyll"
  write_root_index "$work"

  git -C "$work" add -A
  if git -C "$work" diff --cached --quiet; then
    echo "Sin cambios en $BRANCH/$DEST: nada que publicar"
    return 0
  fi
  git -C "$work" -c user.name="$GIT_NAME" -c user.email="$GIT_EMAIL" \
    commit --quiet -m "deploy($DEST): ${SHA}"
  git -C "$work" push --quiet origin "HEAD:refs/heads/$BRANCH"
  echo "Publicado $SRC → $BRANCH/$DEST/ (commit ${SHA})"
}

# Si otro proyecto empuja a gh-pages a la vez, el push se rechaza (no fast-forward):
# se repite el proceso completo sobre la punta nueva. Como cada proyecto solo escribe su
# subcarpeta, el resultado es el mismo en cualquier orden.
# Nota: `if attempt` desactivaría `set -e` dentro de la función; por eso se ejecuta en
# un subshell con `set -e` propio y se lee el código de salida.
for i in $(seq 1 "$MAX_ATTEMPTS"); do
  set +e
  ( set -e; attempt )
  rc=$?
  set -e
  if [[ $rc -eq 0 ]]; then
    exit 0
  fi
  echo "Intento $i/$MAX_ATTEMPTS fallido; reintentando en $((i * 5)) s..." >&2
  sleep $((i * 5))
done
echo "ERROR: no se pudo publicar en $BRANCH tras $MAX_ATTEMPTS intentos" >&2
exit 1
