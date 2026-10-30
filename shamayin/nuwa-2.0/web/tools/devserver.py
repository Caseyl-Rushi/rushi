# devserver.py — 真机调试服务器: http.server + 强制 no-cache(手机每次刷新必拿最新)
# 10-30: python -m http.server 不发缓存头, 华为浏览器对旧 URL 用启发式缓存——Casey 改动后刷新拿旧版
import http.server, socketserver, sys, os

class NoCache(http.server.SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header('Cache-Control', 'no-store, max-age=0')
        self.send_header('Pragma', 'no-cache')
        self.send_header('Expires', '0')
        super().end_headers()

if __name__ == '__main__':
    os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
    port = int(sys.argv[1]) if len(sys.argv) > 1 else 8000
    socketserver.ThreadingTCPServer.allow_reuse_address = True   # Windows TIME_WAIT 端口复用
    with socketserver.ThreadingTCPServer(('0.0.0.0', port), NoCache) as httpd:
        print(f'serving {os.getcwd()} at 0.0.0.0:{port} (no-cache)', flush=True)
        httpd.serve_forever()
