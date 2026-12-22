#!/usr/bin/env python3
# 無界創業工作室「創意廣場」獨立伺服器（12-19 從深淵房間的 webmap 拆出來）
# 只聽 127.0.0.1:8793；外面的請求由 webmap_server.py 的 /api/studio 原封不動轉過來，X-WJ-IP 帶真正的使用者 IP。
# 部署：VPS /root/studio/，systemd studio.service；改 studio_api.py 後 systemctl restart studio（不影響深淵房間）。
import json, os, sys
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import studio_api
import wj_safe   # 12-21 共用安全工具（同資料夾）

PORT = int(os.environ.get("STUDIO_PORT", "8793"))


class H(BaseHTTPRequestHandler):
    server_version = "wj-studio"

    def ip(self):
        # 只聽本機，送進來的一定是 webmap 轉的；12-21 改用共用的 wj_safe.client_ip（本機才信 X-WJ-IP）
        return wj_safe.client_ip(self)[:45]

    def json_out(self, code, obj, extra=None):
        b = json.dumps(obj, ensure_ascii=False).encode("utf-8")
        self.send_response(code)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(b)))
        for k, v in (extra or []):
            self.send_header(k, v)
        self.end_headers()
        self.wfile.write(b)

    def body(self, limit=200_000):
        n = int(self.headers.get("Content-Length") or 0)
        if n < 0 or n > limit:   # 12-21 稽核：擋負數長度
            raise ValueError("too big")
        return json.loads(self.rfile.read(n) or b"{}")

    def do_POST(self):
        if self.path.split("?")[0] != "/api/studio":
            return self.json_out(404, {"error": "not found"})
        return studio_api.handle(self, "/api/studio")

    def do_GET(self):
        if self.path == "/health":
            return self.json_out(200, {"ok": 1})
        return self.json_out(404, {"error": "not found"})

    def log_message(self, *a):
        pass


if __name__ == "__main__":
    srv = ThreadingHTTPServer(("127.0.0.1", PORT), H)
    srv.daemon_threads = True
    srv.serve_forever()
