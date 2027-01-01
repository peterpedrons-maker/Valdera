#!/bin/bash
# casa-teste.sh <clone de jogaraurem.github.io> : monta este commit e põe SÓ em /teste/, com o pacote do servidor de teste. O jogo de verdade não é tocado.
set -e; D=$1; [ -d "$D/.git" ] || { echo "não achei o clone em $D"; exit 1; }; git diff --quiet || { echo "a pasta mudou: grave antes"; exit 1; }; H=$(git rev-parse --short HEAD)
npm run -s build > /dev/null; SITE=https://jogaraurem.github.io/teste/ node tools/pacote.mjs
git -C "$D" pull -q --ff-only; rm -rf "$D/teste"; mkdir "$D/teste"; cp -r dist/. "$D/teste/"; rm -rf "$D/teste/convite" "$D/teste/sw.js"
cd "$D"; git add -A teste; git diff --cached --quiet && { echo "nada mudou"; exit 0; }
git commit -qm "Mundo de teste $H"; for i in 1 2 3; do git push -q origin main && { echo "enviado $H"; exit 0; }; sleep $((i * 5)); done; exit 1
