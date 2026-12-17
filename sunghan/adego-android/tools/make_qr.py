"""여행 카드의 QR 만들기: python -X utf8 tools/make_qr.py "https://..."  (pip install segno 필요)
나온 한 줄을 web/game/region.js의 get.qr에, 주소를 get.url에 넣는다. 한 줄 = 가로줄마다 16진수(왼쪽 칸이 높은 자리)"""
import sys, segno
q = segno.make(sys.argv[1], error="m", micro=False, boost_error=False)
print(".".join(format(int("".join(str(int(v)) for v in row), 2), "x") for row in q.matrix))
