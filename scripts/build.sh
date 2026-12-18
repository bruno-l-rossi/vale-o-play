#!/usr/bin/env bash
# Gera os 2 pacotes da extensão a partir da pasta atual (não precisa commitar antes):
#   vale-o-play.zip        pra instalar sem compactação (inclui bench e lista de títulos)
#   vale-o-play-store.zip  pra Chrome Web Store (só o que a extensão usa)
# Uso: bash scripts/build.sh            (usa os mapas de data/ como estão)
#      bash scripts/build.sh --mapas    (gera os mapas do Wikidata antes)
set -euo pipefail
cd "$(dirname "$0")/.."

if [[ "${1:-}" == "--mapas" ]]; then
  node scripts/gerar-mapas.js
fi

for f in data/nf-map.json data/dp-map.json; do
  [[ -s "$f" ]] || { echo "falta $f: rode bash scripts/build.sh --mapas"; exit 1; }
done

version=$(node -p 'require("./manifest.json").version')
core=(manifest.json background.js content.js icons.js popup.html popup.js styles.css overrides.json icons data)

rm -f vale-o-play.zip vale-o-play-store.zip
zip -qr -X vale-o-play-store.zip "${core[@]}" -x '*.DS_Store'
zip -qr -X vale-o-play.zip "${core[@]}" tools README.md politica-privacidade.md -x '*.DS_Store'

echo "v$version"
ls -lh vale-o-play.zip vale-o-play-store.zip | awk '{print "  " $9 ": " $5}'
