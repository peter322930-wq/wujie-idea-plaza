# Lucide 圖示（ISC，https://lucide.dev）共用小工具：12-21 起網頁不用 emoji 當圖示。
#   python -I lucide_icons.py <名稱>...   → 抓進 ideas/_icons/lucide.json（只收純圖形元素），並加進 works_data.js 的 ICONS
# 名稱查 https://lucide.dev/icons/
import json, pathlib, re, sys, urllib.request

ROOT = pathlib.Path(__file__).resolve().parent.parent / 'site' / 'ideas'
DB = ROOT / '_icons' / 'lucide.json'
STYLE = 'fill:none;stroke:currentColor;stroke-width:1.75;stroke-linecap:round;stroke-linejoin:round;vertical-align:-.15em;flex:none'
_OK = re.compile(r'^<(path|circle|rect|line|polyline|polygon|ellipse)( (d|cx|cy|r|rx|ry|x|y|x1|y1|x2|y2|width|height|points|fill)="[-0-9.,a-zA-Z ]*")* ?/>$')


def get(name):
    db = json.loads(DB.read_text(encoding='utf-8'))
    if name in db:
        return db[name]
    if not re.match(r'^[a-z0-9-]{2,40}$', name):
        sys.exit('圖示名稱不對：' + name)
    try:
        s = urllib.request.urlopen(f'https://raw.githubusercontent.com/lucide-icons/lucide/main/icons/{name}.svg', timeout=20).read().decode('utf-8')
    except Exception as e:
        sys.exit(f'Lucide 沒有「{name}」這個圖示（{e}）；到 https://lucide.dev/icons/ 查名稱')
    body = re.search(r'<svg[^>]*>(.*)</svg>', s, re.S).group(1)
    els = [e.strip() for e in re.findall(r'<[^>]+/>', body)]
    if not els or not all(_OK.match(e) for e in els):
        sys.exit(f'「{name}」的內容不是單純圖形，不收')
    db[name] = ''.join(els)
    DB.write_text(json.dumps(db, ensure_ascii=False, indent=1), encoding='utf-8')
    return db[name]


def svg(name):
    return f'<svg class="lc" viewBox="0 0 24 24" width="1em" height="1em" style="{STYLE}" aria-hidden="true">{get(name)}</svg>'


def add_to_works_data(name):
    """works_data.js 的 ICONS 沒有就加進去（作品卡片用 wjIcon 畫）。"""
    p = ROOT / 'works_data.js'
    s = p.read_text(encoding='utf-8')
    m = re.search(r'const ICONS = (\{.*?\});\n', s)
    icons = json.loads(m.group(1))
    if name in icons:
        return False
    icons[name] = get(name)
    s = s[:m.start(1)] + json.dumps(icons, ensure_ascii=False, separators=(',', ':')) + s[m.end(1):]
    p.write_text(s, encoding='utf-8', newline='')
    return True


if __name__ == '__main__':
    for n in sys.argv[1:]:
        get(n)
        print(n, '加進 works_data.js' if add_to_works_data(n) else '已經有了')
