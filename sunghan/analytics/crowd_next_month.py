"""관광지별 2027년 1월 입장객을 '작년 같은 달'로 예상하고 앱 안내 문장을 만든다.

실행: python sunghan/analytics/crowd_next_month.py
터미널에 나온 글을 model_eval.md 맨 아래에 이어 쓴다. 파이썬 기본 기능만 쓴다.
같은 글이 이미 있으면 다시 쓰지 않는다.
"""
import csv
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
SRC = HERE.parent.parent / "hyebeen/data/processed/busan_monthly_visitors.csv"
OUT = HERE / "model_eval.md"

YEAR = [f"2025-{m:02d}" for m in range(1, 13)]
BASE = "2026-01"  # 2027년 1월 예상에 쓰는 달
LIMIT = 10  # 퍼센트. 정확히 10%는 '비슷'

MORE, LESS, SAME = "평소 달보다 많은 편", "평소 달보다 적은 편", "평소 달과 비슷"
SENTENCE = {
    MORE: "1월 입장객은 평소 달보다 많은 편이에요 (2026년 1월 값으로 예상)",
    LESS: "1월 입장객은 평소 달보다 적은 편이에요 (2026년 1월 값으로 예상)",
    SAME: "1월 입장객은 평소 달과 비슷해요 (2026년 1월 값으로 예상)",
}


def load():
    places = {}
    with open(SRC, encoding="utf-8-sig", newline="") as f:
        for r in csv.DictReader(f):
            s = places.setdefault(r["place_name"], {})
            if r["year_month"] in s:
                sys.exit(f"같은 달이 두 번 나온다: {r['place_name']} {r['year_month']}")
            v = r["visitors"].strip()
            s[r["year_month"]] = int(v) if v else None  # 빈 칸은 0이 아니라 None
    return places


def label(value, total):
    """total은 열두 달 합. 반올림 오차가 없게 정수로 견준다."""
    if value * 12 * 100 > total * (100 + LIMIT):
        return MORE
    if value * 12 * 100 < total * (100 - LIMIT):
        return LESS
    return SAME


def pct(value, base):
    return f"{(value / base - 1) * 100:+.1f}%"


def build(places):
    used, cut = {}, {}
    for name, s in places.items():
        blank = [m for m in YEAR if s.get(m) is None]
        why = []
        if blank:
            why.append("2025년 열두 달 값이 모두 없음" if len(blank) == 12 else "2025년 빈 달: " + ", ".join(blank))
        if s.get(BASE) is None:
            why.append("2026년 1월 값이 없음")
        if why:
            cut[name] = " · ".join(why)
        else:
            used[name] = s

    out = [
        "## 6. 2027년 1월 입장객 안내 (추천 결과 화면용)",
        "",
        "`crowd_next_month.py`가 출력한 글 그대로다. 숫자를 손으로 고치지 않는다.",
        "",
        f"- 자료: `hyebeen/data/processed/{SRC.name}` (실측, 2026년은 잠정치)",
        "- 방법: 작년 같은 달. 2027년 1월 예상 = 2026년 1월 값",
        "- 평소 달: 2025년 열두 달의 한 달 평균",
        f"- 전체 {len(places)}곳 중 쓴 곳 {len(used)}곳, 뺀 곳 {len(cut)}곳",
        "",
        "### 평소 달과 견주기",
        "",
        "| 관광지 | 2025년 한 달 평균(명) | 2027년 1월 예상(명) | 차이 | 판정 |",
        "|---|---:|---:|---:|---|",
    ]
    rows = [(n, s, sum(s[m] for m in YEAR)) for n, s in used.items()]
    for n, s, total in rows:
        out.append(f"| {n} | {total / 12:,.0f} | {s[BASE]:,} | {pct(s[BASE], total / 12)} | {label(s[BASE], total)} |")
    out += ["", "### 앱에 넣을 안내 문장", "", "| 관광지 | 안내 문장 |", "|---|---|"]
    out += [f"| {n} | {SENTENCE[label(s[BASE], total)]} |" for n, s, total in rows]
    out += ["", "### 뺀 곳", "", "| 관광지 | 2027년 1월 예상 | 까닭 |", "|---|---|---|"]
    out += [f"| {n} | 확인 필요 | {why} |" for n, why in cut.items()]

    out += [
        "",
        "### 한 해 앞에서 맞혀 보기",
        "",
        "같은 방법으로 2025년 1월 값을 2026년 1월 예상으로 썼을 때다. 두 판정 모두 2025년 평균과 견줬다.",
        "",
        "| 관광지 | 예상(2025-01) | 실제(2026-01) | 실제와의 차이 | 예상 판정 | 실제 판정 | 판정 |",
        "|---|---:|---:|---:|---|---|---|",
    ]
    hit = 0
    for n, s, total in rows:
        guess, real = label(s[YEAR[0]], total), label(s[BASE], total)
        hit += guess == real
        out.append(f"| {n} | {s[YEAR[0]]:,} | {s[BASE]:,} | {pct(s[YEAR[0]], s[BASE])} | {guess} | {real} |"
                   f" {'같음' if guess == real else '다름'} |")
    out += ["", f"판정이 같은 곳: {len(rows)}곳 중 {hit}곳", "", "### 읽을 때 주의", ""]
    out += [
        "- 한 달 합계라서 어느 날, 어느 시간에 사람이 많은지는 알 수 없다.",
        "- 1~5번의 방법 비교는 부산아쿠아리움만 시험했다. 다른 곳은 위의 1월 한 번만 맞혀 봤다.",
        "- 2026년 1월 값은 잠정치라 확정되면 판정이 바뀔 수 있다.",
    ]
    if "부네치아 선셋 전망대" in used:
        s = used["부네치아 선셋 전망대"]
        out.append(f"- 부네치아 선셋 전망대는 2025-08 {s['2025-08']:,}명에서 2025-09 {s['2025-09']:,}명, "
                   f"2025-12 {s['2025-12']:,}명으로 줄어 2025년 평균이 낮다. 줄어든 까닭은 확인 필요.")
    return "\n".join(out) + "\n"


def main():
    sys.stdout.reconfigure(encoding="utf-8")
    text = build(load())
    print(text)
    old = OUT.read_text(encoding="utf-8") if OUT.exists() else ""
    if text in old:
        print("[같은 글이 이미 있어 다시 쓰지 않음]")
        return
    with OUT.open("a", encoding="utf-8", newline="\n") as f:
        f.write(("\n" if old else "") + text)
    print("[model_eval.md 맨 아래에 이어 씀]")


if __name__ == "__main__":
    main()
