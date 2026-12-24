# -*- coding: utf-8 -*-
# regress_peek.py -- 用回归脚本同样的方式（Edge 无头·虚拟时间·直接倒出页面）跑一个探针页面，把没过的项和现场打印出来
# 用法: python web/tools/regress_peek.py "probe/xxx.html?a=1" [dpr=1] [预算ms=60000]
import subprocess, sys, re, json, time
EDGE = r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe"
url = sys.argv[1]
dpr = sys.argv[2] if len(sys.argv) > 2 else "1"
budget = int(sys.argv[3]) if len(sys.argv) > 3 else 60000
port = sys.argv[4] if len(sys.argv) > 4 else "8001"          # 第 4 个参数：端口（新旧对照时把旧版目录起在另一个端口）
full = "http://localhost:" + port + "/" + url + ("&" if "?" in url else "?") + "cb=%d" % int(time.time() * 1000)
cmd = [EDGE, "--headless=new", "--disable-gpu", "--window-size=420,820", "--force-device-scale-factor=%s" % dpr,
       "--virtual-time-budget=%d" % budget, "--dump-dom", full]
r = subprocess.run(cmd, capture_output=True, text=True, timeout=budget // 1000 + 90, encoding="utf-8", errors="ignore")
out = r.stdout or ""
m = re.search(r"PROBE_RESULT (\{.*?\})</pre>", out, re.S)
print("stdout 长度", len(out), "· 找到结果:", bool(m), "· 退出码", r.returncode)
if not m:
    mm = re.search(r'<pre id="out"[^>]*>(.*?)</pre>', out, re.S)
    print("页面上写的:", (mm.group(1)[:300] if mm else "(没有 out)"))
    errs = re.findall(r"Uncaught[^\n]{0,200}", r.stderr or "")
    print("Uncaught:", errs[:5])
    sys.exit(0)
try:
    o = json.loads(m.group(1).replace("&quot;", '"').replace("&amp;", "&").replace("&lt;", "<").replace("&gt;", ">"))
except Exception as e:
    print("解析失败", e, m.group(1)[:300]); sys.exit(0)
print("verdict:", o.get("verdict"), " 没过:", o.get("failed"))
print("fatal:", o.get("fatal"), " loopErr:", o.get("loopErr"), " caught:", o.get("caught"), " stage:", o.get("stage"))
for k in o.get("failed", []):
    print("  ", k, "→", str(o.get(k + "_i"))[:700])
