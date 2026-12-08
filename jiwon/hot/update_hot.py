"""'요즘 뜨는 곳' 탭 데이터 자동 갱신.

하는 일
1. jiwon/요즘뜨는곳_CSV올리기/ 에서 가장 최근 인스타 CSV(YYYY-MM-DD.csv)를 읽는다.
2. 이미 아는 장소는 지난 데이터(hot-data.js, 없으면 HTML 안 데이터)의 위치·카테고리를 그대로 쓴다.
3. 새 장소만 카카오 로컬 API로 찾아 주소·카테고리·동네를 정한다. (KAKAO_REST_KEY 필요)
4. overrides.json 의 손으로 고친 값을 마지막에 덮어쓴다.
5. hot/hot-data.js 를 새로 쓰고, 바뀐 점을 hot/last-run.md 에 남긴다.
   --inline 을 주면 HTML 안의 데이터도 같이 바꾼다(HTML 한 파일만 따로 나눠 줄 때).

실행: python jiwon/hot/update_hot.py [--inline]
"""
import csv, datetime as dt, glob, json, os, re, sys, urllib.parse, urllib.request

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)  # jiwon/
INBOX = os.path.join(ROOT, "요즘뜨는곳_CSV올리기")  # 팀원이 CSV를 올리는 폴더
OUT_JS = os.path.join(HERE, "hot-data.js")
OVERRIDES = os.path.join(HERE, "overrides.json")
CONFIG = os.path.join(HERE, "config.json")
REPORT = os.path.join(HERE, "last-run.md")

# 구 → 동네 묶음 (화면 위 동네 버튼 순서 = 이 순서)
AREAS = [
    ("부산진구", "jeonpo", "서면·전포", "Seomyeon · Jeonpo", "Busanjin-gu"),
    ("수영구", "gwangan", "광안리·남천·망미", "Gwangalli · Namcheon", "Suyeong-gu"),
    ("해운대구", "haeundae", "해운대·청사포", "Haeundae · Cheongsapo", "Haeundae-gu"),
    ("중구", "nampo", "남포·광복·자갈치", "Nampo · Jagalchi", "Jung-gu"),
    ("영도구", "yeongdo", "영도", "Yeongdo", "Yeongdo-gu"),
    ("동구", "busanst", "부산역·초량", "Busan Station · Choryang", "Dong-gu"),
    ("기장군", "gijang", "기장", "Gijang", "Gijang-gun"),
    ("남구", "namgu", "대연·용호", "Daeyeon · Yongho", "Nam-gu"),
    ("서구", "seogu", "송도·암남", "Songdo · Amnam", "Seo-gu"),
    ("연제구", "yeonje", "연산·거제", "Yeonsan · Geoje", "Yeonje-gu"),
    ("동래구", "dongnae", "동래·온천장", "Dongnae · Oncheonjang", "Dongnae-gu"),
    ("금정구", "pnu", "부산대·장전", "Pusan Nat'l Univ. · Jangjeon", "Geumjeong-gu"),
    ("북구", "gupo", "구포", "Gupo", "Buk-gu"),
    ("사하구", "hadan", "사하", "Saha", "Saha-gu"),
    ("사상구", "sasang", "사상", "Sasang", "Sasang-gu"),
    ("강서구", "gangseo", "강서·명지", "Gangseo · Myeongji", "Gangseo-gu"),
]
GU2AREA = {a[0]: a[1] for a in AREAS}
UNKNOWN = {"k": "unknown", "ko": "위치 확인 필요", "en": "Location to confirm", "gk": "", "ge": ""}

CSV_CAT = {"카페·디저트": "카페", "카페": "카페", "음식점": "음식점", "소품샵": "소품샵", "술집·바": "술집",
           "술집": "술집", "놀거리·명소": "관광·명소", "관광·명소": "관광·명소", "패션": "패션",
           "베이커리·디저트": "베이커리·디저트"}


def cat_from_kakao(kc, fallback):
    """카카오 카테고리 → 화면 카테고리 8가지."""
    if not kc:
        return CSV_CAT.get(fallback, "그 밖")
    if kc.startswith("음식점 > 카페"):
        return "카페"
    if kc.startswith("음식점 > 간식"):
        return "베이커리·디저트"
    if kc.startswith("음식점 > 술집"):
        return "술집"
    if kc.startswith("음식점"):
        return "음식점"
    if kc.startswith("가정,생활 > 패션"):
        return "패션"
    if kc.startswith("가정,생활"):
        return "소품샵"
    if kc.startswith("여행") or "절,사찰" in kc:
        return "관광·명소"
    return "그 밖"


# ---------- 로마자 표기(새 장소 영어 이름용, 국립국어원 표기법 간단판) ----------
_I = ["g", "kk", "n", "d", "tt", "r", "m", "b", "pp", "s", "ss", "", "j", "jj", "ch", "k", "t", "p", "h"]
_V = ["a", "ae", "ya", "yae", "eo", "e", "yeo", "ye", "o", "wa", "wae", "oe", "yo", "u", "wo", "we", "wi",
      "yu", "eu", "ui", "i"]
_F = ["", "k", "k", "k", "n", "n", "n", "t", "l", "k", "m", "l", "l", "l", "p", "l", "m", "p", "p", "t", "t",
      "ng", "t", "t", "k", "t", "p", "t"]


def romanize(s):
    out = []
    for ch in s:
        c = ord(ch) - 0xAC00
        if 0 <= c < 11172:
            out.append(_I[c // 588] + _V[(c % 588) // 28] + _F[c % 28])
        else:
            out.append(ch)
    r = "".join(out).replace("lr", "ll").replace("nr", "ll")
    return r[:1].upper() + r[1:]


def english_name(name):
    m = re.search(r"\(([A-Za-z0-9 &'.\-]+)\)", name)
    if m:
        return m.group(1).strip()
    if re.fullmatch(r"[A-Za-z0-9 &'.\-]+", name):
        return name
    return romanize(re.sub(r"\(.*?\)", "", name).strip())


# ---------- 읽기 ----------
def latest_csv():
    files = sorted(glob.glob(os.path.join(INBOX, "*.csv")))
    if not files:
        sys.exit("CSV 올리는 폴더가 비어 있어요: " + INBOX)
    return files[-1]


def read_csv(path):
    rows = []
    with open(path, encoding="utf-8-sig", newline="") as f:
        for r in csv.DictReader(f):
            name = (r.get("가게·장소명") or "").strip()
            if not name:
                continue
            urls = [u.strip() for u in re.split(r"[\s,]+", r.get("게시물 링크(전체)") or "") if u.strip().startswith("http")]
            rows.append({"n": name, "csvcat": (r.get("업종") or "").strip(), "p": int(r.get("게시물 수") or len(urls) or 0),
                         "f": (r.get("첫 게시일") or "").strip(), "l": (r.get("최근 게시일") or "").strip(), "u": urls})
    return rows


def parse_hot(text):
    """window.HOT38={areas:[...],items:[...],asOf:"..."} → dict."""
    s = text.index("areas:") + 6
    m = text.index(",items:")
    e = text.rindex(",asOf:")
    return {"areas": json.loads(text[s:m]), "items": json.loads(text[m + 7:e])}


def find_html(cfg):
    t = cfg.get("target", "auto")
    if t != "auto":
        return os.path.join(ROOT, t)
    def ver(p):
        m = re.search(r"_v(\d+)\.html$", p)
        return int(m.group(1)) if m else -1
    cands = [p for p in glob.glob(os.path.join(ROOT, "busan-routes_초안_v*.html")) if ver(p) >= 0]
    return max(cands, key=ver) if cands else None


def norm(name):
    """띄어쓰기만 다른 이름은 같은 장소로 본다."""
    return re.sub(r"\s", "", name)


def load_cache(html_path):
    """이미 정해 둔 장소 정보(이름 → 항목)와 동네 묶음 이름."""
    src = None
    if os.path.exists(OUT_JS):
        src = open(OUT_JS, encoding="utf-8").read()
    elif html_path and os.path.exists(html_path):
        t = open(html_path, encoding="utf-8").read()
        m = re.search(r'<script id="hot38-data">(.*?)</script>', t, re.S)
        src = m.group(1) if m else None
    if not src:
        return {}, {}
    h = parse_hot(src)
    return {norm(it["n"]): it for it in h["items"]}, {a["k"]: a for a in h["areas"]}


# ---------- 카카오 ----------
def kakao_find(name, key):
    q = urllib.parse.urlencode({"query": "부산 " + re.sub(r"\(.*?\)", "", name).strip(), "size": 10})
    req = urllib.request.Request("https://dapi.kakao.com/v2/local/search/keyword.json?" + q,
                                 headers={"Authorization": "KakaoAK " + key})
    with urllib.request.urlopen(req, timeout=15) as r:
        docs = json.load(r).get("documents", [])
    docs = [d for d in docs if (d.get("road_address_name") or d.get("address_name") or "").startswith("부산")]
    if not docs:
        return None, "카카오맵에서 못 찾음"
    base = re.sub(r"\s|\(.*?\)", "", name)
    same = [d for d in docs if base and base in re.sub(r"\s", "", d["place_name"])]
    pool = same or docs
    main = [d for d in pool if "본점" in d["place_name"]]
    pick = (main or pool)[0]
    note = ""
    if len(same) > 1:
        note = "본점 기준" if main else "지점이 여러 곳이에요 · 카카오맵 첫 결과 기준"
    return pick, note


# ---------- 본체 ----------
def build(rows, cache, old_areas, overrides, key, as_of):
    items, new, unresolved = [], [], []
    for r in rows:
        old = cache.get(norm(r["n"]))
        if old and old.get("a") == "unknown" and key and r["n"] not in overrides:
            old = None  # 지난번에 못 찾은 곳은 이번에 다시 찾아 본다
        if old:
            r["n"] = old["n"]  # 화면에 쓰던 이름 유지
            it = {k: old.get(k, "") for k in ("e", "c", "a", "nk", "ne", "kc", "ad", "ku", "xy")}
        else:
            it = {"e": english_name(r["n"]), "c": CSV_CAT.get(r["csvcat"], "그 밖"), "a": "unknown",
                  "nk": "", "ne": "", "kc": "", "ad": "", "ku": "", "xy": ""}
            if key:
                try:
                    d, note = kakao_find(r["n"], key)
                except Exception as e:  # 네트워크 오류는 이번 주만 '확인 필요'로
                    d, note = None, f"카카오 조회 실패({type(e).__name__})"
                if d:
                    ad = d.get("road_address_name") or d.get("address_name")
                    gu = ad.split()[1] if len(ad.split()) > 1 else ""
                    it.update(kc=d.get("category_name", ""), ad=ad, ku=d.get("place_url", ""),
                              a=GU2AREA.get(gu, "unknown"), nk=note,
                              ne="Main branch" if note == "본점 기준" else ("Several branches · first Kakao result" if note else ""))
                    it["c"] = cat_from_kakao(it["kc"], r["csvcat"])
                    try:  # 경로에 넣을 때 쓰는 좌표 [위도, 경도]
                        it["xy"] = [round(float(d["y"]), 6), round(float(d["x"]), 6)]
                    except (KeyError, TypeError, ValueError):
                        pass
                else:
                    it["nk"] = note
            else:
                it["nk"] = "카카오 키가 없어 위치를 아직 못 찾았어요"
            new.append(r["n"])
        it.update(overrides.get(r["n"], {}))
        if it["a"] == "unknown":
            unresolved.append(r["n"])
        items.append({"n": r["n"], "p": r["p"], "f": r["f"], "l": r["l"], "u": r["u"], **it})
    # 번호: 게시물 많은 순, 같으면 가나다
    items.sort(key=lambda x: (-x["p"], x["n"]))
    out = []
    for i, it in enumerate(items, 1):
        out.append({"r": i, "n": it["n"], "e": it["e"], "c": it["c"], "p": it["p"], "f": it["f"], "l": it["l"],
                    "a": it["a"], "nk": it["nk"], "ne": it["ne"], "u": it["u"], "kc": it["kc"], "ad": it["ad"], "ku": it["ku"],
                    **({"xy": it["xy"]} if it.get("xy") else {})})
    used = {x["a"] for x in out}
    areas = [old_areas.get(k) or {"k": k, "ko": ko, "en": en, "gk": gu, "ge": ge}
             for gu, k, ko, en, ge in AREAS if k in used]
    areas.append(old_areas.get("unknown") or UNKNOWN)
    dropped = sorted(cache[k]["n"] for k in set(cache) - {norm(r["n"]) for r in rows})
    return {"areas": areas, "items": out, "asOf": as_of}, new, dropped, unresolved


def to_js(data):
    a = json.dumps(data["areas"], ensure_ascii=False)
    i = json.dumps(data["items"], ensure_ascii=False)
    return f'window.HOT38={{areas:{a},items:{i},asOf:"{data["asOf"]}"}};'


def check_key():
    """키가 살아 있는지 '부산역' 한 번만 조회해 본다(키 값은 출력하지 않음).
    GitHub Actions 에서는 실행 화면 맨 위에 알림(notice/warning)으로도 보인다."""
    gha = os.environ.get("GITHUB_ACTIONS") == "true"
    def say(level, msg):
        print(f"::{level}::{msg}" if gha else msg)
    key = os.environ.get("KAKAO_REST_KEY", "").strip()
    if not key:
        say("warning", "카카오 키: 없음 — 새 장소는 '위치 확인 필요'로 들어가요")
        return
    try:
        d, _ = kakao_find("부산역", key)
        say("notice", "카카오 키: 정상 — " + (d["place_name"] if d else "응답은 왔지만 결과 없음"))
    except Exception as e:
        say("error", f"카카오 키: 오류 — {e} (키 값이나 카카오 앱의 '카카오맵' 사용 설정을 확인해 주세요)")
        sys.exit(1)


def main():
    if "--check-key" in sys.argv:
        return check_key()
    cfg = json.load(open(CONFIG, encoding="utf-8")) if os.path.exists(CONFIG) else {}
    html = find_html(cfg)
    path = latest_csv()
    m = re.search(r"(\d{4}-\d{2}-\d{2})", os.path.basename(path))
    rows = read_csv(path)
    as_of = m.group(1) if m else max(r["l"] for r in rows)
    overrides = json.load(open(OVERRIDES, encoding="utf-8")) if os.path.exists(OVERRIDES) else {}
    overrides = {k: v for k, v in overrides.items() if not k.startswith("_")}
    key = os.environ.get("KAKAO_REST_KEY", "").strip()
    cache, old_areas = load_cache(html)
    data, new, dropped, unresolved = build(rows, cache, old_areas, overrides, key, as_of)
    js = to_js(data)
    open(OUT_JS, "w", encoding="utf-8", newline="\n").write(
        "/* 자동 생성: jiwon/hot/update_hot.py — 손으로 고치지 말고 overrides.json 을 고치세요 */\n" + js + "\n")
    if "--inline" in sys.argv and html:
        t = open(html, encoding="utf-8", newline="").read()
        t = re.sub(r'(<script id="hot38-data">).*?(</script>)', lambda mm: mm.group(1) + js + mm.group(2), t, count=1, flags=re.S)
        open(html, "w", encoding="utf-8", newline="").write(t)
    lines = [f"# 요즘 뜨는 곳 갱신 ({dt.date.today()})", "", f"- 자료: `{os.path.basename(path)}` (기준일 {as_of})",
             f"- 장소 {len(data['items'])}곳 · 새로 들어옴 {len(new)} · 빠짐 {len(dropped)} · 위치 확인 필요 {len(unresolved)}"]
    for title, xs in (("새로 들어온 곳", new), ("목록에서 빠진 곳", dropped), ("위치 확인 필요 (overrides.json 에 적어 주세요)", unresolved)):
        if xs:
            lines += ["", f"## {title}", *[f"- {x}" for x in xs]]
    rep = "\n".join(lines) + "\n"
    open(REPORT, "w", encoding="utf-8", newline="\n").write(rep)
    print(rep)


if __name__ == "__main__":
    main()
