# -*- coding: utf-8 -*-
# publish.py -- 发布: web/ -> 仓库根 docs/ (Pages 部署目录; GitHub 与 Gitee 的 Pages 都支持 master + /docs)
# 用法: python web/tools/publish.py
# 之后 Casey 照常 git push; Gitee Pages 需在网页上点一次「更新」, GitHub Pages 自动上线。
# build.json (版本戳) 随发布写入, 工记面板自动带上 (devserver 上 404 = 'dev')。
import shutil, subprocess, json, datetime, os, io

REPO = r"A:\如是AI"
SRC = os.path.join(REPO, "shamayin", "nuwa-2.0", "web")
DST = os.path.join(REPO, "docs")

h = subprocess.run(["git", "-C", REPO, "rev-parse", "--short", "HEAD"], capture_output=True, text=True).stdout.strip()
now = datetime.datetime.now()
ver = now.strftime("%Y%m%d-%H%M") + "-" + h

if os.path.isdir(DST):
    shutil.rmtree(DST)
shutil.copytree(SRC, DST, ignore=shutil.ignore_patterns(".zwork", "archive", "__pycache__", "*.pyc"))
io.open(os.path.join(DST, "build.json"), "w", encoding="utf-8").write(
    json.dumps({"ver": ver, "ts": now.isoformat(timespec="seconds"), "commit": h}, ensure_ascii=False))

# 12-06(Casey: 发布了手机仍是旧版): GitHub Pages 自带 max-age=600 缓存·主屏 PWA 更固执——给 box.html 里所有 js/ 脚本引用加 ?v=<ver>，每次发布必拿新文件
import re
bp = os.path.join(DST, "box.html")
html = io.open(bp, encoding="utf-8").read()
html2, n = re.subn(r'(<script[^>]*src=")(js/[^"?]+)(")', lambda m: m.group(1) + m.group(2) + "?v=" + ver + m.group(3), html)
io.open(bp, "w", encoding="utf-8", newline="").write(html2)
print("box.html: %d script refs versioned (?v=%s)" % (n, ver))

subprocess.run(["git", "-C", REPO, "add", "docs"], check=True)
r = subprocess.run(["git", "-C", REPO, "commit", "-m", "publish: " + ver], capture_output=True, text=True)
print("published " + ver + " -> docs/")
print("next: git push (as usual)" + (" | commit: " + (r.stdout.strip() or r.stderr.strip()) if r.returncode else ""))
