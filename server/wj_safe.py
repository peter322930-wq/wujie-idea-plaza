# -*- coding: utf-8 -*-
"""無界網站後端共用安全小工具（12-21，規則見同資料夾 SECURITY_STANDARD.md）。
只用 Python 標準庫，給 BaseHTTPRequestHandler 類的後端用（webmap、studio、之後的新後端）。
新後端：把這個檔案複製到後端資料夾、`import wj_safe`；改這個檔要跑 test_wj_safe.py，再同步到每個後端。

主要功能：
  read_json(h, limit)        讀請求內容（擋負數／超過上限／壞 JSON），回 dict
  client_ip(h)               真實 IP（只有連線真的來自 Cloudflare 才採信 CF-Connecting-IP）
  ip_key(ip)                 次數限制用的 key：IPv4 整個位址、IPv6 前 64 位元（一般家用網路整段算同一人）
  RateLimiter(n, sec)        每個 key 在 sec 秒內最多 n 次；會自己清舊資料，不會無限變大
  ByteBudget(limit)          大請求的記憶體額度：with budget.hold(n, timeout): ...
  append_capped(path, text, max_bytes)   有大小上限的附加寫檔（統計、紀錄）
  write_json_atomic(path, obj)           先寫暫存檔再換名，寫到一半當掉不會壞檔
  safe_join(root, *parts)    把使用者給的檔名接到資料夾後面，跳出資料夾就丟錯
  blocked_static(url_path)   靜態檔網址該不該擋（備份檔、原始碼、紀錄、隱藏檔），True＝當成不存在
  esc(s)                     伺服器產生 HTML 時跳脫使用者文字
  SECURITY_HEADERS           每個回應都要帶的安全標頭（webmap_server.end_headers 已加）
"""
import html, ipaddress, json, os, secrets, tempfile, threading, time, urllib.parse


class BadRequest(Exception):
    """read_body／read_json 擋下來的請求；.code 是要回的 HTTP 狀態碼。"""
    def __init__(self, code, msg):
        super().__init__(msg)
        self.code = code


def read_body(h, limit=200_000):
    """讀請求內容。Content-Length 缺少當 0；負數、不是數字、超過 limit 一律丟 BadRequest（不會先讀進記憶體）。"""
    raw = h.headers.get("Content-Length")
    try:
        n = int(raw) if raw not in (None, "") else 0
    except ValueError:
        raise BadRequest(400, "bad length")
    if n < 0:
        raise BadRequest(400, "bad length")
    if n > limit:
        raise BadRequest(413, "too big")
    return h.rfile.read(n) if n else b""


def read_json(h, limit=200_000):
    """讀 JSON 請求，回 dict（不是物件就回 {}）。壞 JSON 丟 BadRequest(400)。"""
    b = read_body(h, limit)
    if not b:
        return {}
    try:
        d = json.loads(b)
    except (ValueError, UnicodeDecodeError):
        raise BadRequest(400, "bad json")
    return d if isinstance(d, dict) else {}


# Cloudflare 的 IP 範圍（https://www.cloudflare.com/ips/，12-21 抄的；他們偶爾會加，網站突然判斷錯 IP 時先更新這裡）
CF_RANGES = [ipaddress.ip_network(x) for x in (
    "173.245.48.0/20", "103.21.244.0/22", "103.22.200.0/22", "103.31.4.0/22", "141.101.64.0/18", "108.162.192.0/18",
    "190.93.240.0/20", "188.114.96.0/20", "197.234.240.0/22", "198.41.128.0/17", "162.158.0.0/15", "104.16.0.0/13",
    "104.24.0.0/14", "172.64.0.0/13", "131.0.72.0/22",
    "2400:cb00::/32", "2606:4700::/32", "2803:f800::/32", "2405:b500::/32", "2405:8100::/32", "2a06:98c0::/29", "2c0f:f248::/32")]


def is_cloudflare(ip):
    try:
        a = ipaddress.ip_address(ip)
    except ValueError:
        return False
    return any(a in n for n in CF_RANGES)


def client_ip(h):
    """真實使用者 IP。連線來自 Cloudflare 才採信 CF-Connecting-IP；X-Forwarded-For 一律不信（誰都能偽造）。  sec_check: ignore（只是說明）
    本機（127.0.0.1）轉過來的請求可以帶 X-WJ-IP（webmap 轉給 studio 用）。"""
    peer = h.client_address[0]
    if peer.startswith("::ffff:"):
        peer = peer[7:]
    if is_cloudflare(peer):
        v = (h.headers.get("CF-Connecting-IP") or "").strip()
        if v:
            return v
    if peer in ("127.0.0.1", "::1"):
        v = (h.headers.get("X-WJ-IP") or "").strip()
        if v:
            return v
    return peer


def ip_key(ip):
    """次數限制用：IPv6 取前 64 位元（同一個家用網路整段），IPv4 用整個位址。"""
    try:
        a = ipaddress.ip_address(ip)
    except ValueError:
        return str(ip)[:64]
    if a.version == 6:
        if a.ipv4_mapped is not None:
            return str(a.ipv4_mapped)
        return str(ipaddress.ip_network(f"{a}/64", strict=False))
    return str(a)


class RateLimiter:
    """每個 key 在 window 秒內最多 n 次。ok(key) 回 True＝放行（同時記一次）。
    最多記 max_keys 個 key，超過就先清掉過期的、還是太多就整個重來（寧可放行也不讓記憶體一直長）。"""
    def __init__(self, n, window, max_keys=50_000):
        self.n, self.window, self.max_keys = n, window, max_keys
        self._d, self._lock, self._calls = {}, threading.Lock(), 0

    def ok(self, key, now=None):
        now = time.time() if now is None else now
        with self._lock:
            self._calls += 1
            if self._calls % 1000 == 0 or len(self._d) > self.max_keys:
                self._d = {k: q for k, q in self._d.items() if q and now - q[-1] < self.window}
                if len(self._d) > self.max_keys:
                    self._d = {}
            q = [t for t in self._d.get(key, ()) if now - t < self.window]
            if len(q) >= self.n:
                self._d[key] = q
                return False
            q.append(now)
            self._d[key] = q
            return True


class ByteBudget:
    """同時處理的大請求，宣告大小加起來不超過 limit。排隊時資料還沒讀進來，不佔記憶體。
    用法：with budget.hold(n, timeout=90) as ok:  if not ok: 回 503"""
    def __init__(self, limit):
        self.limit, self.used, self._cv = limit, 0, threading.Condition()

    class _Hold:
        def __init__(self, b, n, timeout):
            self.b, self.n, self.timeout, self.got = b, n, timeout, False

        def __enter__(self):
            with self.b._cv:
                self.got = self.b._cv.wait_for(lambda: self.b.used + self.n <= self.b.limit, timeout=self.timeout)
                if self.got:
                    self.b.used += self.n
            return self.got

        def __exit__(self, *exc):
            if self.got:
                with self.b._cv:
                    self.b.used -= self.n
                    self.b._cv.notify_all()
            return False

    def hold(self, n, timeout=90):
        return ByteBudget._Hold(self, max(0, int(n)), timeout)


_append_lock = threading.Lock()


def append_capped(path, text, max_bytes):
    """附加寫入，但檔案超過 max_bytes 就不寫（回 False）。給統計、紀錄這種會一直長的檔用。"""
    with _append_lock:
        try:
            if os.path.getsize(path) >= max_bytes:
                return False
        except OSError:
            pass
        with open(path, "a", encoding="utf-8") as f:
            f.write(text)
        return True


def write_json_atomic(path, obj):
    """先寫同資料夾的暫存檔再 os.replace，寫到一半當掉也不會留下壞掉的 JSON。"""
    d = os.path.dirname(os.path.abspath(path))
    fd, tmp = tempfile.mkstemp(dir=d, prefix=".tmp_", suffix=".json")
    try:
        with os.fdopen(fd, "w", encoding="utf-8") as f:
            json.dump(obj, f, ensure_ascii=False)
        os.replace(tmp, path)
    except BaseException:
        try:
            os.remove(tmp)
        except OSError:
            pass
        raise


def safe_join(root, *parts):
    """把使用者給的路徑片段接到 root 後面；結果跑出 root（../、絕對路徑、符號連結）就丟 ValueError。"""
    base = os.path.realpath(root)
    p = os.path.realpath(os.path.join(base, *[str(x) for x in parts]))
    if p != base and not p.startswith(base + os.sep):
        raise ValueError("path escapes root")
    return p


_BLOCK_EXT = (".py", ".pyc", ".sh", ".ps1", ".bat", ".log", ".jsonl", ".env", ".sqlite", ".db", ".orig", ".swp", ".pem", ".key")


def blocked_static(url_path):
    """靜態檔網址該不該擋（True＝當成不存在回 404）。12-24 稽核 L1：網站資料夾裡的備份檔、原始碼、紀錄以前照送。
    擋：檔名含 .bak 或以 ~ 結尾、上面那些副檔名、任何以 . 開頭的檔或資料夾（.git 之類；.well-known 例外）、__pycache__。
    只看 ? 前面的路徑。要放行某個資料夾（例如給人下載任意檔的 /dl/）由呼叫的人自己判斷。"""
    p = urllib.parse.unquote(str(url_path).split("?", 1)[0].split("#", 1)[0]).replace("\\", "/").lower()
    segs = [s for s in p.split("/") if s]
    for s in segs:
        if s == "__pycache__" or (s.startswith(".") and s != ".well-known"):
            return True
    name = segs[-1] if segs else ""
    return ".bak" in name or name.endswith("~") or name.endswith(_BLOCK_EXT)


def rand_id(nbytes=12):
    """檔名、代碼用的隨機字串（網址安全）。不要用使用者給的檔名存檔。"""
    return secrets.token_urlsafe(nbytes)


def esc(s):
    """伺服器端產生 HTML 時，使用者給的文字一律先過這個。"""
    return html.escape(str(s), quote=True)


SECURITY_HEADERS = {
    "X-Content-Type-Options": "nosniff",                       # 瀏覽器不准猜檔案類型（上傳的檔被當成程式跑）
    "Referrer-Policy": "strict-origin-when-cross-origin",      # 連到別的網站時不帶完整網址（網址裡可能有代碼）
    # 12-24 稽核 L4：別的網站不能把我們的頁面包在框架裡騙人點（自己的網域和子網域可以）
    "Content-Security-Policy": "frame-ancestors 'self' https://wujiegames.com https://*.wujiegames.com",
}


def add_security_headers(h):
    """在 end_headers() 前呼叫。HTTPS 進來的（Cloudflare 會帶 X-Forwarded-Proto: https）再加 HSTS（先設 1 天，穩了再拉長）。"""
    for k, v in SECURITY_HEADERS.items():
        h.send_header(k, v)
    if (h.headers.get("X-Forwarded-Proto") or "").lower() == "https":
        h.send_header("Strict-Transport-Security", "max-age=86400")
