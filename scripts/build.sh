#!/usr/bin/env bash
# Gera em dist/ os 2 pacotes a partir de extension/ (não precisa commitar antes):
#   dist/vale-o-play.zip        pra instalar sem compactação (inclui o bench)
#   dist/vale-o-play-store.zip  pra Chrome Web Store (só o que a extensão usa)
# Uso: npm run build                  (usa os mapas de extension/data/ como estão)
#      npm run build -- --mapas       (gera os mapas do Wikidata antes)
set -euo pipefail
cd "$(dirname "$0")/.."

if [[ "${1:-}" == "--mapas" ]]; then
  node scripts/gerar-mapas.js
fi

for f in extension/data/nf-map.json extension/data/dp-map.json; do
  [[ -s "$f" ]] || { echo "falta $f: rode npm run build -- --mapas"; exit 1; }
done

version=$(node -p 'require("./extension/manifest.json").version')

mkdir -p dist
rm -f dist/vale-o-play.zip dist/vale-o-play-store.zip
cd extension
zip -qr -X ../dist/vale-o-play.zip . -x '*.DS_Store'
zip -qr -X ../dist/vale-o-play-store.zip . -x '*.DS_Store' 'bench/*'
cd ..

echo "v$version"
ls -lh dist/*.zip | awk '{print "  " $9 ": " $5}'
