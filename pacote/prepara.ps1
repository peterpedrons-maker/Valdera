# Baixa o Node (o motor do servidor) do site oficial, confere a impressão digital e guarda aqui dentro. Nada é instalado no Windows.
$ErrorActionPreference = "Stop"
$ProgressPreference = "SilentlyContinue"
[Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12
$versao = "@NODE@"
$certo = "@SHA@"
$aqui = Split-Path -Parent $MyInvocation.MyCommand.Path
$zip = Join-Path $aqui "node.zip"
$tmp = Join-Path $aqui "node-tmp"
Write-Host "Preparando pela primeira vez. Leva um ou dois minutos..."
if (Test-Path $tmp) { Remove-Item $tmp -Recurse -Force }
Invoke-WebRequest -UseBasicParsing -Uri "https://nodejs.org/dist/v$versao/node-v$versao-win-x64.zip" -OutFile $zip
if ((Get-FileHash $zip -Algorithm SHA256).Hash.ToLower() -ne $certo) { Remove-Item $zip; Write-Host "O arquivo chegou diferente do esperado."; exit 1 }
Expand-Archive -Path $zip -DestinationPath $tmp -Force
New-Item -ItemType Directory -Force (Join-Path $aqui "node") | Out-Null
Copy-Item (Join-Path $tmp "node-v$versao-win-x64\node.exe") (Join-Path $aqui "node\node.exe")
Copy-Item (Join-Path $tmp "node-v$versao-win-x64\LICENSE") (Join-Path $aqui "node\LICENSE.txt")
Remove-Item $zip -Force
Remove-Item $tmp -Recurse -Force
Write-Host "Pronto."
