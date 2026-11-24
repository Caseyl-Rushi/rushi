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
shutil.copytree(SRC, DST, ignore=shutil.ignore_patterns(".zwork", "archive"))
io.open(os.path.join(DST, "build.json"), "w", encoding="utf-8").write(
    json.dumps({"ver": ver, "ts": now.isoformat(timespec="seconds"), "commit": h}, ensure_ascii=False))

subprocess.run(["git", "-C", REPO, "add", "docs"], check=True)
r = subprocess.run(["git", "-C", REPO, "commit", "-m", "publish: " + ver], capture_output=True, text=True)
print("published " + ver + " -> docs/")
print("next: git push (as usual)" + (" | commit: " + (r.stdout.strip() or r.stderr.strip()) if r.returncode else ""))
