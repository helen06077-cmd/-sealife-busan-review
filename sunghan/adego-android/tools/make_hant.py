"""번체 중국어(대만) 변환표 만들기 → web/game/hant.json

사용: python -X utf8 tools/make_hant.py "…/앱화면.html"   (add_game.py demo의 네 번째 값으로 나온 파일)
앱에 실제로 쓰인 글자 · 낱말만 골라 OpenCC s2tw(간체 → 대만 번체 글자)로 바꾼 표를 만든다. s2twp(대만 낱말)는 运行→執行 · 发布→釋出처럼 컴퓨터 용어로 바꿔 쓰지 않고,
교통 낱말 몇 개만 TW에 직접 적는다.
OpenCC는 pip install --target <폴더> opencc-python-reimplemented 로 받고 OPENCC_DIR에 그 폴더를 넣는다.
자동 변환이므로 대만 사람의 검수가 필요하다(README)."""
import json, os, re, sys
from pathlib import Path

sys.path.insert(0, os.environ.get("OPENCC_DIR", ""))
import opencc  # noqa: E402

ROOT = Path(__file__).resolve().parent.parent
cc = opencc.OpenCC("s2tw")
# 대만에서 다르게 부르는 교통 낱말(간체 → 대만)
TW = {"广安里": "廣安里", "堂里": "堂里", "栗里": "栗里", "松亭里": "松亭里", "内里": "內里",   # 지명의 里는 裡로 바꾸지 않는다
      "出租车": "計程車", "公交车": "公車", "公交": "公車", "打车": "搭計程車", "地铁站": "地鐵站"}
text = Path(sys.argv[1]).read_text(encoding="utf8")
runs = set(re.findall(r"[\u3400-\u9fff]+", text))
chars = {c for r in runs for c in r}
# 台 · 岩은 대만에서도 그대로 많이 쓰고, 지명 표기(太宗台 · 岩南)를 지키려고 바꾸지 않는다
KEEP = set("台岩")
cmap = {c: cc.convert(c) for c in sorted(chars) if c not in KEEP and cc.convert(c) != c and len(cc.convert(c)) == 1}
one = lambda s: "".join(cmap.get(c, c) for c in s)
D = Path(opencc.__file__).parent / "dictionary"
keys = set()
for f in ("STPhrases.txt",):
    for line in (D / f).read_text(encoding="utf8").splitlines():
        k = line.split("\t")[0].strip()
        if len(k) > 1:
            keys.add(k)
blob = "\n".join(runs)
phr = {}
for k in keys:
    if k in blob:
        v = cc.convert(k)
        if len(v) == len(k):
            v = "".join(a if a in KEEP else b for a, b in zip(k, v))
        if v != one(k):
            phr[k] = v
# 사전의 옛 글자꼴이나 낱말 경계를 잘못 잡은 것(합中 → 閤中 등)은 빼고 글자 단위로 바꾼다
for k in ("合中", "田谷", "复成", "家具", "家伙", "合家", "胡同", "当当", "了解"):
    phr.pop(k, None)
phr.update({k: v for k, v in TW.items() if k in blob})
out = ROOT / "web/game/hant.json"
out.write_text(json.dumps({"c": "".join(f"{k}{v}" for k, v in cmap.items()), "p": phr}, ensure_ascii=False, separators=(",", ":")), encoding="utf8")
print(out, len(cmap), "글자", len(phr), "낱말", out.stat().st_size // 1024, "KB")
