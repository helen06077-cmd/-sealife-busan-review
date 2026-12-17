"""팀 핵심 가설 2가지의 '데이터 전제' 검증. 정제본만 읽고, 원본과 정제본은 바꾸지 않는다.

실행: python sunghan/analytics/analyze_data.py            → 표 출력 + summary_verified.csv 저장
      python sunghan/analytics/analyze_data.py --check    → report.md 숫자를 계산값과 1:1 대조

팀 가설은 사용자의 행동(갈아 끼운다 · 구를 고른다)이라 이 데이터로 직접 검증할 수 없다.
그 가설이 성립하려면 먼저 맞아야 하는 전제만 본다.
H1 (sunghan/mvp/mvp-scope.md 1절, 붐빔 → 갈아 끼우기)
   전제: 장소의 붐비는 달은 해마다 비슷하다. 그래야 지난 자료로 '이 달은 붐빔'을 보여 줄 수 있다.
H2 (jiwon/mvp/mvp-scope.md ①, 누구와 · 언제 → 구 고르기)
   전제: 달이 바뀌면 구별 상위 관광지가 바뀐다. ('누구와'는 데이터에 없어 보지 못한다)

판정 기준 (결과를 보기 전에 정함)
- H1 지지: 두 해의 월별 순위상관 중앙값이 0보다 크고 순열검정 p < 0.05. 실측과 추정을 따로 판정한다.
- H2 지지: 2024·2025년 상위 5곳의 겹침이 같은 달끼리 > 다른 달끼리이고 순열검정 p < 0.05.
- 순열검정: 뒤 해의 달 이름표를 모든 장소(구)에 똑같이 섞는다. 같은 달의 공통 요인을 남기려는 것이다.

clean_audit.md 규칙: 실측(A)과 추정(B)을 한 표에 섞지 않는다. 빈 칸은 0으로 바꾸지 않는다.
2026-04 이후는 이전과 직접 비교하지 않으므로 2023~2025년만 쓴다.
"""
import csv
import random
import re
import statistics as st
import sys
import unicodedata
from collections import defaultdict
from pathlib import Path

HERE = Path(__file__).resolve().parent
YEARS = ("2023", "2024", "2025")
MM = [f"{m:02d}" for m in range(1, 13)]
PERMS, SEED, TOP = 10_000, 20261217, 5
CATEGORY = "관광명소"
SRC = {
    "실측": "관광지식정보시스템 주요관광지점 입장객(visitors_clean.csv)",
    "추정": "한국관광 데이터랩 T맵 검색건수 구별 월 상위 30곳(navi_top30_clean.csv)",
}
FIELDS = ["id", "hypothesis", "nature", "metric", "segment_type", "segment", "value", "unit",
          "n", "n_unit", "period", "source"]
METRICS = []  # summary_verified.csv의 행. 표에 찍는 값은 모두 여기서 나온다


def read(name):
    with (HERE / name).open(encoding="utf-8-sig", newline="") as f:
        return list(csv.DictReader(f))


def pad(text, width):
    return text + " " * (width - sum(2 if unicodedata.east_asian_width(c) in "WF" else 1 for c in text))


def fmt(m):
    v, digits = m["value"], {"배": 2, "상관": 2, "곳/5곳": 2, "p": 4, "%": 1}.get(m["unit"], 0)
    return f"{v:,.{digits}f}" if isinstance(v, (int, float)) else str(v)


def table(title, hyp, nature, period, rows):
    """rows: (지표, 세그먼트 종류, 세그먼트, 값, 단위, n, n 단위). 표와 저장할 행을 함께 만든다."""
    no = table.count = getattr(table, "count", 0) + 1
    print(f"\n[표 {no}] {title}")
    print("  " + pad("ID", 8) + pad("지표", 42) + pad("세그먼트", 26) + pad("값", 18) + "n")
    for i, (metric, stype, seg, value, unit, n, n_unit) in enumerate(rows, 1):
        m = dict(zip(FIELDS, (f"T{no}-{i:02d}", hyp, nature, metric, stype, seg, value, unit,
                              n, n_unit, period, SRC[nature])))
        METRICS.append(m)
        print("  " + pad(m["id"], 8) + pad(metric, 42) + pad(seg, 26)
              + pad(f"{fmt(m)} {'' if unit in ('p', '상관', '달') else unit}", 18) + f"{n:,}{n_unit}")
    ns = sorted({(r[5], r[6]) for r in rows}, reverse=True)
    print(f"  ※ 출처: {SRC[nature]} [{nature}] · 기준 기간: {period} · 표본 수 n: "
          + (f"{ns[0][0]:,}{ns[0][1]}" if len(ns) == 1 else "행마다 표시, 최대 " + f"{ns[0][0]:,}{ns[0][1]}"))


def spearman(a, b):
    return st.correlation(a, b, method="ranked")


def perm_p(score):
    """score(order): 뒤 해의 달 순서를 order로 바꿨을 때의 통계량. 관측값 이상이 나온 비율(단측)."""
    rng, base = random.Random(SEED), list(range(12))
    observed = score(base)
    hits = sum(score(rng.sample(base, 12)) >= observed - 1e-12 for _ in range(PERMS))
    return (hits + 1) / (PERMS + 1)


def yearly(series, year):
    """그 해 12달이 모두 있고 0이 없을 때만 12개 값을 돌려준다."""
    vals = [series.get(year + m) for m in MM]
    return vals if all(vals) else None


def h1(series, segments, nature, total_places):
    """series: 장소 → {YYYYMM: 값}, segments: 종류 → {장소: 세그먼트}"""
    full = {p: yearly(s, "2025") for p, s in series.items()}
    full = {p: v for p, v in full.items() if v}
    peak = {p: max(v) / st.fmean(v) for p, v in full.items()}   # 팀 '붐빔 배수'의 그 해 최댓값
    swing = {p: max(v) / min(v) for p, v in full.items()}

    n = len(full)
    rows = [("12달이 모두 있는 장소 수", "전체", "전체", n, "곳", total_places, "곳"),
            ("가장 붐비는 달 ÷ 12달 평균, 중앙값", "전체", "전체", st.median(peak.values()), "배", n, "곳"),
            ("가장 붐비는 달 ÷ 가장 한산한 달, 중앙값", "전체", "전체", st.median(swing.values()), "배", n, "곳")]
    for stype, seg_of in segments.items():
        for seg in sorted({seg_of[p] for p in full}):
            vals = [peak[p] for p in full if seg_of[p] == seg]
            rows.append(("가장 붐비는 달 ÷ 12달 평균, 중앙값", stype, seg, st.median(vals), "배", len(vals), "곳"))
    table(f"H1 · 달마다 붐빔이 얼마나 다른가 ({nature})", "H1", nature, "2025-01~2025-12", rows)

    rows = []
    for a, b in (("2024", "2025"), ("2023", "2024")):
        both = {p: (yearly(s, a), yearly(s, b)) for p, s in series.items()}
        both = {p: v for p, v in both.items() if all(v)}
        rho = {p: spearman(*v) for p, v in both.items()}
        # 순열검정은 상관을 12×12로 미리 풀지 않고 순위를 한 번만 구해 빠르게 센다
        ranks = {p: [[sum(y < x for y in v) + (v.count(x) + 1) / 2 for x in v] for v in pair]
                 for p, pair in both.items()}
        sd = {p: [st.pstdev(r) for r in pair] for p, pair in ranks.items()}

        def score(order):
            return st.median((sum(x * ranks[p][1][j] for x, j in zip(ranks[p][0], order)) / 12 - 42.25)
                             / (sd[p][0] * sd[p][1]) for p in ranks)

        pair, n = f"{a} 대 {b}", len(rho)
        rows += [("월별 순위상관, 중앙값", "기간", pair, st.median(rho.values()), "상관", n, "곳"),
                 ("순열검정 p", "기간", pair, perm_p(score), "p", n, "곳"),
                 ("상관이 0 이하인 장소(반례)", "기간", pair, sum(r <= 0 for r in rho.values()), "곳", n, "곳"),
                 ("가장 붐빈 달이 두 해 같은 장소", "기간", pair,
                  sum(v[0].index(max(v[0])) == v[1].index(max(v[1])) for v in both.values()), "곳", n, "곳")]
        if b == "2025":
            for stype, seg_of in segments.items():
                for seg in sorted({seg_of[p] for p in rho}):
                    vals = [rho[p] for p in rho if seg_of[p] == seg]
                    rows.append(("월별 순위상관, 중앙값 (2024 대 2025)", stype, seg, st.median(vals), "상관", len(vals), "곳"))
    table(f"H1 · 붐비는 달이 다음 해에도 비슷한가 ({nature})", "H1", nature, "2023-01~2025-12", rows)


def h2(navi):
    top = defaultdict(list)  # (구, YYYYMM) → 그 달 상위 관광명소
    for r in sorted((r for r in navi if r["in_top30"] == "Y" and r["category"] == CATEGORY),
                    key=lambda r: int(r["rank"])):
        top[r["sgg"], r["base_ym"]].append(r["place_name"])
    gus = sorted({r["sgg"] for r in navi})
    usable = [g for g in gus if all(len(top[g, y + m]) >= TOP for y in YEARS for m in MM)]

    def matrix(a, b):  # 구 → 12×12, a년 i월과 b년 j월의 상위 5곳 가운데 겹치는 수
        sets = {(g, y, m): set(top[g, y + m][:TOP]) for g in usable for y in (a, b) for m in MM}
        return {g: [[len(sets[g, a, i] & sets[g, b, j]) for j in MM] for i in MM] for g in usable}

    def same(mats, order=range(12)):
        return st.fmean(m[i][j] for m in mats for i, j in enumerate(order))

    def cells(mats, gap):  # 달 차이(1~6, 12월과 1월은 1달 차이)별 겹침
        return [m[i][j] for m in mats for i in range(12) for j in range(12)
                if i != j and (gap is None or min((i - j) % 12, (j - i) % 12) == gap)]

    rows = [(f"36달 모두 상위 {TOP}곳을 뽑을 수 있는 구·군", "전체", "전체", len(usable), "곳", len(gus), "곳")]
    for a, b in (("2024", "2025"), ("2023", "2024")):
        mats, pair = list(matrix(a, b).values()), f"{a} 대 {b}"
        other, far = cells(mats, None), cells(mats, 6)
        rows += [("같은 달끼리 겹침, 평균", "기간", pair, same(mats), "곳/5곳", len(mats) * 12, "쌍"),
                 ("다른 달끼리 겹침, 평균", "기간", pair, st.fmean(other), "곳/5곳", len(other), "쌍"),
                 ("겹침 차이(같은 달 − 다른 달)", "기간", pair, same(mats) - st.fmean(other), "곳/5곳", len(mats), "개 구·군"),
                 ("여섯 달 차이 겹침, 평균", "기간", pair, st.fmean(far), "곳/5곳", len(far), "쌍"),
                 ("순열검정 p", "기간", pair, perm_p(lambda o: same(mats, o)), "p", len(mats), "개 구·군")]
    table(f"H2 · 달이 바뀌면 구별 상위 {TOP}곳({CATEGORY})이 바뀌는가", "H2", "추정", "2023-01~2025-12", rows)

    rows, diffs = [], []
    for g, m in matrix("2024", "2025").items():
        s, o = same([m]), st.fmean(cells([m], None))
        diffs.append(s - o)
        rows += [("같은 달끼리 겹침, 평균", "구·군", g, s, "곳/5곳", 12, "쌍"),
                 ("다른 달끼리 겹침, 평균", "구·군", g, o, "곳/5곳", 132, "쌍")]
    rows.append(("같은 달 겹침이 더 큰 구·군", "구·군", "전체", sum(d > 0 for d in diffs), "곳", len(diffs), "곳"))
    table("H2 · 구·군별 교차 검증 (2024 대 2025)", "H2", "추정", "2024-01~2025-12", rows)


def main():
    visitors, navi = read("visitors_clean.csv"), read("navi_top30_clean.csv")
    seen = [r for r in navi if r["in_top30"] == "Y"]
    valued = [r for r in visitors if r["visitors"]]
    # clean_audit.md에 적힌 정제 후 행 수와 다르면 멈춘다
    if (len(visitors), len(valued), len(seen)) != (2538, 1691, 22080):
        sys.exit("정제본이 clean_audit.md의 행 수와 다릅니다. 정제 스크립트를 먼저 확인하세요.")
    print(f"정제본 확인: 입장객 {len(visitors):,}행 중 값 {len(valued):,}행 · 내비검색 30위 안 {len(seen):,}행"
          " → clean_audit.md와 일치")

    a, region = defaultdict(dict), {}
    for r in visitors:
        region[r["place_name"]] = "북구(권역 미정)" if r["region"] == "확인 필요" else r["region"]
        if r["visitors"]:
            a[r["place_name"]][r["year_month"].replace("-", "")] = float(r["visitors"])
    h1(a, {"권역": region}, "실측", len(region))

    b, gu = defaultdict(dict), {}
    for r in seen:
        if r["category"] == CATEGORY:
            key = (r["sgg"], r["place_name"])
            if r["base_ym"] in b[key]:
                sys.exit(f"같은 구·달에 겹치는 이름: {key}")
            b[key][r["base_ym"]], gu[key] = float(r["search_cnt"]), r["sgg"]
    h1({k: v for k, v in b.items() if any(m[:4] in YEARS for m in v)}, {"구·군": gu}, "추정",
       sum(any(m[:4] in YEARS for m in v) for v in b.values()))
    h2(navi)


def save():
    with (HERE / "summary_verified.csv").open("w", encoding="utf-8-sig", newline="") as f:
        writer = csv.DictWriter(f, FIELDS)
        writer.writeheader()
        writer.writerows({**m, "value": fmt(m).replace(",", "")} for m in METRICS)
    print(f"\n저장: summary_verified.csv {len(METRICS)}행 (값은 위 표와 같은 자릿수)")


def check():
    """report.md 줄마다 [T1-02] 같은 ID의 값·n과 그 줄의 숫자를 대조한다. ID 없는 숫자도 잡아낸다."""
    by_id = {m["id"]: m for m in METRICS}
    ok = bad = 0
    print("\n[대조표] 터미널 출력 숫자 vs report.md 숫자")
    print("  " + pad("줄", 6) + pad("리포트", 12) + pad("터미널", 12) + pad("ID", 10) + pad("구분", 6) + "결과")
    for no, line in enumerate((HERE / "report.md").read_text(encoding="utf-8").splitlines(), 1):
        ids = re.findall(r"T\d+-\d{2}", line)
        # 숫자가 아닌 것: 코드 표기, ID, 날짜·연도, 가설 이름, 문서 번호·목록 번호
        text = re.sub(r"`[^`]*`|T\d+-\d{2}|20\d{2}(-\d{2}){0,2}|\bH[12]\b|표 \d+|^#+ \d+\.|^\d+\. ", " ", line)
        pool = [(fmt(by_id[i]), i, "값") for i in ids if i in by_id] + \
               [(f"{by_id[i]['n']:,}", i, "n") for i in ids if i in by_id]
        for num in re.findall(r"-?\d[\d,]*(?:\.\d+)?", text):
            hit = next((p for p in pool if p[0] == num), None)
            if hit:
                pool.remove(hit)
            ok, bad = ok + bool(hit), bad + (not hit)
            print("  " + pad(str(no), 6) + pad(num, 12) + pad(hit[0] if hit else "-", 12)
                  + pad(hit[1] if hit else "-", 10) + pad(hit[2] if hit else "-", 6) + ("일치" if hit else "불일치"))
    print(f"  합계: 일치 {ok} · 불일치 {bad}")
    sys.exit(bool(bad))


if __name__ == "__main__":
    sys.stdout.reconfigure(encoding="utf-8")
    main()
    check() if "--check" in sys.argv else save()
