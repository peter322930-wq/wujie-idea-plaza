# 無界創意工作室「創意廣場」API（12-19）：POST /api/studio
# 12-19 主人要求跟深淵房間拆開：自己一個服務（studio_server.py，systemd studio.service，127.0.0.1:8793），資料都在 /root/studio。
# 外面的 https 由 webmap_server.py 收下後原封不動轉過來（附 X-WJ-IP＝真正的使用者 IP）。改這個檔只要 systemctl restart studio，不用動深淵房間。
# 帳號、名字、管理員名單、不雅字清單都是自己的（studio_accounts.json、studio_filter.json），跟深淵房間無關。
#   {"op":"get"}                          → {"ok":1,"c":{"abyss":{"v":12,"l":3},...},"mine":[已按讚的 id]}（帶 did 才有 mine）
#   {"op":"view","id":"decide","did":"…"} → 同一台裝置同一天同一個作品只算一次
#   {"op":"like","id":"decide","did":"…","on":true|false} → 一台裝置一個讚，可收回；同一個 IP 一個作品最多 3 個讚
# 作品白名單在 studio_items.json（["abyss","decide",...]），改檔就生效，不用重開。
# did 是瀏覽器自己產生的亂數，只存雜湊；IP 也只存雜湊。
#   12-19 收藏（主人選 A：不用帳號，用收藏碼）：
#   {"op":"newcode"}                                  → {"code":"WJ-XXXX-XXXX"}（每 IP 每天最多 10 組）
#   {"op":"star","id":"decide","code":"WJ-…","on":true|false} → 加入／移出收藏庫；同 IP 一個作品最多 3 次
#   {"op":"get","code":"WJ-…"}                        → 另外回 fav（收藏庫清單）和 codeok（碼存不存在）
#   收藏碼本身就是鑰匙，伺服器只存雜湊；換裝置輸入同一組碼就看得到同一個收藏庫。
import hashlib, json, os, re, secrets, sys, threading, time
import wj_safe   # 12-21 共用安全工具（同資料夾）

HERE = os.path.dirname(os.path.abspath(__file__))
DATA = os.path.join(HERE, "studio_counts.json")
ITEMS = os.path.join(HERE, "studio_items.json")
SALT = os.environ.get("STUDIO_SALT", "change-me")   # 雜湊 IP／裝置代碼用的鹽：上線前一定要換成你自己的亂數
IP_LIKES_PER_ITEM = 3
OPS_PER_HOUR = 120            # 每個 IP 每小時 view＋like＋star 次數上限
CODES_PER_DAY = 10            # 每個 IP 每天最多開幾個收藏庫
CODE_ABC = "23456789ABCDEFGHJKMNPQRSTUVWXYZ"   # 收藏碼用字（去掉 0/O、1/I/L 這些容易看錯的）

_lock = threading.Lock()
_rate = {}                    # ip -> [時間]
_notify_rate = {}             # 通知種類 -> [時間]（12-24 檢舉通知節流）
_coderate = {}                # ip -> [開收藏庫的時間]
_seen = {"day": "", "set": set()}   # 今天看過的 (id, did 雜湊)
_items = {"mt": -1, "list": []}
_db = None


def _h(s):
    return hashlib.sha256((SALT + str(s)).encode("utf-8")).hexdigest()[:16]


def _load_items():
    try:
        mt = os.path.getmtime(ITEMS)
        if mt != _items["mt"]:
            lst = json.load(open(ITEMS, encoding="utf-8-sig"))
            _items["list"] = [x for x in lst if isinstance(x, str) and re.match(r"^[a-z0-9_-]{2,32}$", x)][:300]
            _items["mt"] = mt
    except Exception:
        pass
    return _items["list"]


def _load():
    global _db
    if _db is None:
        try:
            _db = json.load(open(DATA, encoding="utf-8"))
        except Exception:
            _db = {}
        for k in ("c", "likes", "iplikes", "col", "stars", "ipstars"):
            _db.setdefault(k, {})
    return _db


def _save():
    tmp = DATA + ".tmp"
    with open(tmp, "w", encoding="utf-8") as f:
        json.dump(_db, f, ensure_ascii=False, separators=(",", ":"))
    os.replace(tmp, DATA)


def _counts(items):
    c = _db["c"]
    st = _db["stars"]
    cm = _cload()["items"]
    return {i: {"v": c.get(i, {}).get("v", 0), "l": c.get(i, {}).get("l", 0), "s": len(st.get(i, [])),
                "m": sum(1 for x in cm.get(i, []) if not x.get("hid"))} for i in items}


# ---------------- 12-19 帳號與名字（創意廣場自己的，跟深淵房間無關） ----------------
#   {"op":"areg","name":"…"}             → 取名字＝開新帳號，回 {acct: 12 碼帳號碼, name, nameNext}；每個網路每天最多開 5 個
#   {"op":"ame","acct":"…"}              → {name, nameNext, owner}（帳號碼登入／換裝置用）
#   {"op":"aname","acct":"…","name":"…"} → 改名，7 天一次；舊名字保留 30 天只有原主人能拿回（防冒名）
# 帳號碼就是鑰匙（伺服器不存密碼）；名字全站唯一（大小寫、全半形視為同一個）；保留字只有管理員能用。
# 主人管理：python3 studio_api.py mkowner <名字>（開管理員帳號，帳號碼直接傳主人 TG、不印出來）｜owners｜adel <名字>（刪帳號、放掉名字）
import unicodedata
ACCTS = os.path.join(HERE, "studio_accounts.json")
ACCT_ABC = "ABCDEFGHJKMNPQRSTUVWXYZ23456789"
NAME_RE = re.compile(r"^[0-9A-Za-z_一-鿿㐀-䶿]{1,12}$")
RESERVED = ["夜夜", "無界", "官方", "管理員", "管理者", "工作室", "客服", "站長", "admin", "wujie", "owner", "system", "moderator"]
RENAME_DAYS, HOLD_DAYS, ACCTS_PER_DAY = 7, 30, 5
_ac = {"mt": -1, "d": None}
_flt = json.load(open(os.path.join(HERE, "studio_filter.json"), encoding="utf-8"))
BAD = [str(b).lower() for b in _flt["BAD"]]
CONTACT_RE = re.compile(_flt["CRE"], _flt["CRE_flags"])
CONTACT2 = re.compile(_flt["C2"], _flt["C2_flags"])


def _aload():
    try:
        mt = os.path.getmtime(ACCTS)
    except OSError:
        mt = 0
    if _ac["d"] is None or mt != _ac["mt"]:
        try:
            _ac["d"] = json.load(open(ACCTS, encoding="utf-8"))
        except Exception:
            _ac["d"] = {}
        for k, v in (("acct", {}), ("names", {}), ("owners", []), ("hold", {})):
            _ac["d"].setdefault(k, v)
        _ac["mt"] = mt
    return _ac["d"]


def _asave():
    tmp = ACCTS + ".tmp"
    with open(tmp, "w", encoding="utf-8") as f:
        json.dump(_ac["d"], f, ensure_ascii=False, indent=0)
    os.replace(tmp, ACCTS)
    _ac["mt"] = os.path.getmtime(ACCTS)


def _norm(s):
    s = re.sub(r"[^A-Za-z0-9]", "", str(s or "")).upper()
    return s if len(s) == 12 and all(c in ACCT_ABC for c in s) else ""


def _nkey(n):
    return unicodedata.normalize("NFKC", str(n)).strip().lower()


def _who(acct):
    """帳號碼 → (正規化後的帳號碼, 名字或 '', 是不是管理員)；帳號不存在回 ('', '', False)"""
    k = _norm(acct)
    A = _aload()
    a = A["acct"].get(k) if k else None
    if a is None:
        return "", "", False
    return k, a.get("name", ""), k in A["owners"]


def _names(accts):
    """帳號碼 → (名字, 是不是管理員, 頭像檔名或 '')"""
    A = _aload()
    return {k: ((A["acct"].get(k) or {}).get("name") or "（已刪除的帳號）", k in A["owners"], (A["acct"].get(k) or {}).get("av", "")) for k in accts}


def _name_ok(n, acct="", owner=False):
    """回 (名字, 錯誤訊息)；錯誤訊息空字串＝可以用"""
    n = unicodedata.normalize("NFKC", str(n or "")).strip()
    if not NAME_RE.match(n):
        return n, "名字只能用 1～12 個中文、英文、數字或底線。"
    key = _nkey(n); A = _aload(); now = time.time()
    if any(b in key for b in BAD):
        return n, "這個名字不能用，換一個吧。"
    if not owner and any(_nkey(r) in key for r in RESERVED):
        return n, "這個名字是保留的，換一個吧。"
    holder = A["names"].get(key)
    if holder and holder != acct:
        return n, "這個名字已經有人用了，換一個吧。"
    hold = A["hold"].get(key)
    if hold and hold[0] != acct and hold[1] > now:
        return n, "這個名字剛被換掉，暫時不能用，換一個吧。"
    return n, ""


def _new_acct(name, owner=False):
    A = _aload()
    while True:
        code = "".join(secrets.choice(ACCT_ABC) for _ in range(12))
        if code not in A["acct"]:
            break
    now = int(time.time())
    A["acct"][code] = {"name": name, "t": now, "nn": now + RENAME_DAYS * 86400}
    A["names"][_nkey(name)] = code
    A["hold"].pop(_nkey(name), None)
    if owner and code not in A["owners"]:
        A["owners"].append(code)
    _asave()
    return code


def _account(h, d):
    op = d.get("op"); ip = h.ip(); now = int(time.time()); A = _aload()
    if op == "areg":
        n, err = _name_ok(d.get("name"))
        if err:
            return h.json_out(400, {"error": err})
        if _limited(("areg", ip), ACCTS_PER_DAY, 86400):
            return h.json_out(429, {"error": "今天這個網路已經開太多帳號了，明天再試。"})
        code = _new_acct(n); _upage(A, code)
        return h.json_out(200, {"ok": 1, "acct": code, "name": n, "nameNext": A["acct"][code]["nn"], "pid": A["acct"][code].get("pid", "")})
    if op == "aview":
        return _aview(h, d, ip)
    if op == "areport":
        return _areport(h, d, ip)
    acct, name, owner = _who(d.get("acct"))
    if not acct:
        if _limited(("bad", ip), 20, 600):
            return h.json_out(429, {"error": "帳號碼錯太多次了，10 分鐘後再試。"})
        return h.json_out(404, {"error": "找不到這個帳號碼。"})
    a = A["acct"][acct]
    if op == "ame":
        if name: _upage(A, acct)
        unread = sum(1 for x in _iload()["list"] if x.get("acct") == acct and x.get("nu"))
        return h.json_out(200, {"ok": 1, "name": name, "nameNext": a.get("nn", 0), "owner": owner, "av": a.get("av", ""), "bio": a.get("bio", ""),
                                "pid": a.get("pid", ""), "unread": unread},
                          [("Cache-Control", "no-store")])
    if op == "aprof":
        return _aprof(h, d, ip, acct, a, name, owner)
    if op == "aquit":
        return _aquit(h, d, acct, a, name, owner)
    # aname
    if a.get("nn", 0) > now and not owner:
        return h.json_out(400, {"error": "改名要等 %d 天後。" % max(1, -(-(a["nn"] - now) // 86400))})
    n, err = _name_ok(d.get("name"), acct, owner)
    if err:
        return h.json_out(400, {"error": err})
    if name and _nkey(name) != _nkey(n):
        A["names"].pop(_nkey(name), None)
        A["hold"][_nkey(name)] = [acct, now + HOLD_DAYS * 86400]
    a["name"] = n; a["nn"] = now + RENAME_DAYS * 86400
    A["names"][_nkey(n)] = acct; A["hold"].pop(_nkey(n), None)
    _asave(); _upage(A, acct)
    return h.json_out(200, {"ok": 1, "name": n, "nameNext": a["nn"], "pid": a.get("pid", "")})


# ---------------- 12-19 第 7 段 頭像＋個人簡介（先公開；主人 TG 會收到新頭像／新簡介，不妥從後台清掉） ----------------
#   {"op":"aprof","acct":"…","av":"data:image/jpeg;base64,…"}  → 換頭像（瀏覽器先裁成 256×256 JPEG）；"av":"" 拿掉頭像
#   {"op":"aprof","acct":"…","bio":"…"}                          → 改簡介（0～80 字，擋不雅字、網址、電話、聯絡方式）
#   {"op":"aview","name":"…"}                                    → 公開的個人小卡：名字、頭像、簡介、加入日期、點子牆上的點子數
# 頭像放公開資料夾（網址 /intro/studio_av/<檔名>），檔名每次隨機；主人指令：python3 studio_api.py aclr <名字>
AV_DIR = os.environ.get("STUDIO_AV_DIR", "/root/wujie-site/studio_av")
AV_PX, AV_MAX, AV_PER_DAY, BIO_MAX = 256, 120_000, 10, 80
AV_RE = re.compile(r"^a_[0-9a-f]{16}\.jpg$")


def _av_rm(fn):
    if fn and AV_RE.match(fn):
        try: os.remove(os.path.join(AV_DIR, fn))
        except OSError: pass


def _aclr(a):
    """清掉一個帳號的頭像和簡介（主人用）"""
    _av_rm(a.pop("av", "")); a.pop("bio", None)


def _aprof(h, d, ip, acct, a, name, owner):
    if not name:
        return h.json_out(403, {"error": "先取一個名字才能設定頭像和簡介。", "needName": 1})
    if _banned(acct):
        return h.json_out(403, {"error": "這個帳號已被暫停使用。有疑問請用意見回饋聯絡我們。"})
    out = {"ok": 1}
    if "bio" in d:
        if _limited(("bio", acct), 20, 3600):
            return h.json_out(429, {"error": "改太多次了，等一下再試。"})
        b = _ctext(d.get("bio"))
        if b is None:
            return h.json_out(400, {"error": "簡介裡有不雅字、網址、電話或聯絡方式，改一下再送。"})
        b = b.replace("\n", " ")[:BIO_MAX].strip()
        if b != a.get("bio", ""):
            if b: a["bio"] = b
            else: a.pop("bio", None)
            _asave()
            if b: _notify("【創意廣場】%s 改了個人簡介：\n%s\n（不妥的話：後台 → 封鎖名單 → 清掉頭像和簡介）" % (name, b))
        out["bio"] = a.get("bio", "")
    if "av" in d:
        s = d.get("av")
        if s in (None, ""):
            _av_rm(a.pop("av", "")); _asave()
        else:
            pre = "data:image/jpeg;base64,"
            if not isinstance(s, str) or not s.startswith(pre) or len(s) > AV_MAX * 2:
                return h.json_out(400, {"error": "圖片格式不對，請重新選一次。"})
            try:
                r = _jpeg_clean(base64.b64decode(s[len(pre):], validate=True))
            except Exception:
                r = None
            if not r or r[1] != AV_PX or r[2] != AV_PX or len(r[0]) > AV_MAX:
                return h.json_out(400, {"error": "圖片格式不對，請重新選一次。"})
            if _limited(("av", acct), AV_PER_DAY, 86400):
                return h.json_out(429, {"error": "今天換頭像太多次了，明天再試。"})
            fn = "a_%s.jpg" % secrets.token_hex(8)
            os.makedirs(AV_DIR, exist_ok=True)
            with open(os.path.join(AV_DIR, fn), "wb") as f:
                f.write(r[0])
            _av_rm(a.get("av", "")); a["av"] = fn; _asave()
            if not owner:
                _tg_photo(r[0], "【創意廣場】%s 換了新頭像（不妥的話：後台 → 封鎖名單 → 清掉頭像和簡介）" % name)
        out["av"] = a.get("av", "")
    _upage(_aload(), acct)
    return h.json_out(200, out)


def _aview(h, d, ip):
    """個人小卡／作者主頁：用名字（name）或公開代碼（pid）找人。回傳不含帳號碼。"""
    if _limited(("aview", ip), 240, 3600):
        return h.json_out(429, {"error": "看太多次了，等一下再試。"})
    A = _aload()
    k = _by_pid(A, str(d.get("pid") or "")) if d.get("pid") else A["names"].get(_nkey(d.get("name") or ""))
    a = A["acct"].get(k) if k else None
    if not a or not a.get("name"):
        return h.json_out(404, {"error": "找不到這個人。"})
    pid = _pid(A, k); _upage(A, k)
    rows = [x for x in _iload()["list"] if x.get("acct") == k]
    wall = [x for x in rows if _onwall(x)][::-1]
    # 被實現的投稿：連到作品的投稿（作品本來就公開、會署名提供者）；投稿標題只有上過點子牆的才給，沒公開的只給作品 id
    done = [{"work": x["work"], "title": x["title"] if _onwall(x) else "", "t": x["t"]} for x in rows[::-1] if x.get("work")]
    return h.json_out(200, {"ok": 1, "name": a["name"], "pid": pid, "owner": k in A["owners"], "av": a.get("av", ""), "bio": a.get("bio", ""),
                            "t": a.get("t", 0), "wall": len(wall), "votes": sum(len(x.get("vt", [])) for x in wall), "done": done,
                            "ideas": [{"sid": x["sid"], "t": x["t"], "type": x["type"], "title": x["title"], "votes": len(x.get("vt", [])),
                                       "st": x.get("st", "new"), "work": x.get("work", "")} for x in wall[:50]]},
                      [("Cache-Control", "no-store")])


# ---------------- 12-19 作者主頁分享：每個有名字的人一個公開代碼 pid（8 碼，跟帳號碼無關、改名不變） ----------------
# 分享網址 https://wujiegames.com/intro/ideas/u/<pid>/ ＝伺服器寫的小頁面，只放 Threads／X 預覽卡片的標籤（名字、簡介、頭像），
# 打開會跳到創意廣場的 #u/<pid>。名字／頭像／簡介改了會自動重寫；adel 刪帳號會連頁面一起刪。
SITE = "https://wujiegames.com"
UPAGE_DIR = os.environ.get("STUDIO_UPAGE_DIR", "/root/wujie-site/ideas/u")
PID_ABC = "abcdefghjkmnpqrstuvwxyz23456789"
PID_RE = re.compile(r"^[a-z2-9]{8}$")


def _pid(A, k):
    a = A["acct"][k]
    if not a.get("pid"):
        used = {x.get("pid") for x in A["acct"].values()}
        while True:
            p = "".join(secrets.choice(PID_ABC) for _ in range(8))
            if p not in used:
                break
        a["pid"] = p; _asave()
    return a["pid"]


def _by_pid(A, p):
    if not PID_RE.match(p or ""):
        return None
    return next((k for k, a in A["acct"].items() if a.get("pid") == p), None)


def _upage(A, k):
    """寫分享用的小頁面；內容沒變就不動"""
    import html as _html
    a = A["acct"].get(k)
    if not a or not a.get("name"):
        return
    p = _pid(A, k)
    n = _html.escape(a["name"]); title = "%s 的作者主頁｜無界創意工作室" % n
    desc = _html.escape(a.get("bio") or "在「無界創意工作室」提想法、投點子的創作者。你說想法，我們做成網頁。")
    url = "%s/intro/ideas/u/%s/" % (SITE, p)
    if a.get("av"):
        img, card, w, hh = "%s/intro/studio_av/%s" % (SITE, a["av"]), "summary", 256, 256
    else:
        img, card, w, hh = SITE + "/intro/ideas/og/home.png?v=5", "summary_large_image", 1200, 630
    page = """<!doctype html>
<html lang="zh-Hant"><head><meta charset="utf-8">
<title>{t}</title>
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex">
<meta name="description" content="{d}">
<link rel="canonical" href="{u}">
<meta property="og:type" content="profile">
<meta property="og:site_name" content="無界創意工作室">
<meta property="og:locale" content="zh_TW">
<meta property="og:title" content="{t}">
<meta property="og:description" content="{d}">
<meta property="og:url" content="{u}">
<meta property="og:image" content="{i}">
<meta property="og:image:width" content="{w}">
<meta property="og:image:height" content="{h}">
<meta name="twitter:card" content="{c}">
<meta name="twitter:title" content="{t}">
<meta name="twitter:description" content="{d}">
<meta name="twitter:image" content="{i}">
<script>location.replace('/intro/ideas/' + location.search + '#u/{p}');</script>
</head><body style="background:#0c0a08;color:#eee;font-family:sans-serif;padding:24px">
<p><a href="/intro/ideas/#u/{p}" style="color:#c9a45a">{n} 的作者主頁 →</a></p>
</body></html>
""".format(t=title, d=desc, u=url, i=_html.escape(img), w=w, h=hh, c=card, p=p, n=n)
    dr = os.path.join(UPAGE_DIR, p); f = os.path.join(dr, "index.html")
    try:
        if open(f, encoding="utf-8").read() == page:
            return
    except OSError:
        pass
    try:
        os.makedirs(dr, exist_ok=True)
        with open(f + ".tmp", "w", encoding="utf-8") as o:
            o.write(page)
        os.replace(f + ".tmp", f)
    except OSError:
        pass


AREP_WHY = {"nsfw": "不雅／色情", "ip": "侵權", "hate": "歧視／霸凌", "spam": "廣告／洗版", "fake": "冒充別人", "other": "其他"}


def _areport(h, d, ip):
    """12-19 檢舉頭像／簡介／作者主頁：3 個不同網路檢舉就自動清掉頭像和簡介（名字不動），每次都通知主人 TG"""
    if _limited(("arep", ip), 10, 3600):
        return h.json_out(429, {"error": "檢舉太多次了，等一下再試。"})
    A = _aload(); k = _by_pid(A, str(d.get("pid") or ""))
    a = A["acct"].get(k) if k else None
    if not a or not a.get("name"):
        return h.json_out(404, {"error": "找不到這個人。"})
    why = d.get("why") if d.get("why") in AREP_WHY else "other"
    rep = a.setdefault("rep", []); hip = _h(wj_safe.ip_key(ip))   # 12-24：照「網路」算人（IPv6 整段 /64）
    if hip in rep:
        return h.json_out(200, {"ok": 1})
    rep.append(hip)
    cleared = len(rep) >= HIDE_AT and bool(a.get("av") or a.get("bio"))
    if cleared:
        _aclr(a); a["rep"] = []
    _asave(); _upage(A, k)
    _notify("【創意廣場：有人檢舉作者】%s（%s）第 %d 次%s\n作者主頁 %s/intro/ideas/u/%s/\n處理：後台 → 封鎖名單 → 清掉頭像和簡介；要封鎖就到他的投稿或留言按封鎖" % (
        a["name"], AREP_WHY[why], len(rep) if not cleared else HIDE_AT, "（已自動清掉頭像和簡介）" if cleared else "", SITE, a.get("pid", "")), key="arep", n=10)
    return h.json_out(200, {"ok": 1})


def _aquit(h, d, acct, a, name, owner):
    """12-19 自己刪帳號：名字、頭像、簡介、作者主頁、留言、投稿（含參考圖）、投過的票全部刪掉。名字保留 30 天不讓別人拿去冒充。"""
    if owner:
        return h.json_out(400, {"error": "管理員帳號不能從這裡刪。"})
    if _nkey(d.get("confirm") or "") != _nkey(name or "") or not name:
        return h.json_out(400, {"error": "要刪除請輸入你的名字確認。"})
    A = _aload(); now = int(time.time()); ha = _h(acct)
    cm = _cload(); n_c = 0
    for lst in cm["items"].values():
        for x in [x for x in lst if x["acct"] == acct]:
            lst.remove(x); n_c += 1
    if n_c: _csave()
    db = _iload(); mine = [x for x in db["list"] if x.get("acct") == acct]
    for x in mine: _img_del(x)
    db["list"] = [x for x in db["list"] if x.get("acct") != acct]
    for x in db["list"]:
        if ha in x.get("vt", []): x["vt"].remove(ha)
    _isave()
    _aclr(a); _urm(a)
    A["acct"].pop(acct, None); A["names"].pop(_nkey(name), None)
    A["hold"][_nkey(name)] = ["(deleted)", now + HOLD_DAYS * 86400]
    _asave()
    _notify("【創意廣場】%s 自己刪除了帳號（刪掉 %d 則留言、%d 則投稿）" % (name, n_c, len(mine)))
    return h.json_out(200, {"ok": 1})


def _urm(a):
    p = (a or {}).get("pid", "")
    if PID_RE.match(p):
        import shutil
        shutil.rmtree(os.path.join(UPAGE_DIR, p), ignore_errors=True)


# ---------------- 12-19 留言（主人定：先公開、有問題再刪；名字全站唯一） ----------------
# 留言一定要有帳號（帳號碼 12 碼）而且取過名字。
#   {"op":"clist","id":"decide","acct":"…(可省略)"}      → 最新的在前，最多 100 則；mine＝自己的（可刪）
#   {"op":"cpost","id":"decide","acct":"…","text":"…"}   → 1～300 字，擋不雅字、網址、電話、聯絡方式
#   {"op":"cdel","cid":"…","acct":"…"}                    → 刪自己的
#   {"op":"creport","cid":"…"}                            → 檢舉；3 個不同網路檢舉就自動隱藏，每次檢舉都通知主人 TG
# 主人管理（ssh 進 VPS，cd /root/studio）：python3 studio_api.py clist ｜ chide <編號> ｜ cshow <編號> ｜ cdel <編號>
CMT = os.path.join(HERE, "studio_comments.json")
CMT_MAX, CMT_KEEP, HIDE_AT = 300, 500, 3
_cm = {"mt": -1, "d": None}


def _cload():
    """留言檔：改檔（例如主人用指令刪）會自動重讀"""
    try:
        mt = os.path.getmtime(CMT)
    except OSError:
        mt = 0
    if _cm["d"] is None or mt != _cm["mt"]:
        try:
            _cm["d"] = json.load(open(CMT, encoding="utf-8"))
        except Exception:
            _cm["d"] = {}
        _cm["d"].setdefault("items", {})
        _cm["mt"] = mt
    return _cm["d"]


def _csave():
    tmp = CMT + ".tmp"
    with open(tmp, "w", encoding="utf-8") as f:
        json.dump(_cm["d"], f, ensure_ascii=False, separators=(",", ":"))
    os.replace(tmp, CMT)
    _cm["mt"] = os.path.getmtime(CMT)


def _ctext(s):
    s = str(s or "").encode("utf-8", "ignore").decode("utf-8")
    s = re.sub(r"[<>\x00-\x09\x0b-\x1f]", "", re.sub(r"<[^>]*>", "", s)).strip()
    s = re.sub(r"\n{3,}", "\n\n", s)[:CMT_MAX]
    if not s:
        return ""
    if any(b in s.lower() for b in BAD) or CONTACT_RE.search(s) or CONTACT2.search(s):
        return None
    return s


def _tg_env():
    env = {}
    for line in open(os.environ.get("STUDIO_TG_ENV", os.path.join(HERE, "tg.env")), encoding="utf-8"):   # Telegram 通知設定（範例 tg.env.example）
        if "=" in line and not line.strip().startswith("#"):
            k, v = line.split("=", 1); env[k.strip()] = v.strip().strip('"').strip("'")
    return env


def _tg_send(text):
    import urllib.parse, urllib.request
    env = _tg_env()
    for i in range(0, len(text), 3800):
        urllib.request.urlopen("https://api.telegram.org/bot%s/sendMessage" % env["TG_TOKEN"],
                               urllib.parse.urlencode({"chat_id": env["TG_CHAT"], "text": text[i:i + 3800]}).encode(), timeout=30)


def _notify(msg, key=None, n=0, window=3600):
    """key＋n：這一類通知 window 秒內最多傳 n 則（12-24 稽核 S-M2：檢舉通知不能被洗版；第 n 則會附一句說明，之後的看後台）"""
    if key:
        now = time.time()
        q = [t for t in _notify_rate.get(key, []) if now - t < window]
        _notify_rate[key] = q
        if len(q) >= n:
            return
        q.append(now)
        if len(q) == n:
            msg += "\n（這類通知一小時內已經 %d 則，接下來一小時內的不再傳，請到後台看）" % n
    def run():
        try: _tg_send(msg)
        except Exception: pass
    threading.Thread(target=run, daemon=True).start()


def _limited(key, n, window):
    # 12-21 安全標準：key 是 (種類, IP 或帳號)；IP 的話 IPv6 整段 /64 算一人，帳號 ip_key 會原樣回傳
    if isinstance(key, tuple) and len(key) == 2:
        key = (key[0], wj_safe.ip_key(key[1]))
    now = time.time()
    q = [t for t in _rate.get(key, []) if now - t < window]
    _rate[key] = q
    if len(q) >= n:
        return True
    q.append(now)
    return False


def _comment(h, d, items):
    op = d.get("op"); ip = h.ip(); now = int(time.time())
    cm = _cload()
    if op == "clist":
        iid = d.get("id")
        if iid not in items:
            return h.json_out(400, {"error": "bad"})
        me = _norm(d.get("acct"))
        rows = [x for x in cm["items"].get(iid, []) if not x.get("hid")][-100:][::-1]
        nm = _names({x["acct"] for x in rows})
        return h.json_out(200, {"ok": 1, "list": [{"cid": x["cid"], "name": nm[x["acct"]][0], "owner": nm[x["acct"]][1], "av": nm[x["acct"]][2], "t": x["t"], "text": x["text"],
                                                    "mine": bool(me) and x["acct"] == me} for x in rows]}, [("Cache-Control", "no-store")])
    if op == "creport":
        cid = str(d.get("cid") or "")
        if _limited(("rep", ip), 10, 3600):
            return h.json_out(429, {"error": "檢舉太多次了，等一下再試。"})
        for iid, lst in cm["items"].items():
            for x in lst:
                if x["cid"] == cid:
                    hip = _h(wj_safe.ip_key(ip)); rep = x.setdefault("rep", [])   # 12-24：照「網路」算人
                    if hip not in rep:
                        rep.append(hip)
                        if len(rep) >= HIDE_AT:
                            x["hid"] = 1
                        _csave()
                        _notify("【工作室留言被檢舉】%s 第 %d 次%s\n編號 %s\n內容：%s" % (iid, len(rep), "（已自動隱藏）" if x.get("hid") else "", cid, x["text"][:200]), key="crep", n=10)
                    return h.json_out(200, {"ok": 1})
        return h.json_out(404, {"error": "找不到這則留言。"})
    acct, name, owner = _who(d.get("acct"))
    if not acct:
        if _limited(("bad", ip), 20, 600):
            return h.json_out(429, {"error": "帳號碼錯太多次了，10 分鐘後再試。"})
        return h.json_out(404, {"error": "找不到這個帳號碼。"})
    if op == "cdel":
        cid = str(d.get("cid") or "")
        for iid, lst in cm["items"].items():
            for x in lst:
                if x["cid"] == cid and (x["acct"] == acct or owner):
                    lst.remove(x); _csave()
                    return h.json_out(200, {"ok": 1})
        return h.json_out(404, {"error": "找不到這則留言。"})
    # cpost
    iid = d.get("id")
    if iid not in items:
        return h.json_out(400, {"error": "bad"})
    if not name:
        return h.json_out(403, {"error": "先取一個名字才能留言。", "needName": 1})
    if _banned(acct):
        return h.json_out(403, {"error": "這個帳號已被暫停留言。有疑問請用意見回饋聯絡我們。"})
    text = _ctext(d.get("text"))
    if text is None:
        return h.json_out(400, {"error": "留言裡有不雅字、網址、電話或聯絡方式，改一下再送。"})
    if not text:
        return h.json_out(400, {"error": "留言不能是空的。"})
    if not owner and (_limited(("cpost", acct), 3, 600) or _limited(("cpost", ip), 3, 600) or _limited(("cday", acct), 30, 86400)):
        return h.json_out(429, {"error": "留言太快了，等幾分鐘再留。"})
    lst = cm["items"].setdefault(iid, [])
    x = {"cid": "%x%s" % (now, secrets.token_hex(3)), "acct": acct, "t": now, "text": text}
    lst.append(x); del lst[:-CMT_KEEP]; _csave()
    _notify("【工作室新留言】%s／%s\n編號 %s\n%s" % (iid, name, x["cid"], text[:300]))
    return h.json_out(200, {"ok": 1, "cid": x["cid"]})


def _code(s):
    """收藏碼正規化：WJ-XXXX-XXXX（大小寫、橫線、空白都不計較）；格式不對回空字串"""
    s = re.sub(r"[^A-Za-z0-9]", "", str(s or "")).upper()
    return s if re.match(r"^WJ[%s]{8}$" % CODE_ABC, s) else ""


def _star(h, d, items):
    """op=newcode：發一組新的收藏碼；op=star：用收藏碼收藏／取消收藏一個作品"""
    ip = h.ip(); rk = wj_safe.ip_key(ip); now = time.time()   # 12-21 次數限制用 rk（IPv6 整段算一人），ip 照舊拿去算雜湊
    if d.get("op") == "newcode":
        if len(_coderate) > 50_000: _coderate.clear()   # 防止記憶體一直長
        q = [t for t in _coderate.get(rk, []) if now - t < 86400]
        if len(q) >= CODES_PER_DAY:
            _coderate[rk] = q
            return h.json_out(429, {"error": "今天這個網路已經開太多收藏庫了，明天再試。"})
        q.append(now); _coderate[rk] = q
        while True:
            raw = "WJ" + "".join(secrets.choice(CODE_ABC) for _ in range(8))
            if _h(raw) not in _db["col"]: break
        _db["col"][_h(raw)] = []; _save()
        return h.json_out(200, {"ok": 1, "code": "%s-%s-%s" % (raw[:2], raw[2:6], raw[6:])})
    code = _code(d.get("code")); iid = d.get("id")
    if not code or iid not in items:
        return h.json_out(400, {"error": "bad"})
    hc = _h(code); col = _db["col"].get(hc)
    if col is None:
        return h.json_out(404, {"error": "找不到這組收藏碼。"})
    stars = _db["stars"].setdefault(iid, [])
    ips = _db["ipstars"].setdefault(iid, {}); hip = _h(ip)
    if bool(d.get("on")) and iid not in col:
        if ips.get(hip, 0) >= IP_LIKES_PER_ITEM:
            return h.json_out(429, {"error": "這個網路已經收藏很多次了。"})
        if len(col) >= 500:
            return h.json_out(400, {"error": "收藏庫滿了（最多 500 個）。"})
        col.append(iid); ips[hip] = ips.get(hip, 0) + 1
        if hc not in stars: stars.append(hc)
        _save()
    elif not d.get("on") and iid in col:
        col.remove(iid); ips[hip] = max(0, ips.get(hip, 0) - 1)
        if hc in stars: stars.remove(hc)
        _save()
    return h.json_out(200, {"ok": 1, "s": len(stars), "on": iid in col})


# ---------------- 12-19 投稿＋創作者中心 ----------------
#   {"op":"submit","acct":"…(可省略＝匿名)","type":"game","title","body","ref","nick","contact","hp"} → 存 studio_ideas.json＋傳主人 TG
#   {"op":"mine","acct":"…"} → 自己的投稿（不回聯絡方式以外的別人資料）
# 進度（主人用指令改）：new 已收到／seen 已看過／picked 被挑中／making 製作中／done 已上線／pass 這次沒採用
#   python3 studio_api.py ilist ｜ istatus <編號> <狀態> [給投稿人的一句話] ｜ ilink <編號> <作品 id>
#   點子牆（12-19 第 5 段）：ipub <編號> 核准上牆（投稿人要有勾公開）、ipub <編號> off 拿下來、idel <編號> 刪掉
#   {"op":"wall","acct":"…(可省略)"} → 牆上的投稿（不含聯絡方式／IP／帳號碼）；{"op":"vote","sid","acct","on"} → 有名字的帳號一則一票
IDEAS = os.path.join(HERE, "studio_ideas.json")
ISTATES = {"new": "已收到", "seen": "已看過", "picked": "被挑中", "making": "製作中", "done": "已上線", "pass": "這次沒採用"}
ITYPES = {"game": "遊戲", "tool": "小工具", "toy": "好玩的網頁", "story": "故事／互動體驗", "music": "音樂", "other": "其他"}
_id = {"mt": -1, "d": None}


def _iload():
    try:
        mt = os.path.getmtime(IDEAS)
    except OSError:
        mt = 0
    if _id["d"] is None or mt != _id["mt"]:
        try:
            _id["d"] = json.load(open(IDEAS, encoding="utf-8"))
        except Exception:
            _id["d"] = {}
        _id["d"].setdefault("list", [])
        _id["mt"] = mt
    return _id["d"]


def _isave():
    tmp = IDEAS + ".tmp"
    with open(tmp, "w", encoding="utf-8") as f:
        json.dump(_id["d"], f, ensure_ascii=False, indent=0)
    os.replace(tmp, IDEAS)
    _id["mt"] = os.path.getmtime(IDEAS)


# ---- 12-19 投稿附風格參考圖（最多 2 張）：只有主人看得到（後台、TG），不公開 ----
# 瀏覽器先縮成 ≤1600px 的 JPEG 再送；伺服器只收乾淨的 baseline JPEG，去掉 EXIF（手機照片的 GPS 位置）、XMP、註解，再存檔。
IMG_DIR = os.path.join(HERE, "studio_imgs")
IMG_MAX, IMG_DIM, IMG_TOTAL, IMG_PER_DAY = 700_000, 2000, 300_000_000, 10
import base64, struct


def _jpeg_clean(raw):
    """回 (乾淨的 JPEG, 寬, 高) 或 None。只留圖片需要的區塊；圖片資料裡出現不該有的標記就不收。"""
    if len(raw) < 200 or len(raw) > IMG_MAX or raw[:2] != b"\xff\xd8" or raw[-2:] != b"\xff\xd9":
        return None
    out = [b"\xff\xd8"]; i = 2; w = hh = 0
    while True:
        if i + 4 > len(raw) or raw[i] != 0xFF:
            return None
        m = raw[i + 1]
        n = struct.unpack(">H", raw[i + 2:i + 4])[0]
        if n < 2 or i + 2 + n > len(raw):
            return None
        seg = raw[i:i + 2 + n]
        if m == 0xC0:
            hh, w = struct.unpack(">HH", seg[5:9])
        if m == 0xDA:                                   # 開始圖片資料：之後只能有 FF00、RST、最後的 EOI
            data = raw[i + 2 + n:]
            j = data.find(b"\xff")
            while j != -1:
                nx = data[j + 1] if j + 1 < len(data) else -1
                if not (nx == 0 or 0xD0 <= nx <= 0xD7 or (nx == 0xD9 and j + 2 == len(data))):
                    return None
                j = data.find(b"\xff", j + 2)
            out.append(seg); out.append(data)
            break
        if m in (0xE0, 0xDB, 0xC4, 0xDD, 0xC0):          # JFIF、量化表、霍夫曼表、重新同步間隔、尺寸
            out.append(seg)
        elif not (0xE1 <= m <= 0xEF or m == 0xFE):       # APP1～15（EXIF／XMP）、註解 → 丟掉；其他（漸進式等）不收
            return None
        i += 2 + n
    if not (16 <= w <= IMG_DIM and 16 <= hh <= IMG_DIM):
        return None
    return b"".join(out), w, hh


def _imgs_in(d):
    """投稿帶的 imgs（data:image/jpeg;base64,…，最多 2 張）→ [乾淨的 JPEG]；格式不對回 None"""
    lst = d.get("imgs") or []
    if not isinstance(lst, list) or len(lst) > 2:
        return None
    out = []
    for s in lst:
        pre = "data:image/jpeg;base64,"
        if not isinstance(s, str) or not s.startswith(pre):
            return None
        try:
            r = _jpeg_clean(base64.b64decode(s[len(pre):], validate=True))
        except Exception:
            r = None
        if not r:
            return None
        out.append(r[0])
    return out


def _img_path(sid, n):
    return os.path.join(IMG_DIR, "%s_%d.jpg" % (re.sub(r"[^0-9a-f]", "", sid), n))


def _img_del(x):
    for n in range(1, (x.get("imgs") or 0) + 1):
        try: os.remove(_img_path(x["sid"], n))
        except OSError: pass


def _tg_photo_send(b, cap):
    import urllib.request
    env = _tg_env()
    bd = "----wj%s" % secrets.token_hex(8)
    body = b"".join([
        ("--%s\r\nContent-Disposition: form-data; name=\"chat_id\"\r\n\r\n%s\r\n" % (bd, env["TG_CHAT"])).encode(),
        ("--%s\r\nContent-Disposition: form-data; name=\"caption\"\r\n\r\n%s\r\n" % (bd, cap)).encode("utf-8"),
        ("--%s\r\nContent-Disposition: form-data; name=\"photo\"; filename=\"img.jpg\"\r\nContent-Type: image/jpeg\r\n\r\n" % bd).encode(),
        b, ("\r\n--%s--\r\n" % bd).encode()])
    req = urllib.request.Request("https://api.telegram.org/bot%s/sendPhoto" % env["TG_TOKEN"], data=body,
                                 headers={"Content-Type": "multipart/form-data; boundary=%s" % bd})
    urllib.request.urlopen(req, timeout=60)


def _tg_photo(b, cap):
    def run():
        try: _tg_photo_send(b, cap)
        except Exception: pass
    threading.Thread(target=run, daemon=True).start()


def _tg_photos(sid, title, blobs):
    """參考圖直接傳到主人 TG（跟文字通知同一隻機器人）"""
    def run():
        try:
            for n, b in enumerate(blobs, 1):
                _tg_photo_send(b, "投稿 %s 的風格參考圖 %d/%d：%s" % (sid, n, len(blobs), title[:60]))
        except Exception:
            pass
    threading.Thread(target=run, daemon=True).start()


def _plain(s, n):
    s = str(s or "").replace("\r", "")
    return "".join(ch for ch in s if ch == "\n" or ch >= " ").strip()[:n]


WALL_MAX = 200


def _onwall(x):
    return bool(x.get("pub") and x.get("ok") and not x.get("troll"))


# 12-21 來亂區：主人手動標「來亂」（後台按鈕／CLI itroll）才出現；名字一律「某位路人」，不給帳號、聯絡、IP、參考、圖片。
#   只有規則改了之後（TROLL_SINCE 之後）的投稿、或投稿人自己勾了公開的，才能標（投稿頁和條款有寫）。
#   色情、辱罵、攻擊特定人、有別人個資的不放這裡，直接刪（主人標的時候判斷）。
TROLL_SINCE = 1797850800   # 2026-12-21 19:00（台灣）規則上線
TROLL_MAX = 60
_MASKS = [
    (re.compile(r"[\w.+-]+@[\w-]+(\.[\w-]+)+", re.A), "〔信箱已遮〕"),
    (re.compile(r"(https?://|www\.)\S+", re.I), "〔網址已遮〕"),
    (re.compile(r"\b[\w-]+(\.[\w-]+)*\.(com|net|org|tw|cn|io|me|gg|xyz|top|cc|co|app|site|link|ly|be|jp|kr|hk)\b(/\S*)?", re.I | re.A), "〔網址已遮〕"),
    (re.compile(r"(line|賴|wechat|微信|vx|qq|tg|telegram|ig|instagram|dc|discord|fb|臉書|推特|twitter|threads)\s*(id|ＩＤ)?\s*[:：=]\s*\S+", re.I), r"\1：〔已遮〕"),
    (re.compile(r"@[\w.]{2,}"), "@〔已遮〕"),
    (re.compile(r"\+?\d[\d\s\-()（）]{6,}\d"), "〔號碼已遮〕"),
]


def _mask(s):
    s = str(s or "")
    for rx, rep in _MASKS:
        s = rx.sub(rep, s)
    return s


def _troll_ok(x):
    return x.get("t", 0) >= TROLL_SINCE or bool(x.get("pub"))


def _trolls(h, db):
    rows = [x for x in db["list"] if x.get("troll")][-TROLL_MAX:][::-1]
    return h.json_out(200, {"ok": 1, "list": [{"d": time.strftime("%Y-%m-%d", time.localtime(x["t"])), "type": x["type"],
                                               "title": _mask(x["title"]), "body": _mask(x["body"])} for x in rows]},
                      [("Cache-Control", "no-store")])


def _iview(x):
    """投稿人看得到的進度（狀態、工作室的話、作品、上牆）；變了就亮紅點"""
    return (x.get("st", "new"), x.get("note", ""), x.get("work", ""), _onwall(x))


def _bump(x, before):
    if x.get("acct") and _iview(x) != before:
        x["nu"] = 1


def _wall(h, d, db):
    """12-19 第 5 段 點子牆：投稿人勾「願意公開」＋主人核准（ipub）才會出現；有名字的帳號一則一票（可收回）。
    回傳一律不含聯絡方式、IP、帳號碼。"""
    ip = h.ip()
    me = _norm(d.get("acct"))
    if d.get("op") == "wall":
        rows = [x for x in db["list"] if _onwall(x)][-WALL_MAX:][::-1]
        nm = _names({x["acct"] for x in rows if x.get("acct")})
        hm = _h(me) if me else ""
        out = []
        for x in rows:
            who, named, av = (nm[x["acct"]][0], True, nm[x["acct"]][2]) if x.get("acct") else ((x.get("nick") or "匿名"), False, "")
            out.append({"sid": x["sid"], "t": x["t"], "who": who, "named": named, "av": av, "type": x["type"], "title": x["title"], "body": x["body"],
                        "ref": x.get("ref", ""), "st": x.get("st", "new"), "work": x.get("work", ""), "votes": len(x.get("vt", [])),
                        "voted": bool(hm) and hm in x.get("vt", []), "mine": bool(me) and x.get("acct") == me})
        return h.json_out(200, {"ok": 1, "list": out}, [("Cache-Control", "no-store")])
    # vote
    acct, name, owner = _who(d.get("acct"))
    if not acct:
        if _limited(("bad", ip), 20, 600):
            return h.json_out(429, {"error": "帳號碼錯太多次了，10 分鐘後再試。"})
        return h.json_out(404, {"error": "找不到這個帳號碼。"})
    if not name:
        return h.json_out(403, {"error": "先取一個名字才能投票。", "needName": 1})
    x = next((x for x in db["list"] if x["sid"] == str(d.get("sid") or "") and _onwall(x)), None)
    if not x:
        return h.json_out(404, {"error": "找不到這則投稿。"})
    if x.get("acct") == acct:
        return h.json_out(400, {"error": "不能投自己的點子喔。"})
    if _banned(acct):
        return h.json_out(403, {"error": "這個帳號已被暫停投票。"})
    if _limited(("vote", acct), 60, 3600) or _limited(("vote", ip), 120, 3600):
        return h.json_out(429, {"error": "投太快了，等一下再試。"})
    vt = x.setdefault("vt", []); vip = x.setdefault("vip", {}); ha, hip = _h(acct), _h(ip)
    if bool(d.get("on")) and ha not in vt:
        if vip.get(hip, 0) >= IP_LIKES_PER_ITEM and not owner:   # 同一個網路最多 3 個帳號投同一則（擋分身灌票）
            return h.json_out(429, {"error": "這個網路已經投過很多票了。"})
        vt.append(ha); vip[hip] = vip.get(hip, 0) + 1; _isave()
    elif not d.get("on") and ha in vt:
        vt.remove(ha); vip[hip] = max(0, vip.get(hip, 0) - 1); _isave()
    return h.json_out(200, {"ok": 1, "votes": len(vt), "on": ha in vt})


def _ideas(h, d):
    ip = h.ip(); now = int(time.time())
    db = _iload()
    if d.get("op") in ("wall", "vote"):
        return _wall(h, d, db)
    if d.get("op") == "trolls":
        return _trolls(h, db)
    if d.get("op") == "mine":
        acct, name, owner = _who(d.get("acct"))
        if not acct:
            if _limited(("bad", ip), 20, 600):
                return h.json_out(429, {"error": "帳號碼錯太多次了，10 分鐘後再試。"})
            return h.json_out(404, {"error": "找不到這個帳號碼。"})
        rows = [x for x in db["list"] if x.get("acct") == acct][::-1]
        out = {"ok": 1, "name": name, "owner": owner, "list": [{"sid": x["sid"], "t": x["t"], "type": x["type"], "title": x["title"], "st": x.get("st", "new"),
                                                                 "note": x.get("note", ""), "work": x.get("work", ""), "pub": bool(x.get("pub")),
                                                                 "wall": _onwall(x), "votes": len(x.get("vt", [])), "imgs": x.get("imgs", 0),
                                                                 "nu": bool(x.get("nu"))} for x in rows]}
        if d.get("seen") and any(x.get("nu") for x in rows):   # 12-19 通知：打開創作者中心看過就清掉紅點
            for x in rows: x.pop("nu", None)
            _isave()
        return h.json_out(200, out, [("Cache-Control", "no-store")])
    # submit
    if _plain(d.get("hp"), 50):
        return h.json_out(200, {"ok": 1})
    title, body = _plain(d.get("title"), 60), _plain(d.get("body"), 1500)
    if len(title) < 4 or len(body) < 20:
        return h.json_out(400, {"error": "一句話至少 4 個字、詳細說明至少 20 個字。"})
    imgs = _imgs_in(d)
    if imgs is None:
        return h.json_out(400, {"error": "參考圖讀不出來，換一張試試（最多 2 張）。"})
    if imgs:
        used = sum(e.stat().st_size for e in os.scandir(IMG_DIR)) if os.path.isdir(IMG_DIR) else 0
        if used > IMG_TOTAL:
            return h.json_out(503, {"error": "圖片空間滿了，這次先不附圖投稿，或晚點再試。"})
    if _limited(("idea", ip), 5, 3600):
        return h.json_out(429, {"error": "一小時內投太多次了，晚點再來。"})
    if imgs and _limited(("img", ip), IMG_PER_DAY // 2, 86400):   # 附圖的投稿每個網路每天 5 次（最多 10 張）
        return h.json_out(429, {"error": "今天附的圖太多了，明天再附，或先不附圖投稿。"})
    acct, name = "", ""
    if d.get("acct"):
        acct, name, _o = _who(d.get("acct"))
    if _banned(acct, ip):
        return h.json_out(403, {"error": "已被暫停投稿。有疑問請用意見回饋聯絡我們。"})
    typ = d.get("type") if d.get("type") in ITYPES else "other"
    x = {"sid": "%s%s" % (time.strftime("%m%d"), secrets.token_hex(2)), "t": now, "acct": acct, "name": name, "type": typ, "title": title, "body": body,
         "ref": _plain(d.get("ref"), 200), "nick": _plain(d.get("nick"), 30), "contact": _plain(d.get("contact"), 100),
         "src": _plain(d.get("src"), 30), "ip": _h(ip), "st": "new"}
    if d.get("pub"):
        x["pub"] = 1
    if imgs:
        os.makedirs(IMG_DIR, exist_ok=True)
        for n, b in enumerate(imgs, 1):
            with open(_img_path(x["sid"], n), "wb") as f:
                f.write(b)
        x["imgs"] = len(imgs)
    db["list"].append(x); _isave()
    if imgs:
        _tg_photos(x["sid"], title, imgs)
    _notify("【工作室想法投稿】%s　編號 %s\n投稿人：%s\n署名：%s　聯絡：%s\n一句話：%s\n\n%s%s%s" % (
        ITYPES[typ], x["sid"], name or "（沒登入）", x["nick"] or "（沒填）", x["contact"] or "（沒填）", title, body[:1500],
        (("\n\n參考：" + x["ref"]) if x["ref"] else "") + (("\n\n🖼 附了 %d 張風格參考圖（下一則傳過來；後台也看得到）" % len(imgs)) if imgs else ""),
        ("\n\n★ 想公開到點子牆。可以上牆：到後台 https://wujiegames.com/intro/ideas/admin/ 按「放上點子牆」（或 VPS：cd /root/studio && python3 studio_api.py ipub %s）" % x["sid"]) if x.get("pub") else ""))
    return h.json_out(200, {"ok": 1, "sid": x["sid"], "linked": bool(acct)})


# ---------------- 12-19 第 6 段 管理後台（/intro/ideas/admin/，只有創意廣場自己的管理員帳號能用） ----------------
#   {"op":"adm","act":"…","acct":"主人帳號碼",…}
#   ideas｜iset {sid, st?, note?, work?, wall?}｜idel {sid}｜cmts｜cset {cid, do: hide/show/del}｜bans｜ban {sid 或 cid, why}｜unban {key}
# 封鎖存在 studio_bans.json：{"acct":{帳號碼:{t,name,why}}, "ip":{IP雜湊:{t,why}}}；被封鎖的帳號不能留言、投稿、投票，被封鎖的網路不能投稿。
BANS = os.path.join(HERE, "studio_bans.json")
_bn = {"mt": -1, "d": None}


def _bload():
    try:
        mt = os.path.getmtime(BANS)
    except OSError:
        mt = 0
    if _bn["d"] is None or mt != _bn["mt"]:
        try:
            _bn["d"] = json.load(open(BANS, encoding="utf-8"))
        except Exception:
            _bn["d"] = {}
        _bn["d"].setdefault("acct", {}); _bn["d"].setdefault("ip", {})
        _bn["mt"] = mt
    return _bn["d"]


def _bsave():
    tmp = BANS + ".tmp"
    with open(tmp, "w", encoding="utf-8") as f:
        json.dump(_bn["d"], f, ensure_ascii=False, indent=0)
    os.replace(tmp, BANS)
    _bn["mt"] = os.path.getmtime(BANS)


def _banned(acct="", ip=""):
    b = _bload()
    return bool((acct and acct in b["acct"]) or (ip and _h(ip) in b["ip"]))


def _admin(h, d, items):
    ip = h.ip(); act = d.get("act")
    acct, name, owner = _who(d.get("acct"))
    if not acct or not owner:
        if _limited(("bad", ip), 20, 600):
            return h.json_out(429, {"error": "錯太多次了，10 分鐘後再試。"})
        return h.json_out(403, {"error": "這個帳號沒有管理權限。"})
    db = _iload(); cm = _cload(); bn = _bload()
    if act == "ideas":
        rows = db["list"][-300:][::-1]
        nm = _names({x["acct"] for x in rows if x.get("acct")})
        return h.json_out(200, {"ok": 1, "states": ISTATES, "types": ITYPES, "list": [{
            "sid": x["sid"], "t": x["t"], "type": x["type"], "title": x["title"], "body": x["body"], "ref": x.get("ref", ""),
            "nick": x.get("nick", ""), "contact": x.get("contact", ""), "src": x.get("src", ""), "name": nm[x["acct"]][0] if x.get("acct") else "",
            "st": x.get("st", "new"), "note": x.get("note", ""), "work": x.get("work", ""), "pub": bool(x.get("pub")), "wall": _onwall(x),
            "votes": len(x.get("vt", [])), "imgs": x.get("imgs", 0), "troll": bool(x.get("troll")), "trollok": _troll_ok(x),
            "banned": _banned(x.get("acct", "")) or x.get("ip", "") in bn["ip"]} for x in rows]}, [("Cache-Control", "no-store")])
    if act in ("iset", "idel", "img"):
        x = next((x for x in db["list"] if x["sid"] == str(d.get("sid") or "")), None)
        if not x:
            return h.json_out(404, {"error": "找不到這則投稿。"})
        if act == "img":
            n = d.get("n")
            if not isinstance(n, int) or not 1 <= n <= (x.get("imgs") or 0):
                return h.json_out(404, {"error": "沒有這張圖。"})
            try:
                raw = open(_img_path(x["sid"], n), "rb").read()
            except OSError:
                return h.json_out(404, {"error": "圖片檔不見了。"})
            return h.json_out(200, {"ok": 1, "src": "data:image/jpeg;base64," + base64.b64encode(raw).decode()}, [("Cache-Control", "no-store")])
        if act == "idel":
            _img_del(x); db["list"].remove(x); _isave()
            return h.json_out(200, {"ok": 1})
        # 先全部檢查完再改，免得改到一半被擋、記憶體裡留下半套
        if d.get("st") is not None and d.get("st") not in ISTATES:
            return h.json_out(400, {"error": "狀態不對。"})
        w = str(d.get("work") or "").strip()
        if d.get("work") is not None and w and w not in items:
            return h.json_out(400, {"error": "作品 id 不在清單裡（studio_items.json）。"})
        if d.get("wall") and not x.get("pub"):
            return h.json_out(400, {"error": "投稿人沒有勾「願意公開」，不能上牆。"})
        if d.get("troll") and not _troll_ok(x):
            return h.json_out(400, {"error": "這則是來亂區規則上線前投的、又沒勾公開，不能放來亂區（要的話直接刪）。"})
        if d.get("wall") and (x.get("troll") and d.get("troll") is None or d.get("troll")):
            return h.json_out(400, {"error": "來亂區的投稿不能同時上點子牆，先取消來亂。"})
        before = _iview(x)
        if d.get("troll") is not None:
            if d.get("troll"):
                x["troll"] = 1; x.pop("ok", None)
            else:
                x.pop("troll", None)
        if d.get("st") is not None:
            x["st"] = d["st"]
        if d.get("note") is not None:
            n = _plain(d.get("note"), 200)
            if n: x["note"] = n
            else: x.pop("note", None)
        if d.get("work") is not None:
            if w: x["work"] = w
            else: x.pop("work", None)
        if d.get("wall") is not None:
            if d.get("wall"):
                x["ok"] = 1
                if x.get("st", "new") == "new": x["st"] = "seen"
            else:
                x.pop("ok", None)
        _bump(x, before)
        _isave()
        return h.json_out(200, {"ok": 1, "st": x.get("st", "new"), "wall": _onwall(x), "troll": bool(x.get("troll"))})
    if act == "cmts":
        rows = sorted(((iid, x) for iid, lst in cm["items"].items() for x in lst), key=lambda r: r[1]["t"])[-300:][::-1]
        nm = _names({x["acct"] for _i, x in rows})
        return h.json_out(200, {"ok": 1, "list": [{"cid": x["cid"], "id": iid, "t": x["t"], "text": x["text"], "name": nm[x["acct"]][0],
                                                   "rep": len(x.get("rep", [])), "hid": bool(x.get("hid")), "banned": _banned(x["acct"])} for iid, x in rows]},
                          [("Cache-Control", "no-store")])
    if act == "cset":
        cid = str(d.get("cid") or ""); do = d.get("do")
        for lst in cm["items"].values():
            for x in list(lst):
                if x["cid"] == cid:
                    if do == "del": lst.remove(x)
                    elif do == "hide": x["hid"] = 1
                    elif do == "show": x.pop("hid", None); x["rep"] = []
                    else: return h.json_out(400, {"error": "bad"})
                    _csave()
                    return h.json_out(200, {"ok": 1})
        return h.json_out(404, {"error": "找不到這則留言。"})
    if act == "bans":
        nm = _names(set(bn["acct"]))
        return h.json_out(200, {"ok": 1, "list": [{"key": "a:" + k, "kind": "帳號", "name": nm[k][0], "t": v.get("t", 0), "why": v.get("why", "")} for k, v in bn["acct"].items()]
                                                  + [{"key": "i:" + k, "kind": "網路", "name": "（沒登入的投稿人）", "t": v.get("t", 0), "why": v.get("why", "")} for k, v in bn["ip"].items()]},
                          [("Cache-Control", "no-store")])
    if act == "ban":
        why = _plain(d.get("why"), 100); now = int(time.time()); tgt_acct = tgt_ip = ""
        if d.get("sid"):
            x = next((x for x in db["list"] if x["sid"] == str(d.get("sid"))), None)
            if not x: return h.json_out(404, {"error": "找不到這則投稿。"})
            tgt_acct = x.get("acct", ""); tgt_ip = x.get("ip", "") if not tgt_acct else ""
        elif d.get("cid"):
            x = next((x for lst in cm["items"].values() for x in lst if x["cid"] == str(d.get("cid"))), None)
            if not x: return h.json_out(404, {"error": "找不到這則留言。"})
            tgt_acct = x["acct"]
        if tgt_acct == acct or (tgt_acct and _who(tgt_acct)[2]):
            return h.json_out(400, {"error": "不能封鎖管理員自己。"})
        if tgt_acct:
            bn["acct"][tgt_acct] = {"t": now, "why": why}
        elif tgt_ip:
            bn["ip"][tgt_ip] = {"t": now, "why": why}
        else:
            return h.json_out(400, {"error": "找不到可以封鎖的對象。"})
        _bsave()
        return h.json_out(200, {"ok": 1})
    if act == "unban":
        k = str(d.get("key") or "")
        hit = bn["acct"].pop(k[2:], None) if k.startswith("a:") else bn["ip"].pop(k[2:], None) if k.startswith("i:") else None
        if hit is None:
            return h.json_out(404, {"error": "找不到。"})
        _bsave()
        return h.json_out(200, {"ok": 1})
    if act == "aclr":   # 12-19 第 7 段：清掉某人的頭像和簡介（用名字找）
        A = _aload(); k = A["names"].get(_nkey(d.get("name") or ""))
        a = A["acct"].get(k) if k else None
        if not a:
            return h.json_out(404, {"error": "找不到這個名字。"})
        had = bool(a.get("av") or a.get("bio"))
        _aclr(a); _asave(); _upage(A, k)
        return h.json_out(200, {"ok": 1, "had": had})
    return h.json_out(400, {"error": "bad"})


# ---------------- 12-20 來源追蹤（廣告、業配、分享的成效） ----------------
#   {"op":"view","id":…,"did":…,"s":"gpt01"} → 除了瀏覽數，另外記「這個來源的這台裝置哪幾天來過」
#   {"op":"use","id":…,"did":…,"s":…}        → 真的用了工具（例如壓完一個檔）；只記日期，不記檔案或內容
#   s 是網址 ?s= 的代碼，bar.js 會在瀏覽器記 30 天（之後回來也算同一個來源）；沒有來源記成 "-"（當對照組）。
#   資料 studio_src.json：{來源: {作品id: {裝置雜湊: [第一次來的日期, [來過的日期…], [用過的日期…]]}}}
#   報表：python3 studio_api.py src [來源] [--id 作品] [--cost 花費]
SRCF = os.path.join(HERE, "studio_src.json")
SRC_RE = re.compile(r"^[a-z0-9_-]{2,24}$")
SRC_MAX_DEV = 30000           # 每個來源×作品最多記幾台裝置（防灌爆）
_src = {"d": None}


def _sload():
    if _src["d"] is None:
        try:
            _src["d"] = json.load(open(SRCF, encoding="utf-8"))
        except Exception:
            _src["d"] = {}
    return _src["d"]


def _strack(src, iid, hd, kind):
    src = src if isinstance(src, str) and SRC_RE.match(src) else "-"
    day = time.strftime("%Y-%m-%d", time.gmtime(time.time() + 8 * 3600))   # 台灣日期
    m = _sload().setdefault(src, {}).setdefault(iid, {})
    r = m.get(hd)
    if r is None:
        if len(m) >= SRC_MAX_DEV:
            return
        r = m[hd] = [day, [], []]
    lst = r[1] if kind == "v" else r[2]
    if day in lst:
        return
    lst.append(day); del lst[:-60]
    tmp = SRCF + ".tmp"
    with open(tmp, "w", encoding="utf-8") as f:
        json.dump(_src["d"], f, separators=(",", ":"))
    os.replace(tmp, SRCF)


# ---------------- 12-26 停留時長 ----------------
#   {"op":"stay","id":…,"did":…,"sec":秒} → bar.js／plaza.js 在頁面切走、關掉、或每 5 分鐘送一段「畫面在前景的秒數」，這裡加總
#   資料 studio_stay.json：{台灣日期: {作品id: {裝置雜湊: 秒}}}，留最近 60 天；同一台裝置同一作品一天最多算 4 小時
#   報表：python3 studio_api.py stay [天數，預設 7]；每日報表（studio_daily.py）也會列
#   shortcut: 畫面開著但人走開也算在內，只靠 4 小時上限擋；要更準再加「幾分鐘沒操作就不算」
STAYF = os.path.join(HERE, "studio_stay.json")
STAY_MAX = 4 * 3600
STAY_MAX_DEV = 30000
STAY_PER_HOUR = 300           # 每個網路每小時最多送幾段（正常一頁一小時約 12～20 段）
_stay = {"d": None}
_srate = {}


def _stload():
    if _stay["d"] is None:
        try:
            _stay["d"] = json.load(open(STAYF, encoding="utf-8"))
        except Exception:
            _stay["d"] = {}
    return _stay["d"]


def _stay_add(iid, hd, sec):
    day = time.strftime("%Y-%m-%d", time.gmtime(time.time() + 8 * 3600))   # 台灣日期
    D = _stload()
    m = D.setdefault(day, {}).setdefault(iid, {})
    if hd not in m and len(m) >= STAY_MAX_DEV:
        return
    m[hd] = min(STAY_MAX, m.get(hd, 0) + sec)
    for k in sorted(D)[:-60]:
        D.pop(k, None)
    tmp = STAYF + ".tmp"
    with open(tmp, "w", encoding="utf-8") as f:
        json.dump(D, f, separators=(",", ":"))
    os.replace(tmp, STAYF)


def stay_stats(days):
    """days＝台灣日期集合 → {作品id: (裝置天數, 總秒數)}；平均＝總秒數／裝置天數（一台裝置一天算一次來訪）"""
    out = {}
    for day, items in _stload().items():
        if day not in days:
            continue
        for iid, devs in items.items():
            n, t = out.get(iid, (0, 0))
            out[iid] = (n + len(devs), t + sum(devs.values()))
    return out


def fmt_sec(t):
    t = int(round(t))
    return "%d 秒" % t if t < 60 else "%d 分 %02d 秒" % (t // 60, t % 60) if t < 3600 else "%d 小時 %d 分" % (t // 3600, t % 3600 // 60)


def _stay_report(n):
    now = time.time() + 8 * 3600
    days = {time.strftime("%Y-%m-%d", time.gmtime(now - 86400 * i)) for i in range(n)}
    st = stay_stats(days)
    if not st:
        print("最近 %d 天還沒有停留資料" % n); return
    N = sum(v[0] for v in st.values()); T = sum(v[1] for v in st.values())
    print("最近 %d 天（含今天）停留時長：共 %d 次來訪、總計 %s、平均每次 %s" % (n, N, fmt_sec(T), fmt_sec(T / N)))
    for iid, (k, t) in sorted(st.items(), key=lambda kv: -kv[1][1]):
        print("  %-12s 來訪 %4d  平均 %-10s 總計 %s" % (iid, k, fmt_sec(t / k), fmt_sec(t)))


# ---------------- 12-31 事件：玩完之後往哪走 ----------------
#   {"op":"ev","id":作品,"did":…,"k":事件,"to":目標作品} → bar.js 送；資料 studio_ev.json：{台灣日期: {作品: {"k" 或 "k:目標": {裝置雜湊: 次數}}}}，留 60 天
#   報表：python3 studio_api.py ev [天數，預設 7]；每日報表也會列。點過去有沒有真的玩＝拿同一個裝置雜湊去對 studio_src 的「真的用了」
EVF = os.path.join(HERE, "studio_ev.json")
EVK = ("end", "nimp", "nclk", "rclk", "ask", "home", "share", "fav", "follow")
EV_TO = ("nimp", "nclk", "rclk")   # 這幾種一定要帶目標
_evd = {"d": None}


def _evload():
    if _evd["d"] is None:
        try:
            _evd["d"] = json.load(open(EVF, encoding="utf-8"))
        except Exception:
            _evd["d"] = {}
    return _evd["d"]


def _ev_add(iid, hd, key):
    D = _evload()
    m = D.setdefault(time.strftime("%Y-%m-%d", time.gmtime(time.time() + 8 * 3600)), {}).setdefault(iid, {}).setdefault(key, {})
    if hd not in m and len(m) >= STAY_MAX_DEV:
        return
    m[hd] = min(999, m.get(hd, 0) + 1)
    for k in sorted(D)[:-60]:
        D.pop(k, None)
    wj_safe.write_json_atomic(EVF, D)


def ev_lines(days):
    """days＝台灣日期集合 → 每個有結束畫面的作品一行文字（數字都是不重複裝置）"""
    S, agg, went = _sload(), {}, {}
    for day in sorted(set(_evload()) & set(days)):
        for iid, ks in _evload()[day].items():
            for key, devs in ks.items():
                k, _, to = key.partition(":")
                agg.setdefault(iid, {}).setdefault(k, set()).update(devs)
                if k == "nclk":
                    went.setdefault(iid, {}).setdefault(to, set()).update(
                        (hd, any(d >= day for it in S.values() for d in (it.get(to, {}).get(hd) or [0, 0, []])[2])) for hd in devs)
    out = []
    for iid, a in sorted(agg.items(), key=lambda kv: -len(kv[1].get("end", ()))):
        n = lambda k: len(a.get(k, ()))
        s = "%s：" % iid
        if n("end"):
            s += "玩完一輪 %d 台、看到推薦 %d、點推薦 %d（%s）" % (n("end"), n("nimp"), n("nclk"), "%d%%" % round(n("nclk") * 100 / n("nimp")) if n("nimp") else "-")
            if iid in went:
                s += "［" + "、".join("%s %d（真的玩 %d）" % (to, len({h for h, _ in v}), len({h for h, u in v if u})) for to, v in went[iid].items()) + "］"
            s += "、"
        s += "、".join("%s %d" % (t, n(k)) for k, t in (("rclk", "點下方推薦"), ("ask", "點投稿"), ("share", "分享"), ("fav", "收藏"), ("follow", "官方帳號"), ("home", "回首頁")) if n(k))
        out.append(s.rstrip("、"))
    return out


def _sreport(args):
    S = _sload()
    want = next((a for a in args if not a.startswith("--")), "")
    opt = {args[i]: args[i + 1] for i in range(len(args) - 1) if args[i] in ("--id", "--cost")}
    cost = float(opt.get("--cost", 0) or 0)
    if not S:
        print("還沒有任何來源資料"); return
    for src in sorted(S):
        if want and src != want:
            continue
        for iid, m in sorted(S[src].items(), key=lambda kv: -len(kv[1])):
            if opt.get("--id") and iid != opt["--id"]:
                continue
            n = len(m)
            used = sum(1 for r in m.values() if r[2])
            back = sum(1 for r in m.values() if any(d > r[0] for d in r[1] + r[2]))
            pct = lambda x: "%d%%" % round(x * 100 / n) if n else "-"
            print("來源 %-12s 作品 %-10s 進來 %d 台裝置｜真的用了 %d（%s）｜隔天以後又回來 %d（%s）" % (src, iid, n, used, pct(used), back, pct(back)))
            if want:
                days = sorted({r[0] for r in m.values()})
                for d in days:
                    rs = [r for r in m.values() if r[0] == d]
                    print("    %s 第一次來 %d｜其中用了 %d" % (d[5:], len(rs), sum(1 for r in rs if r[2])))
                if cost:
                    print("    花費 %.0f → 每個進來的 %.1f、每個真的用了的 %s" % (cost, cost / n if n else 0, "%.1f" % (cost / used) if used else "（沒有人用）"))


# ---- 12-23 搜了但找不到的詞（op: miss）：當許願清單用。只記「哪一天、哪個詞、幾次」，不記是誰搜的。----
# 防濫用：同一個網路一小時 20 次、同網路同一個詞一天只算一次（只放記憶體）、一天最多 MISS_DAY_MAX 個不同的詞、留 MISS_KEEP 天。
# 看起來像個資的（網址、email、很長的數字）整筆不記。報表：python3 studio_api.py miss [天數]；每日報表也會列。
MISSF = os.path.join(HERE, "studio_miss.json")
MISS_DAY_MAX = 300
MISS_KEEP = 60
_miss = {"d": None, "day": "", "seen": set()}


def _mload():
    if _miss["d"] is None:
        try:
            _miss["d"] = json.load(open(MISSF, encoding="utf-8"))
            if not isinstance(_miss["d"], dict): _miss["d"] = {}
        except Exception:
            _miss["d"] = {}
    return _miss["d"]


def _miss_q(s):
    """整理查詢詞；不該記的回 ''"""
    if not isinstance(s, str) or len(s) > 200:
        return ""
    q = " ".join(unicodedata.normalize("NFKC", _plain(s, 60)).lower().split())[:40]
    if len(q) < 2 or re.search(r"@|://|www\.|\d{7,}|[<>{}\\]", q):
        return ""
    return q


def _miss_op(h, d):
    q = _miss_q(d.get("q"))
    ip = h.ip()
    if not q or _limited(("miss", ip), 20, 3600):
        return h.json_out(200, {"ok": 1})     # 不告訴對方有沒有記
    day = time.strftime("%Y-%m-%d", time.gmtime(time.time() + 8 * 3600))   # 台灣日期
    if _miss["day"] != day:
        _miss["day"] = day; _miss["seen"] = set()
    key = _h(wj_safe.ip_key(ip) + "|" + q)
    if key in _miss["seen"] or len(_miss["seen"]) > 50_000:
        return h.json_out(200, {"ok": 1})
    _miss["seen"].add(key)
    M = _mload(); m = M.setdefault(day, {})
    if q not in m and len(m) >= MISS_DAY_MAX:
        return h.json_out(200, {"ok": 1})
    m[q] = m.get(q, 0) + 1
    for k in sorted(M)[:-MISS_KEEP]:
        M.pop(k, None)
    wj_safe.write_json_atomic(MISSF, M)
    return h.json_out(200, {"ok": 1})


def _miss_top(days, n=15, end=None):
    """最近 days 天（到 end 那天為止，預設今天）最多人搜不到的詞 → [(詞, 次數)]"""
    end = end or time.strftime("%Y-%m-%d", time.gmtime(time.time() + 8 * 3600))
    t1 = calendar_ts(end)
    want = {time.strftime("%Y-%m-%d", time.gmtime(t1 - 86400 * i)) for i in range(days)}
    tot = {}
    for day, m in _mload().items():
        if day in want and isinstance(m, dict):
            for q, c in m.items():
                tot[q] = tot.get(q, 0) + int(c)
    return sorted(tot.items(), key=lambda kv: (-kv[1], kv[0]))[:n]


def calendar_ts(day):
    import calendar
    return calendar.timegm(time.strptime(day, "%Y-%m-%d"))


ERRLOG = os.path.join(HERE, "studio_api.log")
_err = {"last": 0}


def handle(h, path):
    """12-19 錯誤紀錄：出錯寫進 studio_api.log（超過 1MB 就換新檔），30 分鐘內最多傳主人 TG 一次"""
    try:
        return _handle(h, path)
    except Exception as e:
        import traceback
        tb = traceback.format_exc()
        try:
            if os.path.exists(ERRLOG) and os.path.getsize(ERRLOG) > 1_000_000:
                os.replace(ERRLOG, ERRLOG + ".old")
            with open(ERRLOG, "a", encoding="utf-8") as f:
                f.write("%s %s\n%s\n" % (time.strftime("%Y-%m-%d %H:%M:%S"), path, tb))
        except Exception:
            pass
        if time.time() - _err["last"] > 1800:
            _err["last"] = time.time()
            _notify("【工作室 API 出錯】%s\n%s\n（30 分鐘內不再重複通知，細節看 /root/studio/studio_api.log）" % (repr(e)[:200], tb[-600:]))
        try:
            return h.json_out(500, {"error": "伺服器出了點問題，已經通知管理員，請稍後再試。"})
        except Exception:
            return None


def _handle(h, path):
    try:
        d = h.body(2_000_000)      # 投稿可以帶 2 張參考圖（每張 ≤700KB，base64 後約 1.9MB）
    except Exception:
        return h.json_out(413 if "big" in str(sys.exc_info()[1]) else 400, {"error": "圖片太大了，換小一點的圖。"})
    op = d.get("op")
    if isinstance(op, str) and op.startswith("b_"):   # 12-28《今天我當 AI》：自己的鎖，不吃 studio 的大鎖（輪詢很頻繁）
        import beai_api
        return beai_api.handle(h, d)
    did = d.get("did") if isinstance(d.get("did"), str) and re.match(r"^[A-Za-z0-9_-]{8,64}$", d.get("did") or "") else ""
    items = _load_items()
    with _lock:
        _load()
        if op == "get":
            out = {"ok": 1, "c": _counts(items), "mine": []}
            if did:
                hd = _h(did)
                out["mine"] = [i for i in items if hd in _db["likes"].get(i, [])]
            if d.get("code") is not None:   # 帶收藏碼 → 一起回收藏庫（fav）；碼不存在 codeok=false
                code = _code(d.get("code")); col = _db["col"].get(_h(code)) if code else None
                out["codeok"] = col is not None
                out["fav"] = [i for i in (col or []) if i in items]
            return h.json_out(200, out, [("Cache-Control", "no-store")])
        if op in ("submit", "mine", "wall", "vote", "trolls"):
            return _ideas(h, d)
        if op == "adm":
            return _admin(h, d, items)
        if op == "miss":
            return _miss_op(h, d)
        if op in ("areg", "ame", "aname", "aprof", "aview", "areport", "aquit"):
            return _account(h, d)
        if op in ("clist", "cpost", "cdel", "creport"):
            return _comment(h, d, items)
        if op in ("newcode", "star"):
            ip = h.ip(); rk = wj_safe.ip_key(ip); now = time.time()   # 12-21 次數限制用 rk（IPv6 整段算一人），ip 照舊拿去算雜湊
            q = [t for t in _rate.get(rk, []) if now - t < 3600]
            if len(q) >= OPS_PER_HOUR:
                _rate[rk] = q
                return h.json_out(429, {"error": "太頻繁了，等一下再試。"})
            q.append(now); _rate[rk] = q
            return _star(h, d, items)
        iid = d.get("id")
        if op == "stay":   # 12-26 停留時長（自己的次數限制，不吃 view／like 的額度）
            try:
                sec = int(float(d.get("sec") or 0))
            except Exception:
                sec = 0
            if not did or not (iid in items or iid == "_home") or not 1 <= sec <= 1800:
                return h.json_out(400, {"error": "bad"})
            rk = wj_safe.ip_key(h.ip()); now = time.time()
            q = [t for t in _srate.get(rk, []) if now - t < 3600]
            if len(q) >= STAY_PER_HOUR:
                _srate[rk] = q
                return h.json_out(429, {"error": "太頻繁了"})
            q.append(now); _srate[rk] = q
            if len(_srate) > 5000:
                for k in [k for k, v in _srate.items() if not v or now - v[-1] > 3600]:
                    _srate.pop(k, None)
            _stay_add(iid, _h(did), sec)
            return h.json_out(200, {"ok": 1})
        if op == "ev":   # 12-31 事件（跟 stay 一樣自己的次數限制，一小時 300 次）
            k, to = d.get("k"), d.get("to") or ""
            if not did or not (iid in items or (iid == "_home" and k == "ask")) or k not in EVK or (k in EV_TO) != (isinstance(to, str) and to in items):
                return h.json_out(400, {"error": "bad"})
            rk = "ev|" + wj_safe.ip_key(h.ip()); now = time.time()
            q = [t for t in _srate.get(rk, []) if now - t < 3600]
            if len(q) >= STAY_PER_HOUR:
                _srate[rk] = q
                return h.json_out(429, {"error": "太頻繁了"})
            q.append(now); _srate[rk] = q
            _ev_add(iid, _h(did), k + ":" + to if to else k)
            return h.json_out(200, {"ok": 1})
        # 12-21 創意廣場首頁瀏覽：id="_home"，只允許 view（記瀏覽數＋來源報表，不會出現在作品清單）
        if op not in ("view", "like", "use") or not did or (iid not in items and not (op == "view" and iid == "_home")):
            return h.json_out(400, {"error": "bad"})
        ip = h.ip(); rk = wj_safe.ip_key(ip); now = time.time()   # 12-21 次數限制用 rk（IPv6 整段算一人），ip 照舊拿去算雜湊
        q = [t for t in _rate.get(rk, []) if now - t < 3600]
        if len(q) >= OPS_PER_HOUR:
            _rate[rk] = q
            return h.json_out(429, {"error": "太頻繁了，等一下再試。"})
        q.append(now); _rate[rk] = q
        if len(_rate) > 5000:   # 防止記憶體一直長（12-21 窗口最長一天，所以一天沒動才清）
            for k in [k for k, v in _rate.items() if not v or now - v[-1] > 86400]:
                _rate.pop(k, None)
        hd = _h(did)
        c = _db["c"].setdefault(iid, {"v": 0, "l": 0}) if op != "use" else None
        if op == "use":
            _strack(d.get("s"), iid, hd, "u")
            return h.json_out(200, {"ok": 1})
        if op == "view":
            _strack(d.get("s"), iid, hd, "v")
            day = time.strftime("%Y-%m-%d")
            if _seen["day"] != day:
                _seen["day"] = day; _seen["set"] = set()
            key = (iid, hd)
            if key not in _seen["set"]:
                _seen["set"].add(key); c["v"] = c.get("v", 0) + 1; _save()
            return h.json_out(200, {"ok": 1, "v": c["v"], "l": c.get("l", 0)})
        # like
        on = bool(d.get("on"))
        likes = _db["likes"].setdefault(iid, [])
        ipl = _db["iplikes"].setdefault(iid, {}); hip = _h(ip)
        if on and hd not in likes:
            if ipl.get(hip, 0) >= IP_LIKES_PER_ITEM:
                return h.json_out(429, {"error": "這個網路已經按過很多讚了。"})
            likes.append(hd); ipl[hip] = ipl.get(hip, 0) + 1; c["l"] = len(likes); _save()
        elif not on and hd in likes:
            likes.remove(hd); ipl[hip] = max(0, ipl.get(hip, 0) - 1); c["l"] = len(likes); _save()
        return h.json_out(200, {"ok": 1, "v": c.get("v", 0), "l": c.get("l", 0), "on": hd in likes})


if __name__ == "__main__":   # 主人管理留言：python3 studio_api.py clist ｜ chide <編號> ｜ cshow <編號> ｜ cdel <編號>
    import sys
    a = sys.argv[1:]
    cm = _cload()
    if not a or a[0] == "clist":
        rows = sorted(((iid, x) for iid, lst in cm["items"].items() for x in lst), key=lambda r: r[1]["t"])[-40:]
        for iid, x in rows:
            print("%s  %s  %-8s %s%s  %s" % (x["cid"], time.strftime("%m-%d %H:%M", time.localtime(x["t"])), iid,
                                             "[隱藏] " if x.get("hid") else "", "檢舉%d " % len(x.get("rep", [])) if x.get("rep") else "", x["text"].replace("\n", " ")[:80]))
    elif a[0] in ("chide", "cshow", "cdel") and len(a) > 1:
        hit = False
        for lst in cm["items"].values():
            for x in list(lst):
                if x["cid"] == a[1]:
                    hit = True
                    if a[0] == "cdel": lst.remove(x)
                    elif a[0] == "chide": x["hid"] = 1
                    else: x.pop("hid", None); x["rep"] = []
        if hit: _csave()
        print("ok" if hit else "找不到 " + a[1])
    elif a[0] == "src":   # 來源成效：python3 studio_api.py src [來源] [--id 作品] [--cost 花費]
        _sreport(a[1:])
    elif a[0] == "stay":   # 停留時長：python3 studio_api.py stay [天數，預設 7]
        _stay_report(int(a[1]) if len(a) > 1 and a[1].isdigit() else 7)
    elif a[0] == "ev":   # 玩完之後往哪走：python3 studio_api.py ev [天數，預設 7]
        n = int(a[1]) if len(a) > 1 and a[1].isdigit() else 7
        rows = ev_lines({time.strftime("%Y-%m-%d", time.gmtime(time.time() + 8 * 3600 - 86400 * i)) for i in range(n)})
        print("最近 %d 天（含今天）玩完之後往哪走（都是不重複裝置）：" % n)
        print("\n".join("  " + r for r in rows) or "  還沒有資料")
    elif a[0] == "miss":   # 搜了但找不到的詞：python3 studio_api.py miss [天數，預設 7]
        n = int(a[1]) if len(a) > 1 and a[1].isdigit() else 7
        rows = _miss_top(n, 50)
        print("最近 %d 天搜了但找不到的詞（%d 個）：" % (n, len(rows)))
        for q, c in rows: print("  %3d 次  %s" % (c, q))
    elif a[0] == "ilist":   # 投稿：python3 studio_api.py ilist [全部]
        rows = _iload()["list"]
        for x in (rows if len(a) > 1 else rows[-30:]):
            wl = "[來亂區] " if x.get("troll") else "[牆上 %d票] " % len(x.get("vt", [])) if _onwall(x) else "[想公開，待核准] " if x.get("pub") else ""
            print("%s  %s  %-6s %-4s %s  %s%s%s" % (x["sid"], time.strftime("%m-%d %H:%M", time.localtime(x["t"])), ISTATES.get(x.get("st", "new"), "?"),
                                                  ITYPES.get(x["type"], "?"), x.get("name") or "（匿名）", wl, x["title"], ("  → " + x["work"]) if x.get("work") else ""))
    elif a[0] == "mkowner" and len(a) > 1:   # 開管理員帳號：帳號碼直接傳主人 TG，不印在畫面上
        A = _aload(); n, err = _name_ok(a[1], owner=True)
        key = _nkey(n)
        if err and not (A["names"].get(key) in A["owners"]):
            print("不行：" + err)
        elif A["names"].get(key):
            code = A["names"][key]
            if code not in A["owners"]: A["owners"].append(code); _asave()
            print("ok「%s」已經是管理員（帳號碼沒有重傳；要重發就先 adel 再 mkowner）" % n)
        else:
            code = _new_acct(n, owner=True)
            _tg_send("【創意廣場】管理員帳號開好了\n名字：%s\n帳號碼：%s\n\n到 https://wujiegames.com/intro/ideas/admin/ 輸入這組帳號碼登入（創作者中心也會用這個帳號）。帳號碼就是鑰匙，不要給別人。" % (n, "-".join([code[:4], code[4:8], code[8:]])))
            print("ok 已開「%s」，帳號碼已傳到主人 TG（不印出來）" % n)
    elif a[0] == "owners":
        A = _aload(); print("管理員：" + "、".join(A["acct"].get(k, {}).get("name", "?") for k in A["owners"]))
    elif a[0] == "adel" and len(a) > 1:   # 刪帳號、放掉名字（不保留）：python3 studio_api.py adel <名字>
        A = _aload(); code = A["names"].get(_nkey(a[1]))
        if not code:
            print("找不到名字 " + a[1])
        else:
            gone = A["acct"].pop(code, None) or {}
            A["names"].pop(_nkey(a[1]), None); _aclr(gone); _urm(gone)
            if code in A["owners"]: A["owners"].remove(code)
            _asave(); print("ok 已刪除帳號「%s」" % a[1])
    elif a[0] == "aclr" and len(a) > 1:   # 清掉某人的頭像和簡介：python3 studio_api.py aclr <名字>
        A = _aload(); code = A["names"].get(_nkey(a[1]))
        if not code:
            print("找不到名字 " + a[1])
        else:
            _aclr(A["acct"][code]); _asave(); _upage(A, code); print("ok 已清掉「%s」的頭像和簡介" % a[1])
    elif a[0] == "idel" and len(a) > 1:   # 刪掉一則投稿（廣告、測試）：python3 studio_api.py idel <編號>
        db = _iload(); n = len(db["list"])
        for x in db["list"]:
            if x["sid"] == a[1]: _img_del(x)
        db["list"] = [x for x in db["list"] if x["sid"] != a[1]]
        if len(db["list"]) < n: _isave(); print("ok 已刪除", a[1])
        else: print("找不到 " + a[1])
    elif a[0] == "ipub" and len(a) > 1:   # 點子牆：python3 studio_api.py ipub <編號> [off]
        db = _iload(); x = next((x for x in db["list"] if x["sid"] == a[1]), None)
        if not x:
            print("找不到 " + a[1])
        elif len(a) > 2 and a[2] == "off":
            b = _iview(x); x.pop("ok", None); _bump(x, b); _isave(); print("ok 已從點子牆拿下", x["sid"])
        elif not x.get("pub"):
            print("投稿人沒有勾「願意公開」，不能上牆：" + x["sid"])
        elif x.get("troll"):
            print("這則在來亂區，先 itroll %s off 再上牆" % x["sid"])
        else:
            b = _iview(x); x["ok"] = 1
            if x.get("st", "new") == "new": x["st"] = "seen"
            _bump(x, b); _isave(); print("ok 已上點子牆", x["sid"], x["title"])
    elif a[0] == "itroll" and len(a) > 1:   # 來亂區：python3 studio_api.py itroll <編號> [off]
        db = _iload(); x = next((x for x in db["list"] if x["sid"] == a[1]), None)
        if not x:
            print("找不到 " + a[1])
        elif len(a) > 2 and a[2] == "off":
            x.pop("troll", None); _isave(); print("ok 已從來亂區拿下", x["sid"])
        elif not _troll_ok(x):
            print("這則是規則上線前投的、又沒勾公開，不能放來亂區（要的話 idel 刪掉）：" + x["sid"])
        else:
            x["troll"] = 1; x.pop("ok", None); _isave(); print("ok 已放進來亂區（名字顯示「某位路人」）", x["sid"], _mask(x["title"]))
    elif a[0] in ("istatus", "ilink") and len(a) > 2:
        db = _iload(); x = next((x for x in db["list"] if x["sid"] == a[1]), None)
        if not x:
            print("找不到 " + a[1])
        elif a[0] == "istatus" and a[2] not in ISTATES:
            print("狀態只能是：" + "、".join("%s（%s）" % kv for kv in ISTATES.items()))
        else:
            b = _iview(x)
            if a[0] == "istatus":
                x["st"] = a[2]
                if len(a) > 3: x["note"] = " ".join(a[3:])[:200]
            else:
                x["work"] = a[2]; x["st"] = "done"
            _bump(x, b); _isave(); print("ok", x["sid"], ISTATES[x["st"]], x.get("note", ""), x.get("work", ""))
    else:
        print("用法：python3 studio_api.py src [來源] [--id 作品] [--cost 花費] | stay [天數] | ev [天數] | miss [天數] | clist | chide/cshow/cdel <編號> | ilist | istatus <編號> <new/seen/picked/making/done/pass> [一句話] | ilink <編號> <作品id> | ipub <編號> [off] | itroll <編號> [off] | idel <編號> | mkowner <名字> | owners | adel <名字> | aclr <名字>")
