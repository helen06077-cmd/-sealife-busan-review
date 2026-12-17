"""월별 예측 3가지와 카페 추천 2가지를 같은 기준으로 비교한다.

실행: python sunghan/analytics/forecast_eval.py
터미널에 나온 글을 그대로 model_eval.md에 저장한다. 파이썬 기본 기능만 쓴다.
"""
import csv
import math
import statistics
import sys
from datetime import date
from pathlib import Path

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent.parent
VISITORS = HERE / "visitors_clean.csv"
SHOPS = ROOT / "hyebeen" / "부산_구별_맛집10_카페5_리스트.csv"
OUT = HERE / "model_eval.md"

PLACE = "부산아쿠아리움"
WANT_GU = ("해운대구", "수영구")
WANT_KIND = "카페"
TOP = 5
TEST_SHARE = 0.2
MIN_TEST = 2
MIN_MONTHS = 6

lines = []


def say(text=""):
    print(text)
    lines.append(text)


def read(path):
    with open(path, encoding="utf-8-sig", newline="") as f:
        return list(csv.DictReader(f))


def back(ym, n):
    """연-월에서 n달 앞. 행 순서가 아니라 달력으로 센다."""
    y, m = map(int, ym.split("-"))
    k = y * 12 + m - 1 - n
    return f"{k // 12:04d}-{k % 12 + 1:02d}"


# 예측 방법: 필요한 달이 하나라도 비면 None
def recent_mean(s, ym):
    v = [s.get(back(ym, i)) for i in (1, 2, 3)]
    return None if None in v else statistics.mean(v)


def trend(s, ym):
    last, before = s.get(back(ym, 1)), s.get(back(ym, 2))
    return None if None in (last, before) else last + (last - before)


def last_year(s, ym):
    return s.get(back(ym, 12))


METHODS = {
    "A 최근 3개월 평균": recent_mean,
    "B 추세 반영": trend,
    "C 작년 같은 달": last_year,
}


def forecast():
    say("## 1. 예측: " + PLACE + " 월별 입장객")
    say()
    rows = [r for r in read(VISITORS) if r["place_name"] == PLACE]
    this_month = date.today().strftime("%Y-%m")
    done = [r for r in rows if r["year_month"] < this_month]
    if len({r["year_month"] for r in done}) != len(done):
        sys.exit("같은 달이 두 번 나온다. 자료를 먼저 확인할 것")
    s = {r["year_month"]: int(r["visitors"]) for r in done if r["visitors"] != ""}
    months = sorted(s)
    blank = [r["year_month"] for r in done if r["visitors"] == ""]
    say(f"- 자료: `sunghan/analytics/visitors_clean.csv` (실측, 2026년은 잠정치)")
    say(f"- 기간: {months[0]} ~ {months[-1]}, 값이 있는 달 {len(s)}개")
    say(f"- 이번 달({this_month})과 이후라서 뺀 행: {len(rows) - len(done)}개")
    say(f"- 빈 달: {', '.join(blank) or '없음'} (미입력으로 보고 0으로 채우지 않음)")
    if len(s) < MIN_MONTHS:
        say("- 6개월보다 적어 예측은 건너뜀")
        return None

    n_test = max(MIN_TEST, math.ceil(len(s) * TEST_SHARE))
    test = months[-n_test:]
    preds = {ym: {k: f(s, ym) for k, f in METHODS.items()} for ym in test}
    used = [ym for ym in test if None not in preds[ym].values()]
    cut = [ym for ym in test if ym not in used]
    say(f"- 시험 구간: 최근 20%인 {n_test}개월 ({test[0]} ~ {test[-1]})")
    say(f"- 짝이 없어 세 방법 모두에서 뺀 달: {len(cut)}개 ({', '.join(cut) or '없음'})")
    say(f"- 비교한 달: {len(used)}개")
    say("- 방식: 매달 바로 앞 달까지의 실제 값을 알고 한 달 뒤를 맞힘")
    if not used:
        say("- 비교할 달이 없음")
        return None
    say()
    say("| 방법 | 비교한 달 | MAE(명) | RMSE(명) | 가장 잘 맞힌 달 수 |")
    say("|---|---:|---:|---:|---:|")
    err = {k: {ym: preds[ym][k] - s[ym] for ym in used} for k in METHODS}
    score = {}
    for k in METHODS:
        e = list(err[k].values())
        mae = statistics.mean(abs(x) for x in e)
        rmse = math.sqrt(statistics.mean(x * x for x in e))
        wins = sum(abs(err[k][ym]) == min(abs(err[j][ym]) for j in METHODS) for ym in used)
        score[k] = (mae, rmse)
        say(f"| {k} | {len(used)} | {mae:,.0f} | {rmse:,.0f} | {wins} |")
    say()
    say("달마다 견준 값(명)")
    say()
    say("| 달 | 실제 | " + " | ".join(METHODS) + " |")
    say("|---|---:|" + "---:|" * len(METHODS))
    for ym in used:
        say(f"| {ym} | {s[ym]:,} | " + " | ".join(f"{preds[ym][k]:,.0f}" for k in METHODS) + " |")
    say()
    return score


def fits(r):
    return r["구"] in WANT_GU and r["구분"] == WANT_KIND


def recommend():
    say("## 2. 추천: " + "·".join(WANT_GU) + " " + WANT_KIND)
    say()
    shops = read(SHOPS)
    pool = [r for r in shops if fits(r)]

    def popular(rows):  # 평가 수가 같으면 별점, 이름 순
        return sorted(rows, key=lambda r: (-int(r["평가 수"]), -float(r["별점"]), r["가게명"]))[:TOP]

    say("- 자료: `hyebeen/부산_구별_맛집10_카페5_리스트.csv`")
    say(f"- 전체 {len(shops)}곳, 조건에 맞는 곳 {len(pool)}곳")
    say("- 두 방법 모두 카카오맵 평가 수가 많은 순. 다른 점은 조건을 먼저 거르는지뿐임")
    say()
    picks = {"1 인기순": popular(shops), "2 손님 조건": popular(pool)}
    for name, rows in picks.items():
        say(f"**{name} 상위 {TOP}곳**")
        say()
        say("| 순위 | 가게 | 구 | 종류 | 평가 수 | 별점 | 조건 |")
        say("|---:|---|---|---|---:|---:|---|")
        for i, r in enumerate(rows, 1):
            ok = "맞음" if fits(r) else "안 맞음"
            say(f"| {i} | {r['가게명']} | {r['구']} | {r['구분']} | {int(r['평가 수']):,} | {r['별점']} | {ok} |")
        say()
    say("| 방법 | 조건에 맞는 곳 | 서로 다른 구 | 서로 다른 종류 |")
    say("|---|---:|---:|---:|")
    hit = {}
    for name, rows in picks.items():
        hit[name] = sum(map(fits, rows))
        say(f"| {name} | {hit[name]} / {len(rows)} | {len({r['구'] for r in rows})} | {len({r['구분'] for r in rows})} |")
    say()
    return hit


def main():
    sys.stdout.reconfigure(encoding="utf-8")
    say("# 예측·추천 방법 비교")
    say()
    say("`forecast_eval.py`가 터미널에 출력한 글 그대로다. 숫자를 손으로 고치지 않는다.")
    say()
    score = forecast()
    hit = recommend()
    say("## 3. 제안 (사람이 정하기 전)")
    say()
    if score:
        best = min(score, key=lambda k: score[k][0])
        same = best == min(score, key=lambda k: score[k][1])
        say(f"- 예측은 **{best}**: MAE가 {score[best][0]:,.0f}명으로 가장 작고, "
            + ("RMSE도 가장 작다." if same else "다만 RMSE는 다른 방법이 더 작다."))
    top = max(hit, key=hit.get)
    say(f"- 추천은 **{top}**: {TOP}곳 중 {hit[top]}곳이 조건에 맞는다.")
    say()
    say("## 4. 결정")
    say()
    say("- 2026-12-17 사용자 결정: 예측은 **C 작년 같은 달**, 추천은 **2 손님 조건**을 쓴다.")
    say()
    say("## 5. 읽을 때 주의")
    say()
    say(f"- 예측 결과는 {PLACE} 한 곳의 것이다. 다른 관광지에 그대로 옮기지 않는다.")
    say("- 손님 조건 추천은 조건으로 먼저 거르므로 '조건에 맞는 곳'이 높은 것은 당연하다. 손님이 더 만족했다는 증거는 아니다.")
    say("- 목록에는 구마다 카페가 5곳뿐이고 가격은 없다. 부산 전체 카페의 순위가 아니다.")
    OUT.write_text("\n".join(lines) + "\n", encoding="utf-8", newline="\n")


if __name__ == "__main__":
    main()
