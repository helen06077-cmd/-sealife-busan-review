"""팀 수집 파일의 값이 원래 누리집 값과 같은지 대조한다. 파일은 읽기만 하고 아무것도 저장하지 않는다.

실행: python sunghan/analytics/verify_sources.py   (인터넷 필요, 1~2분)
- 실측 입장객: 관광지식정보시스템 통계표, 부산 2023-01~2025-12 '합계' 전체
- 추정 검색건수: 한국관광 데이터랩 인기관광지(전체 연령), 16개 구·군 × 2023·2024·2025년 10월 표본
"""
import csv
import http.cookiejar
import json
import re
import sys
import time
import urllib.parse
import urllib.request
import xml.etree.ElementTree as ET

from profile_data import DEFAULT, REPO

KNOW = "https://know.tour.go.kr/stat/visitStatDis/"
LAB = "https://datalab.visitkorea.or.kr"
GU = {"중구": "26110", "서구": "26140", "동구": "26170", "영도구": "26200", "부산진구": "26230", "동래구": "26260",
      "남구": "26290", "북구": "26320", "해운대구": "26350", "사하구": "26380", "금정구": "26410", "강서구": "26440",
      "연제구": "26470", "수영구": "26500", "사상구": "26530", "기장군": "26710"}
SAMPLE = ("202310", "202410", "202510")
web = urllib.request.build_opener(urllib.request.HTTPCookieProcessor(http.cookiejar.CookieJar()))
web.addheaders = [("User-Agent", "Mozilla/5.0")]


def rows(path):
    with open(path, encoding="utf-8-sig", newline="") as f:
        return list(csv.DictReader(f))


def number(text):
    text = str(text or "").replace(",", "").strip()
    return None if text in ("", "-") else float(text)  # 누리집은 값이 없는 달을 '-'로 적는다


def numbered(items):
    """공동 순위가 있어 순위를 열쇠로 쓰면 행이 빠진다. 정렬한 뒤 구·달마다 차례 번호를 붙인다."""
    out, seen = {}, {}
    for gu, ym, *value in sorted(items):
        seen[gu, ym] = seen.get((gu, ym), 0) + 1
        out[gu, ym, seen[gu, ym]] = tuple(value)
    return out


def visitors():
    web.open(KNOW + "table.do", timeout=60).read()
    q = dict(searchDateDivision="A", searchClass="A", searchStartYear="2023", searchEndYear="2025", searchStartMonth="01",
             searchEndMonth="12", searchStartQuarter="1", searchEndQuarter="4", searchBCType="", searchMCType="",
             searchSCType="", searchSido="2600000000", searchGungu="", searchSightsNm="")
    xml = web.open(KNOW + "statTableData.do?" + urllib.parse.urlencode(q), timeout=120).read().decode("utf-8").strip()
    site = {}
    for r in ET.fromstring(xml.encode()).iter("row"):
        if r.findtext("NF_GB").strip() == "합계":
            name = re.sub("<[^>]+>", "", r.findtext("RES_NM")).strip()
            site.update({(name, f"{c.tag[2:6]}-{c.tag[6:]}"): number(c.text) for c in r if c.tag.startswith("M_")})
    team = {(r["place_name"].strip(), r["year_month"]): number(r["visitors"])
            for r in rows(REPO / "hyebeen/data/processed/busan_monthly_visitors.csv") if "2023" <= r["year_month"][:4] <= "2025"}
    report("실측 입장객 2023-01~2025-12", team, site)


def searches():
    site = {}
    for ym in SAMPLE:
        for gu, code in GU.items():
            body = urllib.parse.urlencode(dict(qid="MM_HO_HOT_001_003_DETAIL", SGG_CD=code, BASE_YM1=ym, BASE_YM2=ym,
                                               srchAreaDate="1", AGEG_DIV_CD="all", ALL_YN="N")).encode()
            data = json.loads(web.open(LAB + "/visualize/getTempleteData.do", body, timeout=60).read())
            site.update(numbered([(gu, ym, int(r["RNK"]), r["ITS_BRO_NM"].strip(), number(r["HOHD_SRCH_CNT_SUM"]))
                                  for r in data["list"]]))
            time.sleep(0.5)  # 누리집에 부담을 주지 않게 쉬어 간다
    team = numbered([(r["sgg"], r["base_ym"], int(r["rank"]), r["place_name"].strip(), number(r["search_cnt"]))
                     for r in rows(DEFAULT) if r["base_ym"] in SAMPLE])
    report("추정 검색건수 " + "·".join(SAMPLE) + " (순위 · 이름 · 건수)", team, site)


def report(title, team, site):
    both = [k for k in team if k in site]
    bad = [k for k in both if team[k] != site[k]]
    print(f"\n[{title}] 팀 {len(team):,}칸 · 누리집 {len(site):,}칸 · 함께 있는 {len(both):,}칸 중"
          f" 일치 {len(both) - len(bad):,} · 불일치 {len(bad):,}")
    print(f"  함께 있는 칸 가운데 값이 있는 칸 {sum(team[k] is not None for k in both):,}")
    print("  팀 파일에만:", sorted({k[0] for k in team if k not in site}) or "없음",
          "· 누리집에만:", sorted({k[0] for k in site if k not in team}) or "없음")
    for k in bad[:40]:
        print("  다름:", k, "팀", team[k], "누리집", site[k])


if __name__ == "__main__":
    sys.stdout.reconfigure(encoding="utf-8")
    visitors()
    searches()
