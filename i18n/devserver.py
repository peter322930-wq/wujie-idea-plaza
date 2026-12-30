# 本機測試用：模擬正式網站的網址（/intro/X → site/X、/<工具>/ → ideas/tools/<工具>/）
#   python i18n/devserver.py [埠，預設 8773] → http://127.0.0.1:8773/qr/
import http.server, os, sys

SITE = os.path.realpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "site"))
TOOLS = os.path.join(SITE, "ideas", "tools")


class H(http.server.SimpleHTTPRequestHandler):
    def translate_path(self, path):
        p = path.split("?")[0].split("#")[0]
        if p.startswith("/intro/"):
            p = p[len("/intro"):]
        first = p.strip("/").split("/")[0]
        if first in ("tools", "about", "games"):
            p = "/ideas" + p
        elif first and os.path.isdir(os.path.join(TOOLS, first)):
            p = "/ideas/tools" + p
        elif first and os.path.isdir(os.path.join(SITE, "ideas", "works", first)):
            p = "/ideas/works" + p
        return os.path.join(SITE, *[x for x in p.split("/") if x and x != ".."])

    def log_message(self, *a):
        pass


port = int(sys.argv[1]) if len(sys.argv) > 1 else 8773
http.server.ThreadingHTTPServer.request_queue_size = 128
http.server.ThreadingHTTPServer(("127.0.0.1", port), H).serve_forever()
