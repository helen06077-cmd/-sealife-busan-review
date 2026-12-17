"""부산아쿠아리움 다음 달 입장객 맞히기: 예측 방법 비교. 정제본(visitors_clean.csv)만 읽는다.

실행: python sunghan/analytics/forecast_aquarium.py   → 표 출력 + forecast_aquarium.md 저장

기준 (결과를 보기 전에 정함)
- 시험하는 달: 2024-01 ~ 2025-12, 24개월. 2026년은 잠정치라 따로 본다.
- 예측할 때는 그달보다 앞선 달의 값만 쓴다.
- 평균 몇 명 틀렸나(|예측 - 실제|의 평균)가 가장 작은 방법을 고른다.
- 필요한 값이 빈 칸이면 0으로 채우지 않고 예측하지 않는다.

결과를 본 뒤 보탠 기준 (2026-12-17)
- 1등과 A의 차이가 우연으로 볼 만하면(부호 순열검정 p >= 0.05) 더 단순한 A를 고른다.
"""
import csv
import random
from pathlib import Path

HERE = Path(__file__).resolve().parent
PLACE = "부산아쿠아리움"
PERMS, SEED = 20_000, 20261217


def shift(ym, n):
    k = int(ym[:4]) * 12 + int(ym[5:]) - 1 + n
    return f"{k // 12}-{k % 12 + 1:02d}"


def load():
    with (HERE / "visitors_clean.csv").open(encoding="utf-8-sig", newline="") as f:
        return {r["year_month"]: int(r["visitors"]) if r["visitors"] else None
                for r in csv.DictReader(f) if r["place_name"] == PLACE}


def last_month(get, t):
    return get(shift(t, -1))


def mean3(get, t):
    v = [get(shift(t, -i)) for i in (1, 2, 3)]
    return None if None in v else sum(v) / 3


def last_year(get, t):
    return get(shift(t, -12))


def last_year_growth(get, t):
    now = [get(shift(t, -i)) for i in (1, 2, 3)]
    before = [get(shift(t, -i - 12)) for i in (1, 2, 3)]
    base = get(shift(t, -12))
    return None if None in now + before + [base] else base * sum(now) / sum(before)


METHODS = {
    "지난달 그대로": last_month,
    "최근 3개월 평균": mean3,
    "A 작년 같은 달": last_year,
    "B 작년 같은 달 × 최근 3개월 증감률": last_year_growth,
}


def sign_test(d):
    """두 방법의 실력이 같을 때 평균 차이가 이만큼 이상 날 확률."""
    rng, obs = random.Random(SEED), abs(sum(d))
    return sum(abs(sum(x * rng.choice((1, -1)) for x in d)) >= obs - 1e-9 for _ in range(PERMS)) / PERMS


def main():
    data = load()

    def predict(fn, t):
        def get(ym):
            assert ym < t, "맞힐 달이나 그 뒤의 값을 쓰면 안 된다"
            return data.get(ym)
        return fn(get, t)

    def errors(months):
        return {n: {t: abs(predict(f, t) - data[t]) for t in months
                    if data.get(t) is not None and predict(f, t) is not None}
                for n, f in METHODS.items()}

    def table(months):
        res = errors(months)
        rows = ["| 방법 | 맞혀 본 달 | 평균 틀린 수 | 가장 크게 틀린 달 |", "|---|---:|---:|---|"]
        for n, e in res.items():
            worst = max(e, key=e.get)
            rows.append(f"| {n} | {len(e)}개월 | {sum(e.values()) / len(e):,.0f}명 | {worst} ({e[worst]:,.0f}명) |")
        return rows, res

    out = ["# 부산아쿠아리움 다음 달 입장객 예측 비교", "",
           "`forecast_aquarium.py`가 쓴 파일이다. 숫자를 손으로 고치지 않는다.", "",
           "자료: 관광지식정보시스템 주요관광지점 입장객(실측), `visitors_clean.csv`", "",
           "## 2025년 9월 맞혀 보기", "",
           f"실제 {data['2025-09']:,}명", "", "| 방법 | 예측 | 차이 |", "|---|---:|---:|"]
    for n, f in METHODS.items():
        p = predict(f, "2025-09")
        out.append(f"| {n} | {p:,.0f}명 | {abs(p - data['2025-09']):,.0f}명 |")

    months = [shift("2024-01", i) for i in range(24)]
    rows, res = table(months)
    out += ["", "## 24개월 비교 (2024-01 ~ 2025-12)", "", *rows]
    mae = {n: sum(e.values()) / len(e) for n, e in res.items()}
    best = min(mae, key=mae.get)
    a, b = res["A 작년 같은 달"], res["B 작년 같은 달 × 최근 3개월 증감률"]
    avg = sum(data[t] for t in months) / len(months)
    name_a = "A 작년 같은 달"
    p = sign_test([a[t] - res[best][t] for t in months])
    pick = name_a if p >= 0.05 else best
    out += ["", f"- 고른 방법: **{pick}**",
            f"- 평균 틀린 수가 가장 작은 방법은 {best}이지만, A와의 차이는 {mae[name_a] - mae[best]:,.0f}명이다. "
            f"실력이 같아도 이만한 차이가 우연히 날 확률이 {p * 100:.0f}%라서 더 낫다고 할 수 없다.",
            "- A는 더 단순하고, 최근 석 달이 비어도 쓸 수 있다.",
            "- '우연으로 볼 만하면 단순한 쪽'이라는 기준은 결과를 본 뒤에 보탰다. 처음 기준(평균만 비교)대로면 B였다.",
            f"- A는 이 기간 월평균 입장객 {avg:,.0f}명의 {mae[pick] / avg * 100:.1f}%만큼 틀린 셈이다.",
            f"- A가 더 가까운 달 {sum(a[t] < b[t] for t in months)}개월, B가 더 가까운 달 {sum(b[t] < a[t] for t in months)}개월",
            ]
    for y in ("2024", "2025"):
        ya, yb = ([v for t, v in e.items() if t[:4] == y] for e in (a, b))
        out.append(f"- {y}년만: A {sum(ya) / len(ya):,.0f}명, B {sum(yb) / len(yb):,.0f}명")

    out += ["", "## 2026년 잠정치 참고 (방법 고르기에는 안 씀)", "",
            "| 달 | 실제 | A | B |", "|---|---:|---:|---:|"]
    show = lambda v: "—" if v is None else f"{v:,.0f}명"
    for t in [shift("2026-01", i) for i in range(10)]:
        out.append(f"| {t} | {show(data.get(t))} | {show(predict(last_year, t))} | {show(predict(last_year_growth, t))} |")
    q1 = errors(["2026-01", "2026-02", "2026-03"])
    qa, qb = (sum(q1[n].values()) / len(q1[n]) for n in (name_a, "B 작년 같은 달 × 최근 3개월 증감률"))
    out += ["", f"둘 다 맞혀 볼 수 있는 1~3월의 평균 틀린 수: A {qa:,.0f}명, B {qb:,.0f}명", "", "—는 값이 없거나, 필요한 달이 비어 있어 예측하지 않은 칸이다.", "",
            "## 월별 예측", "", "| 달 | 실제 | A | B |", "|---|---:|---:|---:|"]
    for t in months:
        out.append(f"| {t} | {data[t]:,}명 | {show(predict(last_year, t))} | {show(predict(last_year_growth, t))} |")
    out += ["", "## 한계", "",
            "- 외국인 수는 이 자료로 알 수 없다. 원본의 외국인 칸은 0이거나 비어 있고 합계가 내국인 수와 같다. "
            "안 온 것인지 따로 세지 않은 것인지 확인하지 못했다. 외국인 여행자 수요의 근거로 쓰지 않는다.",
            "- 두 방법 모두 해마다 달이 바뀌는 추석 연휴를 반영하지 못한다. 2025년 10월 입장객이 추석 때문에 늘었다는 것은 추정이며 검증하지 않았다.",
            "- 부산아쿠아리움 한 곳의 결과다. 다른 관광지에도 맞는지는 확인하지 않았다.",
            "- 2026년 값은 잠정치라 나중에 바뀔 수 있다."]
    text = "\n".join(out) + "\n"
    (HERE / "forecast_aquarium.md").write_text(text, encoding="utf-8")
    print(text)


if __name__ == "__main__":
    main()
