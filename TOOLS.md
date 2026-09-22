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

### 控制台编码与中文输出（2026-09-22）
- exec 的 PowerShell 默认 `[Console]::OutputEncoding` = CP936：git 等程序输出的 UTF-8 中文**显示乱码**（字节本身无问题——曾用 node `execFileSync` 字节级验证）。
- 需要看中文输出的命令，前置一句：`[Console]::OutputEncoding = [System.Text.UTF8Encoding]::new()`
- PS 会吞向原生命令参数里的 `%` / `|`：复杂 git 操作用脚本文件 + node `execFileSync`（参数数组、不经 shell）最稳。
- 编码纪律（与项目一致）：PS 写文件一律显式 UTF-8；.ps1 脚本保持纯 ASCII；git commit message 用 `-F` + write 工具生成的 UTF-8 文件。

Add whatever helps you do your job. This is your cheat sheet.
Do not store passwords, API keys, tokens, or secrets here in plain text.
For sensitive items, use aliases and safe context only.
