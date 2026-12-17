"""CSV/JSON 프로파일링. 원본은 읽기만 하고, 빈 칸이나 모르는 값을 0으로 바꾸지 않는다.

실행: python sunghan/analytics/profile_data.py [파일 경로]
경로를 안 주면 내비검색 Top30 원자료(추정치: T맵 목적지 검색건수)를 읽는다.
Python 표준 라이브러리만 쓴다.
"""
import csv
import json
import re
import statistics
import sys
from collections import Counter
from pathlib import Path

REPO = Path(__file__).resolve().parents[2]
DEFAULT = REPO / "hyebeen/data/raw/한국관광데이터랩_부산구군별_내비검색_Top30_월별_202301-202610_20261117.csv"

NUMBER = re.compile(r"[+-]?(\d{1,3}(,\d{3})+|\d+)(\.\d+)?")
MONTH, DAY = r"(0[1-9]|1[0-2])", r"(0[1-9]|[12]\d|3[01])"
YEAR = r"(19|20)\d{2}"
DATE_FORMATS = [
    ("YYYYMM", re.compile(YEAR + MONTH)),
    ("YYYYMMDD", re.compile(YEAR + MONTH + DAY)),
    ("YYYY-MM", re.compile(f"{YEAR}-{MONTH}")),
    ("YYYY-MM-DD", re.compile(f"{YEAR}-{MONTH}-{DAY}")),
    ("YYYY-MM-DD hh:mm:ss", re.compile(rf"{YEAR}-{MONTH}-{DAY} \d{{2}}:\d{{2}}:\d{{2}}")),
    ("YYYY.MM", re.compile(rf"{YEAR}\.{MONTH}")),
    ("YYYY.MM.DD", re.compile(rf"{YEAR}\.{MONTH}\.{DAY}")),
    ("YYYY/MM", re.compile(f"{YEAR}/{MONTH}")),
    ("YYYY/MM/DD", re.compile(f"{YEAR}/{MONTH}/{DAY}")),
]
TYPE_THRESHOLD = 0.9  # 값이 있는 칸의 90% 이상이 맞으면 그 종류의 컬럼으로 본다


def read_text(path):
    """utf-8-sig로 읽고, 실패하면 cp949로 다시 읽는다."""
    raw = path.read_bytes()
    try:
        return raw.decode("utf-8-sig")
    except UnicodeDecodeError:
        return raw.decode("cp949")


def as_text(value):
    if value is None:
        return ""
    return value if isinstance(value, str) else json.dumps(value, ensure_ascii=False)


def load(path):
    """(컬럼 이름, 행 목록)을 돌려준다. 모든 값은 글자 그대로 둔다."""
    text = read_text(path)
    if path.suffix.lower() == ".json":
        data = json.loads(text)
        if not (isinstance(data, list) and data and all(isinstance(r, dict) for r in data)):
            sys.exit("JSON은 객체 목록([{...}, ...]) 모양만 읽을 수 있습니다.")
        header = list(dict.fromkeys(k for r in data for k in r))
        return header, [[as_text(r.get(k)) for k in header] for r in data]

    rows = [r for r in csv.reader(text.splitlines(keepends=True)) if r]
    if not rows:
        sys.exit("빈 파일입니다.")
    header, body = rows[0], rows[1:]
    for i, row in enumerate(body, 1):
        if len(row) != len(header):
            sys.exit(f"데이터 {i}번째 행의 칸 수가 {len(row)}개로, 컬럼 수 {len(header)}개와 다릅니다.")
    return header, body


def date_format(value):
    return next((name for name, rx in DATE_FORMATS if rx.fullmatch(value)), None)


def fmt(x):
    return f"{x:,.2f}".rstrip("0").rstrip(".")


def main():
    sys.stdout.reconfigure(encoding="utf-8")
    path = Path(sys.argv[1]) if len(sys.argv) > 1 else DEFAULT
    header, rows = load(path)
    total = len(rows)

    print(f"[1] 행 {total:,} · 열 {len(header)}")
    print(f"    컬럼: {', '.join(header)}")

    filled = {}  # 컬럼 → 빈 칸을 뺀 값
    print("\n[2] 컬럼별 빈 칸")
    for i, name in enumerate(header):
        filled[i] = [r[i].strip() for r in rows if r[i].strip()]
        missing = total - len(filled[i])
        rate = missing / total * 100 if total else 0
        print(f"    {name}: {missing:,}개 / {total:,}행 ({rate:.2f}%)")

    print(f"\n[3] 완전 중복 행: {total - len(set(map(tuple, rows))):,}개 (첫 행을 뺀 나머지)")

    numeric, dates = [], []
    for i in range(len(header)):
        values = filled[i]
        if not values:
            continue
        need = len(values) * TYPE_THRESHOLD
        if sum(date_format(v) is not None for v in values) >= need:
            dates.append(i)
        elif sum(NUMBER.fullmatch(v) is not None for v in values) >= need:
            numeric.append(i)

    print("\n[4] 숫자 컬럼 (이상치 후보: 사분위 범위의 1.5배 밖)")
    if not numeric:
        print("    없음")
    for i in numeric:
        nums = [float(v.replace(",", "")) for v in filled[i] if NUMBER.fullmatch(v)]
        bad = len(filled[i]) - len(nums)
        print(f"    {header[i]}: 최소 {fmt(min(nums))} · 중앙 {fmt(statistics.median(nums))}"
              f" · 평균 {fmt(statistics.fmean(nums))} · 최대 {fmt(max(nums))}")
        if len(nums) > 1:
            q1, _, q3 = statistics.quantiles(nums, n=4, method="inclusive")
            low, high = q1 - 1.5 * (q3 - q1), q3 + 1.5 * (q3 - q1)
            below, above = sum(n < low for n in nums), sum(n > high for n in nums)
            print(f"      이상치 후보 {below + above:,}개 / {len(nums):,}개"
                  f" ({fmt(low)} 미만 {below:,} · {fmt(high)} 초과 {above:,})")
        if bad:
            print(f"      숫자로 읽지 못한 값 {bad:,}개 (계산에서 뺌)")

    print("\n[5] 날짜/기간 컬럼")
    if not dates:
        print("    없음")
    for i in dates:
        kinds = Counter(date_format(v) or "알 수 없는 형식" for v in filled[i])
        known = [v for v in filled[i] if date_format(v)]
        # 구분 기호를 빼고 비교해야 형식이 섞여도 앞뒤가 맞는다
        key = lambda v: re.sub(r"\D", "", v)
        print(f"    {header[i]}: {min(known, key=key)} ~ {max(known, key=key)}")
        print(f"      형식 {'섞임' if len(kinds) > 1 else '하나'}: "
              + ", ".join(f"{k} {n:,}개" for k, n in kinds.most_common()))


if __name__ == "__main__":
    main()
