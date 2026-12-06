# -*- coding: utf-8 -*-
# devserve.py -- devserver 常驻守护(第1步工程地基): 端口死了自动拉起, 10s 一巡
# 用法: start-dev.bat 会最小化启动本文件; 也可直接 python tools/devserve.py
import os, sys, time, subprocess, urllib.request

WEB = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))   # web/
# 12-06: 改用带 no-cache 头的 devserver.py(裸 http.server 不发缓存头→iOS/华为浏览器吃启发式缓存拿旧脚本)
CMD = [sys.executable, os.path.join(os.path.dirname(os.path.abspath(__file__)), "devserver.py"), "8001"]

def alive():
    try:
        urllib.request.urlopen("http://localhost:8001/box.html", timeout=3)
        return True
    except Exception:
        return False

if alive():
    print("devserver already running")
print("devserver keeper: checking every 10s ...")
while True:
    if not alive():
        print(time.strftime("%H:%M:%S"), "respawning devserver")
        try:
            subprocess.Popen(CMD)
        except Exception as e:
            print("spawn failed:", e)
    time.sleep(10)
