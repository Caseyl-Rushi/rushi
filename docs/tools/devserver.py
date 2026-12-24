# -*- coding: utf-8 -*-
# devserver.py — 真机调试服务器: http.server + 强制 no-cache(手机每次刷新必拿最新)
# 10-30: python -m http.server 不发缓存头, 华为浏览器对旧 URL 用启发式缓存——Casey 改动后刷新拿旧版
# 12-06: iOS(主屏 PWA)同样吃启发式缓存→背面不能编辑/无重置=旧脚本; 此服务器必须作为唯一 devserver(devserve.py 守护已改用它)
#        另: 动态提供 /build.json(ver=dev-<commit>)——手机工记自带版本号, 一眼看出跑的是哪一版
import http.server, socketserver, sys, os, json, subprocess, datetime

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')   # web/
REPO = os.path.abspath(os.path.join(ROOT, '..', '..', '..'))             # A:\如是AI

def build_info():
    try:
        h = subprocess.run(['git', '-C', REPO, 'rev-parse', '--short', 'HEAD'], capture_output=True, text=True, timeout=5).stdout.strip()
        dirty = bool(subprocess.run(['git', '-C', REPO, 'status', '--porcelain'], capture_output=True, text=True, timeout=5).stdout.strip())
    except Exception:
        h, dirty = '?', False
    return {'ver': 'dev-' + h + ('-dirty' if dirty else ''), 'commit': h, 'ts': datetime.datetime.now().isoformat(timespec='seconds')}

class NoCache(http.server.SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header('Cache-Control', 'no-store, max-age=0')
        self.send_header('Pragma', 'no-cache')
        self.send_header('Expires', '0')
        super().end_headers()

    def do_GET(self):                                                            # /build.json 动态生成(devserver 上本无此文件)
        if self.path.split('?')[0] == '/build.json':
            body = json.dumps(build_info(), ensure_ascii=False).encode('utf-8')
            self.send_response(200); self.send_header('Content-Type', 'application/json; charset=utf-8'); self.send_header('Content-Length', str(len(body))); self.end_headers()
            self.wfile.write(body); return
        super().do_GET()

    def log_message(self, fmt, *args):                                           # 静默访问日志(守护进程常驻·不刷屏)
        pass

if __name__ == '__main__':
    os.chdir(ROOT)
    port = int(sys.argv[1]) if len(sys.argv) > 1 else 8000
    socketserver.ThreadingTCPServer.allow_reuse_address = True   # Windows TIME_WAIT 端口复用
    with socketserver.ThreadingTCPServer(('0.0.0.0', port), NoCache) as httpd:
        print(f'serving {os.getcwd()} at 0.0.0.0:{port} (no-cache)', flush=True)
        httpd.serve_forever()
