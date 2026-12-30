# 12-28 SEO 產生器：從 ideas\works_data.js 產生
#   1. ideas\sitemap.xml（VPS 根目錄的 /sitemap.xml 連到它，deploy.py 會自動建連結）
#   2. 創意廣場首頁 index.html 裡 <!--seo:list--> 的「所有作品與工具」清單（純 HTML，不靠 JS）
#   3. 每個作品／工具頁 <head> 裡 <!--seo:ld--> 的結構化資料（schema.org JSON-LD）＋首頁的 ItemList
#   4. 遊戲總覽 games\index.html 的卡片（<!--seo:games-->）：遊戲照 works_data 的 kind 分組，好玩的網頁和音樂放最後一組
# deploy.py 每次上線前自動跑，不用手動；單獨跑：python -I -X utf8 seo_build.py
# 主人的 Codex 做的頁（water／planaria／piano）不碰；黑白棋原始碼不在 ideas 底下，沒加結構化資料。
import json, os, re, subprocess, sys, time
from html import escape

HERE = os.path.dirname(os.path.abspath(__file__))
SITE = os.path.join(os.path.dirname(HERE), "site", "ideas")
PLAZA = "https://wujiegames.com/intro/ideas/"
CODEX = {"water", "planaria", "piano"}
CAT = [("game", "遊戲"), ("toy", "好玩的網頁"), ("music", "音樂"), ("tool", "小工具")]
APP_CAT = {"game": "GameApplication", "tool": "UtilitiesApplication"}
# 根目錄 sitemap 原本就有的（12-03 做的介紹頁和其他網域的遊戲），照留
EXTRA = [("https://wujiegames.com/", "2026-12-03"), ("https://wujiegames.com/abyss.html", "2026-12-03"),
         ("https://abyss.wujiegames.com/", "2026-12-03"), ("https://abyss.wujiegames.com/credits.html", "2026-12-03"),
         ("https://ark.wujiegames.com/", ""), ("https://raft.wujiegames.com/", ""), ("https://shengming.wujiegames.com/", "")]


def works():
    js = ("const fs=require('fs'),vm=require('vm');const w={};"
          "vm.runInNewContext(fs.readFileSync(process.argv[1],'utf8'),{window:w});"
          "process.stdout.write(JSON.stringify(w.WJ_WORKS.map(x=>({id:x.id,cat:x.cat,title:x.title,by:x.by,date:x.date,tagline:x.tagline,url:x.url,kind:x.kind||null,icon:x.icon,img:x.img||'',alt:(x.cover||{}).alt||'',log:x.log||[]}))))")
    out = subprocess.run(["node", "-e", js, os.path.join(SITE, "works_data.js")], capture_output=True, check=True)
    L = json.loads(out.stdout.decode("utf-8"))
    for w in L:
        w["mod"] = max([w["date"]] + [l[0] for l in w["log"] if l and re.match(r"^\d{4}-\d\d-\d\d$", str(l[0]))])
        w["page"] = None
        if w["id"] not in CODEX:
            for k in ("works", "tools"):
                p = os.path.join(SITE, k, w["id"], "index.html")
                if os.path.isfile(p):
                    w["page"] = p
                    break
    return L


def put(text, tag, body, before):
    """把 <!--seo:tag--> … <!--/seo:tag--> 換成新內容；沒有就插在 before 前面"""
    block = "<!--seo:%s-->\n%s\n<!--/seo:%s-->" % (tag, body, tag)
    pat = re.compile(r"<!--seo:%s-->.*?<!--/seo:%s-->" % (tag, tag), re.S)
    if pat.search(text):
        return pat.sub(lambda m: block, text, count=1)
    i = text.find(before)
    if i < 0:
        raise SystemExit("找不到插入位置 %r" % before)
    return text[:i] + block + "\n" + text[i:]


def ld(obj):
    return '<script type="application/ld+json">' + json.dumps(obj, ensure_ascii=False).replace("</", "<\\/") + "</script>"


def write_if_changed(p, s):
    old = open(p, encoding="utf-8").read() if os.path.exists(p) else None
    if old != s:
        with open(p, "w", encoding="utf-8", newline="\n") as f:
            f.write(s)
        return True
    return False


GROUP = [("action", "動作遊戲"), ("mind", "動腦和故事")]


def games_page(L):
    """遊戲總覽 /games/：回傳有沒有改。主人 12-30 定：網頁都不放分級"""
    cv = lambda w: '<em class="cv"><i>%s</i><img src="%s" width="640" height="400" alt="%s" loading="lazy" decoding="async" onerror="this.remove()"></em>' % (w["icon"], escape(w["img"]), escape(w["alt"]))
    G = [w for w in L if w["cat"] == "game"]
    bad = [w["id"] for w in G if not w["kind"] or w["kind"][0] not in dict(GROUP)]
    if bad:
        raise SystemExit("works_data.js 這些遊戲少了 kind: ['action' 或 'mind', '類型']：" + "、".join(bad))
    out = []
    for k, name in GROUP:
        out.append('  <h2>%s</h2>\n  <div class="gg">' % name)
        for w in G:
            if w["kind"][0] == k:
                out.append('    <a href="%s">%s<b>%s</b><p>%s</p><small>%s</small></a>' % (escape(w["url"]), cv(w), escape(w["title"]), escape(w["tagline"]), escape(w["kind"][1])))
        out.append("  </div>")
    fun = [w for w in L if w["cat"] in ("toy", "music")]
    out.append('  <h2>不算遊戲，但很好玩</h2>\n  <div class="toolgrid">')
    out += ['    <a href="%s">%s<b>%s</b><span>%s</span></a>' % (escape(w["url"]), cv(w), escape(w["title"]), escape(w["tagline"])) for w in fun]
    out.append("  </div>")
    p = os.path.join(SITE, "games", "index.html")
    s = put(open(p, encoding="utf-8").read(), "games", "\n".join(out), "</main>")
    s = put(s, "ld", ld({"@context": "https://schema.org", "@type": "CollectionPage", "name": "免費線上小遊戲", "url": "https://wujiegames.com/games/",
                         "inLanguage": ["zh-Hant", "zh-Hans", "en", "ja", "ko"], "isPartOf": {"@type": "WebSite", "name": "無界創意工作室", "url": PLAZA},
                         "mainEntity": {"@type": "ItemList", "numberOfItems": len(G), "itemListElement": [{"@type": "ListItem", "position": i + 1, "url": w["url"], "name": w["title"]} for i, w in enumerate(G)]}}), "</head>")
    return write_if_changed(p, s)


def main():
    L = works()
    today = time.strftime("%Y-%m-%d")
    changed = []

    # 1. sitemap
    urls = [(PLAZA, max(w["mod"] for w in L)), ("https://wujiegames.com/tools/", max(w["mod"] for w in L if w["cat"] == "tool")), ("https://wujiegames.com/games/", max(w["mod"] for w in L if w["cat"] in ("game", "toy", "music"))), ("https://wujiegames.com/about/", "2026-12-30")]
    seen = {u for u, _ in urls} | {u for u, _ in EXTRA}
    for w in L:
        u = w["url"]
        if u.startswith("https://wujiegames.com/") and u not in seen:
            urls.append((u, w["mod"])); seen.add(u)
    rows = ["  <url><loc>%s</loc>%s</url>" % (escape(u), "<lastmod>%s</lastmod>" % m if m else "") for u, m in urls + EXTRA]
    sm = '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + "\n".join(rows) + "\n</urlset>\n"
    if write_if_changed(os.path.join(SITE, "sitemap.xml"), sm):
        changed.append("sitemap.xml")

    # 2. 首頁清單＋首頁結構化資料
    idx = os.path.join(SITE, "index.html")
    s = open(idx, encoding="utf-8").read()
    parts = ['<section id="allworks">', "  <h2>所有作品與工具</h2>",
             "  <p>全部免費，用瀏覽器打開就能玩、就能用，不用下載、不用註冊。</p>",
             '  <details><summary>展開清單</summary>']
    for k, name in CAT:
        g = [w for w in L if w["cat"] == k]
        if not g:
            continue
        parts.append("  <h3>%s</h3>" % name)
        for w in g:
            parts.append('  <div class="aw"><a href="%s">%s</a><div class="awd">%s</div></div>' % (escape(w["url"]), escape(w["title"]), escape(w["tagline"])))
    parts.append("  </details>")
    parts.append("  <style>#allworks .aw{margin:10px 0}#allworks .aw a{font-weight:700}#allworks .awd{font-size:13px;opacity:.72;line-height:1.6}#allworks summary{cursor:pointer}</style>")
    parts.append("</section>")
    s = put(s, "list", "\n".join(parts), "</div>\n</main>")
    site_ld = {"@context": "https://schema.org", "@graph": [
        {"@type": "WebSite", "name": "無界創意工作室", "url": PLAZA, "inLanguage": ["zh-Hant", "zh-Hans", "en", "ja", "ko"],
         "description": "免費線上小遊戲、實用網頁工具與創意投稿平台"},
        {"@type": "Organization", "name": "無界創意工作室", "alternateName": ["無界", "WUJIE", "Wujie Studio"], "url": PLAZA,
         "logo": PLAZA + "icon/favicon-512.png?v=2", "slogan": "探索無界，創造無界，可能無界。", "founder": {"@type": "Person", "name": "夜夜"}},
        {"@type": "ItemList", "name": "所有作品與工具", "numberOfItems": len(L),
         "itemListElement": [{"@type": "ListItem", "position": i + 1, "url": w["url"], "name": w["title"]} for i, w in enumerate(L)]}]}
    s = put(s, "ld", ld(site_ld), "</head>")
    if write_if_changed(idx, s):
        changed.append("index.html")

    if games_page(L):
        changed.append("games/index.html")

    # 3. 各作品頁結構化資料
    for w in L:
        if not w["page"]:
            continue
        s = open(w["page"], encoding="utf-8").read()
        img = re.search(r'<meta property="og:image" content="([^"]+)"', s)
        five = "i18n.js" in s
        obj = {"@context": "https://schema.org", "@type": "WebApplication", "name": w["title"], "description": w["tagline"], "url": w["url"],
               "applicationCategory": APP_CAT.get(w["cat"], "EntertainmentApplication"), "operatingSystem": "Any",
               "browserRequirements": "Requires JavaScript. Runs in any modern web browser.",
               "isAccessibleForFree": True, "offers": {"@type": "Offer", "price": "0", "priceCurrency": "USD"},
               "datePublished": w["date"], "dateModified": w["mod"],
               "inLanguage": ["zh-Hant", "zh-Hans", "en", "ja", "ko"] if five else "zh-Hant",
               "author": {"@type": "Organization", "name": w["by"] or "無界", "url": PLAZA},
               "isPartOf": {"@type": "WebSite", "name": "無界創意工作室", "url": PLAZA}}
        if img:
            obj["image"] = img.group(1)
        s2 = put(s, "ld", ld(obj), "</head>")
        if write_if_changed(w["page"], s2):
            changed.append(os.path.relpath(w["page"], SITE).replace("\\", "/"))

    n = sum(1 for w in L if w["page"])
    print("SEO：sitemap %d 筆、首頁清單 %d 個作品、結構化資料 %d 頁；有改的檔 %d 個%s" % (len(urls) + len(EXTRA), len(L), n, len(changed), ("：" + "、".join(changed[:6]) + ("…" if len(changed) > 6 else "")) if changed else ""))


if __name__ == "__main__":
    main()
