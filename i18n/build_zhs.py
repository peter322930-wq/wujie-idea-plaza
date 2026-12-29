# 12-19 創意廣場簡體中文：keys.json 全部用 OpenCC tw2sp（簡體＋大陸用語）轉 → ideas/lang/zh-Hans.js
#   python -I -X utf8 ideas_i18n/build_zhs.py      （先跑 extract.py）
import json, os
import opencc

HERE = os.path.dirname(os.path.abspath(__file__))
keys = json.load(open(os.path.join(HERE, "keys.json"), encoding="utf-8"))
cc = opencc.OpenCC("tw2sp")
FIX = {"遊戲": "游戏", "帐号码": "账号码", "帐号": "账号", "拷贝": "复制", "串行": "序列"}   # tw2sp 轉得不好的詞
out = {}
for k in keys:
    v = cc.convert(k)
    for a, b in FIX.items():
        v = v.replace(a, b)
    out[k] = v
os.makedirs(os.path.join(HERE, "..", "site", "ideas", "lang"), exist_ok=True)
packs = json.load(open(os.path.join(HERE, "packs.json"), encoding="utf-8"))   # 每頁一份：main → zh-Hans.js，其他 → <pack>.zh-Hans.js
for pk, ks in packs.items():
    o = {k: out[k] for k in ks}
    fn = "zh-Hans.js" if pk == "main" else pk + ".zh-Hans.js"
    s = f"// 創意廣場簡體中文（{pk}；key＝繁中原文）。由 ideas_i18n/build_zhs.py 產生，不要手改。\nwindow.WJ_I18N = " + json.dumps(o, ensure_ascii=False, indent=0) + ";\n"
    open(os.path.join(HERE, "..", "site", "ideas", "lang", fn), "w", encoding="utf-8", newline="\n").write(s)
    print(fn, len(o), "changed", sum(1 for k, v in o.items() if k != v))
