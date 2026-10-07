# TOOLS.md - Local Notes

Skills define _how_ tools work. This file is for _your_ specifics — the stuff that is unique to your setup.

## What Goes Here

Things like:

- Camera names and locations
- SSH hosts and aliases
- Preferred voices for TTS
- Speaker/room names
- Device nicknames
- Anything environment-specific

## Examples

```markdown
### Cameras

- living-room → Main area, 180° wide angle
- front-door → Entrance, motion-triggered

### SSH

- home-server → 192.168.1.100, user: admin

### TTS

- Preferred voice: "Nova" (warm, slightly British)
- Default speaker: Kitchen HomePod
```

## Why Separate?

Skills are shared. Your setup is yours. Keeping them apart means you can update skills without losing your notes, and share skills without leaking your infrastructure.

---

## 环境笔记（OpenClaw exec / Windows）

### 无头截图稳定配方（2026-09-28 重大发现）
- **headless Edge 截图必须加 `--run-all-compositor-stages-before-draw`**——vtb 模式下截图飘忽（同代码一跑 PASS 一跑零产出）的根治；不加时早期碰巧能跑，后期必飘。
- 截图前若连日多次跑：先清残留进程（Get-CimInstance Win32_Process, filter msedge + CommandLine 匹配 'Users\Public\ep_' 或 'headless=new'），否则资源堆积导致起不来。
- 单次跑串行 + Start-Sleep 3-4s + 独立 user-data-dir（ep_vNN_x）；不要并发截图（会互踩）。

### 控制台编码与中文输出（2026-09-22）
- exec 的 PowerShell 默认 `[Console]::OutputEncoding` = CP936：git 等程序输出的 UTF-8 中文**显示乱码**（字节本身无问题——曾用 node `execFileSync` 字节级验证）。
- 需要看中文输出的命令，前置一句：`[Console]::OutputEncoding = [System.Text.UTF8Encoding]::new()`
- PS 会吞向原生命令参数里的 `%` / `|`：复杂 git 操作用脚本文件 + node `execFileSync`（参数数组、不经 shell）最稳。
- 编码纪律（与项目一致）：PS 写文件一律显式 UTF-8；.ps1 脚本保持纯 ASCII；git commit message 用 `-F` + write 工具生成的 UTF-8 文件。

### CDP 截图/实况测试工具（2026-10-07 新家当）
- **`--screenshot` 输出尺寸不跟 `--window-size` 走**（无头实测 500×450×DPR≈756×488）——像素探针/截图分析前必须先打印真实尺寸，否则会把“探针采错坐标”误诊成“页面黑屏”（10-07 学费）。
- **稳定法器已固化**：`.openclaw/tools/shot.js`（CDP 强制视口截图，`node shot.js <url> <out.png> [W] [H] [waitMs]`，默认 1600×900）+ `.openclaw/tools/live.js`（CDP 合成鼠标实况测试：短按/按住/拖动/松手，配页面 `?dbg=1` 钩子读内部状态）。
- 无头脚本日志纪律：关键结果 `appendFileSync` 落盘（`process.exit` 会吞 stdout 缓冲）；spawn Edge 别忘 `--user-data-dir=` 前缀（漏写=Edge 把路径当 URL 打开，调试口不通且静默）。

### 无头工具链纪律（2026-10-07 修复轮）
- **收尾必须 Browser.close**（经 `/json/version` 的浏览器级 WS 发出）——`proc.kill()` 杀不动“发射后不管”的 Edge 实例，连日堆积过 27 进程/1.8GB（疑似历次卡死土壤）；改后单跑复测残留 0。
- **测试必须含“无交互初始帧”**：主循环漏启动（打开即黑屏）藏了 8 天——此前验证全在交互后取样。自检/递验一律先拍“打开原样第一帧”。
- 排查留档在 `.openclaw/tmp/`：capbatch（多 URL 静帧批次）/ dualver（v1 对照）/ textprobe / imgstats1-4（像素统计）。

Add whatever helps you do your job. This is your cheat sheet.
Do not store passwords, API keys, tokens, or secrets here in plain text.
For sensitive items, use aliases and safe context only.
