"""내비검색 Top30 원자료(추정치: T맵 목적지 검색건수) 정제. 원본은 읽기만 한다.

실행: python sunghan/analytics/clean_data.py
출력: sunghan/analytics/navi_top30_clean.csv (구·장소 × 달 한 줄씩)

먼저 빼는 행 (2026-12-17 확정, 뺀 건수를 출력한다)
- 핵심 키(sgg·base_ym·place_name)가 하나라도 빈 행. 보조 컬럼의 빈 칸은 그대로 둔다.
- 모든 컬럼이 같은 완전 중복 행. 첫 행만 남긴다.
이상치는 지우거나 고치지 않는다.

규칙 (2026-12-17 결정)
1. 30위 밖인 달도 줄을 만들되 rank·search_cnt는 빈 칸으로 둔다. 0으로 바꾸지 않는다.
2. 같은 구·달에 이름이 겹치는 줄은 합치지 않고 name_check에 '확인 필요'를 적는다.
   띄어쓰기만 다른 이름은 가장 최근 달의 표기로 맞추고, 원래 이름은 place_name_raw에 남긴다.
3. 2026-04부터는 period를 '2026-04 이후'로 표시한다. 이전 기간과 직접 비교하지 않는다.

sgg_total_cnt는 상위 30곳의 합이라 top30_total_cnt로 이름을 바꿨다.
"""
import csv
import sys
from collections import Counter, defaultdict
from pathlib import Path

from profile_data import DEFAULT, load

OUT = Path(__file__).resolve().parent / "navi_top30_clean.csv"
BREAK_YM = "202604"
KEYS = ("sgg", "base_ym", "place_name")
FIELDS = ["sgg", "base_ym", "place_name", "place_name_raw", "category", "in_top30",
          "rank", "search_cnt", "top30_total_cnt", "name_check", "period"]


def drop_rows(rows):
    """핵심 키가 빈 행, 완전 중복 행을 차례로 뺀다. (남은 행, 키 빈 행 수, 중복 행 수)"""
    keyed = [r for r in rows if all(r[k].strip() for k in KEYS)]
    unique = [dict(zip(rows[0], v)) for v in dict.fromkeys(tuple(r.values()) for r in keyed)]
    return unique, len(rows) - len(keyed), len(keyed) - len(unique)


def main():
    sys.stdout.reconfigure(encoding="utf-8")
    header, body = load(DEFAULT)
    rows, no_key, duplicated = drop_rows([dict(zip(header, r)) for r in body])

    def place_key(r):
        return r["sgg"], "".join(r["place_name"].split())

    latest = {}  # 장소 → 가장 최근 달의 줄 (이름·분류의 기준)
    for r in sorted(rows, key=lambda r: r["base_ym"]):
        latest[place_key(r)] = r
    by_cell = defaultdict(list)
    for r in rows:
        by_cell[place_key(r), r["base_ym"]].append(r)
    totals = {(r["sgg"], r["base_ym"]): r["sgg_total_cnt"] for r in rows}
    months = sorted({r["base_ym"] for r in rows})

    out = []
    for key, base in latest.items():
        for ym in months:
            found = by_cell.get((key, ym), [])
            for r in found or [None]:
                out.append({
                    "sgg": key[0],
                    "base_ym": ym,
                    "place_name": base["place_name"],
                    "place_name_raw": r["place_name"] if r else "",
                    "category": r["category"] if r else base["category"],
                    "in_top30": "Y" if r else "N",
                    "rank": r["rank"] if r else "",
                    "search_cnt": r["search_cnt"] if r else "",
                    "top30_total_cnt": totals[key[0], ym],
                    "name_check": "확인 필요" if len(found) > 1 else "",
                    "period": "2026-04 이후" if ym >= BREAK_YM else "2026-03 이전",
                })
    out.sort(key=lambda r: (r["sgg"], r["base_ym"], int(r["rank"] or 999), r["place_name"]))

    with OUT.open("w", encoding="utf-8-sig", newline="") as f:
        writer = csv.DictWriter(f, FIELDS)
        writer.writeheader()
        writer.writerows(out)

    seen = [r for r in out if r["in_top30"] == "Y"]
    print(f"핵심 키가 빈 행 제외 {no_key:,}행 · 완전 중복 행 제거 {duplicated:,}행 (분모: 원본 {len(body):,}행)")
    print(f"원본 {len(body):,}행 → 정제 후 {len(rows):,}행 → 정제본 파일 {len(out):,}행 (장소 {len(latest):,}곳 × {len(months)}개월)")
    print(f"30위 안 {len(seen):,}행 · 30위 밖(빈 칸) {len(out) - len(seen):,}행")
    print(f"이름 맞춘 행 {sum(r['place_name'] != r['place_name_raw'] for r in seen):,}"
          f" · 확인 필요 {sum(bool(r['name_check']) for r in out):,}행")
    sums = Counter()
    for r in rows:
        sums[r["sgg"], r["base_ym"]] += int(r["search_cnt"]) if r["search_cnt"].strip() else 0  # 검산용 합계. 저장값은 빈 칸 그대로
    same = sum(sums[k] == int(v) for k, v in totals.items())
    print(f"top30_total_cnt = 상위 30곳 합: {same:,} / {len(totals):,} 구·달 일치")
    print("30위 안 기간별:", dict(Counter(r["period"] for r in seen)))


if __name__ == "__main__":
    main()
