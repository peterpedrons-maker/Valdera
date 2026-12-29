@echo off
chcp 65001 >nul
title Instalar o servidor de Aurem
set "AQUI=%~f0"
powershell -NoProfile -ExecutionPolicy Bypass -Command "$s=[IO.File]::ReadAllText($env:AQUI,[Text.Encoding]::UTF8); $m='#'+'PS#'; Invoke-Expression $s.Substring($s.IndexOf($m)+4)"
set "R=%errorlevel%"
if not defined AUREM_PROVA pause
exit /b %R%
#PS#
# Põe o servidor de Aurem em C:\Aurem, instala o Tailscale e abre o caminho pros amigos. Pode rodar de novo quantas vezes quiser: ele continua de onde parou.
$ErrorActionPreference = "Stop"; $ProgressPreference = "SilentlyContinue"
[Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12
try { [Console]::OutputEncoding = [Text.Encoding]::UTF8 } catch {}
$Prova = [bool]$env:AUREM_PROVA
$Casa = if ($env:AUREM_CASA) { $env:AUREM_CASA } else { "C:\Aurem" }
$Pasta = Join-Path $Casa "Aurem Servidor"; $Porta = 8790
$Zips = @("https://jogaraurem.github.io/servidor/aurem-servidor.zip", "https://peterpedrons-maker.github.io/Valdera/servidor/aurem-servidor.zip")
function Diz($t) { Write-Host ""; Write-Host "  $t" -ForegroundColor Yellow }
function Bom($t) { Write-Host "  OK  $t" -ForegroundColor Green }
function Pede($f, $chave, $corpo = "{}") { $c = New-Object Net.WebClient; $c.Encoding = [Text.Encoding]::UTF8; $c.Headers.Add("x-chave", $chave); if ($f -eq "estado") { $t = $c.DownloadString("http://127.0.0.1:$Porta/estado") } else { $t = $c.UploadString("http://127.0.0.1:$Porta/$f", "POST", $corpo) }; if ($t) { $t | ConvertFrom-Json } }
function Abre($u) { if (-not $Prova) { Start-Process $u } else { Write-Host "  (abriria $u)" } }
try {
  # ---- 1. o servidor que ja esta aberto, se houver: fecha com calma, guardando tudo
  $velha = $null
  foreach ($p in @(Get-CimInstance Win32_Process -Filter "Name='node.exe'")) { if ($p.ExecutablePath -like "*\Aurem Servidor\programa\node\node.exe") { $velha = Split-Path (Split-Path (Split-Path $p.ExecutablePath)) } }
  if ($velha) {
    Diz "Fechando o servidor que está aberto..."
    try { $l = [IO.File]::ReadAllLines((Join-Path $velha "dados\diario.txt")) | Where-Object { $_ -match "Painel: http" } | Select-Object -Last 1; $k = ($l -split "#")[-1].Trim(); Pede "para" $k | Out-Null; Start-Sleep 2 } catch {}
    foreach ($p in @(Get-CimInstance Win32_Process -Filter "Name='node.exe'")) { if ($p.ExecutablePath -like "*\Aurem Servidor\programa\node\node.exe") { Stop-Process -Id $p.ProcessId -Force -ErrorAction SilentlyContinue } }
    Start-Sleep 2; Bom "fechado"
  } elseif (-not [IO.Directory]::Exists($Pasta)) {
    # fechado: procura nos lugares de costume, pra nao deixar personagem pra tras
    foreach ($r in @([Environment]::GetFolderPath("Desktop"), [Environment]::GetFolderPath("MyDocuments"), (Join-Path $env:USERPROFILE "Downloads"))) { if ($r -and -not $velha -and [IO.Directory]::Exists($r)) { $a = Get-ChildItem -LiteralPath $r -Filter "ajustes.json" -Recurse -Depth 7 -ErrorAction SilentlyContinue | Where-Object { $_.FullName -like "*\Aurem Servidor\dados\ajustes.json" } | Sort-Object LastWriteTime -Descending | Select-Object -First 1; if ($a) { $velha = Split-Path (Split-Path $a.FullName) } } }
  }
  # ---- 2. C:\Aurem
  if (-not [IO.File]::Exists((Join-Path $Pasta "Aurem Servidor.cmd"))) {
    [IO.Directory]::CreateDirectory($Casa) | Out-Null
    if ($velha -and $velha -ne $Pasta) {
      Diz "Levando o servidor pra $Pasta..."
      & robocopy $velha $Pasta /E /R:3 /W:2 /NFL /NDL /NJH /NJS /NP | Out-Null
      if ($LASTEXITCODE -ge 8) { throw "Não consegui copiar a pasta (código $LASTEXITCODE)." }
      $a = Join-Path $velha "dados\aurem.db"; $b = Join-Path $Pasta "dados\aurem.db"
      if ([IO.File]::Exists($a) -and ((-not [IO.File]::Exists($b)) -or ((New-Object IO.FileInfo $a).Length -ne (New-Object IO.FileInfo $b).Length))) { throw "A cópia dos personagens não ficou igual. Nada foi apagado: a pasta antiga continua valendo." }
      # a antiga fica guardada, mas nao abre mais por engano
      try { Rename-Item -LiteralPath (Join-Path $velha "Aurem Servidor.cmd") "NAO USE - agora mora em C Aurem.txt" } catch {}
      Bom "a pasta antiga ficou guardada, e pode ser apagada depois"
    } else {
      Diz "Baixando o servidor..."
      $zip = Join-Path $Casa "baixado.zip"; $foi = $false
      foreach ($u in $Zips) { if (-not $foi) { try { (New-Object Net.WebClient).DownloadFile($u, $zip); $foi = $true } catch {} } }
      if (-not $foi) { throw "Não consegui baixar. Confira a internet." }
      Add-Type -AssemblyName System.IO.Compression.FileSystem; [IO.Compression.ZipFile]::ExtractToDirectory($zip, $Casa); [IO.File]::Delete($zip)
    }
  }
  Bom "servidor em $Pasta"
  # ---- 3. abrir junto com o Windows, e nao dormir na tomada
  $ini = Join-Path $env:APPDATA "Microsoft\Windows\Start Menu\Programs\Startup"; [IO.Directory]::CreateDirectory($ini) | Out-Null
  [IO.File]::WriteAllText((Join-Path $ini "Aurem Servidor.cmd"), "@echo off`r`nchcp 65001 >nul`r`ncd /d `"$Pasta`"`r`nstart `"Aurem Servidor`" /min cmd /c `"Aurem Servidor.cmd`" --quieto`r`n", (New-Object Text.UTF8Encoding $false))
  Bom "vai abrir junto com o Windows"
  & powercfg /change standby-timeout-ac 0 2>$null; if ($LASTEXITCODE -eq 0) { Bom "o PC não dorme mais enquanto estiver na tomada" }
  # ---- 4. Tailscale
  $ts = Join-Path $env:ProgramFiles "Tailscale\tailscale.exe"
  if (-not [IO.File]::Exists($ts)) {
    Diz "Instalando o Tailscale. Se o Windows pedir permissão, clique em Sim."
    $w = Get-Command winget -ErrorAction SilentlyContinue
    if ($w) { try { & winget install --id Tailscale.Tailscale -e --silent --accept-package-agreements --accept-source-agreements --disable-interactivity | Out-Null } catch {} }
    if (-not [IO.File]::Exists($ts)) {
      $exe = Join-Path $env:TEMP "tailscale-setup.exe"; (New-Object Net.WebClient).DownloadFile("https://pkgs.tailscale.com/stable/tailscale-setup-latest.exe", $exe)
      $q = Get-AuthenticodeSignature $exe; if ($q.Status -ne "Valid" -or $q.SignerCertificate.Subject -notmatch "Tailscale") { throw "O instalador do Tailscale veio sem a assinatura certa. Não vou abrir." }
      if ($Prova) { Start-Process $exe -ArgumentList "/quiet", "/norestart" -Wait } else { Start-Process $exe -Wait }
    }
    for ($i = 0; $i -lt 60 -and -not [IO.File]::Exists($ts); $i++) { Start-Sleep 2 }
    if (-not [IO.File]::Exists($ts)) { throw "O Tailscale não terminou de instalar. Instale por https://tailscale.com/download/windows e rode este arquivo de novo." }
    Start-Sleep 4
  }
  Bom "Tailscale instalado"
  # ---- 5. o servidor, ja no lugar novo
  Diz "Abrindo o servidor (na primeira vez ele ainda baixa o que falta)..."
  $chave = [Guid]::NewGuid().ToString("N"); $env:AUREM_CHAVE = $chave
  Start-Process cmd -ArgumentList "/c", "`"Aurem Servidor.cmd`" --quieto" -WorkingDirectory $Pasta -WindowStyle Minimized
  $env:AUREM_CHAVE = $null; $e = $null
  for ($i = 0; $i -lt 150; $i++) { Start-Sleep 2; try { $e = Pede "estado" $chave; if ($e.aberto) { break } } catch {} }
  if (-not $e -or -not $e.aberto) { throw "O servidor não abriu. Mande o arquivo $Pasta\dados\diario.txt pra quem cuida do jogo." }
  Bom "servidor aberto"
  # ---- 6. entrar no Tailscale e abrir o caminho: aqui so a pessoa pode clicar
  $j = (& $ts status --json 2>$null) -join "`n"
  if ($j -notmatch '"BackendState":\s*"Running"') { Start-Process $ts -ArgumentList "up", "--unattended" -WindowStyle Hidden }
  $viu = @{}; $e = $null
  for ($i = 0; $i -lt 200; $i++) {
    try { Pede "tunel" $chave | Out-Null; $e = Pede "estado" $chave } catch { Start-Sleep 3; continue }
    $p = $e.tunel.passo
    if ($p -eq "pronto") { break }
    if ($e.tunel.link -and -not $viu[$e.tunel.link]) {
      $viu[$e.tunel.link] = 1
      if ($p -eq "entrar") { Diz "Abri uma página: ENTRE COM A SUA CONTA (Google serve) e clique em Connect. Eu espero." } else { Diz "Abri outra página: clique pra PERMITIR (Enable). Eu espero." }
      Abre $e.tunel.link
      if ($Prova) { break }
    } elseif ($p -eq "ligar" -and $e.tunel.erro -and -not $viu[$e.tunel.erro]) { $viu[$e.tunel.erro] = 1; Write-Host "  Tailscale: $($e.tunel.erro)" }
    Start-Sleep 5
  }
  if (-not $Prova) { Start-Process "http://127.0.0.1:$Porta/#$chave" }
  if ($e -and $e.tunel.passo -eq "pronto") { Diz "TUDO PRONTO. O servidor está aberto em $($e.endereco)"; Write-Host "  Pode fechar esta janela. A outra, minimizada, é o servidor: essa não feche." }
  elseif ($Prova) { Write-Host "  passo: $($e.tunel.passo) link: $($e.tunel.link)" }
  else { Diz "Falta o caminho pros amigos. Siga o quadro de cima do painel que abriu, ou rode este arquivo de novo."; exit 2 }
  exit 0
} catch { Write-Host ""; Write-Host "  NÃO DEU: $($_.Exception.Message)" -ForegroundColor Red; Write-Host "  Tire uma foto desta tela e mande pra quem cuida do jogo. Pode rodar de novo sem medo."; exit 1 }
