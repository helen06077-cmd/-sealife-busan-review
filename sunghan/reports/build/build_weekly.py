"""evidence.md와 data/chart.csv의 값만으로 weekly-trend.html을 다시 쓴다.

    python3 sunghan/reports/build/build_weekly.py            # 가장 최근 날짜 폴더
    python3 sunghan/reports/build/build_weekly.py 폴더경로   # 그 폴더

읽고 쓰는 폴더: sunghan/reports/ 안에서 evidence.md가 있는 가장 최근 날짜 폴더(YYYY-MM-DD).
날짜 폴더가 없으면 sunghan/reports/ 자체(2026-12-09 판).

글과 모양은 weekly-trend.template.html에 있다. 틀 안의 표시:
  {{n37}} 37번 숫자 · {{p37}} 37번 기준 시점 · {{y14}} 14번의 해 · {{s14+15}} 14번과 15번을 더한 값
문장과 숫자가 어긋나면 파일을 쓰지 않고 까닭을 알린 뒤 멈춘다.
"""
import csv
import html
import re
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
BASE = HERE.parent


def pick_folder():
    if len(sys.argv) > 1:
        return Path(sys.argv[1]).resolve()
    dated = sorted(p for p in BASE.iterdir()
                   if p.is_dir() and re.fullmatch(r"\d{4}-\d{2}-\d{2}", p.name) and (p / "evidence.md").exists())
    return dated[-1] if dated else BASE


REPORTS = pick_folder()
for need in ("evidence.md", "data/chart.csv"):
    if not (REPORTS / need).exists():
        sys.exit(f"멈춤: {REPORTS.name}/{need}이 없습니다.")

# chart.csv 항목 → evidence.md 번호. 차트 항목을 바꾸면 여기도 고친다.
CHART = {
    "외국인 택시": 38, "내국인 택시": 49,
    "외국인 지하철": 39, "내국인 지하철": 50,
    "외국인 시내버스": 40, "내국인 시내버스": 51,
    "외국인 자가용/렌터카": 37, "내국인 자가용/렌터카": 41,
}
# 한 문장이나 표에서 함께 쓰므로 기준 시점이 같아야 하는 줄
SAME_PERIOD = [
    (1, 2, 3, 7, 28, 29, 32, 33, 34, 35, 36),
    (14, 15, 16, 17, 18, 19),
    (37, 38, 39, 40, 41, 42, 43, 44, 45, 49, 50, 51),
    (46, 47),
]
COUNTRIES = {"대만": ((14, 15), (28, 29)), "일본": ((16, 17), (33, 34)), "중국": ((18, 19), (35, 36))}


def stop(msg):
    sys.exit(f"멈춤: {msg}\nweekly-trend.html은 고치지 않았습니다.")


def read_evidence():
    rows = {}
    for line in (REPORTS / "evidence.md").read_text(encoding="utf-8-sig").splitlines():
        cells = [c.strip() for c in line.strip().strip("|").split("|")]
        if len(cells) == 8 and cells[0].isdigit():
            n = int(cells[0])
            if n in rows:
                stop(f"evidence.md에 {n}번이 두 번 있습니다.")
            rows[n] = dict(zip(("claim", "num", "unit", "when", "src", "where", "state"), cells[1:]))
    if not rows:
        stop("evidence.md에서 근거 표를 찾지 못했습니다.")
    return rows


ev = read_evidence()
used = set()


def row(n):
    if n not in ev:
        stop(f"evidence.md에 {n}번 줄이 없습니다.")
    if not ev[n]["state"].startswith("원문 확인"):
        stop(f"{n}번은 '원문 확인'이 아니라서 본문에 쓸 수 없습니다.")
    used.add(n)
    return ev[n]


def number(n):
    try:
        return float(row(n)["num"].replace(",", ""))
    except ValueError:
        stop(f"{n}번의 숫자 칸이 숫자가 아닙니다: {ev[n]['num']}")


def period(n):
    return row(n)["when"].split(",")[0].removesuffix(" 누계")


def total(ids):
    return sum(int(number(n)) for n in ids)


def read_chart():
    with open(REPORTS / "data" / "chart.csv", encoding="utf-8-sig", newline="") as f:
        data = {r["항목"]: r for r in csv.DictReader(f)}
    if list(data) != list(CHART):
        stop("chart.csv의 항목이 바뀌었습니다. build_weekly.py의 CHART와 틀의 문장을 함께 고쳐 주세요.")
    for name, n in CHART.items():
        e, c = row(n), data[name]
        if (c["값"], c["단위"], c["기준시점"]) != (e["num"], e["unit"], e["when"]):
            stop(f"chart.csv '{name}'({c['값']}{c['단위']}, {c['기준시점']})이 "
                 f"evidence.md {n}번({e['num']}{e['unit']}, {e['when']})과 다릅니다.")
    return data


def check_sentences():
    for ids in SAME_PERIOD:
        if len({period(n) for n in ids}) > 1:
            stop("기준 시점이 섞여 있습니다: " + ", ".join(f"{n}번 {period(n)}" for n in ids))
    up = {k: total(b) - total(a) for k, (a, b) in COUNTRIES.items()}
    foreign = sorted((k for k in CHART if k.startswith("외국인")), key=lambda k: -number(CHART[k]))
    local = sorted((k for k in CHART if k.startswith("내국인")), key=lambda k: -number(CHART[k]))
    for ok, text in (
        (min(up.values()) > 0 and max(up, key=up.get) == "대만", "대만, 일본, 중국이 모두 늘었고 대만이 가장 많이 늘었다"),
        (set(foreign[:2]) == {"외국인 택시", "외국인 지하철"}, "외국인은 택시와 지하철"),
        (local[0] == "내국인 자가용/렌터카", "내국인은 자가용·렌터카"),
        (number(44) < number(45), "교통보다 말이 아쉬웠다"),
        (number(42) > number(43), "방문지 정보가 가장 많고 교통편이 그다음"),
        (number(32) > 0, "부산 직접 입국이 늘었다"),
        ("1,200명" in row(37)["claim"] and "1,200명" in row(41)["claim"], "외국인과 내국인 각 1,200명"),
        ("15개 항목 중 가장 낮은" in row(44)["claim"], "15개 항목 중 만족도가 가장 낮은 의사소통"),
    ):
        if not ok:
            stop(f'새 숫자와 "{text}" 문장이 맞지 않습니다. 틀의 문장을 사람이 고쳐 주세요.')


def bars(data):
    items = list(data.values())
    scale = min(3.4, 230 / max(float(r["값"]) for r in items))
    out = []
    for i, r in enumerate(items):
        x = 28 + (i // 2) * 102 + (i % 2) * 40
        top = 262 - float(r["값"]) * scale
        kind = "fk"[i % 2]
        label = f'{r["항목"]} {r["값"]}{r["단위"]}'
        out.append(
            f'<g class="bar" tabindex="0" role="img" aria-label="{label}, {r["기준시점"]}" data-tip="{label} · {r["기준시점"]}">'
            f'<rect x="{x:.1f}" y="10" width="38" height="252" fill="transparent"/>'
            f'<path class="{kind}" d="M{x:.1f} 262V{top + 4:.1f}q0-4 4-4h30q4 0 4 4V262z"/>'
            f'<text x="{x + 19:.1f}" y="{top - 7:.1f}" class="val">{r["값"]}</text></g>')
        if i % 2:
            out.append(f'<text x="{x - 1:.1f}" y="284" class="cat">{r["항목"].split(" ", 1)[1]}</text>')
    return "\n".join(out)


def cell(md):
    text = html.escape(md.replace("**", ""), quote=False)
    return re.sub(r"\[([^\]]+)\]\(([^)]+)\)", r'<a href="\2" target="_blank" rel="noopener">\1</a>', text)


def source_rows(ids, with_number=False):
    out = []
    for n in sorted(ids):
        e = ev[n]
        num = ""
        if with_number:
            value = e["num"].replace("**", "")
            unit = e["unit"] if re.search(r"\d", value) else ""
            num = f'<td>{value}{unit}<br><small>{cell(e["when"])}</small></td>'
        out.append(f"<tr><td class='n'>{n}</td><td>{html.escape(e['claim'], quote=False)}</td>{num}"
                   f"<td>{cell(e['src'])}</td><td>{cell(e['where'])}</td></tr>")
    return "".join(out)


def main():
    data = read_chart()
    check_sentences()
    page = (HERE / "weekly-trend.template.html").read_text(encoding="utf-8")
    page = re.sub(r"\{\{n(\d+)\}\}", lambda m: row(int(m[1]))["num"], page)
    page = re.sub(r"\{\{p(\d+)\}\}", lambda m: period(int(m[1])), page)
    page = re.sub(r"\{\{y(\d+)\}\}", lambda m: period(int(m[1])).split()[0], page)
    page = re.sub(r"\{\{s(\d+)\+(\d+)\}\}", lambda m: f"{total((int(m[1]), int(m[2]))):,}", page)

    todo = {n for n, e in ev.items() if "[확인 필요]" in e["state"]}
    note = "본문에는 쓰지 않았습니다."
    if todo == {10, 11, 12, 13, 20, 31}:
        note += " 증감률은 두 해의 추정을 같은 방법으로 셌는지 알 수 없고, 20번은 기사로만 봤습니다."
    seen = [str(n) for n in sorted(used) if "사람도 직접 봄" in ev[n]["state"]]
    for key, value in {
        "BARS": bars(data),
        "CHART_ROWS": "".join(f'<tr><td>{r["항목"]}</td><td class="n">{r["값"]}</td><td>{r["단위"]}</td></tr>' for r in data.values()),
        "CHART_SOURCE": f'{data["외국인 택시"]["출처"]}(외국인), {data["내국인 택시"]["출처"].split()[-1]}(내국인)',
        "SEEN": ", ".join(seen) + "번은 사람도 원문을 직접 봤고, 나머지는" if seen else "모두",
        "SOURCES": source_rows(used),
        "TODO_NOTE": note,
        "TODO": source_rows(todo, with_number=True),
    }.items():
        page = page.replace("{{" + key + "}}", value)
    left = re.findall(r"\{\{.*?\}\}", page)
    if left:
        stop(f"틀에 채우지 못한 표시가 있습니다: {left}")
    with open(REPORTS / "weekly-trend.html", "w", encoding="utf-8", newline="\n") as f:
        f.write(page)
    print(f"{REPORTS.relative_to(BASE.parent.parent).as_posix()}/weekly-trend.html을 다시 썼습니다. 쓴 근거 {len(used)}줄, [확인 필요] {len(todo)}줄.")


main()
