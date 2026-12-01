<#
.SYNOPSIS
  Sube a GitHub los cambios de la carpeta ALL IN ONE (commit + push).

.DESCRIPTION
  1. La primera vez conecta la carpeta con el repositorio de GitHub (-Remoto).
  2. Verifica que config_local.py y otros archivos con claves NO se suban. Si alguno
     ya está en GitHub, no lo toca (ni lo borra ni sube cambios suyos) salvo que se
     use -QuitarCredenciales.
  3. Muestra qué archivos cambiaron y pide confirmación.
  4. Hace el commit, trae lo nuevo de GitHub (por ejemplo, los datos que guarda el
     workflow diario del precio de bolsa) y sube los cambios.

.EXAMPLE
  .\actualizar_repositorio.ps1 -Mensaje "Facturación venta: OCR para PDFs sin texto"

.EXAMPLE
  # Primera vez en este computador: conectar la carpeta con el repositorio
  .\actualizar_repositorio.ps1 -Remoto https://github.com/USUARIO/REPOSITORIO.git -Mensaje "Primera versión"

.EXAMPLE
  # Solo ver qué se subiría, sin hacer commit ni push
  .\actualizar_repositorio.ps1 -SoloRevisar

.EXAMPLE
  # Quitar de GitHub config_local.py (se conserva en el equipo). Antes configura los
  # secretos TELEGRAM_TOKEN y TELEGRAM_CHAT_ID en GitHub para que el workflow siga funcionando.
  .\actualizar_repositorio.ps1 -QuitarCredenciales -Mensaje "Quitar credenciales del repositorio"
#>
param(
  [string]$Mensaje = "",
  [string]$Remoto = "",
  [string]$Rama = "main",
  [switch]$SinConfirmar,
  [switch]$SoloRevisar,
  [switch]$QuitarCredenciales
)

# git escribe su progreso en la salida de errores; no se trata como error de PowerShell
$ErrorActionPreference = 'Continue'
Set-Location -LiteralPath $PSScriptRoot

function Write-Paso([string]$texto) { Write-Host "`n==> $texto" -ForegroundColor Cyan }
function Stop-Script([string]$texto) { Write-Host "`nERROR: $texto" -ForegroundColor Red; exit 1 }

function Invoke-Git {
  param([Parameter(ValueFromRemainingArguments = $true)][string[]]$GitArgs)
  & git @GitArgs
  if ($LASTEXITCODE -ne 0) { Stop-Script "falló: git $($GitArgs -join ' ')" }
}

# Archivos que nunca deben quedar en GitHub
$ArchivosProhibidos = '(^|/)(config_local\.py|\.env|credentials\.json|.*\.pem|.*\.key)$'

# --- 0. Requisitos -----------------------------------------------------------
if (-not (Get-Command git -ErrorAction SilentlyContinue)) {
  Stop-Script "Git no está instalado. Descárgalo de https://git-scm.com/download/win"
}

# --- 1. Conectar la carpeta con GitHub ---------------------------------------
$esNuevo = -not (Test-Path -LiteralPath (Join-Path $PSScriptRoot '.git'))
if ($esNuevo) {
  if (-not $Remoto) {
    Stop-Script "Esta carpeta todavía no está conectada a GitHub. Ejecuta la primera vez con -Remoto https://github.com/USUARIO/REPOSITORIO.git"
  }
  Write-Paso "Conectando la carpeta con $Remoto"
  Invoke-Git init -b $Rama
  Invoke-Git remote add origin $Remoto
} elseif ($Remoto) {
  $actual = (& git remote get-url origin 2>$null)
  if (-not $actual) {
    Invoke-Git remote add origin $Remoto
  } elseif ($actual -ne $Remoto) {
    Write-Paso "Cambiando el repositorio de $actual a $Remoto"
    Invoke-Git remote set-url origin $Remoto
  }
}

$urlRemoto = (& git remote get-url origin 2>$null)
if (-not $urlRemoto) { Stop-Script "No hay repositorio remoto configurado. Usa -Remoto https://github.com/USUARIO/REPOSITORIO.git" }

# --- 2. Traer lo que ya hay en GitHub ----------------------------------------
Write-Paso "Consultando $urlRemoto"
$ramaRemota = (& git ls-remote --heads origin $Rama 2>$null)
if ($LASTEXITCODE -ne 0) { Stop-Script "No se pudo conectar con $urlRemoto. Revisa el enlace y que hayas iniciado sesión en GitHub." }
$remotoTieneRama = [bool]$ramaRemota

$tieneCommits = $false
& git rev-parse --verify HEAD *> $null
if ($LASTEXITCODE -eq 0) { $tieneCommits = $true }

if ($remotoTieneRama) {
  Invoke-Git fetch origin $Rama
  if (-not $tieneCommits) {
    # Carpeta recién conectada: se parte de la historia de GitHub y se conservan los archivos locales
    Invoke-Git reset --mixed "origin/$Rama"
    $tieneCommits = $true
  }
}

# --- 3. Proteger credenciales -----------------------------------------------
if (-not (Test-Path -LiteralPath .gitignore) -or -not (Select-String -LiteralPath .gitignore -Pattern '^config_local\.py$' -Quiet)) {
  Add-Content -LiteralPath .gitignore -Value "`nconfig_local.py" -Encoding UTF8
  Write-Host "Se agregó config_local.py a .gitignore" -ForegroundColor Yellow
}
$rastreados = @((& git ls-files) | Where-Object { $_ -match $ArchivosProhibidos })
if ($QuitarCredenciales) {
  foreach ($f in $rastreados) {
    Write-Host "Quitando de GitHub (se conserva en tu equipo): $f" -ForegroundColor Yellow
    Invoke-Git rm --cached --quiet -- $f
  }
}

# --- 4. Preparar cambios -----------------------------------------------------
Invoke-Git add -A
# Archivos con claves que se iban a agregar o modificar: se sacan del commit y se quedan solo en el equipo
$conClaves = @(& git diff --cached --name-only --diff-filter=ACMR) | Where-Object { $_ -match $ArchivosProhibidos }
foreach ($f in $conClaves) {
  Invoke-Git reset --quiet -- $f
  Write-Host "No se sube $f (tiene claves); el cambio se queda solo en tu equipo." -ForegroundColor Yellow
}
$preparados = @(& git diff --cached --name-only)

$pendientesDeSubir = 0
if ($remotoTieneRama -and $tieneCommits) {
  $pendientesDeSubir = [int](& git rev-list --count "origin/$Rama..HEAD" 2>$null)
}

if ($preparados.Count -eq 0 -and $pendientesDeSubir -eq 0 -and $remotoTieneRama) {
  Write-Host "`nNo hay cambios para subir. GitHub ya está al día." -ForegroundColor Green
  exit 0
}

Write-Paso "Cambios que se van a subir ($($preparados.Count) archivo(s))"
& git -c core.quotepath=false status --short
$borrados = @(& git diff --cached --name-only --diff-filter=D) | Where-Object { $_ -notmatch $ArchivosProhibidos }
if ($borrados.Count -gt 0) {
  Write-Host "`nAtención: $($borrados.Count) archivo(s) se BORRARÁN de GitHub porque no están en esta carpeta." -ForegroundColor Yellow
}
if ($rastreados.Count -gt 0 -and $QuitarCredenciales) {
  Write-Host "`nAtención: $($rastreados -join ', ') se quita de GitHub (sigue en tu equipo). Si el workflow lo usaba, configura los secretos en GitHub (Settings > Secrets and variables > Actions)." -ForegroundColor Yellow
} elseif ($rastreados.Count -gt 0) {
  Write-Host "`nAviso: $($rastreados -join ', ') sigue publicado en GitHub con claves. No se toca; para quitarlo usa -QuitarCredenciales." -ForegroundColor Yellow
}

if ($SoloRevisar) {
  Invoke-Git reset --quiet
  Write-Host "`nModo revisión: no se hizo commit ni push." -ForegroundColor Green
  exit 0
}

if (-not $SinConfirmar) {
  $resp = Read-Host "`n¿Subir estos cambios a GitHub? (s/n)"
  if ($resp -notmatch '^(s|si|sí|y|yes)$') {
    Invoke-Git reset --quiet
    Write-Host "Cancelado. No se subió nada." -ForegroundColor Yellow
    exit 0
  }
}

# --- 5. Commit ---------------------------------------------------------------
if ($preparados.Count -gt 0) {
  if (-not $Mensaje) { $Mensaje = "Actualización ALL IN ONE $(Get-Date -Format 'yyyy-MM-dd HH:mm')" }
  $archivoMensaje = Join-Path ([IO.Path]::GetTempPath()) "mensaje_commit_all_in_one.txt"
  [IO.File]::WriteAllText($archivoMensaje, $Mensaje, (New-Object System.Text.UTF8Encoding($false)))
  Write-Paso "Guardando el commit"
  Invoke-Git commit --quiet -F $archivoMensaje
  Remove-Item -LiteralPath $archivoMensaje -ErrorAction SilentlyContinue
}

# --- 6. Integrar lo nuevo de GitHub y subir ----------------------------------
if ($remotoTieneRama) {
  Write-Paso "Trayendo lo último de GitHub (por ejemplo, los datos del workflow diario)"
  & git pull --rebase --quiet origin $Rama
  if ($LASTEXITCODE -ne 0) {
    Stop-Script "Hay cambios en GitHub que chocan con los tuyos. Revisa con 'git status', resuelve los archivos en conflicto y ejecuta 'git rebase --continue' (o 'git rebase --abort' para deshacer)."
  }
}

Write-Paso "Subiendo a GitHub"
$salidaPush = @(& git push -u origin $Rama 2>&1 | ForEach-Object { "$_" })
$codigoPush = $LASTEXITCODE
$salidaPush | ForEach-Object { Write-Host $_ }
if ($codigoPush -ne 0) {
  if (($salidaPush -join "`n") -match 'without .workflow. scope') {
    Stop-Script ("GitHub no deja subir cambios en .github/workflows/ con el token de este equipo: le falta el permiso 'workflow'.`n" +
      "  1. En GitHub ve a Settings > Developer settings > Personal access tokens y edita el token que usa este equipo.`n" +
      "  2. Marca el permiso 'workflow' (en tokens fine-grained: 'Workflows: Read and write') y guarda.`n" +
      "  3. Vuelve a ejecutar este script: el commit ya quedó guardado en el equipo y se sube tal cual.")
  }
  Stop-Script "GitHub rechazó la subida. Lee su mensaje justo arriba. El commit quedó guardado en el equipo; al volver a ejecutar este script se intenta subir de nuevo."
}

$hash = (& git rev-parse --short HEAD)
Write-Host "`nListo. Commit $hash subido a $urlRemoto (rama $Rama)." -ForegroundColor Green
