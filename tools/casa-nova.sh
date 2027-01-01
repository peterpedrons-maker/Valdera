#!/bin/bash
# casa-nova.sh <clone de jogaraurem.github.io> [--pesados] : põe o jogo montado (dist/ com dist/servidor/) no repositório que o site mostra.
# Só depois dos testes do Windows deste commit. `--pesados`: só som e imagem, sem a página, pra dividir um envio grande.
set -e; D=$1; H=$(git rev-parse --short HEAD); [ -d "$D/.git" ] || { echo "não achei o clone em $D"; exit 1; }; [ -f dist/index.html ] || { echo "falta montar"; exit 1; }
if [ "$2" = "--pesados" ]; then mkdir -p "$D/assets"; find dist/assets -type f ! -name '*.js' ! -name '*.css' -exec cp -u {} "$D/assets/" \;
else [ -f dist/servidor/versao.json ] || { echo "falta o pacote do servidor"; exit 1; }; find "$D" -mindepth 1 -maxdepth 1 ! -name .git ! -name README.md ! -name teste -exec rm -rf {} +; cp -r dist/. "$D/"; fi
touch "$D/.nojekyll"; cd "$D"; git add -A; git diff --cached --quiet && { echo "nada mudou"; exit 0; }
git commit -qm "Aurem $H"; for i in 1 2 3; do git push -q origin main && { echo "enviado $H"; exit 0; }; sleep $((i * 5)); done; exit 1
