# 檢查工具頁裡 T('…') 用到的字串有沒有都被 extract.py 抽到（沒抽到＝其他語言會顯示中文）
#   python -I -X utf8 ideas_i18n/check_missing.py [工具id …]（不給就全部檢查）
import json, os, re, sys

HERE = os.path.dirname(os.path.abspath(__file__))
TOOLS = os.path.join(HERE, "..", "site", "ideas", "tools")
keys = json.load(open(os.path.join(HERE, "keys.json"), encoding="utf-8"))
ids = sys.argv[1:] or sorted(d for d in os.listdir(TOOLS) if os.path.isfile(os.path.join(TOOLS, d, "index.html")))
bad = 0
for t in ids:
    s = open(os.path.join(TOOLS, t, "index.html"), encoding="utf-8").read()
    miss = [m for m in re.findall(r"T\('([^']*)'", s) if re.search(r"[一-鿿]", m) and re.sub(r"\s+", " ", m).strip() not in keys]
    if miss:
        bad += 1
        print(t, miss)
print("OK" if not bad else f"{bad} 頁有漏抽")
