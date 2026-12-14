"""앱이 켤 때 받아 가는 맛집 · 영업 상태 파일(mvp-v2/live/food.json) 만들기
사용(저장소 맨 위에서): python -X utf8 mvp-v2/tools/make_live.py [--checked "…/busan-routes_초안_v100-checked.html"]

- 새 맛집 · 순위 고치기: mvp-v2/live/맛집.csv에 한 줄씩 적는다. 앱에 이미 있는 이름이면 별점 · 평가 수 등을 바꾸고, 없으면 새로 넣는다
- 영업 상태: check-places.py가 만든 -checked.html을 --checked로 주면 그 결과로 바꾼다. 안 주면 있던 상태를 그대로 둔다
한 칸이라도 이상하면 아무것도 쓰지 않고 멈춘다. main에 올라가면 앱이 다음에 켤 때 받아 간다."""
import argparse, csv, datetime, io, json, re, sys
from pathlib import Path

LIVE = Path(__file__).resolve().parent.parent / "live"
OUT, CSV = LIVE / "food.json", LIVE / "맛집.csv"
GU = "중구 서구 동구 영도구 부산진구 동래구 남구 북구 해운대구 사하구 금정구 강서구 연제구 수영구 사상구 기장군".split()
COLS = "구 종류 이름 영어 중국어 일본어 카테고리 별점 평가수 순위 주소 위도 경도 카카오맵".split()

ap = argparse.ArgumentParser()
ap.add_argument("--checked")
a = ap.parse_args()

raw = CSV.read_bytes()
try:
    text = raw.decode("utf-8-sig")
except UnicodeDecodeError:
    text = raw.decode("cp949")   # 엑셀에서 그냥 저장한 CSV
rows = csv.DictReader(io.StringIO(text))
if rows.fieldnames != COLS:
    sys.exit(f"[멈춤] 맛집.csv 첫 줄이 달라요. 이렇게 두세요: {','.join(COLS)}")
food, bad, seen = [], [], set()
for no, r in enumerate(rows, 2):
    r = {k: (v or "").strip() for k, v in r.items() if k}
    if not any(r.values()):
        continue
    try:
        x = {"gu": r["구"], "kind": {"맛집": "food", "카페": "cafe"}[r["종류"]], "name": r["이름"], "en": r["영어"], "zh": r["중국어"], "ja": r["일본어"],
             "cat": r["카테고리"], "rating": float(r["별점"]), "reviews": int(r["평가수"].replace(",", "")), "rank": int(r["순위"] or 99),
             "addr": r["주소"], "url": r["카카오맵"], "xy": [float(r["위도"]), float(r["경도"])]}
    except (KeyError, ValueError) as e:
        bad.append(f"{no}줄 {r.get('이름')}: 종류(맛집 · 카페)나 숫자 칸을 확인하세요 ({e})")
        continue
    why = [w for w, no_good in (("구 이름", x["gu"] not in GU), ("이름 · 영어 · 카테고리 빈칸", not (x["name"] and x["en"] and x["cat"])), ("별점 0~5", not 0 < x["rating"] <= 5),
           ("부산 밖 좌표", not (34.85 < x["xy"][0] < 35.42 and 128.7 < x["xy"][1] < 129.35)), ("주소와 구가 다름", x["gu"] not in x["addr"]),
           ("카카오맵 주소", not re.match(r"https?://\S+$", x["url"])), ("같은 이름이 두 번", x["name"] in seen)) if no_good]
    if why:
        bad.append(f"{no}줄 {x['name']}: {' · '.join(why)}")
    seen.add(x["name"])
    food.append(x)
if bad:
    sys.exit("[멈춤] 맛집.csv를 고쳐 주세요\n" + "\n".join(bad))

old = json.loads(OUT.read_text(encoding="utf8")) if OUT.exists() else {}
status = old.get("status", {"date": "", "items": {}})
if a.checked:
    m = re.search(r"window\.PLACE_STATUS=(\{.*?\});</script>", Path(a.checked).read_text(encoding="utf8"))
    if not m:
        sys.exit("[멈춤] --checked 파일에 영업 상태가 없어요. check-places.py로 만든 파일인지 확인하세요")
    p = json.loads(m[1])
    status = {"date": p["date"], "stats": p["stats"], "items": {n: {k: v for k, v in s.items() if k != "src"} for n, s in p["items"].items()}}
new = {"date": datetime.date.today().isoformat(), "status": status, "food": food}
if {**old, "date": 0} == {**new, "date": 0}:
    print("바뀐 것이 없어 그대로 뒀어요")
else:
    OUT.write_text(json.dumps(new, ensure_ascii=False, indent=1) + "\n", encoding="utf8", newline="\n")
    print(f"→ {OUT} · 맛집 {len(food)}곳 · 영업 상태 {len(status['items'])}곳(확인일 {status['date'] or '없음'})")
