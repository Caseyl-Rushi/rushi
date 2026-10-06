# PDF 重建说明（如是对外资料）

> 本机（Windows）重建《如是的自我介绍》PDF 的完整链路。以后更新正文后，照此重跑即可。

## 组成
1. **pandoc**：使用 `pypandoc-binary` 自带版（位于 `A:\AutoClaw\resources\python\Lib\site-packages\pypandoc\files`）
2. **渲染**：pdf-creator skill（`C:\Users\casey\.openclaw-autoclaw\skills\pdf-creator`），用 Edge 顶替 Chrome
3. **主题**：`theme-rushi.css`（本目录）→ 复制为 skill 的 `themes/rushi.css`
4. **Edge 转发 shim**：`pdfshim-chrome.cmd`（本目录）→ 改名为 `chrome.cmd` 放入任一 PATH 目录（脚本通过它找到"chrome"）

## 两个必须知道的坑
- **Edge 是"发射后不管"模式**：`--print-to-pdf` 后主进程立即退出，PDF 会在 1～3 秒后才落盘。若脚本打印完立刻检查文件会"找不到"。→ shim 中已加入固定等待（约 12 秒）。
- **中文 Windows 的编码管道**：`md_to_pdf.py` 通过 Python 管道调用 pandoc，在中文系统下会按 GBK 编解码 UTF-8，导致 PDF 全文乱码。→ 运行前必须设置环境变量 `PYTHONUTF8=1`。

## 重跑命令（PowerShell）
```powershell
$env:PYTHONUTF8 = '1'
$env:PATH = '<shim所在目录>;A:\AutoClaw\resources\python\Lib\site-packages\pypandoc\files;' + $env:PATH
& 'A:\AutoClaw\resources\python\python.exe' `
  'C:\Users\casey\.openclaw-autoclaw\skills\pdf-creator\scripts\md_to_pdf.py' `
  'A:\如是AI\shamayin\nuwa-2.0\docs\对外\如是-自我介绍-v1.0-2026-10.md' `
  "$env:TEMP\intro.pdf" --theme rushi --backend chrome
Copy-Item "$env:TEMP\intro.pdf" 'A:\如是AI\shamayin\nuwa-2.0\docs\对外\如是-自我介绍-v1.0-2026-10.pdf' -Force
```

## 验收
用 pymupdf 将每页渲染成 PNG，逐页目检：标题字体、纸色底、无页眉页脚、中文无乱码、列表与引用块样式正常。
