# Baixa o Node (o motor do servidor) do site oficial, confere a impressão digital e guarda aqui dentro. Nada é instalado no Windows.
$ErrorActionPreference = "Stop"
$ProgressPreference = "SilentlyContinue"
[Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12
$versao = "@NODE@"
$certo = "@SHA@"
$aqui = Split-Path -Parent $MyInvocation.MyCommand.Path
$zip = Join-Path $aqui "node.zip"
Write-Host "Preparando pela primeira vez. Leva um ou dois minutos..."
(New-Object Net.WebClient).DownloadFile("https://nodejs.org/dist/v$versao/node-v$versao-win-x64.zip", $zip)
# tudo pelo .NET, que vem no Windows: os comandos prontos do PowerShell falham em PC com duas versoes dele
$sha = [Security.Cryptography.SHA256]::Create()
$f = [IO.File]::OpenRead($zip)
$veio = ([BitConverter]::ToString($sha.ComputeHash($f)) -replace "-", "").ToLower()
$f.Close()
if ($veio -ne $certo) { [IO.File]::Delete($zip); Write-Host "O arquivo chegou diferente do esperado."; exit 1 }
Add-Type -AssemblyName System.IO.Compression
Add-Type -AssemblyName System.IO.Compression.FileSystem
$pasta = Join-Path $aqui "node"
[IO.Directory]::CreateDirectory($pasta) | Out-Null
$z = [IO.Compression.ZipFile]::OpenRead($zip)
foreach ($e in $z.Entries) {
  if ($e.FullName -eq "node-v$versao-win-x64/LICENSE") { [IO.Compression.ZipFileExtensions]::ExtractToFile($e, (Join-Path $pasta "LICENSE.txt"), $true) }
}
foreach ($e in $z.Entries) {
  # com outro nome ate o fim: se a luz cair no meio, a proxima vez comeca de novo
  if ($e.FullName -eq "node-v$versao-win-x64/node.exe") { [IO.Compression.ZipFileExtensions]::ExtractToFile($e, (Join-Path $pasta "node.novo"), $true) }
}
$z.Dispose()
[IO.File]::Delete($zip)
if (-not [IO.File]::Exists((Join-Path $pasta "node.novo"))) { Write-Host "Faltou o motor dentro do arquivo."; exit 1 }
[IO.File]::Move((Join-Path $pasta "node.novo"), (Join-Path $pasta "node.exe"))
Write-Host "Pronto."
