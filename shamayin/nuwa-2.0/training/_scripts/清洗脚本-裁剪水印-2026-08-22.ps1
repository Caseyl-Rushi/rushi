# 训练集水印清洗脚本（2026-08-22）
# 作用：批量裁剪 train-set 中 25 张带水印图的右下角 12%（宽高各 12%），生成 train-set-clean/
# 依据：26 张逐张检查——25 张水印在右下角边缘不压主体；rushi-53 无水印，原样复制
# 安全：原始 train-set/ 不动，输出到 train-set-clean/（冗余原则）
# 注意：路径用 $PSScriptRoot 相对化（避免中文路径编码问题）；请用 -ExecutionPolicy Bypass 运行
Add-Type -AssemblyName System.Drawing

$base = $PSScriptRoot
$src = Join-Path $base "train-set"
$dst = Join-Path $base "train-set-clean"
New-Item -ItemType Directory -Path $dst -Force | Out-Null

# 无水印例外：rushi-53（直接复制）
$skipCrop = @('rushi-53.png')

$all = Get-ChildItem "$src\*.png" | Sort-Object Name
$done = 0
foreach ($f in $all) {
  $img = [System.Drawing.Image]::FromFile($f.FullName)
  $w = $img.Width; $h = $img.Height
  if ($skipCrop -contains $f.Name) {
    # 无水印：原样复制
    $img.Save("$dst\$($f.Name)", [System.Drawing.Imaging.ImageFormat]::Png)
    Write-Output ("COPY  {0}  ({1}x{2})" -f $f.Name, $w, $h)
  } else {
    # 裁右下角 12%：保留左上 88% x 88%
    $nw = [int]($w * 0.88); $nh = [int]($h * 0.88)
    $bmp = New-Object System.Drawing.Bitmap($nw, $nh)
    $g = [System.Drawing.Graphics]::FromImage($bmp)
    $srcRect = New-Object System.Drawing.Rectangle(0, 0, $nw, $nh)
    $dstRect = New-Object System.Drawing.Rectangle(0, 0, $nw, $nh)
    $g.DrawImage($img, $dstRect, $srcRect, [System.Drawing.GraphicsUnit]::Pixel)
    $g.Dispose()
    $bmp.Save("$dst\$($f.Name)", [System.Drawing.Imaging.ImageFormat]::Png)
    $bmp.Dispose()
    Write-Output ("CROP {0}  {1}x{2} -> {3}x{4}" -f $f.Name, $w, $h, $nw, $nh)
  }
  $img.Dispose()
  $done++
}
Write-Output ("DONE {0}/{1} files -> {2}" -f $done, $all.Count, $dst)
