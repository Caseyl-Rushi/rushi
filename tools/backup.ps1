# Rushi backup script (v1, 2026-11-15) - one command backup of the whole project.
# Usage:  powershell -ExecutionPolicy Bypass -File backup.ps1 [-Target 'S:\RushiAI-backup\2026-11-15']
# Includes: git bundle (full history, single file) + full mirror of working tree (incl .git).
param([string]$Target = '')
$ErrorActionPreference = 'Stop'
$src = 'A:\如是AI'
if (-not $Target -or $Target.Trim() -eq '') { $Target = 'S:\如是AI备份\' + (Get-Date -Format 'yyyy-MM-dd') }
New-Item -ItemType Directory -Path $Target -Force | Out-Null

# 1) remind about uncommitted work (bundle only holds committed history)
$dirty = git -C $src status --porcelain
if ($dirty) { Write-Host 'NOTE: uncommitted changes exist, commit first if needed:'; $dirty | Select-Object -First 8 | ForEach-Object { Write-Host "  $_" } }

# 2) git bundle = full history in one file
$bundle = Join-Path $Target ('RushiAI-history-' + (Get-Date -Format 'yyyyMMdd-HHmm') + '.bundle')
git -C $src bundle create $bundle --all
git -C $src bundle verify $bundle | Select-Object -Last 2

# 3) full mirror of the working tree (incl .git)
robocopy $src (Join-Path $Target 'mirror-A') /E /R:1 /W:1 /NFL /NDL /NP | Out-Null
if ($LASTEXITCODE -le 7) { Write-Host 'MIRROR OK' } else { Write-Host "MIRROR FAILED rc=$LASTEXITCODE"; exit 1 }

# 4) summary
$sz = (Get-ChildItem -LiteralPath $Target -Recurse -Force | Measure-Object Length -Sum).Sum / 1MB
Write-Host ('BACKUP DONE: {0} | total {1:N0} MB' -f $Target, $sz)
Write-Host 'restore:  git clone <bundle-file> restored-dir   (or just open mirror-A)'
