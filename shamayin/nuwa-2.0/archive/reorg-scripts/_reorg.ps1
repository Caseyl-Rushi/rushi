# 文件归位：shamayin/ 根下 → nuwa-2.0/（docs / archive / 展示）
$ErrorActionPreference = 'Stop'
$root = 'A:\如是AI\shamayin'

$docs = @(
  'gdd-01-第一天.md','gdd-02-日常循环.md','gdd-03-经济系统.md','gdd-04-公共决策系统.md',
  'gdd-05-街区与城市空间.md','gdd-06-文明迭代.md','gdd-07-界面设计稿.md','gdd-08-技术方案.md','gdd-09-阳台设计框架.md',
  '三个月诞生计划-2026-08-04.html','三个月诞生计划-2026-08-04.md',
  '两个月作战计划-2026-08-04.html','两个月作战计划-2026-08-04.md',
  '两个月路线图-2026-08-04.html','两周计划-2026-07-27.md','开发计划.md',
  '三层空间布局定义-2026-08-07.md','技术选型评估-godot-vs-web.md',
  '十二系统·完整梳理与论证.md','十二系统架构评审.md','系统架构·最终定义.md',
  '哲学思想总纲.md','如是-casey的完整构想.md','女娲计划2.0-架构设计.md',
  '项目全貌档案.md','项目总览.md',
  '回响系统报告-2026-08-12.html','回响系统报告-2026-08-12.md',
  '陪审系统设计-2026-08-13.html','陪审系统设计-2026-08-13.md',
  '阳台系统设计-2026-08-13.html','阳台系统设计-2026-08-13.md',
  '工作整理-2026-08-12.html',
  '街道居民册.md','npc台词编辑表.md','画师需求文档-房间全景图.md','概念图-生成文案.md',
  'readme.md','todo.md'
)
$archive = @(
  'architecture.md','文件清理报告.md','demo.html','index.html',
  '茉莉花-五线谱.html','茉莉花-标准乐谱.html','茉莉花街道-路网平面图.html','茉莉花街道总体规划总平图.html',
  '街道几何规划图.html','街道画轴-v7.html'
)
$show = @('十二系统-完整档案.html','项目拆解-活体模型.html')

function Move-One($f, $cat) {
  $src = Join-Path $root $f
  if (!(Test-Path $src)) { Write-Host "SKIP(不存在): $f"; return }
  $dstDir = Join-Path $root "nuwa-2.0\$cat"
  if (!(Test-Path $dstDir)) { New-Item -ItemType Directory -Path $dstDir -Force | Out-Null }
  # git 跟踪判定
  $tracked = git -C $root ls-files --error-unmatch -- $f 2>$null
  if ($LASTEXITCODE -eq 0) {
    git -C $root mv -- $f "nuwa-2.0/$cat/$f"
    Write-Host "git-mv: $f -> $cat/"
  } else {
    Move-Item -Path $src -Destination (Join-Path $dstDir $f)
    Write-Host "move  : $f -> $cat/"
  }
}

foreach ($f in $docs) { Move-One $f 'docs' }
foreach ($f in $archive) { Move-One $f 'archive' }
foreach ($f in $show) { Move-One $f '展示' }

# 周报 → docs/周报/
$wbSrc = Join-Path $root '周报'
if (Test-Path $wbSrc) {
  $wbDst = Join-Path $root 'nuwa-2.0\docs\周报'
  if (!(Test-Path $wbDst)) { New-Item -ItemType Directory -Path $wbDst -Force | Out-Null }
  Get-ChildItem $wbSrc -File | ForEach-Object {
    $rel = $_.Name
    $tracked = git -C $root ls-files --error-unmatch -- "周报/$rel" 2>$null
    if ($LASTEXITCODE -eq 0) {
      git -C $root mv -- "周报/$rel" "nuwa-2.0/docs/周报/$rel"
    } else {
      Move-Item -Path $_.FullName -Destination (Join-Path $wbDst $rel)
    }
    Write-Host "周报: $rel -> docs/周报/"
  }
  if (!(Get-ChildItem $wbSrc -Force | Select-Object -First 1)) { Remove-Item $wbSrc }
}

Write-Host '=== DONE ==='
