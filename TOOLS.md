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

### 实机反馈处理法 · 读字验证（2026-10-07 晚）
- 带文字的渲染输出：递验前必须**逐字读一遍**（方向+清晰度）。低对比细笔画是镜像/条带类缺陷的唯一显影剂——只查像素位置/均值会全数漏过（本次两缺陷潜伏 8 天）。
- 收到“说不清哪里不对”的实机反馈：先放大裁切读图的“三问”——顺序反？字形镜像？有无重影？——把模糊反馈翻译成具体缺陷清单再动手。
- 条带取样类渲染的检查法：源窗宽度 vs 条带步长×全局比例（不等即重影）；源窗步进方向 vs 绘制方向（相反即条带内局部镜像）。
- **递验几何体必须验证"体"而非"面"**（10-07 晚教训，向 Casey 致歉轮）：相机在盒内时，六面体应包裹视野——验证判据＝背景占比≈0＋棱线位置可预期；只看"有纸色"会把"单面缩小方块"误判为"六面体已星现"（裁剪 bug 因此漏递一次）。
- **几何验证必须含非默认宽高比**（10-07 晚教训二）：顶/底面 45° 菱形 bug 在横屏下探不到（四角落视线不经过顶底），Casey 竖屏窗口一眼照出四角深色块；盒体验证至少横屏＋竖屏各一帧。
- **方位三关**（10-07 夜补）：每关都要查"顶/底是否入画"——纵向视场随窗口形状浮动（横向写死时），竖屏可能五面全现、横屏可能永远摸不到顶底；验收单必须含：竖屏 / 横屏 / 极端宽高比，各看一次"五面感"。

Add whatever helps you do your job. This is your cheat sheet.
Do not store passwords, API keys, tokens, or secrets here in plain text.
For sensitive items, use aliases and safe context only.

### 画面偏移排查顺序（2026-10-25 实例：浏览器缩放）
- 用户报「画面整体偏」：① 先让用户 Ctrl+0 重置浏览器缩放（本次根因）；② 查 DPR/resize 路径；③ 才轮到投影代码（盒子投影数学上永远 W/2,H/2，先信代码后怀疑）。
- 静帧正对测试钩子：`box.html?still&cube=1&d=0&az=0&el=0`（近面轮廓应完全左右对称）。
- 识图测量与主观感受可能方向相反；以静帧钩子+像素测量为准。