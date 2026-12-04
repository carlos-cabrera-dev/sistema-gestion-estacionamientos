param([string]$OutputDirectory = "backups")
$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
$target = Join-Path $root $OutputDirectory
New-Item -ItemType Directory -Path $target -Force | Out-Null
$stamp = Get-Date -Format 'yyyyMMdd-HHmmss'
$file = Join-Path $target "estacionamientos-$stamp.sql"
docker compose -f (Join-Path $root 'docker-compose.yml') exec -T db pg_dump -U admin -d estacionamientos | Out-File -FilePath $file -Encoding utf8
Write-Output "Backup creado: $file"
