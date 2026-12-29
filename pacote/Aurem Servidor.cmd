@echo off
chcp 65001 >nul
title Servidor de Aurem
cd /d "%~dp0"
if not exist "programa\node\node.exe" (
  powershell -NoProfile -ExecutionPolicy Bypass -File "programa\prepara.ps1"
  if errorlevel 1 (
    echo.
    echo Não deu pra preparar. Confira a internet e abra de novo.
    if not defined AUREM_PROVA pause
    exit /b 1
  )
)
:abre
"programa\node\node.exe" --no-warnings "programa\vigia.mjs" %*
if errorlevel 42 if not errorlevel 43 goto abre
if errorlevel 1 (
  echo.
  echo O programa parou com um erro. Mande o arquivo dados\diario.txt pra quem cuida do jogo.
  if not defined AUREM_PROVA pause
)
