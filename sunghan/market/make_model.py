# -*- coding: utf-8 -*-
"""어데GO 손익 시뮬레이션 엑셀(model.xlsx)을 만드는 스크립트 (2026-12-01 · sunghan)

바꿔 읽은 것
- 맨 위 `market/`에 저장합니다(2026-12-01 `sunghan/market/`에서 옮김).
- 근거: `market/market-size.md`(상향식 곱셈), 맨 위 `spec/spec.md`(팀 공식 설계서 v1).
- 어데GO는 손님에게 돈을 받지 않습니다. 매출은 가게 · 관광지가 내는 중개 수수료입니다
  (`sunghan/bm/canvas-draft.md` 5줄). 그래서 객단가(AOV)는 '고객 1명이 만드는 수수료 매출'입니다.
- 전환율(CVR)은 market-size.md의 두 비율(S2 화면을 연 비율 × S3 추천대로 간 비율)로 나눠 넣습니다.
- 팀 파일에 CAC · 변동비 · 고정비 숫자가 없습니다. 노란 칸에는 연습용 예시 값(EX1 · EX3)을 넣습니다.
  근거 없는 숫자이니 실제 값으로 바꿔 씁니다. 노란 칸을 비우면 계산 칸은 '입력 대기'로 보입니다(0원으로 보이지 않게).
- [데] 트랙 변수: 어데GO는 물건을 팔지 않으므로 '월 주문량 · 재고/상품원가 · 건당 배송비' 대신
  중개 쪽 '월 문의 수 · 제휴 단가 · 운영비'를 씁니다. 문의 1건 = 손님 한 팀을 계약 장소 한 곳에 보낸 것.
  월 순손익과 BEP를 문의(건) 기준으로 계산합니다(2026-12-01 추가).

실행: python market/make_model.py  →  market/model.xlsx
매크로(VBA) 없음. Excel · Google Sheets 모두에서 열립니다.
"""
import sys
from pathlib import Path

from openpyxl import Workbook
from openpyxl.styles import Alignment, Border, Font, PatternFill, Side

OUT = Path(__file__).with_name("model.xlsx")

S1_NAME = "입력_가정"
S2_NAME = "단위경제성_손익"
S3_NAME = "시장규모_SOM"
SCEN = ["보수적", "기준", "낙관적"]
SCOL = ["C", "D", "E"]  # 세 시나리오 열 (세 시트 모두 같은 열)

YELLOW = PatternFill("solid", fgColor="FFF2CC")
HEAD = PatternFill("solid", fgColor="D9D9D9")
SECTION = PatternFill("solid", fgColor="BDD7EE")
BLUE = Font(color="0000FF")
BOLD = Font(bold=True)
GREY = Font(color="808080", italic=True)
THIN = Side(style="thin", color="BFBFBF")
BOX = Border(left=THIN, right=THIN, top=THIN, bottom=THIN)
WRAP = Alignment(wrap_text=True, vertical="top")

FMT = {
    "명": "#,##0", "원": "#,##0", "%": "0.0%", "곳": "0.0", "배": "0.0", "회": "0.0",
    "건": "#,##0", "건/명": "0.00", "%2": "0.00%",
}
WAIT = '"입력 대기"'


def ref(sheet, col, row):
    return f"'{sheet}'!{col}{row}"


def guarded(expr, deps, extra_if=None):
    """빈 입력이 있으면 '입력 대기', 계산 오류(0 나누기 등)는 IFERROR로 막는다."""
    body = expr
    if extra_if:
        cond, msg = extra_if
        body = f'IF({cond},"{msg}",{expr})'
    return f"=IFERROR(IF(COUNT({','.join(deps)})<{len(deps)},{WAIT},{body}),\"계산 불가\")"


def header(ws, row, cols):
    for i, h in enumerate(cols):
        c = ws.cell(row=row, column=i + 1, value=h)
        c.fill, c.font, c.border, c.alignment = HEAD, BOLD, BOX, WRAP


def section(ws, row, text, ncol=8):
    ws.cell(row=row, column=1, value=text).font = BOLD
    for i in range(ncol):
        ws.cell(row=row, column=i + 1).fill = SECTION


def put_row(ws, row, key, name, unit, kind, note, values, fmt, yellow=False, blue=False):
    ws.cell(row=row, column=1, value=key)
    ws.cell(row=row, column=2, value=name)
    for col, v in zip(SCOL, values):
        c = ws[f"{col}{row}"]
        c.value = v
        c.number_format = fmt
        if yellow:
            c.fill = YELLOW
        if blue:
            c.font = BLUE
    ws.cell(row=row, column=6, value=unit)
    ws.cell(row=row, column=7, value=kind)
    if isinstance(note, str) and note.startswith("="):
        note = "식 " + note  # 설명 글이 수식으로 저장되지 않게
    ws.cell(row=row, column=8, value=note)
    for i in range(8):
        ws.cell(row=row, column=i + 1).border = BOX
        ws.cell(row=row, column=i + 1).alignment = WRAP
    if kind == "계산":
        ws.cell(row=row, column=2).font = BOLD


def widths(ws):
    for col, w in zip("ABCDEFGH", [7, 40, 16, 16, 16, 12, 14, 80]):
        ws.column_dimensions[col].width = w
    ws.freeze_panes = "C7"


COLS = ["기호", "항목", *SCEN, "단위", "구분", "출처 또는 가정 까닭"]


def intro(ws, title, lines):
    ws["A1"] = title
    ws["A1"].font = Font(bold=True, size=14)
    for i, t in enumerate(lines):
        ws.cell(row=2 + i, column=1, value=t)


# ---------------------------------------------------------------- 시트 1
wb = Workbook()
ws1 = wb.active
ws1.title = S1_NAME
intro(ws1, "입력 · 가정 — 어데GO 손익 시뮬레이션 (2026-12-01 · sunghan)", [
    "근거: market/market-size.md · spec/spec.md · 수익원 sunghan/bm/canvas-draft.md 5줄(중개 수수료). 매크로 없음. 금액 칸은 모두 원 단위(문서 market-size.md는 월 금액 · SOM을 만 원, SAM · TAM을 억 원으로 적음).",
    "노란 칸 = 사람이 바꾸는 [가정] (지금은 연습용 예시 값이 들어 있음 — 근거 없는 숫자이니 실제 값으로 바꿔 쓰세요. 시트 3의 T1 790만은 언론 인용 미확인 값) · 파란 글자 = 공식 출처 값 · 나머지는 수식.",
    "비율은 소수로 넣습니다(0.25 → 25.0%). 빈 칸이 있으면 2·3번 시트는 '입력 대기'로 보입니다(I10만 예외 — 비우면 계산값을 씀).",
])
header(ws1, 6, COLS)
widths(ws1)

INPUTS = [  # (key, 항목, 단위, 출처/가정 까닭, 서식) — 모두 [가정]
    ("I1", "월 도달 수 (채널에서 어데GO를 본 사람)", "명/월",
     "S1을 월 단위로 넣습니다. 채널이 정해지지 않았습니다(bm/canvas-draft.md 3줄). 채널을 정하면 그 채널의 공개 숫자(조회 수 · 배포 부수)를 적습니다.", "명"),
    ("I2", "전환율 ① 화면을 연 비율", "% (도달한 사람 중)",
     "market-size.md S2와 같음. 팀 파일에 측정값이 없습니다. 16일차 프로토타입을 써 본 사람 ÷ 보여 준 사람으로 첫 값을 잴 수 있습니다.", "%"),
    ("I3", "전환율 ② 추천대로 계약 장소에 1곳 이상 간 비율", "% (화면을 연 사람 중)",
     "market-size.md S3과 같음. '추천대로 갔다'를 확인하는 방법(AX ①)이 아직 없습니다(sunghan/bm/redteam.md 묶음 C).", "%"),
    ("I4", "객단가 ① 한 번 여행에서 찾아간 계약 장소 수", "곳/회",
     "market-size.md S5와 같음. 일정은 3곳입니다(spec/spec.md 화면 2). 그 가운데 수수료 계약 장소 수는 정해지지 않았습니다. 0~3.", "곳"),
    ("I5", "제휴 단가 (객단가 ②) — 계약 장소 한 곳이 손님 한 팀(문의 1건)당 내는 수수료", "원/건",
     "market-size.md S6과 같음. 캔버스에 「[확인 필요] 원쯤」으로 비어 있습니다(bm/canvas-draft.md 5줄). 수수료를 내겠다는 가게는 아직 0곳(redteam.md 묶음 A).", "원"),
    ("I6", "객단가 ③ 한 팀의 사람 수", "명/팀",
     "market-size.md S7과 같음. 수수료는 팀 단위, 고객은 사람 단위라 나눕니다. 화면 1 '누구랑'(혼자 · 연인 · 가족 · 친구) 비율로 첫 값을 잡을 수 있습니다. 0이면 객단가는 '계산 불가'.", "배"),
    ("I7", "고객획득비용 CAC (고객 1명 데려오는 데 쓴 돈)", "원/명",
     "팀 파일에 없습니다. 채널을 정한 뒤 '채널에 쓴 돈 ÷ 데려온 고객 수'로 넣습니다.", "원"),
    ("I8", "건당 운영비 (변동) — 문의 1건을 처리하는 데 드는 돈", "원/건",
     "커머스의 '건당 배송비' 자리. 팀 파일에 없습니다. 예: 방문 확인(AX ①)에 드는 비용, 정산 수수료. 16일차 프로토타입은 돈을 다루지 않습니다(spec.md ① 목표).", "원"),
    ("I9", "월 운영비 (고정) — 문의 수와 상관없이 매달 드는 돈", "원/월",
     "팀 파일에 없습니다. 예: 호스팅 · 도메인 · 운영 인건비. 프로토타입은 서버 없이 파일로 열립니다(spec.md ④ 2·3).", "원"),
    ("I10", "월 문의 수 직접 입력 (비우면 계산값 사용)", "건/월",
     "커머스의 '월 주문량' 자리. 비워 두면 2번 시트 U5(= 월 고객 수 × 고객 1명당 문의 건수, 도달 × 전환율에서 계산)를 씁니다. "
     "숫자를 넣으면 그 값으로 손익을 계산하고, 월 고객 수는 거꾸로(문의 수 ÷ 고객 1명당 문의 건수) 구합니다. 이때 2번 시트 P8 연 매출은 3번 시트 SOM과 달라질 수 있습니다.", "건"),
]
# 노란 칸 연습용 예시 값 (보수적, 기준, 낙관적) — 근거 없음. 비우려면 값을 None으로 바꿉니다.
EX1 = {
    "I1": (3000, 10000, 30000),
    "I2": (0.02, 0.05, 0.08),
    "I3": (0.1, 0.2, 0.3),
    "I4": (0.5, 1, 1.5),
    "I5": (1000, 2500, 3000),
    "I6": (2.5, 2.2, 2),
    "I7": (1500, 800, 500),
    "I8": (200, 100, 50),
    "I9": (3000000, 2000000, 1000000),
    "I10": (None, None, None),  # 비워 둠 → 도달 × 전환율로 계산한 문의 수를 씀
}
EX3 = {
    "S9": (1, 1, 1.5),
    "T1": (7900000, 7900000, 7900000),  # 후보 ① 언론 인용 숫자, 원문 미확인
    "T3": (1, 1, 1),
    "A2": (0.3, 0.4, 0.5),
    "A3": (0.5, 0.6, 0.7),
    "A4": (0.4, 0.5, 0.6),
}

EX_NOTE = " 지금 C~E열 값은 연습용 예시 값입니다(근거 없음)."  # 1번 시트 H열 끝에 붙임

R1 = {}  # key -> row
for i, (k, name, unit, note, fmt) in enumerate(INPUTS):
    r = 7 + i
    R1[k] = r
    ex_note = EX_NOTE if any(v is not None for v in EX1[k]) else " 지금은 비어 있습니다."
    put_row(ws1, r, k, name, unit, "[가정]", note + ex_note, list(EX1[k]), FMT[fmt], yellow=True)

r = 7 + len(INPUTS) + 1
ws1.cell(row=r, column=1, value="공식 출처 값은 이 시트에 없습니다. 유일한 공식 값(T2 부산 외국인 관광객 수)은 3번 시트에 파란 글자로 있습니다.").font = GREY
ws1.cell(row=r + 1, column=1, value="시장 규모용 입력(T1 · T3 · A2~A4 · S9)도 3번 시트 노란 칸에 있습니다.").font = GREY
ws1.cell(row=r + 2, column=1, value="어데GO는 물건을 팔지 않아 재고 · 상품원가 칸이 없습니다. 커머스의 월 주문량 → I10 월 문의 수, 판매가 → I5 제휴 단가, 건당 배송비 → I8 건당 운영비로 바꿔 넣었습니다.").font = GREY


def i1(key, col):
    return ref(S1_NAME, col, R1[key])


# ---------------------------------------------------------------- 시트 2
ws2 = wb.create_sheet(S2_NAME)
intro(ws2, "단위경제성 · 월 손익 — 모든 칸이 1번 시트를 참조하는 수식입니다", [
    "가정: 이번 달 고객 1명 = 어데GO로 짠 부산 여행 1회. 문의 1건 = 손님 한 팀을 계약 장소 한 곳에 보낸 것. CAC는 이번 달 데려온 고객 수만큼 듭니다(재방문 고객은 다루지 않음).",
    "감가상각 · 세금은 넣지 않았습니다. '입력 대기' = 1번 시트 노란 칸이 비어 있음 · '계산 불가' = 0으로 나누는 경우 등.",
    "지금 이 시트의 숫자는 1번 시트 노란 칸의 연습용 예시 값(근거 없음)으로 계산한 것입니다. 실제 손익이 아니니 발표 · 보고서에 쓰지 마세요.",
])
header(ws2, 6, COLS)
widths(ws2)

R2 = {}
rows2 = []  # (key, 항목, 단위, 설명, 서식, builder(col)->formula)


def add2(key, name, unit, note, fmt, build):
    rows2.append((key, name, unit, note, fmt, build))


def p(key, col):  # 같은 시트 앞줄 참조
    return f"{col}{R2[key]}"


add2("U1", "전환율 CVR (추천대로 간 고객이 된 비율)", "% (도달한 사람 중)", "= I2 × I3", "%",
     lambda c: guarded(f"{i1('I2', c)}*{i1('I3', c)}", [i1("I2", c), i1("I3", c)]))
def u2(c):
    """I10(월 문의 수)이 숫자면 거꾸로 고객 수를 구하고, 비었으면 도달 × CVR."""
    i10, i4, i6 = i1("I10", c), i1("I4", c), i1("I6", c)
    chain = f'IF(COUNT({i1("I1", c)},{p("U1", c)})<2,{WAIT},{i1("I1", c)}*{p("U1", c)})'
    back = f'IF(COUNT({i4},{i6})<2,{WAIT},{i10}*{i6}/{i4})'
    return f'=IFERROR(IF(ISNUMBER({i10}),{back},{chain}),"계산 불가")'


def u5(c):
    i10 = i1("I10", c)
    chain = f'IF(COUNT({p("U2", c)},{p("U4", c)})<2,{WAIT},{p("U2", c)}*{p("U4", c)})'
    return f'=IFERROR(IF(ISNUMBER({i10}),{i10},{chain}),"계산 불가")'


add2("U2", "월 고객 수", "명/월",
     "= I1 × CVR. I10에 월 문의 수를 직접 넣으면 = I10 × I6 ÷ I4.", "명", u2)
add2("U3", "객단가 AOV (고객 1명이 만드는 수수료 매출)", "원/명/회",
     "= I4 × I5 ÷ I6 (market-size.md S8)", "원",
     lambda c: guarded(f"{i1('I4', c)}*{i1('I5', c)}/{i1('I6', c)}",
                       [i1("I4", c), i1("I5", c), i1("I6", c)]))
add2("U4", "고객 1명당 문의 건수", "건/명",
     "= I4 ÷ I6. 한 팀이 계약 장소 I4곳에 가고, 한 팀은 I6명이라서.", "건/명",
     lambda c: guarded(f"{i1('I4', c)}/{i1('I6', c)}", [i1("I4", c), i1("I6", c)]))
add2("U5", "월 문의 수 (커머스의 월 주문량 자리)", "건/월",
     "= 월 고객 수 × 고객 1명당 문의 건수. I10에 숫자를 넣으면 = I10.", "건", u5)
add2("P1", "월 매출", "원/월", "= 월 문의 수 × 제휴 단가(I5). I10이 비었으면 월 고객 수 × AOV와 같습니다.", "원",
     lambda c: guarded(f"{p('U5', c)}*{i1('I5', c)}", [p("U5", c), i1("I5", c)]))
add2("P2", "월 운영비 (변동)", "원/월", "= 월 문의 수 × 건당 운영비(I8)", "원",
     lambda c: guarded(f"{p('U5', c)}*{i1('I8', c)}", [p("U5", c), i1("I8", c)]))
add2("P3", "공헌이익", "원/월", "= 월 매출 − 월 변동비", "원",
     lambda c: guarded(f"{p('P1', c)}-{p('P2', c)}", [p("P1", c), p("P2", c)]))
add2("P4", "공헌이익률", "% (월 매출 중)", "= 공헌이익 ÷ 월 매출", "%",
     lambda c: guarded(f"{p('P3', c)}/{p('P1', c)}", [p("P3", c), p("P1", c)]))
add2("P5", "월 고객획득비 (CAC 합계)", "원/월", "= 월 고객 수 × I7", "원",
     lambda c: guarded(f"{p('U2', c)}*{i1('I7', c)}", [p("U2", c), i1("I7", c)]))
add2("P6", "월 운영비 (고정)", "원/월", "= I9", "원",
     lambda c: guarded(f"{i1('I9', c)}", [i1("I9", c)]))
add2("P7", "월 순손익", "원/월", "= 공헌이익 − 고객획득비 − 고정 운영비 (= 매출 − 변동 운영비 − CAC 합계 − 고정 운영비)", "원",
     lambda c: guarded(f"{p('P3', c)}-{p('P5', c)}-{p('P6', c)}",
                       [p("P3", c), p("P5", c), p("P6", c)]))
add2("P8", "연 매출 (SOM과 맞춰 보기)", "원/년",
     "= 월 매출 × 12 × S9(3번 시트 연 구매 횟수). 3번 시트 S10 SOM과 같은 값이어야 합니다. "
     "월 손익(P1~P7)은 고객 1명 = 여행 1회로 셉니다. I10에 숫자를 넣으면 SOM과 달라질 수 있습니다.", "원",
     None)  # 3번 시트를 만든 뒤 채움 (S9 행 번호가 필요)
add2("B1", "고객 1명당 남는 돈 (AOV − 건당 운영비 × 문의 건수 − CAC)", "원/명",
     "= U3 − I8 × U4 − I7. 이 값이 0 이하이면 고객을 늘려도 손익분기에 닿지 않습니다.", "원",
     lambda c: guarded(f"{p('U3', c)}-{i1('I8', c)}*{p('U4', c)}-{i1('I7', c)}",
                       [p("U3", c), i1("I8", c), p("U4", c), i1("I7", c)]))
add2("B2", "손익분기점 BEP — 월 고객 수", "명/월", "= 고정 운영비 ÷ 고객 1명당 남는 돈", "명",
     lambda c: guarded(f"{p('P6', c)}/{p('B1', c)}", [p("P6", c), p("B1", c)],
                       extra_if=(f"{p('B1', c)}<=0", "손익분기 없음")))
def pass_text(src, formula):
    """앞 칸(B2)이 글자('손익분기 없음' · '입력 대기')면 그 글자를 그대로 보여 준다."""
    return f"=IF(ISTEXT({src}),{src},{formula[1:]})"


add2("B3", "손익분기점 BEP — 월 문의 수", "건/월", "= BEP 고객 수 × 고객 1명당 문의 건수 (월 주문량 BEP 자리)", "건",
     lambda c: pass_text(p("B2", c), guarded(f"{p('B2', c)}*{p('U4', c)}", [p("B2", c), p("U4", c)])))
add2("B4", "손익분기점 BEP — 월 도달 수", "명/월", "= BEP 고객 수 ÷ CVR (채널에서 이만큼 봐야 함)", "명",
     lambda c: pass_text(p("B2", c), guarded(f"{p('B2', c)}/{p('U1', c)}", [p("B2", c), p("U1", c)])))
add2("B5", "손익분기점 BEP — 월 매출", "원/월", "= BEP 문의 수 × 제휴 단가 (= BEP 고객 수 × AOV)", "원",
     lambda c: pass_text(p("B3", c), guarded(f"{p('B3', c)}*{i1('I5', c)}", [p("B3", c), i1("I5", c)])))
add2("B6", "CAC 회수 횟수", "회", "= CAC ÷ (AOV − 건당 운영비 × 문의 건수). 고객 1명이 몇 번 와야 CAC를 갚는지.", "회",
     lambda c: guarded(f"{i1('I7', c)}/({p('U3', c)}-{i1('I8', c)}*{p('U4', c)})",
                       [i1("I7", c), p("U3", c), i1("I8", c), p("U4", c)],
                       extra_if=(f"{p('U3', c)}-{i1('I8', c)}*{p('U4', c)}<=0", "회수 못 함")))

SECTIONS2 = {"U1": "1. 단위경제성 · 월 문의 수", "P1": "2. 월 손익 (문의 수 × 제휴 단가 − 운영비 − CAC)", "B1": "3. 손익분기점(BEP)"}
r = 7
for key, name, unit, note, fmt, build in rows2:
    if key in SECTIONS2:
        section(ws2, r, SECTIONS2[key])
        r += 1
    R2[key] = r
    vals = [None] * 3 if build is None else [build(c) for c in SCOL]
    put_row(ws2, r, key, name, unit, "계산", note, vals, FMT[fmt])
    r += 1


def i2(key, col):
    return ref(S2_NAME, col, R2[key])


# ---------------------------------------------------------------- 시트 3
ws3 = wb.create_sheet(S3_NAME)
intro(ws3, "시장 규모 — 어데GO 상향식 TAM · SAM · SOM (market-size.md 2~5절을 수식으로)", [
    "SOM은 'SAM의 ○%'로 정하지 않고 채널 도달 수에서 곱해 올라갑니다. S1~S8은 1·2번 시트를 참조합니다.",
    "노란 칸 = [가정] 입력 (지금은 연습용 예시 값이 들어 있음 — 근거 없는 숫자이니 실제 값으로 바꿔 쓰세요. T1 790만은 언론 인용 미확인 값) · 파란 글자 = 공식 출처 값(H열에 출처, F열에 기준 연도 · 단위) · 나머지는 수식. 국내(T5)와 외국(T6) TAM은 더하지 않습니다.",
    "",
])
header(ws3, 6, COLS)
widths(ws3)

R3 = {}


def p3(key, col):
    return f"{col}{R3[key]}"


r = 7
section(ws3, r, "1. SOM (초기 1년 목표 시장) = 목표 고객 수 × 객단가 × 연 구매 횟수")
r += 1
som = [
    ("S1", "채널 도달 수 (1년)", "명/년", "계산", "= 1번 시트 I1 × 12", "명",
     lambda c: guarded(f"{i1('I1', c)}*12", [i1("I1", c)])),
    ("S2", "화면을 연 비율", "% (도달한 사람 중)", "계산", "= 1번 시트 I2", "%",
     lambda c: guarded(i1("I2", c), [i1("I2", c)])),
    ("S3", "추천대로 계약 장소에 1곳 이상 간 비율", "% (화면을 연 사람 중)", "계산", "= 1번 시트 I3", "%",
     lambda c: guarded(i1("I3", c), [i1("I3", c)])),
    ("S4", "목표 고객 수", "명/년", "계산", "= S1 × S2 × S3", "명",
     lambda c: guarded(f"{p3('S1', c)}*{p3('S2', c)}*{p3('S3', c)}",
                       [p3("S1", c), p3("S2", c), p3("S3", c)])),
    ("S8", "객단가 (이용자 1명이 만드는 중개 매출)", "원/명/회", "계산",
     "= 2번 시트 AOV (= S5 × S6 ÷ S7, 1번 시트 I4 · I5 · I6). 광고 매출은 넣지 않았습니다.", "원",
     lambda c: guarded(i2("U3", c), [i2("U3", c)])),
    ("S9", "연 구매 횟수 (1명이 1년에 어데GO로 짠 부산 여행 수)", "회/명/년", "[가정]",
     "부산만 따로 본 1인당 방문 횟수를 공식 통계에서 찾지 못했습니다. 전국 평균 6.5회(후보 ③, 언론 인용 [가정])는 목적지 전체라 쓰지 않습니다.", "회",
     None),
    ("S10", "SOM", "원/년", "계산", "= S4 × S8 × S9", "원",
     lambda c: guarded(f"{p3('S4', c)}*{p3('S8', c)}*{p3('S9', c)}",
                       [p3("S4", c), p3("S8", c), p3("S9", c)])),
]
for key, name, unit, kind, note, fmt, build in som:
    R3[key] = r
    vals = list(EX3[key]) if build is None else [build(c) for c in SCOL]
    if build is None:
        note += EX_NOTE
    put_row(ws3, r, key, name, unit, kind, note, vals, FMT[fmt], yellow=build is None)
    r += 1

r += 1
section(ws3, r, "2. TAM (전체 시장) · SAM (우리가 닿는 시장)")
r += 1
T2_NOTE = ("공식 출처: 부산광역시 보도자료 「Busan Surpasses 3 Million Foreign Tourists…」 "
           "https://www.busan.go.kr/eng/ai-translated-press-releases/1709029 (2026-12-01 확인). "
           "2025년 1~10월 누계라 1년 값이 아닙니다. 12월 말 연간 값이 나오면 C열만 바꿉니다(D · E는 C를 따라감).")
tam = [
    ("T1", "부산 밖 국내 여행자의 부산 여행 수", "회/년 (2025년)", "[가정] 공식 출처로 채울 칸",
     "지금 값 790만은 연습용 예시 값입니다(후보 ① 언론 인용 숫자, 원문 미확인). 후보 ①(국민여행조사) · ②(데이터랩) 가운데 하나만 원문에서 확인해 옮겨 적습니다. 세 열에 같은 값을 넣고, 넣은 뒤 출처를 이 칸에 덧붙입니다.",
     "명", "yellow"),
    ("T2", "부산 방문 외국인 관광객 수", "명 (2025년 1~10월)", "공식 출처", T2_NOTE, "명", "blue"),
    ("T3", "외국인 1명의 연 부산 방문 횟수", "회/명/년", "[가정]",
     "T2가 사람 수인지 방문 횟수인지 보도자료에 집계 기준이 없습니다 [확인 필요]. 방문 횟수라면 1로 둡니다.", "회", "yellow"),
    ("T4", "객단가", "원/명/회", "계산", "= S8 (SOM과 같은 칸)", "원",
     lambda c: guarded(p3("S8", c), [p3("S8", c)])),
    ("T5", "TAM(국내)", "원/년", "계산",
     "= T1 × T4. T1의 단위가 '회'이면 1회 = 1명으로 셉니다(동행 수는 S7과 함께 [확인 필요]).", "원",
     lambda c: guarded(f"{p3('T1', c)}*{p3('T4', c)}", [p3("T1", c), p3("T4", c)])),
    ("T6", "TAM(외국) — 2025년 1~10월 기준", "원 (2025년 1~10월)", "계산",
     "= T2 × T3 × T4. T2가 열 달 값이라 1년 값이 아닙니다. 12월 말 연간 값이 나올 때까지 피치덱에 싣지 않습니다. "
     "국내와 더하지 않습니다(측정 기준이 다름). SAM에 넣지 않습니다(N3 한국어만).", "원",
     lambda c: guarded(f"{p3('T2', c)}*{p3('T3', c)}*{p3('T4', c)}",
                       [p3("T2", c), p3("T3", c), p3("T4", c)])),
    ("A1", "한국어 화면으로 쓸 수 있는 비율", "% (T1 여행 중)", "[가정] 정해 둠",
     "T1이 국내 여행자 숫자라 100%로 둡니다. 외국인은 N3(언어 바꾸기 안 함) 때문에 SAM 밖 — spec/spec.md ② '어긋나는 한 곳' [확인 필요].",
     "%", "fixed"),
    ("A2", "차 없이(대중교통 · 걷기로) 다니는 비율", "% (T1 여행 중)", "[가정]",
     "국민여행조사 '이용 교통수단' 표에서 부산 방문분을 찾으면 공식 출처로 바꿀 수 있습니다 [확인 필요].", "%", "yellow"),
    ("A3", "휴대폰으로 미리 일정을 짜는 비율", "% (차 없이 다니는 여행 중)", "[가정]", "팀 파일에 없습니다.", "%", "yellow"),
    ("A4", "세 테마(관광명소 · 문화생활시설 · 레저/스포츠)로 여행하는 비율", "% (미리 일정 짜는 여행 중)", "[가정]",
     "테마 이름은 Top5_1_구군별_Top5.csv '분류' 칸(spec/spec.md). 이 분류의 여행 비율 통계는 찾지 못했습니다.", "%", "yellow"),
    ("A5", "SAM", "원/년", "계산", "= T1 × A1 × A2 × A3 × A4 × T4. 칸 하나라도 비면 '입력 대기'.", "원",
     lambda c: guarded("*".join(p3(k, c) for k in ["T1", "A1", "A2", "A3", "A4", "T4"]),
                       [p3(k, c) for k in ["T1", "A1", "A2", "A3", "A4", "T4"]])),
    ("C1", "SOM ÷ SAM (점검용)", "% (SAM 중)", "계산",
     "SOM을 정하는 데 쓰지 않습니다. 상향식 SOM이 SAM보다 크면 입력을 다시 봅니다. 값이 작아 소수 둘째 자리까지 보입니다.", "%2",
     lambda c: guarded(f"{p3('S10', c)}/{p3('A5', c)}", [p3("S10", c), p3("A5", c)])),
]
for key, name, unit, kind, note, fmt, how in tam:
    R3[key] = r
    if how == "yellow":
        if key != "T1":  # T1 설명에는 예시 값이라는 말이 이미 있음
            note += EX_NOTE
        put_row(ws3, r, key, name, unit, kind, note, list(EX3[key]), FMT[fmt], yellow=True)
    elif how == "blue":
        put_row(ws3, r, key, name, unit, kind, note,
                [3019164, f"=C{r}", f"=C{r}"], FMT[fmt], blue=True)
    elif how == "fixed":
        put_row(ws3, r, key, name, unit, kind, note, [1, 1, 1], FMT[fmt], yellow=True)
    else:
        put_row(ws3, r, key, name, unit, kind, note, [how(c) for c in SCOL], FMT[fmt])
    r += 1

# 2번 시트 P8 연 매출 = 월 매출 × 12 × S9 (3번 시트 S9 행이 정해진 뒤 채움)
for c in SCOL:
    s9 = ref(S3_NAME, c, R3["S9"])
    ws2[f"{c}{R2['P8']}"] = guarded(f"{p('P1', c)}*12*{s9}", [p("P1", c), s9])

r += 1
section(ws3, r, "3. 공식 출처 후보 — 아직 원문에서 숫자를 확인하지 못한 것 (값 칸에 옮기지 않음)")
r += 1
header(ws3, r, ["#", "후보", "언론 인용 숫자 [가정] (원문 미확인)", "기준 연도 · 단위", "", "", "쓰는 곳", "측정 기준 · 확인 상태 (2026-12-01)"])
r += 1
CANDS = [
    ("①", "문화체육관광부 「2025년 국민여행조사」 방문지별 부산 숙박여행 횟수", "[가정] 790만", "2025년 · 회", "T1 후보",
     "만 15세 이상 국민 표본조사, 방문지 기준. 부산 시민의 부산 안 여행이 섞였을 수 있음. 당일여행 빠짐. "
     "보도자료 https://www.mcst.go.kr/kor/s_notice/press/pressView.jsp?pSeq=22557 (게시 2026-06-30) 첨부를 내려받지 못해 원문 미확인. "
     "숫자는 위키트리 https://www.wikitree.co.kr/articles/1163590 에서만 봄."),
    ("②", "한국관광 데이터랩 '지역별 방문자 수' — 부산 외지인 방문자 수", "(못 찾음)", "연도 선택 · 명", "T1 후보",
     "이동통신 자료로 추정. ①과 기준이 달라 섞지 않음. datalab.visitkorea.or.kr에서 직접 조회해야 함. 미확인."),
    ("③", "2025년 국민여행조사 전국 국내여행 횟수 · 1인당 횟수", "[가정] 3억 900만 회 · 6.5회", "2025년 · 회", "쓰지 않음 (참고)",
     "목적지 전체(부산만이 아님). 뉴데일리 https://www.newdaily.co.kr/site/data/html/2026/06/30/2026063000117.html 로만 확인. 원문 미확인."),
    ("④", "부산시 발표 2024년 외국인 관광객", "[가정] 2,929,192명", "2024년 · 명", "쓰지 않음 (참고)",
     "부산시 집계. 파이낸셜뉴스 https://www.fnnews.com/news/202502190814219565 인용. 부산시 원문 미확인 → T2는 2025년 1~10월 원문 값을 씀."),
]
for n, name, num, base, use, note in CANDS:
    for col, v in zip("ABCDGH", [n, name, num, base, use, note]):
        ws3[f"{col}{r}"] = v
    for i in range(8):
        ws3.cell(row=r, column=i + 1).alignment = WRAP
        ws3.cell(row=r, column=i + 1).border = BOX
    r += 1

r += 1
section(ws3, r, "4. 더하지 않는 것 (측정 기준이 다름)")
r += 1
header(ws3, r, ["#", "더하지 않는 두 숫자", "", "", "", "", "", "까닭"])
r += 1
NOADD = [
    ("T1(국내 여행 '회', 표본조사) + T2(외국인 '명', 부산시 집계)", "단위도 세는 방법도 다릅니다. TAM은 국내 · 외국 두 줄로 따로 둡니다."),
    ("후보 ①(국민여행조사) + 후보 ②(데이터랩)", "같은 '부산 여행'을 서로 다른 방법(표본조사 · 통신 추정)으로 센 숫자입니다. 하나만 고릅니다."),
    ("T map 검색건수 · 관광지점 입장객", "장소별 수요 지표입니다. 시장 크기 칸에 넣지 않습니다(Top5_0_안내.csv '지표의 성격')."),
    ("외국인 관광객 지출액 (T2 보도자료의 KRW 859.2 billion = 약 8,592억 원 · 어느 기간 값인지 [확인 필요])", "손님이 쓴 돈(소비액)이지 우리 매출(중개 수수료)이 아닙니다."),
]
for i, (a, b) in enumerate(NOADD, 1):
    ws3[f"A{r}"], ws3[f"B{r}"], ws3[f"H{r}"] = i, a, b
    for j in range(8):
        ws3.cell(row=r, column=j + 1).alignment = WRAP
        ws3.cell(row=r, column=j + 1).border = BOX
    r += 1

wb.save(OUT)

# ---------------------------------------------------------------- 검증
if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8")

from openpyxl import load_workbook  # noqa: E402

chk = load_workbook(OUT)
calc_cells = []      # 계산 행의 C~E 칸
for ws in chk:
    for row in ws.iter_rows(min_row=7):
        if row[6].value == "계산":
            calc_cells += [(ws.title, c) for c in row[2:5]]
not_formula = [f"{t}!{c.coordinate}" for t, c in calc_cells
               if not (isinstance(c.value, str) and c.value.startswith("="))]
formulas = [(ws.title, c) for ws in chk for row in ws.iter_rows() for c in row
            if isinstance(c.value, str) and c.value.startswith("=")]
stray = [f"{t}!{c.coordinate}" for t, c in formulas if c.column_letter not in "CDE"]
div = [(t, c) for t, c in formulas if "/" in c.value]
div_no_iferror = [f"{t}!{c.coordinate}" for t, c in div if "IFERROR(" not in c.value]
yellow = sum(1 for ws in chk for row in ws.iter_rows() for c in row
             if c.fill.fill_type and c.fill.fgColor.rgb.endswith("FFF2CC"))

print(f"계산 칸 {len(calc_cells)}개 중 '='로 시작하지 않는 칸: {len(not_formula)}개 {not_formula or ''}")
print(f"수식 칸 전체 {len(formulas)}개 · 나누기가 있는 수식 {len(div)}개 중 IFERROR 없는 것: {len(div_no_iferror)}개 {div_no_iferror or ''}")
print(f"값 열(C~E) 밖에 '='로 시작하는 글: {len(stray)}개 {stray or ''}")
print(f"노란 입력 칸 {yellow}개 · 시트: {', '.join(chk.sheetnames)} · 저장: {OUT}")
