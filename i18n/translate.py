# 12-20 創意廣場英／日／韓：keys.json 裡還沒翻的字串用 DeepSeek 批次翻，檢查 {n} 佔位符、換行、有沒有殘留中文，
#   翻好存 ideas_i18n/<語言>.json（快取，下次只翻新增的），再輸出 ideas/lang/<語言>.js。做法照 rogue_web/tools/auto_translate.js。
#   python -I -X utf8 ideas_i18n/translate.py en|ja|ko [--dry] [--redo 字串]
#   想改某一句的翻譯：直接改 <語言>.json 再跑一次（不會重翻已有的）；不想要某句就把它從 json 刪掉重翻。
# 金鑰：環境變數 DEEPSEEK_API_KEY。只送網頁介面文字，不送使用者內容。
import json, os, re, sys, time, urllib.request

HERE = os.path.dirname(os.path.abspath(__file__))
LANG = sys.argv[1] if len(sys.argv) > 1 else ""
if LANG not in ("en", "ja", "ko"):
    sys.exit("用法：python -I -X utf8 ideas_i18n/translate.py en|ja|ko [--dry]")
DRY = "--dry" in sys.argv
KEY = os.environ.get("DEEPSEEK_API_KEY", "")   # 你的 DeepSeek 金鑰（環境變數）
if not KEY:
    sys.exit("請先設定環境變數 DEEPSEEK_API_KEY")

keys = json.load(open(os.path.join(HERE, "keys.json"), encoding="utf-8"))
CACHE = os.path.join(HERE, LANG + ".json")
done = json.load(open(CACHE, encoding="utf-8")) if os.path.exists(CACHE) else {}
if "--redo" in sys.argv:
    done.pop(sys.argv[sys.argv.index("--redo") + 1], None)
todo = [k for k in keys if k not in done]
print(f"{LANG}：共 {len(keys)} 條，已有 {len(keys) - len(todo)}，這次翻 {len(todo)}")

# 名詞表（中 | 英 | 日 | 韓）
GLOSS = [
    ("無界創業工作室", "Wujie Studio", "無界スタジオ", "무계 스튜디오"),
    ("無界", "Wujie", "無界", "무계"),
    ("創意廣場", "Idea Plaza", "アイデア広場", "아이디어 광장"),
    ("點子牆", "Idea Wall", "アイデアボード", "아이디어 보드"),
    ("創意投稿／投稿", "submit an idea / submission", "アイデア投稿／投稿", "아이디어 제출／제출"),
    ("創作者中心", "Creator Hub", "クリエイターセンター", "크리에이터 센터"),
    ("作者主頁", "creator page", "作者ページ", "작가 페이지"),
    ("被實現的投稿", "ideas made real", "実現した投稿", "실현된 아이디어"),
    ("帳號碼", "account code", "アカウントコード", "계정 코드"),
    ("作品", "project / work", "作品", "작품"),
    ("立即體驗", "Try it", "遊んでみる", "체험하기"),
    ("贊助", "support (donate)", "支援", "후원"),
    ("檢舉", "report", "通報", "신고"),
    ("小工具", "tool", "ツール", "도구"),
    ("好玩的網頁", "fun page", "おもしろWeb", "재미있는 웹"),
    ("故事／互動", "story / interactive", "ストーリー／インタラクティブ", "스토리／인터랙티브"),
    ("工作室", "studio (us)", "スタジオ", "스튜디오"),
    ("Threads、X、LINE Pay、Ko-fi、Discord", "keep as is", "そのまま", "그대로"),
    ("無界免費工具箱", "Wujie Free Toolbox", "無界フリーツールボックス", "무계 무료 도구 상자"),
    ("中日韓文字", "CJK characters", "CJK文字（中日韓）", "한중일 문자"),
]
col = {"en": 1, "ja": 2, "ko": 3}[LANG]
gl = "\n".join(f"{g[0]} | {g[col]}" for g in GLOSS)
TAGS = ' Some items contain numbered inline tags like <b1>bold</b1>, <a2>link text</a2>, <br3>: keep every tag exactly once with the same name and number, translate the text inside, and move them so the sentence reads naturally.'
CTX = ('The site is "Wujie Studio · Idea Plaza": visitors post ideas for small web games/tools, vote on an idea wall, '
       'comment, and the studio builds some of them (made with vibe coding). Tone: friendly, short, plain; no marketing words. Legal/rules text: clear and plain.' + TAGS)
SYS = {
    "en": f"""You translate website UI text from Traditional Chinese (Taiwan) to natural, concise English. {CTX}
Rules: keep every placeholder exactly ({{0}}, {{1}}...), keep line breaks (\\n) count, keep emoji and symbols. Buttons short (Title case not needed). Use the glossary.
Glossary (Chinese | English):\n{gl}""",
    "ja": f"""あなたはWebサイトのUIテキストを繁体字中国語（台湾）から自然で簡潔な日本語に翻訳します。{CTX}
ルール：プレースホルダー（{{0}}, {{1}} など）はそのまま。改行（\\n）の数を同じに。絵文字・記号は残す。ボタンは短く体言止め、説明文はです・ます調。中国語を残さない。用語集の訳語を使う。
用語集：\n{gl}""",
    "ko": f"""당신은 웹사이트 UI 텍스트를 번체 중국어（대만）에서 자연스럽고 간결한 한국어로 번역합니다. {CTX}
규칙: 플레이스홀더（{{0}}, {{1}} 등）는 그대로. 줄바꿈（\\n） 개수를 같게. 이모지와 기호는 유지. 버튼은 짧게, 설명문은 해요체. 한자나 중국어를 남기지 말 것. 용어집의 번역어를 사용.
용어집：\n{gl}""",
}[LANG]

IDEO = re.compile(r"[\u3400-\u9fff\uf900-\ufaff]")
KANA = re.compile(r"[\u3040-\u30ff]")
HANGUL = re.compile(r"[\uac00-\ud7a3]")
sig = lambda s: "|".join(sorted(re.findall(r"\{\d+\}", s)))
tags = lambda s: "|".join(sorted(re.findall(r"</?[a-z]+\d+>", s)))   # 整段翻譯的 <b1>…</b1>、<a2>…</a2>、<br3>


def bad(k, v):
    if not isinstance(v, str) or not v.strip():
        return "空的"
    if sig(k) != sig(v):
        return "佔位符對不上"
    if tags(k) != tags(v):
        return "段落標籤對不上"
    if k.count("\n") != v.count("\n"):
        return "換行數對不上"
    if LANG == "en" and IDEO.search(v):
        return "英文裡有中文"
    if LANG == "ko" and IDEO.search(v) and not re.search(r"無界", v):
        return "韓文裡有漢字"
    if LANG == "ko" and IDEO.search(k) and not HANGUL.search(v):
        return "沒翻成韓文"
    if LANG == "ja" and IDEO.search(k) and not KANA.search(v) and len(IDEO.findall(v)) > 6:
        return "像中文不像日文"
    if LANG == "ja" and re.search(r"[們這說從會應對裡嗎吧]", v):
        return "有中文用字"
    return ""


def call(batch):
    items = [{"id": i, "zh": k, "where": str(keys.get(k) or "")} for i, k in enumerate(batch)]
    body = {"model": "deepseek-chat", "temperature": 0.2, "max_tokens": 8192, "response_format": {"type": "json_object"},
            "messages": [{"role": "system", "content": SYS},
                         {"role": "user", "content": 'Translate each "zh". Reply ONLY JSON: {"t":[{"id":0,"v":"..."}, ...]} with every id.\n' + json.dumps(items, ensure_ascii=False)}]}
    for a in range(3):
        try:
            req = urllib.request.Request("https://api.deepseek.com/chat/completions", data=json.dumps(body).encode(),
                                         headers={"Content-Type": "application/json", "Authorization": "Bearer " + KEY})
            j = json.load(urllib.request.urlopen(req, timeout=180))
            o = json.loads(j["choices"][0]["message"]["content"])
            return {batch[t["id"]]: t.get("v") for t in o.get("t", []) if isinstance(t.get("id"), int) and 0 <= t["id"] < len(batch)}
        except Exception as e:
            print("  重試", a + 1, str(e)[:80])
            time.sleep(2 * (a + 1))
    return {}


fails = []
for i in range(0, len(todo), 25):
    batch = todo[i:i + 25]
    got = call(batch)
    for k in batch:
        if bad(k, got.get(k)):
            g = call([k])  # 對不上的單獨重翻一次
            why = bad(k, g.get(k))
            if why:
                fails.append((k, why, g.get(k)))
                continue
            got[k] = g[k]
        done[k] = got[k]
    print(f"  {min(i + 25, len(todo))}/{len(todo)}")
    if not DRY:
        json.dump(done, open(CACHE, "w", encoding="utf-8"), ensure_ascii=False, indent=0)

print(f"翻好 {len(done)} 條，失敗 {len(fails)} 條")
for k, why, v in fails[:20]:
    print("  ✗", why, json.dumps(k, ensure_ascii=False)[:60], "→", json.dumps(v, ensure_ascii=False)[:60])
if DRY:
    for k in todo[:15]:
        print("  ", json.dumps(k, ensure_ascii=False)[:50], "→", json.dumps(done.get(k), ensure_ascii=False)[:70])
    sys.exit()
# 每頁一份字典（packs.json）：main → lang/<語言>.js，其他 → lang/<pack>.<語言>.js
packs = json.load(open(os.path.join(HERE, "packs.json"), encoding="utf-8"))
for pk, ks in packs.items():
    out = {k: done[k] for k in ks if k in done}
    fn = (LANG if pk == "main" else pk + "." + LANG) + ".js"
    s = f"// 創意廣場 {LANG} 翻譯（{pk}；key＝繁中原文）。由 ideas_i18n/translate.py 產生（DeepSeek 翻，修改請改 ideas_i18n/{LANG}.json 再重跑），不要手改。\nwindow.WJ_I18N = " + json.dumps(out, ensure_ascii=False, indent=0) + ";\n"
    open(os.path.join(HERE, "..", "site", "ideas", "lang", fn), "w", encoding="utf-8", newline="\n").write(s)
    print(f"寫好 ideas/lang/{fn} {len(out)}/{len(ks)} 條")
