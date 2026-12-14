# llama.cpp CPU 版下载（URL 写死·404 致命·每块最多重试5次）
$ErrorActionPreference = "Stop"
$log = "$env:USERPROFILE\nuwa_llamacpp_log.txt"
function L($m) { Add-Content -Path $log -Value ("[{0}] {1}" -f (Get-Date -Format 'HH:mm:ss'), $m) }
$ua = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36"
$chunk = 4MB
$buf = New-Object byte[] (1MB)
$asset = "https://gh-proxy.com/https://github.com/ggml-org/llama.cpp/releases/download/b12977/llama-b12977-bin-win-cpu-x64.zip"
$zip = "$env:USERPROFILE\llamacpp.zip"

L "llamacpp v2 fetch start"
$fs = [System.IO.File]::Open($zip, 'OpenOrCreate', 'Write')
$start = [int64]$fs.Length
$fatal = $false
try {
  while (-not $fatal) {
    $end = $start + $chunk - 1
    $req = [System.Net.HttpWebRequest]::Create($asset)
    $req.Method = "GET"; $req.AddRange([int64]$start, [int64]$end)
    $req.Timeout = 30000; $req.ReadWriteTimeout = 120000; $req.UserAgent = $ua
    $req.AllowAutoRedirect = $true
    try {
      $resp = $req.GetResponse()
      $stream = $resp.GetResponseStream()
      $got = 0
      while (($n = $stream.Read($buf, 0, $buf.Length)) -gt 0) { $fs.Write($buf, 0, $n); $got += $n }
      $stream.Close(); $resp.Close(); $fs.Flush()
      $start += $got
      if ($got -lt $chunk) { L ("dl done MB=" + [int]($fs.Length/1MB)); break }
      L ("progress MB=" + [int]($fs.Length/1MB))
    } catch {
      $wex = $_.Exception
      $code = $null
      if ($wex -and $wex.Response) { $code = [int]$wex.Response.StatusCode }
      if ($code -eq 404) { L "404 fatal"; $fatal = $true; break }
      $retries++
      if ($retries -gt 5) { L "retries exhausted"; $fatal = $true; break }
      L ("chunk err (try $retries): " + $_.Exception.Message)
      $fs.Close(); Start-Sleep -Seconds 5
      $fs = [System.IO.File]::Open($zip, 'OpenOrCreate', 'Write')
      $start = $fs.Length
    }
  }
} finally { $fs.Close() }
if ($fatal) { L "task end (fatal)"; exit 1 }
L "extract begin"
if (Test-Path "$env:USERPROFILE\llamacpp") { Remove-Item "$env:USERPROFILE\llamacpp" -Recurse -Force }
Expand-Archive -Path $zip -DestinationPath "$env:USERPROFILE\llamacpp" -Force
Get-ChildItem "$env:USERPROFILE\llamacpp" -Recurse -Filter "*.exe" | ForEach-Object { L ("exe: " + $_.FullName.Replace("$env:USERPROFILE\llamacpp\", "")) }
L "llamacpp v2 fetch end"
