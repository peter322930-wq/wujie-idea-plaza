# 12-19 創意廣場多語：從原始碼抽出所有要翻譯的繁中字串 → ideas_i18n/keys.json（全部）＋ packs.json（每頁一份字典要哪些）
#   python -I -X utf8 ideas_i18n/extract.py      （改了中文字串就重跑，再跑 build_zhs.py、translate.py en／ja／ko）
# 規則（跟網頁上 i18n.js 比對時一樣）：
#   - HTML：文字節點、placeholder／aria-label／title／alt 屬性；script、style 不抓（頁面內嵌的 <script> 另外當 JS 抓）
#   - 子頁面（main 以外）：p／li／td／th／h1～h4／data-tb 裡面夾著 <b>、<a>… 的段落整段抽成一條（canon()，跟 i18n.js doBlock 一樣）
#   - JS：字串和樣板字串（跳過註解）；樣板的 ${…} 變成 {0}、{1}；遇到 HTML 標籤就切開
#   - 後端：studio_api.py 回給使用者的 "error" 訊息（%d／%s 變成 {0}）
#   - 只留含中文的片段；空白縮成一格、頭尾去掉
# 字典分頁（pack）：main＝創意廣場首頁 → lang/<語言>.js；其他 → lang/<pack>.<語言>.js（頁面用 data-pack 指定）
import html, json, os, re
from html.parser import HTMLParser

HERE = os.path.dirname(os.path.abspath(__file__))
WEB = os.path.join(HERE, "..", "site", "ideas")
SRV = os.path.join(HERE, "..", "server")
CJK = re.compile(r"[㐀-鿿豈-﫿぀-ヿ]")
keys = {}   # key → 來源
cur = set()  # 這一個 pack 用到的 key


def norm(s):
    return re.sub(r"\s+", " ", s).strip()


def add(s, src):
    s = norm(html.unescape(s))
    if s and CJK.search(s) and len(s) <= 1200:
        keys.setdefault(s, src); cur.add(s)


def split_html(s, src):
    for part in re.split(r"<[^>]*>", s):
        add(part, src)
    for m in re.finditer(r'\b(?:placeholder|aria-label|title|alt)="([^"]*)"', s):
        add(m.group(1), src)


# ---- HTML：做成一棵簡單的樹，才能整段抽 ----
VOID = {"br", "img", "input", "meta", "link", "hr", "source", "wbr"}
INLINE = {"b", "strong", "i", "em", "a", "br", "span", "small", "u", "mark", "kbd", "code"}
BLOCK = {"p", "li", "td", "th", "h1", "h2", "h3", "h4"}


class N:
    def __init__(self, tag, attrs, parent):
        self.tag = tag; self.attrs = dict(attrs); self.parent = parent; self.kids = []


class Tree(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True); self.root = N("#root", [], None); self.cur = self.root; self.scripts = []

    def handle_starttag(self, tag, attrs):
        n = N(tag, attrs, self.cur); self.cur.kids.append(n)
        if tag not in VOID: self.cur = n

    def handle_startendtag(self, tag, attrs):
        self.cur.kids.append(N(tag, attrs, self.cur))

    def handle_endtag(self, tag):
        c = self.cur
        while c is not self.root and c.tag != tag: c = c.parent
        if c is not self.root: self.cur = c.parent

    def handle_data(self, d):
        if self.cur.tag == "script": self.scripts.append(d)
        self.cur.kids.append(d)


def text_of(n):
    return "".join(k if isinstance(k, str) else text_of(k) for k in n.kids)


def canon(n):
    """跟 i18n.js doBlock 一樣：文字＋<tagN>內文</tagN>；有非行內的子元素就回傳 None"""
    s = ""; i = 0; has = False
    for k in n.kids:
        if isinstance(k, str): s += k; continue
        if k.tag not in INLINE: return None
        i += 1; has = True; t = f"{k.tag}{i}"
        s += f"<{t}>" if k.tag == "br" else f"<{t}>{text_of(k)}</{t}>"
    return norm(s) if has else None


def visit(n, src, blocks, skip=False):
    if isinstance(n, str):
        if not skip: add(n, src)
        return
    if n.tag in ("script", "style"): return
    if n.attrs.get("translate") == "no": return
    for a in ("placeholder", "aria-label", "title", "alt"):
        if n.attrs.get(a): add(n.attrs[a], src)
    if blocks and not skip and (n.tag in BLOCK or "data-tb" in n.attrs):
        c = canon(n)
        if c and CJK.search(c):
            keys.setdefault(c, src); cur.add(c)
            for k in n.kids:   # 整段已經抽了，裡面的屬性還是要抽
                if not isinstance(k, str): visit(k, src, False, True)
            return
    for k in n.kids: visit(k, src, blocks, skip)


def from_html(rel, blocks):
    t = Tree(); t.feed(open(os.path.join(WEB, rel), encoding="utf-8").read())
    visit(t.root, rel, blocks)
    for code in t.scripts:   # 內嵌的 <script>
        from_code(code, rel)


JS_KW = {"return", "typeof", "case", "do", "else", "in", "of", "new", "delete", "void", "throw", "yield", "await", "instanceof"}


def js_strings(code):
    """回傳 [(字串內容, 是不是樣板)]；樣板的 ${…} 換成 {n}，裡面的程式碼遞迴處理"""
    out = []; i = 0; n = len(code); prev = ""
    while i < n:
        c = code[i]
        if c == "/" and i + 1 < n and code[i + 1] == "/":
            j = code.find("\n", i); i = n if j < 0 else j; continue
        if c == "/" and i + 1 < n and code[i + 1] == "*":
            j = code.find("*/", i + 2); i = n if j < 0 else j + 2; continue
        kw = re.search(r"([A-Za-z_$]+)\s*$", code[max(0, i - 12):i]) if c == "/" else None
        if c == "/" and (prev == "" or prev in "(,=:[!&|?{};+-*%<>~^" or (kw and kw.group(1) in JS_KW)):   # 正規表示式（12-20：return /x/ 這種關鍵字後面的也算）
            j = i + 1; cls = False
            while j < n:
                if code[j] == "\\": j += 2; continue
                if code[j] == "[": cls = True
                elif code[j] == "]": cls = False
                elif code[j] == "/" and not cls: break
                elif code[j] == "\n": break
                j += 1
            i = j + 1; prev = "x"; continue
        if c in "'\"":
            j = i + 1; buf = []
            while j < n and code[j] != c:
                if code[j] == "\\" and j + 1 < n:
                    buf.append({"n": "\n", "t": "\t"}.get(code[j + 1], code[j + 1])); j += 2; continue
                buf.append(code[j]); j += 1
            out.append(("".join(buf), False)); i = j + 1; prev = "x"; continue
        if c == "`":
            j = i + 1; buf = []; k = 0
            while j < n and code[j] != "`":
                if code[j] == "\\" and j + 1 < n:
                    buf.append({"n": "\n", "t": "\t"}.get(code[j + 1], code[j + 1])); j += 2; continue
                if code[j] == "$" and j + 1 < n and code[j + 1] == "{":
                    depth = 1; s = j + 2; j += 2
                    while j < n and depth:   # 找配對的 }（裡面可能有字串和樣板）
                        ch = code[j]
                        if ch in "'\"`":
                            q = ch; j += 1; d2 = 0
                            while j < n:
                                if code[j] == "\\": j += 2; continue
                                if q == "`" and code[j] == "$" and j + 1 < n and code[j + 1] == "{": d2 += 1; j += 2; continue
                                if q == "`" and code[j] == "}" and d2: d2 -= 1; j += 1; continue
                                if code[j] == q and not d2: break
                                j += 1
                        elif ch == "{": depth += 1
                        elif ch == "}": depth -= 1
                        j += 1
                    out += js_strings(code[s:j - 1])
                    buf.append("{%d}" % k); k += 1; continue
                buf.append(code[j]); j += 1
            out.append(("".join(buf), True)); i = j + 1; prev = "x"; continue
        if not c.isspace(): prev = c
        i += 1
    return out


def from_code(code, src):
    for s, tpl in js_strings(code):
        if not CJK.search(s): continue
        if tpl:   # 樣板：照 HTML 標籤切開，每段自己的 {n} 重新從 0 編
            for part in re.split(r"<[^>]*>", s):
                if CJK.search(part):
                    m = {}
                    add(re.sub(r"\{(\d+)\}", lambda x: "{%d}" % m.setdefault(x.group(1), len(m)), part), src)
            for m2 in re.finditer(r'\b(?:placeholder|aria-label|title|alt)="([^"]*)"', s):
                m = {}
                add(re.sub(r"\{(\d+)\}", lambda x: "{%d}" % m.setdefault(x.group(1), len(m)), m2.group(1)), src)
        else:
            split_html(s, src)


def from_js(rel):
    from_code(open(os.path.join(WEB, rel), encoding="utf-8").read(), rel)


def from_title(rel):
    t = re.search(r"<title>(.*?)</title>", open(os.path.join(WEB, rel), encoding="utf-8").read(), re.S)
    if t: add(t.group(1), rel)


def from_api():
    api = open(os.path.join(SRV, "studio_api.py"), encoding="utf-8").read()
    for m in re.finditer(r'"error":\s*"((?:[^"\\]|\\.)*)"', api):
        cnt = iter(range(99))
        add(re.sub(r"%[ds]", lambda _: "{%d}" % next(cnt), m.group(1)), "studio_api.py")
    for m in re.finditer(r'ISTATES = (\{.*?\})|ITYPES = (\{.*?\})', api):
        for v in re.findall(r'"([^"]+)"', m.group(0)):
            add(v, "studio_api.py")


PACKS = {
    "main": lambda: (from_html("index.html", False), from_title("index.html"), [from_js(f) for f in ("works_data.js", "plaza.js", "studio.js", "share.js")], from_api()),
    "terms": lambda: (from_html("terms/index.html", True), from_title("terms/index.html")),
    "decide": lambda: (from_html("works/decide/index.html", True), from_title("works/decide/index.html"), from_js("works/decide/decide.js"), from_js("works/bar.js"), from_js("works_data.js"), from_js("share.js"), from_api()),
    "think": lambda: (from_html("works/think/index.html", True), from_title("works/think/index.html"), from_js("works/think/think.js"), from_js("works/bar.js"), from_js("works_data.js"), from_js("share.js"), from_api()),
    "lab": lambda: (from_html("works/lab/index.html", True), from_title("works/lab/index.html"), from_js("works/bar.js"), from_js("works_data.js"), from_js("share.js"), from_api()),
    "zaohua": lambda: (from_html("works/zaohua/index.html", True), from_title("works/zaohua/index.html"), from_js("works/zaohua/sim.mjs"), from_js("works/bar.js"), from_js("works_data.js"), from_js("share.js"), from_api()),
    # 12-23 異世界人生重開模擬器：遊戲本體只有中文（#app 標 translate="no"），字典只收外框、工具列、卡片
    "isekai": lambda: (from_html("works/isekai/index.html", True), from_title("works/isekai/index.html"), from_js("works/bar.js"), from_js("works_data.js"), from_js("share.js"), from_api()),
    "tangyuan": lambda: (from_html("works/tangyuan/index.html", True), from_title("works/tangyuan/index.html"), from_js("works/tangyuan/tangyuan.js"), from_js("works/bar.js"), from_js("works_data.js"), from_js("share.js"), from_api()),
    "strongest": lambda: (from_html("works/strongest/index.html", True), from_title("works/strongest/index.html"), from_js("works/strongest/strongest.js"), from_js("works/bar.js"), from_js("works_data.js"), from_js("share.js"), from_api()),
    # 12-27 多空跑酷（真實 BTC 行情生成的雙面跑酷）
    "longshort": lambda: (from_html("works/longshort/index.html", True), from_title("works/longshort/index.html"), from_js("works/longshort/longshort.js"), from_js("works/longshort/mymusic.js"),from_js("works/bar.js"), from_js("works_data.js"), from_js("share.js"), from_api()),
    # 12-29 一筆之間（遊戲本體五語自己帶，#blRoot 標 translate="no"；字典只收外框、工具列、卡片）
    "between": lambda: (from_html("works/between/index.html", True), from_title("works/between/index.html"), from_js("works/bar.js"), from_js("works_data.js"), from_js("share.js"), from_api()),
    # 12-29 圖片序列動畫工作室（工具本體 #ims 標 translate="no"，五語字典自己帶在 works/motion/v<版本>/lang/；這裡只收外框、授權頁、工具列、卡片）
    "motion": lambda: (from_html("works/motion/index.html", True), from_title("works/motion/index.html"), from_html("works/motion/licenses.html", True), from_title("works/motion/licenses.html"), from_js("works/bar.js"), from_js("works_data.js"), from_js("share.js"), from_api()),
    # 12-24 星願之泉：主頁＋條款頁共用一份字典（語錄、祝福詞都在 data.js）
    "wishwell": lambda: (from_html("works/wishwell/index.html", True), from_title("works/wishwell/index.html"), from_html("works/wishwell/terms.html", True), from_title("works/wishwell/terms.html"), from_js("works/wishwell/wishwell.js"), from_js("works/wishwell/data.js"), from_js("works/bar.js"), from_js("works_data.js"), from_js("share.js"), from_api()),
    # 12-24 領取你的那一份（時事惡搞頁，單檔，程式內嵌在 index.html）
    "myshare": lambda: (from_html("works/myshare/index.html", True), from_title("works/myshare/index.html"), from_js("works/bar.js"), from_js("works_data.js"), from_js("share.js"), from_api()),
    # 12-28 今天我當 AI（後端 ideas_server\beai_api.py；題庫各語言自帶，不進字典）
    "beai": lambda: (from_html("works/beai/index.html", True), from_title("works/beai/index.html"), from_js("works/beai/beai.js"), from_js("works/bar.js"), from_js("works_data.js"), from_js("share.js"), from_api()),
    # 12-20 無界免費工具箱：所有工具頁共用一份字典（tools/<工具>/index.html 都用 data-pack="tools"）
    "tools": lambda: ([(from_html(f"tools/{t}index.html", True), from_title(f"tools/{t}index.html"))
                       for t in [""] + sorted(d + "/" for d in os.listdir(os.path.join(WEB, "tools")) if not d.startswith("_") and os.path.isfile(os.path.join(WEB, "tools", d, "index.html")))],
                      from_js("tools/kit.js"), from_js("works/bar.js"), from_js("works_data.js"), from_api()),
}
packs = {}
for name, fn in PACKS.items():
    cur = set(); fn(); packs[name] = sorted(cur)

json.dump(keys, open(os.path.join(HERE, "keys.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=0)
json.dump(packs, open(os.path.join(HERE, "packs.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=0)
print("keys", len(keys), "chars", sum(len(k) for k in keys), "|", ", ".join(f"{k} {len(v)}" for k, v in packs.items()))
