"""장소별 입장객 규모(실측). 18곳을 묶은 평균을 한 장소의 목표로 쓰면 안 되는 까닭과 목표 근거를 계산한다.

실행: python sunghan/analytics/visitor_scale.py            → 표 출력(파일은 저장하지 않는다)
      python sunghan/analytics/visitor_scale.py --check    → report.md 6절의 숫자가 아래 출력에 있는지 대조

공표된 값(visitors_raw)을 쓴다. 근거 없는 0도 0으로 세고, 0을 뺀 평균을 나란히 적는다.
그래서 근거 없는 0을 null로 두는 visitors 컬럼의 평균과 다르다(clean_audit.md A-5).
"""
import csv
import re
import statistics as st
import sys
from collections import defaultdict
from pathlib import Path

HERE = Path(__file__).resolve().parent
TARGET = "구포국수체험관"
BASE_YEAR = "2025"  # 열두 달이 모두 있는 가장 최근 확정 연도
# 2024년부터 본 통계에서 빠져 따로 공표된 값(연간 합계). 정제본에는 넣지 않는다.
# 출처: 관광지식정보시스템 보고서 '2024년 주요관광지점 입장객통계 확정치 데이터(변경지점)' 726개소 파일
SEPARATE_2024 = {"감천문화마을": 2_874_435, "송도구름산책로": 457_308}
LINES = []


def say(text=""):
    LINES.append(text)
    print(text)


def mean(values):
    return f"{st.fmean(values):,.0f}" if values else "-"


def main():
    with (HERE / "visitors_clean.csv").open(encoding="utf-8-sig", newline="") as f:
        rows = [r for r in csv.DictReader(f) if r["visitors_raw"].strip()]
    data = defaultdict(dict)
    for r in rows:
        data[r["place_name"]][r["year_month"]] = float(r["visitors_raw"])
    pooled = [v for s in data.values() for v in s.values()]
    if len(pooled) != 1725:
        sys.exit("원본 값의 수가 clean_audit.md(1,725건)와 다릅니다. 정제 스크립트를 먼저 확인하세요.")

    say(f"[1] {len(data)}곳을 묶은 값 (n={len(pooled):,}): 평균 {mean(pooled)}명 · 중앙값 {st.median(pooled):,.0f}명")

    say("\n[2] 장소별 한 달 평균 (많은 순, 0 = 0명으로 공표된 달)")
    for place, s in sorted(data.items(), key=lambda x: -st.fmean(x[1].values())):
        v, year = list(s.values()), [x for m, x in s.items() if m[:4] == BASE_YEAR]
        say(f"  {place}: 전체 {mean(v)}명 · 0 제외 {mean([x for x in v if x])}명 · {BASE_YEAR}년 {mean(year)}"
            f" | {len(v)}달, 0인 달 {v.count(0)} | {min(s)}~{max(s)}")

    for place in (TARGET, "감천문화마을"):
        say(f"\n[3] {place} 연도별 한 달 평균")
        for year in sorted({m[:4] for m in data[place]}):
            v = [x for m, x in data[place].items() if m[:4] == year]
            say(f"  {year}: {mean(v)}명 · 0 제외 {mean([x for x in v if x])} ({len(v)}달, 0인 달 {v.count(0)})")

    say("\n[4] 2024년부터 빠진 두 곳의 2024년 한 달 평균 (별도 공표)")
    for place, total in SEPARATE_2024.items():
        say(f"  {place}: {total:,} ÷ 12 = {total / 12:,.0f}명")

    s = data[TARGET]
    allv, year = list(s.values()), [x for m, x in s.items() if m[:4] == BASE_YEAR]
    if len(year) != 12:
        sys.exit(f"{TARGET} {BASE_YEAR}년에 빈 달이 있습니다.")
    base = st.fmean(year)
    say(f"\n[5] {TARGET} 목표 근거: {BASE_YEAR}년 {len(year)}달 평균 {base:,.0f}명 · 중앙값 {st.median(year):,.0f}명"
        f" · 최소 {min(year):,.0f} · 최대 {max(year):,.0f} · 1월 {s[BASE_YEAR + '-01']:,.0f}명")
    say(f"  전체 {len(allv)}달 평균 {mean(allv)}명 · 0인 {allv.count(0)}달을 뺀 {len(allv) - allv.count(0)}달 평균"
        f" {mean([x for x in allv if x])}명")
    say(f"  묶은 평균은 {BASE_YEAR}년 평균의 {st.fmean(pooled) / base:.0f}배, 묶은 중앙값은 {st.median(pooled) / base:.0f}배")


def check():
    """report.md 6절에서 코드 글꼴로 적은 숫자가 모두 위 출력에 있는지 본다."""
    section = (HERE / "report.md").read_text(encoding="utf-8").split("\n## 6. ")[1].split("\n## ")[0]
    number = r"(?<![\d,.-])\d[\d,]*(?![\d-])"
    known = set(re.findall(number, "\n".join(LINES)))
    found = [n for code in re.findall(r"`([^`]*)`", section) if "/" not in code and "." not in code
             for n in re.findall(number, code)]
    bad = [n for n in found if n not in known]
    print(f"\n[대조] report.md 6절 숫자 {len(found)}개 중 출력과 일치 {len(found) - len(bad)} · 불일치 {len(bad)} {bad or ''}")
    sys.exit(bool(bad) or not found)


if __name__ == "__main__":
    sys.stdout.reconfigure(encoding="utf-8")
    main()
    if "--check" in sys.argv:
        check()
