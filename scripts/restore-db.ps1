param([Parameter(Mandatory=$true)][string]$InputFile)
$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
if (-not (Test-Path -LiteralPath $InputFile)) { throw "No existe el archivo de respaldo: $InputFile" }
Get-Content -LiteralPath $InputFile -Raw | docker compose -f (Join-Path $root 'docker-compose.yml') exec -T db psql -U admin -d estacionamientos
Write-Output "Backup restaurado: $InputFile"
