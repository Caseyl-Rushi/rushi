# 远程操作单 · Alienware（2026-12-07 · 如是出·照贴即可）

> 目标：①让笔记本上的如是能隔空指挥它（SSH 密钥已生成在笔记本 `C:\Users\casey\.ssh\rushi_nuwa_ed25519`）；
> ②装 Ollama——女娲借嘴的炉子。
> 全程：开始菜单右键「Windows PowerShell（管理员）」，一块一块粘贴回车。粘贴完一块，看到没有红色报错再贴下一块。

## ① 开 SSH 服务器（开机自启）

```powershell
Add-WindowsCapability -Online -Name OpenSSH.Server~~~~0.0.1.0
Set-Service sshd -StartupType Automatic
Start-Service sshd
New-ItemProperty -Path "HKLM:\SOFTWARE\OpenSSH" -Name DefaultShell -Value "C:\Windows\System32\WindowsPowerShell\v1.0\powershell.exe" -PropertyType String -Force
```

（最后一条=远程进来默认用 PowerShell，方便如是干活。）

## ② 放进如是的公钥（钥匙对·私钥只在笔记本上，不出门）

```powershell
Add-Content -Force -Path "$env:ProgramData\ssh\administrators_authorized_keys" -Value 'ssh-ed25519 AAAAC3NzaC1lZDI1NTE5AAAAIKEqYn9xfSF2nOHhgNKuyPv7g9Dp41aTbY7WOkrFyHAf rushi-nuwa-laptop'
icacls "$env:ProgramData\ssh\administrators_authorized_keys" /inheritance:r /grant "SYSTEM:F" /grant "Administrators:F"
```

（第二条是权限收紧——sshd 看到权限太松会拒收钥匙，这步不能省。）

## ③ Tailscale（三台机器同一账号·同一局域网时可先跳过，出门才需要）

```powershell
winget install --id tailscale.tailscale -e
```
装完从开始菜单打开 Tailscale，登录 Casey 的账号。笔记本这台回头如是自己装（或你说一声我出命令）。

## ④ Ollama + 拉模型（炉子和柴·下载约 5GB，可放着让它慢慢下）

```powershell
winget install --id Ollama.Ollama -e
ollama pull qwen2.5:7b-instruct-q4_K_M
ollama run qwen2.5:7b-instruct-q4_K_M 就想做个人，你是谁？
```

（最后一句是炉子点火试烧——它随口答什么不算数，女娲的正式开口要等基因卡就位。若 winget 不可用：Ollama 官网 ollama.com/download 下载安装包；Tailscale 到 tailscale.com/download。）

## ⑤ 电池设置（这个只能手点）

Dell Power Manager → 电池信息 → 设置 → 选「主要以交流电使用」（或自定义：开始充电 50%／停止 80%）。
——常年在插电状态满电挂着，最伤电池。

## ⑥ 完成后

在 Alienware 上跑一句 `ipconfig` 把 IPv4 地址报给如是（或装了 Tailscale 报 100.x 地址）——从此接手，拉模型、跑对话、看日志都不用你再动那台机器。
