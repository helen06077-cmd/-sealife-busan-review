"""주요관광지점 입장객(실측, 월별) 정제. 원본은 읽기만 한다.

실행: python sunghan/analytics/clean_visitors.py
출력: sunghan/analytics/visitors_clean.csv (원본 컬럼 + visitors_raw · value_status · zero_evidence)

규칙
1. 핵심 키(place_name · year_month)가 빈 행과 완전 중복 행만 뺀다. 뺀 건수를 출력한다.
2. visitors의 빈 칸은 null로 두고, 어떤 빈 칸인지 value_status에 적는다.
3. 0은 휴관 근거(zero_evidence)가 있으면 0으로 둔다. 찾아봐도 근거가 없는 0('확인 필요')은
   진짜 0명인지 알 수 없으므로 행은 남기고 visitors만 null로 둔다. 원래 값은 visitors_raw에 있다.
4. 큰 값은 지우지 않는다.

입장객은 실측이다. 내비검색 Top30(추정)과 합치거나 한 표에 섞지 않는다.
근거 URL은 clean_audit.md에 있다.
"""
import csv
import statistics
import sys
from collections import Counter, defaultdict
from pathlib import Path

from profile_data import REPO, load

SRC = REPO / "hyebeen/data/processed/busan_monthly_visitors.csv"
OUT = Path(__file__).resolve().parent / "visitors_clean.csv"
KEYS = ("place_name", "year_month")
PROVISIONAL_FROM = "2026-01"  # 2026년 값은 잠정치(확정치는 이듬해 4월 이후 공표)

CLOSED, PARTIAL, UNKNOWN = "휴관 확인", "일부 근거", "확인 필요"
# (장소, 시작 달, 끝 달, 근거 수준). 여기 없는 0은 '확인 필요'
# 휴관 확인 = 시작과 끝이 원문에 있어 그 달 전체를 덮음. 한쪽만 있으면 일부 근거
EVIDENCE = [
    ("부산시립박물관", "2020-03", "2020-04", CLOSED),
    ("국립부산과학관", "2020-03", "2020-04", PARTIAL),  # 시작일만 확인
    ("누리마루 APEC하우스", "2020-03", "2020-04", PARTIAL),  # 시작일만 확인
    ("누리마루 APEC하우스", "2020-09", "2020-09", PARTIAL),  # 시작일만 확인
    ("구포국수체험관", "2020-01", "2021-01", PARTIAL),  # 2020년 리모델링, 2021-02-25 재개관. 시작일 모름
    ("한국마사회 렛츠런파크 부산경남", "2020-03", "2020-05", CLOSED),
    ("부산실내빙상장", "2020-03", "2020-05", CLOSED),
    ("태종대 관광지", "2020-03", "2020-04", PARTIAL),  # 다누비열차만 운행 중단 공지
    ("태종대 관광지", "2020-09", "2020-09", PARTIAL),
    ("한국마사회 렛츠런파크 부산경남", "2020-09", "2020-09", PARTIAL),  # 7월 입장 재개 연기까지만 확인
    ("기후변화체험관", "2024-08", "2025-01", PARTIAL),  # 2024년 리모델링, 시작 달은 모름
    ("송도구름산책로", "2022-10", "2023-02", PARTIAL),  # 태풍 뒤 '당분간' 중단, 재개일은 모름
]


def zero_evidence(place, month):
    return next((lv for p, a, b, lv in EVIDENCE if p == place and a <= month <= b), UNKNOWN)


def blank_status(month, first, last):
    if month < first:
        return "빈칸: 첫 값 이전"
    if month >= PROVISIONAL_FROM and last >= "2025-12":
        return "빈칸: 2026 잠정치 미입력·입력 중"
    if month > last:
        return "빈칸: 마지막 값 이후"
    return "빈칸: 중간 공백"


def main():
    sys.stdout.reconfigure(encoding="utf-8")
    header, body = load(SRC)
    rows = [dict(zip(header, r)) for r in body]
    keyed = [r for r in rows if all(r[k].strip() for k in KEYS)]
    clean = [dict(zip(header, v)) for v in dict.fromkeys(tuple(r.values()) for r in keyed)]

    months = defaultdict(list)  # 장소 → 값(0 포함)이 있는 달
    for r in clean:
        if r["visitors"].strip():
            months[r["place_name"]].append(r["year_month"])
    for r in clean:
        place, month, value = r["place_name"], r["year_month"], r["visitors"].strip()
        r["visitors_raw"], r["zero_evidence"] = r["visitors"], ""
        if not value:
            seen = months[place]
            r["value_status"] = blank_status(month, min(seen), max(seen)) if seen else "빈칸: 값이 없는 장소"
        elif float(value) == 0:
            r["value_status"], r["zero_evidence"] = "0", zero_evidence(place, month)
            if r["zero_evidence"] == UNKNOWN:
                r["value_status"], r["visitors"] = "빈칸: 근거 없는 0", ""
        else:
            r["value_status"] = "값 있음"

    with OUT.open("w", encoding="utf-8-sig", newline="") as f:
        writer = csv.DictWriter(f, [*header, "visitors_raw", "value_status", "zero_evidence"])
        writer.writeheader()
        writer.writerows(clean)

    total = len(clean)
    print(f"핵심 키가 빈 행 제외 {len(rows) - len(keyed):,}행 · 완전 중복 행 제거 {len(keyed) - total:,}행"
          f" (분모: 원본 {len(rows):,}행)")
    print(f"원본 {len(rows):,}행 → 정제 후 {total:,}행 (장소 {len({r['place_name'] for r in clean})}곳)")
    for name, n in Counter(r["value_status"] for r in clean).most_common():
        print(f"  {name}: {n:,}행 / {total:,}행 ({n / total * 100:.2f}%)")
    zeros = Counter(r["zero_evidence"] for r in clean if r["zero_evidence"])
    print(f"원본 0값 {sum(zeros.values())}건의 휴관 근거:", dict(zeros), f"→ '{UNKNOWN}' {zeros[UNKNOWN]}건은 null")
    blank = sum(not r["visitors"].strip() for r in clean)
    print(f"visitors 빈 칸: 원본 {sum(not r['visitors_raw'].strip() for r in clean):,}행"
          f" → 정제 후 {blank:,}행 / {total:,}행 ({blank / total * 100:.2f}%)")
    values = [float(r["visitors"]) for r in clean if r["visitors"].strip()]
    raw = [float(r["visitors_raw"]) for r in clean if r["visitors_raw"].strip()]
    for label, nums in (("원본, 0 포함", raw), ("정제 후, 0 포함", values), ("0 제외", [v for v in values if v])):
        print(f"{label} (n={len(nums):,}): 중앙 {statistics.median(nums):,.0f}"
              f" · 평균 {statistics.fmean(nums):,.0f} · 최대 {max(nums):,.0f}")

    q1, _, q3 = statistics.quantiles(raw, n=4, method="inclusive")
    high = q3 + 1.5 * (q3 - q1)
    big = Counter(r["place_name"] for r in clean if r["visitors_raw"].strip() and float(r["visitors_raw"]) > high)
    print(f"큰 값 후보(원본 기준) {sum(big.values())}건 ({high:,.1f} 초과):", dict(big.most_common()))

    print("장소별 (값 있음 · 0 · 빈 칸 / 전체 달, 0 제외 중앙값, 최대):")
    by_place = defaultdict(list)
    for r in clean:
        by_place[r["place_name"]].append(r)
    for place, rs in by_place.items():
        kinds = Counter(r["value_status"] for r in rs)
        nums = [float(r["visitors"]) for r in rs if r["value_status"] == "값 있음"]
        blanks = {k.removeprefix("빈칸: "): n for k, n in kinds.items() if k.startswith("빈칸")}
        mid = f"{statistics.median(nums):,.0f} · {max(nums):,.0f}" if nums else "값 없음"
        print(f"  {place}: {len(nums)} · {kinds['0']} · {sum(blanks.values())} / {len(rs)}, {mid} {blanks or ''}")

    sp = [(r["year_month"], float(r["visitors"])) for r in clean
          if r["place_name"] == "스포원" and r["value_status"] == "값 있음"]
    y19, later = [v for m, v in sp if m < "2020"], [v for m, v in sp if m >= "2020"]
    print(f"스포원 2019년 {min(y19):,.0f}~{max(y19):,.0f} · 2020년 이후 최대 {max(later):,.0f}")


if __name__ == "__main__":
    main()
