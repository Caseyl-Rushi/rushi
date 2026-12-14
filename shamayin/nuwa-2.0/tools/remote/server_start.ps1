# 点火 v3：开机自启版（端口守卫：8080 已有人在听就安静退出）
$ErrorActionPreference = "Continue"
$log = "A:\nuwa\server_log.txt"
$listening = Get-NetTCPConnection -LocalPort 8080 -State Listen -ErrorAction SilentlyContinue
if ($listening) {
  Add-Content -Path $log -Value ("[{0}] boot guard: port 8080 already listening, skip" -f (Get-Date -Format 'HH:mm:ss'))
  exit 0
}
$exe = "A:\nuwa\llamacpp\llama-server.exe"
$model = "A:\nuwa\gguf\qwen2.5-7b-instruct-q4_k_m-00001-of-00002.gguf"
& $exe -m $model --host 127.0.0.1 --port 8080 --ctx-size 4096 -t 8 *>> $log
