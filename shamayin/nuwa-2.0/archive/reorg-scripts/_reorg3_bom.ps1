# 文件归位 v3：散落目录 → nuwa-2.0/
$root = 'A:\如是AI\shamayin'

# 1. concept-art → nuwa-2.0/assets/concept-art（视觉资产）
$ca = Join-Path $root 'concept-art'
if (Test-Path $ca) {
  $dst = Join-Path $root 'nuwa-2.0\assets\concept-art'
  New-Item -ItemType Directory -Path (Split-Path $dst) -Force | Out-Null
  Move-Item -Path $ca -Destination $dst
  Write-Host 'concept-art -> nuwa-2.0/assets/concept-art'
}

# 2. prototype/index.html 与 archive 重复（同 MD5）→ 删除，空目录移除
$pi = Join-Path $root 'prototype'
if (Test-Path $pi) {
  & git -C $root ls-files --error-unmatch -- 'prototype/index.html' *> $null
  if ($LASTEXITCODE -eq 0) { & git -C $root rm -- 'prototype/index.html' *> $null } 
  else { Remove-Item -Path (Join-Path $pi 'index.html') -Force }
  Write-Host 'prototype/index.html 已清（与 archive 重复）'
  if (!(Get-ChildItem $pi -Force | Select-Object -First 1)) { Remove-Item $pi }
}

# 3. rushiyuanxing（Godot 项目）→ nuwa-2.0/rushiyuanxing
$ru = Join-Path $root 'rushiyuanxing'
if (Test-Path $ru) {
  $dst2 = Join-Path $root 'nuwa-2.0\rushiyuanxing'
  Move-Item -Path $ru -Destination $dst2
  Write-Host 'rushiyuanxing -> nuwa-2.0/rushiyuanxing'
}

# 4. 如是·公开日志 → nuwa-2.0/docs/如是·公开日志/
$lg = Join-Path $root '如是·公开日志'
if (Test-Path $lg) {
  $dst3 = Join-Path $root 'nuwa-2.0\docs\如是·公开日志'
  New-Item -ItemType Directory -Path $dst3 -Force | Out-Null
  Get-ChildItem $lg -File | ForEach-Object { Move-Item -Path $_.FullName -Destination (Join-Path $dst3 $_.Name) }
  if (!(Get-ChildItem $lg -Force | Select-Object -First 1)) { Remove-Item $lg }
  Write-Host '如是·公开日志 -> nuwa-2.0/docs/如是·公开日志/'
}

# 5. 概念孵化/时间海.md → nuwa-2.0/docs/
$ch = Join-Path $root '概念孵化'
if (Test-Path $ch) {
  Get-ChildItem $ch -File | ForEach-Object {
    $dst4 = Join-Path $root 'nuwa-2.0\docs'
    Move-Item -Path $_.FullName -Destination (Join-Path $dst4 $_.Name)
    Write-Host "$($_.Name) -> docs/"
  }
  if (!(Get-ChildItem $ch -Force | Select-Object -First 1)) { Remove-Item $ch }
}

Write-Host '=== DONE v3 ==='
