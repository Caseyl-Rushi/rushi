# -*- coding: utf-8 -*-
# regress.py -- 一键回归(第1步工程地基): 冒烟五关 + 全部探针 x DPR{1,2.5}, 出绿/红
# 用法: python web/tools/regress.py [--fast]    (--fast = 只跑 DPR1)
# 退出码: 0=全绿 1=有红 2=devserver 未启动(先跑 start-dev.bat)
import subprocess, sys, os, re, time, urllib.request

EDGE = r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe"
BASE = "http://localhost:8001"

# (name, path, expect)  expect: PASS / AIMED(仅目视探针) / special(冒烟五关)
CASES = [
    ("smoke",        "box-smoke.html",                      "special"),
    ("hit",          "probe/probe-hit-1123.html",           "PASS"),
    ("sea",          "probe/probe-sea-1123.html",           "PASS"),
    ("sky-night",    "probe/probe-sky-1123.html?t=night",   "PASS"),
    ("sky-night0",   "probe/probe-sky-1123.html?t=night0",  "PASS"),
    ("sky-cloudn",   "probe/probe-sky-1123.html?t=cloudn",  "PASS"),
    ("sky-day",      "probe/probe-sky-1123.html?t=day",     "PASS"),
    ("paper",        "probe/probe-paper-1123.html",         "PASS"),
    ("paper-tex1",   "probe/probe-paper-1123.html?tex=1",   "PASS"),
    ("fold",         "probe/probe-fold-1124.html",          "PASS"),
    ("boot",         "probe/probe-boot-1124.html",          "PASS"),
    ("boot-noblur",  "probe/probe-boot-1124.html?m=noblur", "PASS"),
    ("light",        "probe/probe-light-1124.html",         "PASS"),
    ("sun",          "probe/probe-sun-1124.html",           "PASS"),
    ("moon",         "probe/probe-moon-1124.html",          "AIMED"),
    ("worklog",      "probe/probe-worklog-1124.html",       "PASS"),
    ("worklog-nodev","probe/probe-worklog-1124.html?m=nodev","PASS"),
    ("store",        "probe/probe-store-1124.html",         "PASS"),
    ("dial",         "probe/probe-dial-1127.html",        "PASS"),
    ("dial-off",     "probe/probe-dial-1127.html?m=off",  "PASS"),
    ("card",         "probe/probe-card-1130.html",        "PASS"),   # 11-30 卡011: 灯语壁搬家一致性(模块到位/出厂态/有墨/开纸/落笔/封缄/零报错)
    ("card-mail",    "probe/probe-card-1130.html?m=mail", "PASS"),   # 11-30 卡011: ?mail=1 假信箱 3 封(调试参数随模块搬家不丢)
]
SKIP = [("grain-1123", "retired 11-24 (paper=light)"),
        ("lamp/lamp2-1123", "six-lamp system retired 11-8; crystal breathing closed by card001-B2 real-device (sigma<=0.4)"),
        ("cap-sea/cap-zoom/bench-dots", "capture/benchmark helpers, no verdict")]
SLOW = {"fold", "sun", "light", "paper", "paper-tex1", "store", "dial", "dial-off", "card", "card-mail"}

def alive():
    try:
        urllib.request.urlopen(BASE + "/box.html", timeout=3)
        return True
    except Exception:
        return False

def run_case(name, url, expect, dpr):
    budget = 20000 if name in SLOW else 12000
    cb = ("&" if "?" in url else "?") + "cb=%d" % int(time.time() * 1000)   # cache-buster: Edge may serve a stale probe page otherwise
    cmd = [EDGE, "--headless=new", "--disable-gpu", "--hide-scrollbars",
           "--force-device-scale-factor=%s" % dpr, "--window-size=420,820",
           "--virtual-time-budget=%d" % budget, "--dump-dom", BASE + "/" + url + cb]
    try:
        out = subprocess.run(cmd, capture_output=True, text=True, timeout=budget // 1000 + 90,
                             encoding="utf-8", errors="ignore")
        dom = out.stdout or ""
    except Exception as e:
        return "FAIL", "timeout/" + str(e)[:40]
    if expect == "special":
        ok = all(('id="r%d" class="row ok"' % n) in dom for n in (1, 2, 3, 4, 5))   # five gate divs flipped ok (hidden .row.bad + script X-literals make text scan unreliable)
        return ("PASS" if ok else "FAIL"), "smoke 5 gates"
    m = re.search(r'"verdict"\s*:\s*"(\w+)"', dom)
    if not m:
        return "FAIL", "no verdict in dump"
    v = m.group(1)
    return ("PASS" if v == expect else "FAIL"), v

def main():
    fast = "--fast" in sys.argv
    only = None
    for a in sys.argv:
        if a.startswith("--only="):
            only = set(a[7:].split(","))
    if not alive():
        print("[FATAL] devserver not running -- double-click start-dev.bat first")
        sys.exit(2)
    dprs = [1] if fast else [1, 2.5]
    fails, total = [], 0
    print("regression: %d cases x %d dpr" % (len(CASES), len(dprs)))
    for name, url, expect in CASES:
        if only and name not in only:
            continue
        for dpr in dprs:
            total += 1
            st, info = run_case(name, url, expect, dpr)
            mark = "ok " if st == "PASS" else "XX "
            print("  [%s] %-14s dpr%-4s -> %s (%s)" % (mark, name, dpr, st, info), flush=True)
            if st != "PASS":
                fails.append("%s@dpr%s" % (name, dpr))
    for name, why in SKIP:
        print("  [--] %-14s skipped: %s" % (name, why))
    print("-" * 56)
    if fails:
        print("RESULT: FAIL (%d/%d red)" % (len(fails), total))
        for f in fails:
            print("   red:", f)
        sys.exit(1)
    print("RESULT: PASS (%d/%d green)" % (total, total))

if __name__ == "__main__":
    main()
