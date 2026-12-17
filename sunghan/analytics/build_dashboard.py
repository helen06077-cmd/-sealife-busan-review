"""summary_verified.csv를 읽어 dashboard.html을 만든다. 숫자는 손으로 고치지 않는다.

실행: python sunghan/analytics/build_dashboard.py            → dashboard.html 저장
      python sunghan/analytics/build_dashboard.py --check    → dashboard.html이 지금 CSV와 같은지 확인
화면을 고칠 때는 dashboard_template.html을 고치고 다시 실행한다.
"""
import csv
import json
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
OUT = HERE / "dashboard.html"


def build():
    with (HERE / "summary_verified.csv").open(encoding="utf-8-sig", newline="") as f:
        rows = list(csv.DictReader(f))
    data = json.dumps(rows, ensure_ascii=False, separators=(",", ":")).replace("<", "\\u003c")
    template = (HERE / "dashboard_template.html").read_text(encoding="utf-8")
    if template.count("/*DATA*/[]") != 1:
        sys.exit("dashboard_template.html에 /*DATA*/[] 자리가 하나 있어야 합니다.")
    return template.replace("/*DATA*/[]", data), len(rows)


if __name__ == "__main__":
    sys.stdout.reconfigure(encoding="utf-8")
    page, count = build()
    if "--check" in sys.argv:
        same = OUT.exists() and OUT.read_text(encoding="utf-8") == page
        print(f"CSV {count}행과 dashboard.html: {'일치' if same else '다름, 다시 만들어야 합니다'}")
        sys.exit(not same)
    OUT.write_text(page, encoding="utf-8")
    print(f"저장: dashboard.html (CSV {count}행)")
