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
    ("sky-night",    "probe/probe-sky-1123.html?t=night",   "PASS", 60000),   # 12-23 整理代码: 银河改成镜头朝 12 个方向各量一次取最大(方位定本后默认视角里银河只剩边上)·大预算
    ("sky-night0",   "probe/probe-sky-1123.html?t=night0",  "PASS"),
    ("sky-cloudn",   "probe/probe-sky-1123.html?t=cloudn",  "PASS", 60000),   # 12-23 整理代码: 同 sky-night
    ("sky-day",      "probe/probe-sky-1123.html?t=day",     "PASS"),
    # 12-23 整理代码: paper、paper-tex1 两例已退役(纸纹 11-24 退役·?tex=1 只是对照档) → 移入 SKIP
    # (原 paper-tex1 的位置)
    ("fold",         "probe/probe-fold-1124.html",          "PASS"),
    ("boot",         "probe/probe-boot-1124.html",          "PASS"),
    ("boot-noblur",  "probe/probe-boot-1124.html?m=noblur", "PASS"),
    ("light",        "probe/probe-light-1124.html",         "PASS"),
    ("sun",          "probe/probe-sun-1124.html",           "PASS"),
    ("moon",         "probe/probe-moon-1124.html",          "AIMED"),
    ("worklog",      "probe/probe-worklog-1124.html",       "PASS"),
    ("worklog-nodev","probe/probe-worklog-1124.html?m=nodev","PASS"),
    ("store",        "probe/probe-store-1124.html",         "PASS", 60000),   # 11-30: IDB 重的探针给大预算(虚拟时钟比 IDB 真实 I/O 快·守卫 55s 虚拟; ≥90000 会触发 Edge 上限直接 dump)

    ("dial",         "probe/probe-dial-1127.html",        "PASS"),
    ("dial-off",     "probe/probe-dial-1127.html?m=off",  "PASS"),
    ("card",         "probe/probe-card-1130.html",        "PASS"),   # 11-30 卡011: 灯语壁搬家一致性(模块到位/出厂态/有墨/开纸/落笔/封缄/零报错)
    ("card-mail",    "probe/probe-card-1130.html?m=mail", "PASS"),   # 11-30 卡011: ?mail=1 假信箱 3 封(调试参数随模块搬家不丢)
    ("card-fold",    "probe/probe-card-1130.html?m=fold", "PASS", 60000),   # 11-30 卡011-2: 浏览器里真折入(开机 8 张 → 写一封旧信 → 重开 9 张 → 再重开仍 9 张 · validate 零问题 · 旧键仍在)·大预算(fold 链有 IDB 往返)
    ("card-reply",   "probe/probe-card-1130.html?m=reply", "PASS", 60000),   # 12-23 信箱迁移第 2 步: 回信进卡库(不重开页面就到)·关页期间到期→开机补投·重开只投一次·出厂来信不重种·旧钥匙一个字节不动
    ("card-face",    "probe/probe-card-1130.html?m=face", "PASS"),   # 11-30 卡011-3: 信面版式(进灯语壁·样张: 卡亮于光场·分栏线·朱印·串码有墨可读回·留言有墨·2:3)
    ("card-art",     "probe/probe-card-1130.html?m=art",  "PASS", 60000),   # 11-30 卡011-4: 素面(慢粗快细·只认第一指·第二指作废进捏合缩放·撤一笔·落盘·像素有墨·收笔回信面)·大预算(缩略图走 IDB)
    ("card-gest",    "probe/probe-card-1130.html?m=gest", "PASS", 60000),
    ("card-trash",   "probe/probe-card-1130.html?m=trash", "PASS", 60000),
    ("card-stack",   "probe/probe-card-1130.html?m=stack", "PASS", 60000),
    ("card-reader",  "probe/probe-card-1130.html?m=reader", "PASS", 60000),
    ("rm-on",        "probe/probe-rm-1203.html?m=on",        "PASS"),   # 12-03 Casey 裁「减弱动态出生应有」: ?rm=1 强开→自转停·零报错
    ("rm-off",       "probe/probe-rm-1203.html?m=off",       "PASS"),
    ("mo-jing",      "probe/probe-rm-1203.html?m=jing",      "PASS"),   # 12-03 Casey 裁「动·静」: ?mo=jing 静=更慢非静止(仍转·mo=jing·零报错)
    ("mo-set",       "probe/probe-rm-1203.html?m=set",       "PASS"),
    ("card-layout",  "probe/probe-card-1130.html?m=layout", "PASS", 60000),   # 12-03 Casey #1/#2/#4/#6: 竖窗卡 2:3 撑满·工具条只在编辑态升起(落笔升·收笔收)
    ("card-layoutL", "probe/probe-card-1130.html?m=layout&o=land", "PASS", 60000),
    ("card-leak",   "probe/probe-leak-1204.html",           "PASS", 60000),
    ("dial-double",  "probe/probe-dbl-1204.html?m=double",  "PASS", 60000),   # 12-04 Casey 规范②: 小六面体双击=退回主界面
    ("dial-single",  "probe/probe-dbl-1204.html?m=single",  "PASS", 60000),
    ("card-zones",   "probe/probe-zones-1204.html",          "PASS", 60000),
    ("card-signpad", "probe/probe-signpad-1204.html",        "PASS", 60000),
    ("card-layoutN1", "probe/probe-layout-1204.html?t=portrait&w=400&h=760", "PASS", 60000),   # 12-04 五图返工: 写层无纸·三区面板贴卡(竖/横/方折叠三窗·一次只开一个面板·编辑器=卡留言区≤3px·签字版不进小六面体领地)
    ("card-layoutN2", "probe/probe-layout-1204.html?t=landscape&w=800&h=400", "PASS", 60000),
    ("card-layoutN3", "probe/probe-layout-1204.html?t=square&w=620&h=680", "PASS", 60000),
    ("card-layoutN4", "probe/probe-layout-1204.html?t=wide&w=1180&h=840", "PASS", 60000),   # 12-04 两图返工: 电脑宽窗(Casey 真机尺寸)·卡不进领地·弹出示居中   # 12-04 Casey 规范③: 署名签字版(手写签名进卡·拖章盖章·章是必须 canSend)   # 12-04 Casey 规范: 区域分派(致/正文/署名/串码)·摁住收回退役·点外回读态   # 对照: 单击只弹设置·不回盒   # 12-04 Casey bug1: 素面编辑后回盒·编辑层与工具条不得漏在星空上   # 12-03 #1: 横窗(820×420)→横卡 3:2·宽 ≤88%   # 12-03: 设置中心出生件——拨「静」→mo=jing·风雨慢时钟走·存盘 rushi.motion=jing·拨回 dong   # 12-03: 默认(headless 无偏好)→自转在动·零报错   # 12-02 卡011-8: 邮路切读者(写层字进卡·旧键不增·发出→物候架信标签读卡·契约壁读串码)   # 12-02 卡011-7: 摞(发出后新纸从下方浮上来 700ms·到位灯亮一下·纸边恒三层·新纸未认领)   # 12-02 卡011-6: 纸篓(丢却→右下「篓」轻点进·n=1·days=3→右滑换卡→上滑取回 writing·回摞→再丢→73h purge→篓空)   # 12-01 卡011-5: 手势(空白纸灯不亮·轻点进编辑·按住右滑翻面·已动即笔·上滑三段发出 sent·下滑红光丢却 trashed)·idb=0 不依赖 IDB
    ("card-shapeP", "probe/probe-shape-1205.html?t=portrait&w=400&h=760", "PASS", 60000),   # 12-05 卡形定本: 竖窗默认竖卡·角拉<45°弹回·≥45°翻横·偏好记住·内容不丢
    ("card-shapeL", "probe/probe-shape-1205.html?t=landscape&w=800&h=400", "PASS", 60000),   # 12-05 横窗默认横卡·翻竖·异形显示居中不拉伸
    ("card-back", "probe/probe-back-1206.html?w=400&h=760", "PASS", 60000),   # 12-06 背面编辑区定本: 落笔不开门·轻点开门·笔迹钳卡内·卡外轻点退出·禁捏合
    ("card-flipkeep", "probe/probe-flip-back.html", "PASS", 60000),   # 12-06 截图1: 翻回正面卡不丢(saveArt 以 LS 为底合并)·翻背面未轻点不可写
    ("card-layerglue", "probe/probe-layerglue-1206.html", "PASS", 60000),   # 12-06 图1/图2: 背面笔迹层始终贴卡·翻正面/收盒(含编辑态)必隐藏
    ("card-dragfreeze", "probe/probe-dragfreeze-1206.html?drag=1", "PASS", 60000),   # 12-06 桌面拖窗规则: 拖动中冻结·松手排一次·最小 640×480
    ("card-dragfreeoff", "probe/probe-dragfreeze-1206.html?drag=0", "PASS", 60000),   # 12-06 手机路径: 事件即排(照旧)
    ("card-corner2", "probe/probe-corner2-1206.html", "PASS", 60000),   # 12-06: 角上轻点不被吃(篓/致)·背面拉角翻形·角上轻点进编辑·编辑态角上起笔照画
    ("card-signpad-dpr", "probe/probe-signpad-dpr-1206.html", "PASS", 60000),   # 12-06: 签字板手机 DPR·笔迹落点=手指位(不偏左上)·章能拖进手写区
    ("card-signpad2", "probe/probe-signpad2-1206.html", "PASS", 60000),   # 12-06: 签名/章即时上卡·存盘后第二笔仍在(孤儿引用守卫)·撤一笔·重置清字与印·手写板高
    ("card-rack",     "probe/probe-rack2-1214.html?w=390&h=844", "PASS", 60000),   # 12-14 物候架 v2 转轮并入正式: 进面·四卷·手势层不进领地·遮罩线以下是台面·叠放·转轮/轻点掉出/摁住打开/左右换卷·去门口(拨杆转面)·离面收干净(手机)
    ("card-rackN",    "probe/probe-rack2-1214.html?w=1180&h=840", "PASS", 60000),   # 12-14 同上·电脑宽窗(Casey 真机尺寸): 12-16 锚点规则后改为画幅铺满·换卷横拖随屏宽(SW)；原「画面等比贴右」断言已换成 frame-fills-and-anchor-corner
    ("card-rack3",    "probe/probe-rack3-1214.html?w=390&h=844&fz=40", "PASS", 60000),   # 12-14 自检: 空卷·一张卡·28/29/30 张的循环分界·抖动不吃掉摁住·手势孤儿·系统取消·捕获丢失·横移中途被抓住·来新信时掉出的卡·改窗口·一千张卡·40 步随机操作
    ("card-rack4",    "probe/probe-rack4-1216.html?w=390&h=844", "PASS", 60000),   # 12-16 锚点规则(Casey 12-15 定): 画幅铺满·锚点左下角与手机同位·入口右上·左缘染色无缝·卡不拉伸·主卡在右半·手势层盖满·拖/换卷/轻点·改窗(手机)
    ("card-rack4W",   "probe/probe-rack4-1216.html?w=1920&h=1048", "PASS", 60000),  # 同上·电脑全屏宽(λ≈3.96·挂位 55)
    ("card-rack4F",   "probe/probe-rack4-1216.html?w=720&h=808", "PASS", 60000),    # 同上·折叠屏近方形(λ≈1.93·挂位 35·上移 45)
    ("cw",            "probe/probe-cw-1222.html",           "PASS"),   # 12-22 A1: 契约壁搬家一致性(模块到位/布字五/纸面与hi层字节哈希钉 t=5000·?time=12:00/字库种子六/零报错)
]
SKIP = [("grain-1123", "retired 11-24 (paper=light)"), ("paper", "retired 11-24 (paper=light)"), ("paper-tex1", "retired 11-24: ?tex=1 只是对照档"),
        ("lamp/lamp2-1123", "six-lamp system retired 11-8; crystal breathing closed by card001-B2 real-device (sigma<=0.4)"),
        ("cap-sea/cap-zoom/bench-dots", "capture/benchmark helpers, no verdict")]
SLOW = {"fold", "sun", "light", "paper", "paper-tex1", "store", "dial", "dial-off", "card", "card-mail", "card-fold", "card-face", "card-art", "card-gest", "card-trash", "card-stack", "card-reader", "card-layout", "card-layoutL", "card-leak", "dial-double", "dial-single", "card-zones", "card-signpad", "card-layoutN1", "card-layoutN2", "card-layoutN3", "card-layoutN4"}
NODE_CASES = [("schema", "test-card-schema.js")]   # 11-30 卡011-2: 直接跑 node 不走 Edge(脚本与本文件同目录; 退出码 0=绿)

def alive():
    try:
        urllib.request.urlopen(BASE + "/box.html", timeout=3)
        return True
    except Exception:
        return False

def run_case(name, url, expect, dpr, budgetOverride=None):
    budget = budgetOverride or (20000 if name in SLOW else 12000)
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
    here = os.path.dirname(os.path.abspath(__file__))
    for name, script in NODE_CASES:                      # node 例先跑(秒级·红得早)
        total += 1
        try:
            r = subprocess.run(["node", os.path.join(here, script)], capture_output=True, text=True, timeout=40,
                               encoding="utf-8", errors="ignore")
            st = "PASS" if r.returncode == 0 else "FAIL"
            info = ((r.stdout or "").strip().splitlines() or [""])[-1][:60]
        except Exception as e:
            st, info = "FAIL", "ex " + str(e)[:40]
        mark = "ok " if st == "PASS" else "XX "
        print("  [%s] %-14s node   -> %s (%s)" % (mark, name, st, info), flush=True)
        if st != "PASS":
            fails.append("%s@node" % name)
    for case in CASES:
        name, url, expect = case[0], case[1], case[2]
        budgetOverride = case[3] if len(case) > 3 else None   # 可选第 4 元: 虚拟预算 ms(IDB 重的探针给大)
        if only and name not in only:
            continue
        for dpr in dprs:
            total += 1
            st, info = run_case(name, url, expect, dpr, budgetOverride)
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
