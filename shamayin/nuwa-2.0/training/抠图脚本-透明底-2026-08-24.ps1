# 组件抠图脚本 v2（2026-08-24）
# 作用：components/ 下纯色背景图 → 背景透明 PNG，输出到 components-t/
# 逻辑：四角采样背景色 → GetPixel/SetPixel 逐像素（距离>容差保留，<容差透明，中间带半透明过渡）
# 跳过：四角颜色分散（非纯色背景）的图
# 安全：原图不动，输出新目录 components-t/
Add-Type -AssemblyName System.Drawing

$base = $PSScriptRoot
$src = Join-Path $base "components"
$dst = Join-Path $base "components-t"
New-Item -ItemType Directory -Path $dst -Force | Out-Null

$tolerance = 40
$feather = 18

$skip = @(); $done = 0
Get-ChildItem "$src" -Recurse -Filter *.png | Sort-Object FullName | ForEach-Object {
  $rel = $_.FullName.Substring($src.Length + 1)
  $outFile = Join-Path $dst $rel
  New-Item -ItemType Directory -Path (Split-Path $outFile) -Force | Out-Null

  $bmp = New-Object System.Drawing.Bitmap($_.FullName)
  $w = $bmp.Width; $h = $bmp.Height

  # 四角采样 8x8 平均背景色 + 平均绝对偏差
  $pts = @(@(4,4), @($w-12,4), @(4,$h-12), @($w-12,$h-12))
  $rs=@(); $gs=@(); $bs=@()
  foreach ($p in $pts) {
    for ($x=0; $x -lt 8; $x++) { for ($y=0; $y -lt 8; $y++) {
      $c = $bmp.GetPixel($p[0]+$x, $p[1]+$y)
      $rs += $c.R; $gs += $c.G; $bs += $c.B
    }}
  }
  $br = ($rs | Measure-Object -Average).Average
  $bgc = ($gs | Measure-Object -Average).Average
  $bb = ($bs | Measure-Object -Average).Average
  $mad = (($rs | ForEach-Object {[math]::Abs($_ - $br)}) | Measure-Object -Average).Average +
         (($gs | ForEach-Object {[math]::Abs($_ - $bgc)}) | Measure-Object -Average).Average +
         (($bs | ForEach-Object {[math]::Abs($_ - $bb)}) | Measure-Object -Average).Average

  if ($mad -gt 25) {
    $skip += $rel
    $bmp.Dispose()
    Write-Output ("SKIP {0} (bg variance {1:N1})" -f $rel, $mad)
    return
  }

  $out = New-Object System.Drawing.Bitmap($w, $h, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
  $g = [System.Drawing.Graphics]::FromImage($out)
  $g.DrawImage($bmp, 0, 0, $w, $h); $g.Dispose()

  for ($y = 0; $y -lt $h; $y++) {
    for ($x = 0; $x -lt $w; $x++) {
      $c = $bmp.GetPixel($x, $y)
      $dist = [math]::Max([math]::Abs($c.R - $br), [math]::Max([math]::Abs($c.G - $bgc), [math]::Abs($c.B - $bb)))
      if ($dist -lt $tolerance) {
        $out.SetPixel($x, $y, [System.Drawing.Color]::FromArgb(0, $c.R, $c.G, $c.B))
      } elseif ($dist -lt ($tolerance + $feather)) {
        $t = ($dist - $tolerance) / $feather
        $a = [int]([math]::Round($t * 255))
        $out.SetPixel($x, $y, [System.Drawing.Color]::FromArgb($a, $c.R, $c.G, $c.B))
      }
    }
  }
  $out.Save($outFile, [System.Drawing.Imaging.ImageFormat]::Png)
  $out.Dispose(); $bmp.Dispose()
  $done++
  Write-Output ("OK   {0}" -f $rel)
}

Write-Output ("`nDONE {0} processed, {1} skipped" -f $done, $skip.Count)
if ($skip.Count -gt 0) { Write-Output "SKIPPED:"; $skip | ForEach-Object { Write-Output "  $_" } }