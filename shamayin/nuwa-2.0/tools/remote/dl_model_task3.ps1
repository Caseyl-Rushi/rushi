# v3: 断点续传版分块下载（进度=文件真实长度；错误续传按实际长度）
$ErrorActionPreference = "Continue"
$log = "$env:USERPROFILE\nuwa_model_log.txt"
function L($m) { Add-Content -Path $log -Value ("[{0}] {1}" -f (Get-Date -Format 'HH:mm:ss'), $m) }
$ua = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36"
$dir = "$env:USERPROFILE\gguf"
New-Item -ItemType Directory -Force -Path $dir | Out-Null
$base = "https://modelscope.cn/models/Qwen/Qwen2.5-7B-Instruct-GGUF/resolve/master/"
$chunk = 64MB
$buf = New-Object byte[] (1MB)

function DlChunked($u, $out) {
  L ("v3 dl begin: " + $out)
  $fs = [System.IO.File]::Open($out, 'OpenOrCreate', 'Write')
  $start = $fs.Length
  if ($start -gt 0) { L ("resume from MB=" + [int]($start/1MB)) }
  try {
    while ($true) {
      $end = $start + $chunk - 1
      $req = [System.Net.HttpWebRequest]::Create($u)
      $req.Method = "GET"
      $req.AddRange([int64]$start, [int64]$end)
      $req.Timeout = 30000
      $req.ReadWriteTimeout = 120000
      $req.UserAgent = $ua
      $req.AllowAutoRedirect = $true
      try {
        $resp = $req.GetResponse()
        $stream = $resp.GetResponseStream()
        $got = 0
        while (($n = $stream.Read($buf, 0, $buf.Length)) -gt 0) {
          $fs.Write($buf, 0, $n)
          $got += $n
        }
        $stream.Close(); $resp.Close()
        $fs.Flush()
        $start += $got
        L ("chunk ok, file MB=" + [int]($fs.Length/1MB))
        if ($got -lt $chunk) { L "final chunk reached"; break }
      } catch {
        L ("chunk err @{0}MB: {1}" -f [int]($start/1MB), $_.Exception.Message)
        $fs.Close()
        Start-Sleep -Seconds 5
        $fs = [System.IO.File]::Open($out, 'OpenOrCreate', 'Write')
        $start = $fs.Length
        L ("resume from MB=" + [int]($start/1MB))
      }
    }
  } finally {
    $fs.Close()
  }
  L ("v3 dl done: " + $out)
}

L "model task v3 start"
DlChunked ($base + "qwen2.5-7b-instruct-q4_k_m-00001-of-00002.gguf") "$dir\qwen2.5-7b-instruct-q4_k_m-00001-of-00002.gguf"
DlChunked ($base + "qwen2.5-7b-instruct-q4_k_m-00002-of-00002.gguf") "$dir\qwen2.5-7b-instruct-q4_k_m-00002-of-00002.gguf"
Get-ChildItem $dir | ForEach-Object { L ("have: " + $_.Name + " MB=" + [int]($_.Length/1MB)) }
L "model task v3 end"
