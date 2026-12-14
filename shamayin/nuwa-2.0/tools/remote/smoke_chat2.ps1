[Console]::OutputEncoding = [System.Text.Encoding]::UTF8
$ErrorActionPreference = "Continue"
$body = @{
  messages = @(
    @{ role = "user"; content = "用一个词回答：天空是什么颜色？" }
  )
  max_tokens = 20
  temperature = 0.7
} | ConvertTo-Json -Depth 5
$bytes = [System.Text.Encoding]::UTF8.GetBytes($body)
try {
  $r = Invoke-RestMethod -Uri "http://127.0.0.1:8080/v1/chat/completions" -Method Post -Body $bytes -ContentType "application/json; charset=utf-8" -TimeoutSec 120
  Write-Output ("reply: " + $r.choices[0].message.content)
} catch {
  Write-Output ("smoke err: " + $_.Exception.Message)
}
