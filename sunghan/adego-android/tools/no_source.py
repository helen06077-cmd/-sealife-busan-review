"""화면에 나오는 출처 글을 지운다(2026-12-16 사용자 요청, v109). add_game.py가 게임 층을 얹은 뒤 부른다.

- 지우는 곳: 맨 아래 '출처' 칸, 사진 밑, 운영 시간 · 휴관일, 단체석 식당, 뜨는 곳, 버스 · 역 안내, 지도 구석
- 남기는 것: '방문 전 확인', '숙소 사진 아님', '메뉴 예시' 같은 안내
- 되살리려면 add_game.py에서 strip_sources를 부르는 한 줄을 지운다.
- 주의: 지도(OpenStreetMap, ODbL) · 위키미디어(CC BY) · 공공누리 사진은 출처 표시가 이용 조건이다. 공개 배포할 때는 출처를 되살리거나 다른 곳에 적는다.
- 찾는 글이 없거나 수가 다르면 멈춘다(팀 초안이 바뀐 것이니 여기를 맞춰 고친다)."""
import re


def strip_sources(t):
    def r(a, b, n=1):
        nonlocal t
        c = t.count(a)
        assert c == n, f"[멈춤] 출처 글이 {n}번이 아니라 {c}번 있음: {a[:80]}"
        t = t.replace(a, b)

    def rx(p, b, n=1):
        nonlocal t
        t, c = re.subn(p, lambda m: b, t, flags=re.S)
        assert c == n, f"[멈춤] 출처 글이 {n}번이 아니라 {c}번 있음: {p[:80]}"

    # 1) 맨 아래 '출처' 칸
    r('<section>\n        <h2 style="font-size:18px;margin-bottom:6px" data-i="hSrc"></h2>','<section hidden style="display:none!important">\n        <h2 data-i="hSrc"></h2>')
    r('hSrc:["출처","Sources"]','hSrc:["",""]')
    i=t.index('const SRC = [\n'); j=t.index('\n];',i); t=t[:i]+'const SRC = ['+t[j+1:]
    # 2) 사진 밑 출처. 사진 설명(숙소 사진 아님 · 메뉴 예시)은 남긴다
    i=t.index('<figcaption>${L("사진","Photo")}: ${esc(String(P.by'); j=t.index('</figcaption>',i)
    t=t[:i]+'${o.kind==="stay"?`<figcaption>${L("동네 대표 사진(숙소 사진 아님)","area photo, not a hotel")}</figcaption>`:""}'+t[j+13:]
    i=t.index(' · ${esc(String(P.by||"").replace(/^by\\s+/i,"")||"?")} · ${P.lu'); j=t.index('</figcaption>',i); assert j-i<500; t=t[:i]+t[j:]
    r('<figcaption>${PH19_L("사진","Photo","照片","写真")}: ${cap}</figcaption>','')
    i=t.index('<figcaption>${PH19_L("사진","Photo","照片","写真")}: <a href="${esc(b[1])}"'); j=t.index('</figcaption>',i); assert j-i<800; t=t[:i]+t[j+13:]
    # 3) 운영 시간 · 휴관일
    s3='${esc8(M("출처: ","Source: ","来源：","出典："))}${esc8(M(sr[0],sr[1]))} · ${M("2026-12-04 확인","checked 2026-12-04","2026-12-04 确认","2026-12-04 確認").replace("12-04",c.ck||"12-04")}'
    r('${c.note?esc8(M(c.note[0],c.note[1]))+" · ":""}'+s3,'${c.note?esc8(M(c.note[0],c.note[1])):""}',2)
    r('+nt+"<br>"}'+s3,'+nt}')
    # 4) 단체석 식당
    r('<a href="${E(src)}" target="_blank" rel="noopener">${E(M("후기 출처","Source","来源","出典"))} ↗</a>','')
    r('다이닝코드·식신 후기·태그 기준(2026-12-04 확인)이라 좌석·룸 크기는','좌석·룸 크기는')
    r('Based on DiningCode / Siksin reviews and tags (checked 2026-12-04); seating may have changed.','Seating may have changed.')
    r('依据DiningCode、食神的评论和标签（2026-12-04确认），座位可能有变。','座位可能有变。')
    r('DiningCode・食神の口コミとタグ（2026-12-04確認）に基づくため、席は','席は')
    # 5) 뜨는 곳
    KO='번호는 게시물 많은 순이에요. 방문 전 영업 여부를 꼭 확인해 주세요.'; EN='Numbered by post count. Check opening hours before you go.'
    rx(r'data-mko="자료: 인스타 핫플\.csv[^"]*" data-men="Source: 인스타[^"]*">자료: 인스타 핫플\.csv[^<]*</p>',f'data-mko="{KO}" data-men="{EN}">{KO}</p>')
    rx(r'setText\("hot-src",`자료: .*?`,`Source: .*?`\);\n',f'setText("hot-src","{KO}","{EN}");\n')
    i=t.index('["^Source: Instagram #Busan'); j=t.index('"]\n  ];',i); assert j-i<1100
    t=t[:i]+'["^Numbered by post count\\\\. Check opening hours before you go\\\\.$","按帖子数排序。去之前请确认营业情况。","番号は投稿数の多い順です。行く前に営業しているか確認してください。'+t[j:]
    # 6) 버스 · 역 안내
    r('버스 번호: 부산버스정보시스템(${BUS_DATE} 조회). 노선이','노선이'); r('Bus numbers: Busan Bus Information System (retrieved ${BUS_DATE}). Routes','Routes')
    r('<small>${T(`부산버스정보시스템 · ${BUS_DATE} 조회`,`Busan BIMS · retrieved ${BUS_DATE}`)}</small>','')
    rx(r"el\.querySelector\('\.sg-src'\)\.textContent=G\('그림: 부산교통공사[^;]*;","")
    rx(r'<span class="sg-src">\$\{html\(G\(`버스 정류장·노선: .*?</span>','<span class="sg-src"></span>')
    # 7) 지도
    i=t.index('<p class="gl-credit">${L('); j=t.index('</p></section>`;',i); assert j-i<1200; t=t[:i]+t[j+4:]
    r('    map.attributionControl.addAttribution(dataAttr);\n',''); rx(r"dataAttr=T\('경로·정류장·출구: .*?FOSSGIS OSRM</a>'\);","dataAttr=null;")
    r("map=Leaf.map('busan-map',{zoomControl:false,","map=Leaf.map('busan-map',{attributionControl:false,zoomControl:false,")
    # 8) 숨은 길 · 계절 설명 속 출처
    rx(r'\n\s*\+`<p class="lc-src">\$\{T\(`\$\{HIDDEN\.length\}곳 중.*?</p></div>`;','\n      +`</div>`;')
    r('(데이터랩 달별 수요 지수)','',2); t=t.replace(' (Data Lab monthly demand index)','')
    r('(T map 데이터)','',t.count('(T map 데이터)'))

    a='\\\\ \\\\(Data\\\\ Lab\\\\ monthly\\\\ demand\\\\ index\\\\)'
    assert t.count(a)==2,t.count(a); t=t.replace(a,'')
    for w in ('（数据实验室月度需求指数）','（データラボ月別需要指数）',' (T map data)','（T map数据）','（T mapデータ）'): t=t.replace(w,'')
    return t
