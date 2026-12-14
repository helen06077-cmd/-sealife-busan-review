"""어데GO HTML(한 파일) -> 안드로이드 앱 assets/www
사용: python -X utf8 tools/build_web.py "C:/.../busan-routes_초안_v97.html"
 1) 안에 글자로 박힌 사진·글꼴·영상을 파일(m/)로 뺀다(앱이 빨리 열리게)
 2) 앱에 맞게 몇 곳을 바꾼다(patch). 못 찾으면 멈춰서 알려 준다
 3) web/app.css + web/app.js(하단 탭 · 도움 탭 · 여행 기록 · 공유)를 맨 끝에 붙인다.
    v97부터 화면 디자인은 초안 그대로(하늘색 · 크림색 · 갈색 테두리 · Cafe24 Ssurround)다. 색을 덮어쓰지 않는다"""
import base64, hashlib, json, re, shutil, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
src = Path(sys.argv[1])
out = ROOT / "app/src/main/assets/www"
s = src.read_text(encoding="utf8")
shutil.rmtree(out, ignore_errors=True)
(out / "m").mkdir(parents=True)
EXT = {"image/jpeg": "jpg", "image/webp": "webp", "image/png": "png", "image/gif": "gif", "video/webm": "webm", "font/woff2": "woff2"}


def ext(m):
    raw = base64.b64decode(m[2])
    n = hashlib.sha1(raw).hexdigest()[:14] + "." + EXT[m[1]]
    (out / "m" / n).write_bytes(raw)
    return "m/" + n


s = re.sub(r"data:(%s);base64,([A-Za-z0-9+/=]{1500,})" % "|".join(map(re.escape, EXT)), ext, s)


def patch(old, new, n=1):
    global s
    c = s.count(old)
    if c < n:
        sys.exit(f"[멈춤] 바꿀 곳을 못 찾음({c}/{n}): {old[:70]}")
    s = s.replace(old, new)


patch('<html lang="ko">', '<html lang="ko" class="app">')
# 앱을 껐다 켜도 만든 일정이 남게
patch('sessionStorage.getItem("made72")', 'localStorage.getItem("made72")')
patch('sessionStorage.setItem("made72"', 'localStorage.setItem("made72"')
# 뒤로 가기에서 실시간 안내를 끌 수 있게
patch("window.ADG_LOC={map:()=>map,", "window.ADG_LOC={navOn:()=>!!NV,stopNav:()=>stopNav(),map:()=>map,")
# 안 보이는 화면(15개 구 비교 · 계절 카드)을 매번 계산하던 것을 건너뛴다. 누를 때 화면이 덜 멈춘다
patch("function renderCompare(){", "function renderCompare(){ return;")
patch("function renderSeason(){", "function renderSeason(){ return;")
# v105: 검색에 안 나오던 유명 명소(감천문화마을 등) 더하기. 자료 web/places-extra.json, 사진 web/places-img
PLX = json.loads((ROOT / "web/places-extra.json").read_text(encoding="utf8"))
for _p in PLX:
    _h = _p.get("ph")
    if _h:
        _b = (ROOT / "web/places-img" / _h.pop("f", f"{_h.get('uc')}.webp")).read_bytes()
        _n = hashlib.sha1(_b).hexdigest()[:14] + ".webp"
        (out / "m" / _n).write_bytes(_b)
        _h["src"] = "m/" + _n
patch("<script>\n/* Map view shares the planner's", "<script>\n" + (ROOT / "web/places-extra.js").read_text(encoding="utf8")
      .replace("__PLACES__", json.dumps(PLX, ensure_ascii=False)).replace("__WALK__", (ROOT / "web/places-walk.json").read_text(encoding="utf8"))
      + "</script>\n\n<script>\n/* Map view shares the planner's")
patch("    const m=META[name]; if(!m) continue;\n    const fit=m.fit[type]", "    if(a.look) continue; /* v105: 찾기 전용 */\n    const m=META[name]; if(!m) continue;\n    const fit=m.fit[type]")
patch("a.pub>=40 && GUS.includes(a.gu)", "a.pub>=40 && !a.look && GUS.includes(a.gu)")
patch("      meta:L(`최근 12개월 검색 ${a.r12.toLocaleString()}건", "      meta:a.manual?\"\":L(`최근 12개월 검색 ${a.r12.toLocaleString()}건")
# v106: 켤 때 최신 목록(뜨는 곳 · 맛집 · 영업 상태) 받기. 지도 검색 목록을 만들기 전에 넣는다. 설명은 web/live-data.js
patch("<script>\n/* Map view shares the planner's", '<script id="live-data">\n' + (ROOT / "web/live-data.js").read_text(encoding="utf8")
      + "</script>\n\n<script>\n/* Map view shares the planner's")
patch('<script id="hot38-js">', "<script>ADG_LIVE.setHot();</script>\n" + '<script id="hot38-js">')
patch("const WEEK_FROM=dayBefore(7), NEW_FROM=dayBefore(90);", "let WEEK_FROM=dayBefore(7), NEW_FROM=dayBefore(90);")
patch("window.HOT_RENDER=render;", "window.HOT_RENDER=()=>{ WEEK_FROM=dayBefore(7); NEW_FROM=dayBefore(90); render(); };")
patch("function rerun(){ apply(); render(); }", "function rerun(){ apply(); render(); }\nwindow.adgPlaceRefresh=()=>{ rerun(); fillPending(); };")
# 지도 검색: 띄어쓰기를 무시하고, 다른 이름 · 네 언어 이름으로도 찾고, 명소에 없으면 맛집 · 카페까지 찾는다
patch("(!q||[p.name,p.en,p.gu,GU_EN[p.gu]||'',p.description,p.enDescription].join(' ').toLocaleLowerCase().includes(q)));",
      "(!q||hay105(p.name,p.en,p.gu,GU_EN[p.gu]||'',p.description,p.enDescription).includes(q105(q))));\n"
      "    if(q&&!visible.length&&kind==='sight'&&!routeOn()&&!hiddenOn) visible=catalog.filter(p=>!(window.placeStatus41&&(window.placeStatus41(p.name)||{}).s==='closed')&&(gu==='all'||p.gu===gu)&&(!byId('route-only').checked||routeKeys.has(p.key))&&(!byId('saved-only').checked||saved.has(p.key))&&hay105(p.name,p.en).includes(q105(q)));")
patch("c.filter(x=>!s || x.q.toLowerCase().includes(s) || x.name.toLowerCase().includes(s))", "c.filter(x=>!s || hay105(x.q,(META[x.q]||{}).en?.[0]||x.name,x.name).includes(q105(s)))")
# 공식 안내(비짓부산, 2026-12-14 확인)에 있는 운영시간 · 휴관일만
patch("const CLOSED58={", """const CLOSED58={
  "부산근현대역사관":{mon:"next",src:"vb",ck:"12-14"},
  "석당박물관":{mon:1,hol:1,src:"vb",ck:"12-14",note:["개교기념일에도 쉬어요","also closed on the university's foundation day"]},
  "부산시립미술관":{mon:"next",jan1:1,src:"vb",ck:"12-14"},
  "KF아세안문화원":{mon:1,hol:1,src:"vb",ck:"12-14"},
  "동래향교":{mon:1,src:"vb",ck:"12-14"},
  "아미산전망대":{mon:1,jan1:1,src:"vb",ck:"12-14"},
  "국립수산과학관":{mon:1,seol:"all",chu:"all",src:"vb",ck:"12-14",monHol:1},
  "부산도서관":{mon:1,hol:1,src:"vb",ck:"12-14"},""")
patch('if(c.mon!=="next"||!h) return', 'if((c.mon!=="next"&&!c.monHol)||!h) return')
patch('${M("2026-12-04 확인","checked 2026-12-04","2026-12-04 确认","2026-12-04 確認")}', '${M("2026-12-04 확인","checked 2026-12-04","2026-12-04 确认","2026-12-04 確認").replace("12-04",c.ck||"12-04")}')
patch("const HOURS59={", """const HOURS59={
  "감천문화마을":{def:[9,17],sea:[[3,4,5,6,7,8,9,10],[9,18]],src:"vb",ck:"12-14"},
  "자갈치시장":{def:[5,22],src:"vb",ck:"12-14",note:["가게마다 달라요","varies by stall"]},
  "국제시장":{def:[9,20],src:"vb",ck:"12-14",note:["가게마다 달라요","varies by shop"]},
  "해운대시장":{def:[9,22],src:"vb",ck:"12-14",note:["가게마다 달라요","varies by shop"]},
  "동래시장":{def:[8,20],src:"vb",ck:"12-14",note:["가게마다 달라요","varies by shop"]},
  "부산근현대역사관":{def:[9,18],src:"vb",ck:"12-14"},
  "석당박물관":{def:[9.5,17],last:16.5,src:"vb",ck:"12-14"},
  "부산시립미술관":{def:[10,18],src:"vb",ck:"12-14"},
  "누리마루 APEC하우스":{def:[9,18],src:"vb",ck:"12-14",note:["매달 첫째 월요일은 쉬어요","closed on the first Monday of each month"]},
  "KF아세안문화원":{def:[10,18],we:[10,19],src:"vb",ck:"12-14"},
  "해운대수목원":{def:[9,17],last:16.5,sea:[[3,4,5,6,7,8,9,10],[9,18],17.5],src:"vb",ck:"12-14",note:["화요일은 쉬어요(공휴일이면 다음 평일)","closed Tuesdays (next weekday if a holiday)"]},
  "동래향교":{def:[9,17],src:"vb",ck:"12-14"},
  "아미산전망대":{def:[9,18],last:17,src:"vb",ck:"12-14"},
  "아홉산숲":{def:[9,18],last:17,src:"vb",ck:"12-14"},
  "국립수산과학관":{def:[9,18],last:17.5,src:"vb",ck:"12-14"},
  "부산도서관":{def:[9,22],we:[9,18],src:"vb",ck:"12-14"},
  "스카이라인 루지 부산":{def:[10,19],we:[10,20],src:"vb",ck:"12-14"},""")
patch("주소창의 사이트 설정에서", "휴대폰 설정의 앱 권한에서", 2)
patch("in your browser's site settings", "in your phone's app permission settings")
patch('<script src="hot/hot-data.js"></script>', "")
# 지도 확대 한도: 초안은 한도가 없어서, 바탕 벡터 지도(19단계에서 멈춤)보다 더 확대하면 경로 선만 계속 커져 도로에서 떠 보였다
patch("maxBounds:BUSAN_AREA.pad(0.03),maxBoundsViscosity:1.0}", "maxBounds:BUSAN_AREA.pad(0.03),maxBoundsViscosity:1.0,maxZoom:19}")
# 실시간 안내: 화면을 꺼 둔 사이(버스 안 등) 위치가 멈췄다가 다시 켜면 첫 단계('정류장까지 걸어요')에 머물렀다.
#   지금 위치가 뒤 단계의 길 위에 있으면 그 단계로 바로 건너뛴다(걷기 · 택시는 40m, 버스 60m, 지하철 150m 안 + 30m 넘게 들어섬)
#   v100: 그 뒤 단계가 버스 · 지하철이고 이미 내릴 곳 근처면 '타는 중'을 건너뛰고 내린 다음 단계로 간다(지하에서 GPS가 끊겼다가 출구로 나왔을 때)
patch("      NV.live=true;\n      if(s.k==='walk'){", "      NV.live=true;\n      { const cp=s.P&&s.P.pts?projectOn(s.P,lastPoint):null; if(acc<=80&&(!cp||cp.off>60)) for(let j=NV.i+1;j<NV.steps.length;j++){ const x=NV.steps[j]; if(!x||!x.P||!x.P.pts||x.P.pts.length<2) continue; const p=projectOn(x.P,lastPoint), ride=x.k==='bus'||x.k==='subway'; if(p&&p.off<(x.k==='subway'?150:ride?60:40)+acc*.5&&p.along>30){ if(ride&&p.along>=x.P.total-(x.k==='subway'?200:40)) goGuide(j+1); else goGuide(j,ride?'ride':undefined); return; } } }\n      if(s.k==='walk'){")
# v100 실시간 안내: 역 · 정류장에 닿으면 더 확실하게 다음 단계로 넘긴다
#   걷기: 길 끝을 지나쳤을 때 · 역 앞(200m 안)에서 GPS가 30초 넘게 끊겼을 때(지하로 들어감) · 정류장 · 역 앞에 20초 서 있을 때
patch("        const d=km2(lastPoint,s.end); if(acc<=80&&d<=Math.max(s.r,Math.min(acc,60))){ goGuide(NV.i+1); return; }",
      "        const d=km2(lastPoint,s.end); if(acc<=80&&d<=Math.max(s.r,Math.min(acc,60))){ goGuide(NV.i+1); return; }\n"
      "        { const pe=projectOn(s.P,lastPoint), stale=now-(lastFixTime||now);\n"
      "          if(acc<=80&&pe&&pe.off<25+acc*.5&&pe.along>=s.P.total-Math.max(15,s.r*.5)&&d<=s.r*2){ goGuide(NV.i+1); return; }\n"
      "          if(s.st&&stale>30000&&d<=200){ goGuide(NV.i+1); return; }\n"
      "          if(!s.goal&&acc<=60&&d<=Math.max(60,s.r*1.5)){ if(!NV.dw||km2(NV.dw.p,lastPoint)>15) NV.dw={p:lastPoint.slice(),t:now}; else if(now-NV.dw.t>=20000){ NV.dw=null; goGuide(NV.i+1); return; } } else NV.dw=null; }")
#   타는 중: 내릴 곳을 지나쳤을 때 · 지하철은 탄 시간의 60%가 지난 뒤 내릴 역 300m 안에서 위치가 잡히면(출구가 역 중심에서 멀다)
patch("        else { if(acc<=100&&km2(lastPoint,s.P.pts[s.P.pts.length-1])<=(sub?130:50)+acc*.3&&now-NV.t0>15000){ goGuide(NV.i+1); return; }",
      "        else { if(acc<=100&&km2(lastPoint,s.P.pts[s.P.pts.length-1])<=(sub?130:50)+acc*.3&&now-NV.t0>15000){ goGuide(NV.i+1); return; }\n"
      "          if(acc<=100&&pr&&pr.off<(sub?150:50)+acc*.5&&pr.along>=s.P.total-25&&now-NV.t0>15000){ goGuide(NV.i+1); return; }\n"
      "          if(sub&&acc<=100&&now-(lastFixTime||0)<10000&&now-NV.t0>Math.max(15000,s.min*36000)&&km2(lastPoint,s.P.pts[s.P.pts.length-1])<=300){ goGuide(NV.i+1); return; }")
# v100 환승 안내 그림: 안내 카드 바로 위에 지금 단계에 맞는 움직이는 그림(web/transfer-guide.html)을 앱 층 adgTG가 띄운다
patch("'<header class=\"lg-top\"></header><div class=\"lg-card\"></div>", "'<header class=\"lg-top\"></header><div class=\"lg-tg\" hidden></div><div class=\"lg-card\"></div>")
patch("  function paintNav(){", """  function tgCtx(s,hot){
    const pv=NV.steps[NV.i-1], nx=NV.steps[NV.i+1], rk=x=>x&&(x.k==='bus'||x.k==='subway')?x.k:'';
    const b=s.k==='bus'?s:s.k==='walk'&&nx&&nx.k==='bus'?nx:null, m=s.k==='subway'?s:s.k==='walk'&&nx&&nx.k==='subway'?nx:null, L=m&&m.pt.line;
    const al=f=>{ const c=state.lang,o={}; try{ for(const l of ['ko','en','zh','ja']){ state.lang=l; o[l]=noNum(f()); } }finally{ state.lang=c; } return o; };   /* 같은 이름을 네 언어로 */
    const stL=x=>{ const v=BUS_STOPS[x.id]||BUS_STOPS_X[x.id]; return v?al(()=>stopNm(v)):al(()=>x.name); };
    return {k:s.k,ph:NV.phase,hot:!!hot,xfer:!!s.xfer,change:!!s.change,goal:!!s.goal,
      fromSt:s.k==='walk'&&!!(s.out||s.pt.fromSt),toStop:s.k==='walk'&&!!s.stop,toSt:s.k==='walk'&&!!s.st,
      exit:s.k==='walk'&&s.out&&s.out.ref!=null?String(s.out.ref):'',after:rk(pv)||(pv&&pv.k==='walk'?rk(NV.steps[NV.i-2]):''),next:rk(nx),
      bus:b&&b.bp?{no:String(busNosKo(b)[0]||''),num:busGu(String(busNosKo(b)[0]||''))[1],noL:al(()=>busNoL(String(busNosKo(b)[0]||''))),guL:al(()=>busGu(String(busNosKo(b)[0]||''))[0]),to:b.bp.off.name,toKo:stopKo(b.bp.off.id)||b.bp.off.name,at:b.bp.on.name,atKo:stopKo(b.bp.on.id)||b.bp.on.name,toL:stL(b.bp.off),atL:stL(b.bp.on)}:null,
      sub:L?{id:L.id,name:sgLine(L),color:L.color,dir:sgStn(m.dir||m.to,L),dirKo:m.dir||m.to,nameL:al(()=>sgLine(L)),dirL:al(()=>sgStn(m.dir||m.to,L))}:null};
  }
  function paintNav(){""")
patch("    if(NV.arrived){ put(card,arriveHTML(t)); return; }\n    if(!s){ put(card,startHTML()); return; }",
      "    if(NV.arrived||!s) window.adgTG&&adgTG(null);\n    if(NV.arrived){ put(card,arriveHTML(t)); return; }\n    if(!s){ put(card,startHTML()); return; }")
patch("    hud.parentNode.style.setProperty('--lgh',card.offsetHeight+'px');",
      "    window.adgTG&&adgTG(tgCtx(s,hot));\n    hud.parentNode.style.setProperty('--lgh',card.offsetHeight+(hud.querySelector('.lg-tg').offsetHeight||0)+'px');")
patch("ch=hud.querySelector('.lg-card').offsetHeight||0", "ch=(hud.querySelector('.lg-card').offsetHeight||0)+(hud.querySelector('.lg-tg').offsetHeight||0)")
# v103 역 번호 · 정류장 번호: 외국어 화면(영 · 중 · 일)에서 역 · 정류장 이름 뒤에 " (No. 119)"를 붙인다. 한국어 화면은 그대로.
#   외국인은 이름을 발음하기 어려워 번호로 물어본다(2026-12-14 사용자 요청). 번호 자료와 출처는 web/numbers.json.
#   타는 노선을 알면 그 노선 번호만, 모르면 환승역 번호를 모두 쓴다(서면 119·219). 번호가 없는 정류장(주로 마을버스)은 지어내지 않고 이름만 쓴다
NUM = json.loads((ROOT / "web/numbers.json").read_text(encoding="utf8"))
SN = json.loads((ROOT / "web/station-names.json").read_text(encoding="utf8"))   # v105 역 · 동네 이름(중 · 일)
J = lambda o: json.dumps(o, ensure_ascii=False, separators=(",", ":"))
patch("const STN = n => L(n, STN_EN[n] || n);",
      "const STN_NO=" + J(NUM["stn"]) + ";\n"
      "function stnCodes(n,l){ const a=STN_NO[n]; if(!a) return ''; const id=l&&l.id, x=id?a.filter(v=>v[0]===id):[]; return (x.length?x:a).map(v=>v[1]).join('·'); }\n"
      "function stnNo(n,l){ const c=state.lang==='ko'?'':stnCodes(n,l); return c?` (No. ${c})`:''; }\n"
      "function stopNo(id){ const a=state.lang==='ko'?'':BUS_ARS[id]; return a?` (No. ${a})`:''; }\n"
      "const noNum=s=>String(s==null?'':s).replace(/ \\(No\\. [^)]*\\)/g,'');\n"
      "const numLast=(s,suf)=>{ const m=/ \\(No\\. [^)]*\\)$/.exec(s); return m?s.slice(0,m.index)+suf+m[0]:s+suf; };   /* 'X stop (No. 12345)'처럼 번호를 맨 뒤로 */\n"
      "const STN_CJ="+J(SN["stn"])+";\n"
      "const stnCJ=n=>{ const v=CJK()&&STN_CJ[n]; return v?v[state.lang==='ja'?1:0]:''; };\n"
      "const STN = (n,l) => (stnCJ(n)||L(n, STN_EN[n] || n))+stnNo(n,l);")
patch("const stName = n => L(/역$/.test(n)?n:n+\"역\", /Station$/.test(STN_EN[n]||\"\")?STN_EN[n]:(STN_EN[n]||n)+\" Stn.\");",
      "const stName = (n,l) => (stnCJ(n)?stnCJ(n)+(state.lang==='ja'?'駅':'站'):L(/역$/.test(n)?n:n+\"역\", /Station$/.test(STN_EN[n]||\"\")?STN_EN[n]:(STN_EN[n]||n)+\" Stn.\"))+stnNo(n,l);")
i = s.index("const BUS_ARS="); i = s.index("\n", i)
s = s[:i] + "\nObject.assign(BUS_ARS," + J(NUM["ars"]) + ");" + s[i:]
#   이름은 볼 때마다 지금 언어로 만든다(v105: 안내 도중 언어를 바꾸면 정류장 이름만 앞 언어로 남았다)
patch("name:stopNm(s)", "get name(){ return stopNm(s)+stopNo(id); }", 4)
patch("return s?stopNm(s):null;", "return s?stopNm(s)+stopNo(id):null;")
patch("const sgStn=n=>{ const en=SG_EN[n]; return en?G(n+'역',en+' Stn.',en+' 站',en+' 駅'):G(stName(n),stName(n),STN_EN[n]?STN_EN[n]+' 站':stName(n),STN_EN[n]?STN_EN[n]+' 駅':stName(n)); };",
      "const sgStn=(n,l)=>{ const en=SG_EN[n], z=noNum(stName(n)); return (stnCJ(n)?z:en?G(n+'역',en+' Stn.',en+' 站',en+' 駅'):G(z,z,STN_EN[n]?STN_EN[n]+' 站':z,STN_EN[n]?STN_EN[n]+' 駅':z))+stnNo(n,l); };")
patch("const sgToward=n=>{ const nm=SG_EN[n]?G(n,SG_EN[n]):STN(n);", "const sgToward=(n,l)=>{ const nm=stnCJ(n)?STN(n,l):SG_EN[n]?G(n,SG_EN[n])+stnNo(n,l):STN(n,l);")
#   타는 노선을 아는 자리
patch("${stName(r.from)} → ${stName(r.to)}", "${stName(r.from,x.lines[0])} → ${stName(r.to,x.lines[x.lines.length-1])}")
patch("${stName(sub.from)} → ${stName(sub.to)}", "${stName(sub.from,sub.lines[0])} → ${stName(sub.to,sub.lines[sub.lines.length-1])}", 2)
patch("sub.xfers.map(STN)", "sub.xfers.map(n=>STN(n))")
patch("${stName(s.from)}${exitTxt(e1)} → ${stName(s.to)}${exitTxt(e2)}", "${stName(s.from,s.lines[0])}${exitTxt(e1)} → ${stName(s.to,s.lines[s.lines.length-1])}${exitTxt(e2)}")
patch("html(stName(pt.stations[i]))", "html(stName(pt.stations[i],pt.line))")
patch("html(stName(pt.stations[0]))", "html(stName(pt.stations[0],pt.line))")
patch("sgStn(s.from)", "sgStn(s.from,s.pt&&s.pt.line)", 8)
patch("sgStn(s.to)", "sgStn(s.to,s.pt&&s.pt.line)", 7)
patch("sgToward(s.dir)", "sgToward(s.dir,s.pt.line)")
patch("${STN(s.stations[0])}", "${STN(s.stations[0],s.line)}", 2)
patch("${STN(s.stations[n])}", "${STN(s.stations[n],s.line)}")
patch("sg.sgToward(d)", "sg.sgToward(d,s.line)")
#   이름 뒤에 번호가 있으니 따로 쓰던 '정류장 번호'는 외국어 화면에서 겹치지 않게 뺀다
patch("ars=BUS_ARS[bp.on.id]", "ars=state.lang==='ko'&&BUS_ARS[bp.on.id]", 3)
patch("ars=BUS_ARS[b.bp.on.id]", "ars=state.lang===\"ko\"&&BUS_ARS[b.bp.on.id]")
patch("if(!sb){ const ars=BUS_ARS[s.bp.on.id]||", "if(!sb&&state.lang==='ko'){ const ars=BUS_ARS[s.bp.on.id]||")
patch("G(`${s.stop.name} 정류장`,`${s.stop.name} stop`,`${s.stop.name} 站点`,`${s.stop.name} 停留所`)", "numLast(s.stop.name,G(' 정류장',' stop',' 站点',' 停留所'))")
patch("const koName=(shown,ko)=>state.lang!=='ko'&&ko&&ko!==shown?ko:'';", "const koName=(shown,ko)=>state.lang!=='ko'&&ko&&ko!==noNum(shown)?ko:'';")
#   지도 배경의 역 이름: 조각에 영문 · 일문 이름이 따로 있으면 그 이름을 쓰므로, 번호는 name 값 끝에서 떼어 붙인다.
#   철도역(class railway)에만 붙이고, 이름이 같은 버스 정류장 · 가게에는 붙이지 않는다
patch("const LABEL_JA=MAPTR.expr('name:ja');", """const LABEL_JA=MAPTR.expr('name:ja');
    const noLab=b=>['let','nm',['to-string',['get','name']],'bs',['to-string',b],['let','i',['index-of',' (No. ',['var','nm']],'j',['index-of',' (No. ',['var','bs']],
      ['let','b0',['case',['>=',['var','j'],0],['slice',['var','bs'],0,['var','j']],['var','bs']],
        ['case',['all',['>=',['var','i'],0],['==',['get','class'],'railway']],['concat',['var','b0'],['slice',['var','nm'],['var','i']]],['var','b0']]]]];""")
patch("({en:LABEL_EN,zh:LABEL_ZH,ja:LABEL_JA})[state.lang]||LABEL_KO);}catch", "state.lang==='ko'?LABEL_KO:noLab(({en:LABEL_EN,zh:LABEL_ZH,ja:LABEL_JA})[state.lang]));}catch")
patch("enc.encode(name(t,lang,ln))", "enc.encode(name(t,lang,ln)+(ln==='poi'?(c=>c?` (No. ${c})`:'')(stnCodes(t.replace(/역$/,''))||stnCodes(t)):''))")
# v105 노선 이름: 동해선 · 경전철이 중 · 일 화면에서 'D号线' 'B号線'처럼 나왔다. 앱의 다른 화면과 같은 이름으로
patch("const sgLine=l=>G(l.ko,l.en,`${l.id}号线`,`${l.id}号線`);",
      "const sgLine=l=>l.id==='D'?G(l.ko,l.en,'东海线','東海線'):l.id==='B'?G(l.ko,l.en,'釜山金海轻轨','釜山金海軽電鉄'):G(l.ko,l.en,`${l.id}号线`,`${l.id}号線`);")
# v105 역 이름(중 · 일): 'Nopo 站' 'Dadaepo Beach 駅'처럼 로마자가 섞이던 것을 공식 표기로. 지도 배경의 역 이름도 같게
patch("else if(st) v=i?MK+st+(i===1?' 站':' 駅'):st+' Station';", "else if(st) v=i?MK+(STN_CJ[s.slice(0,-1)]?STN_CJ[s.slice(0,-1)][i-1]+(i===1?'站':'駅'):st+(i===1?' 站':' 駅')):st+' Station';")
#   버스 정류장 이름: 한글 이름에 그 역 · 동네가 들어 있고 로마자도 똑같이 들어 있을 때만 한자로 바꾼다
i = s.index("const STOP_TR=") + len("const STOP_TR="); j = s.index("\n", i)
stop = json.loads(s[i:j].rstrip().rstrip(";"))
en = dict(re.findall(r'"([^"]+)":"([^"]*)"', s[s.index("const STN_EN = {"):s.index("}", s.index("const STN_EN = {"))]))
en["교대"] = "Gyodae"
if set(en) - set(SN["stn"]):
    sys.exit(f"[멈춤] 중 · 일 이름이 없는 역: {set(en) - set(SN['stn'])}")
tok = [[k, en[k], *SN["stn"][k]] for k in en if k not in ("부산역", "동원")] + SN["place"]
SKIP = {"수정": ("수정2동", "수정산", "수정아파트")}
tok.sort(key=lambda x: (-len(x[1]), -len(x[0])))
for k, v in stop.items():
    for ko, e, zh, ja in tok:
        if ko not in k or any(w in k for w in SKIP.get(ko, ())):
            continue
        for n, to in ((1, zh), (2, ja)):
            v[n] = re.sub(r"(?<![A-Za-z-])" + re.escape(e) + r"(?![A-Za-z-])", lambda _: to, v[n])
    for n in (1, 2):
        v[n] = v[n].replace("釜山教育大学 站(教育大学)", "釜山教育大学站").replace("釜山教育大学 駅(教育大)", "釜山教育大学駅")
        v[n] = re.sub(r"(?<=[\u3040-\u9fff]) (?=[\u3040-\u9fff0-9])|(?<=[\u3040-\u9fff][0-9]) (?=[\u3040-\u9fff])", "", v[n]).replace("Renecite 站", "Renecite站")
        v[n] = re.sub(r"(?<=[0-9]) (?=[洞治派交])", "", v[n])
s = s[:i] + J(stop) + ";" + s[j:]
# v105 '다음 정류장' 이름도 볼 때마다 지금 언어로
patch("s.side=window.nextStop72?window.nextStop72(s.line.l,s.line.p):null;", "Object.defineProperty(s,'side',{configurable:true,enumerable:true,get:()=>window.nextStop72?window.nextStop72(s.line.l,s.line.p):null});")
# v105 번역이 빠져 영어로 나오던 말: 회전 안내의 ' onto 길 이름'(左转 onto Jungang-daero) · 장소 이름 2곳
patch("const I18N_C = {zh:new Map(), ja:new Map()};",
      "Object.assign(I18N_X,{'National Science Museum Busan':['国立釜山科学馆','国立釜山科学館'],'Lotte World Adventure Busan':['乐天世界探险乐园釜山','ロッテワールドアドベンチャー釜山'],'Roundabout':['环岛','ロータリー']});\n"
      "I18N_T.unshift([/^([^.]{1,24}) onto (\\S+(?: \\S+){0,3})$/,'{0}，进入{1}','{0}、{1}へ']);\n"
      "const I18N_C = {zh:new Map(), ja:new Map()};")
# v105 마을버스 번호: '수영구2'가 외국어 화면에도 한글로 나오던 것 → 水营区2 · 水営区2 · Suyeong-gu 2
BUS_GU = {"강서구": ["Gangseo-gu", "江西区", "江西区"], "금정구": ["Geumjeong-gu", "金井区", "金井区"], "기장군": ["Gijang-gun", "机张郡", "機張郡"], "남구": ["Nam-gu", "南区", "南区"],
          "동구": ["Dong-gu", "东区", "東区"], "동래구": ["Dongnae-gu", "东莱区", "東莱区"], "부산진구": ["Busanjin-gu", "釜山镇区", "釜山鎮区"], "북구": ["Buk-gu", "北区", "北区"],
          "사상구": ["Sasang-gu", "沙上区", "沙上区"], "사하구": ["Saha-gu", "沙下区", "沙下区"], "서구": ["Seo-gu", "西区", "西区"], "수영구": ["Suyeong-gu", "水营区", "水営区"],
          "연제구": ["Yeonje-gu", "莲堤区", "蓮堤区"], "영도구": ["Yeongdo-gu", "影岛区", "影島区"], "중구": ["Jung-gu", "中区", "中区"], "해운대구": ["Haeundae-gu", "海云台区", "海雲台区"]}
patch("  const busNos=s=>", "  const BUS_GU=" + J(BUS_GU) + ";\n"
      "  const busGu=no=>{ const m=/^([가-힣]+[구군])(\\d.*)$/.exec(no), v=m&&BUS_GU[m[1]]; return v?[state.lang==='ko'?m[1]:v[state.lang==='zh'?1:state.lang==='ja'?2:0],m[2]]:['',no]; };   /* '수영구2' → [구 이름, '2'] */\n"
      "  const busNoL=no=>{ const [g,n]=busGu(no); return g+(g&&state.lang==='en'?' ':'')+n; };\n"
      "  const busNos=s=>busNosKo(s).map(busNoL);\n"
      "  const busNosKo=s=>")
# v103 지도의 '실시간 안내' 버튼: 중국어 · 일본어 번역이 빠져 늘 영어로 나왔다. 일정 카드의 같은 버튼과 같은 말로 쓴다
patch("b.textContent=L('실시간 안내','Live guide')", "b.textContent=M4('실시간 안내','Live guide','实时导航','リアルタイム案内')")
# 3번 칸 제목: 구를 몰라도 고를 수 있게(대표 코스 카드가 먼저 나온다)
patch('H(".hg",3,M("어느 구로 갈까요?","Where to?","去哪个区？","どの区へ？"))', 'H(".hg",3,M("어디로 갈까요?","Where to?","去哪里？","どこへ行く？"))')
# 여행 기록장: 앱 안 주소(https)를 'PC 서버'로 잘못 알고 없는 api/posts를 부르던 것 → 앱에서는 이 휴대폰에 저장
#   v100부터 조원 서버(Supabase)가 있으면 SRV는 쓰지 않는다. 그래도 Supabase 칸을 비우면 같은 문제가 생기니 막아 둔다
if "const SRV=!SB&&/^https?:$/.test(location.protocol)&&" in s:
    patch("const SRV=!SB&&/^https?:$/.test(location.protocol)&&", 'const SRV=!SB&&/^https?:$/.test(location.protocol)&&location.host!=="appassets.androidplatform.net"&&')
else:
    patch("const SRV=/^https?:$/.test(location.protocol)&&", 'const SRV=/^https?:$/.test(location.protocol)&&location.host!=="appassets.androidplatform.net"&&')
# 인터넷이 느려도 화면이 먼저 뜨게
patch('&display=swap">', "&display=swap\" media=\"print\" onload=\"this.media='all'\">")
# 화면 글자 속 '이 브라우저' → 앱에서는 '이 휴대폰'(따옴표 안 글자만, 설명 주석은 두기)
WORDS = [("이 브라우저", "이 휴대폰"), ("this browser", "this phone"), ("in your browser", "in this app")]
def phone(m):
    t = m.group(0)
    for a, b in WORDS:
        t = t.replace(a, b)
    return t
s = re.sub(r'"[^"\n]{0,200}(?:이 브라우저|this browser|in your browser)[^"\n]{0,200}"', phone, s)
s = re.sub(r"env\(safe-area-inset-(top|bottom|left|right)(?:, *0px)?\)", r"var(--sa-\1,0px)", s)

css = (ROOT / "web/app.css").read_text(encoding="utf8")
# 화살표(←·→) 글꼴: 초안은 PC 글꼴(Segoe UI 등)만 가리켜 안드로이드에서 화살표가 빈칸이 된다 → 앱에 든 Pretendard Bold 파일을 쓴다(Cafe24 Ssurround의 화살표 자리는 비어 있음)
cafe = re.search(r'font-family:"Pretendard";font-weight:700;[^}]*?src:url\((m/[0-9a-f]+\.woff2)\)', s)
if not cafe:
    sys.exit("[멈춤] Pretendard Bold 글꼴 파일을 못 찾음")
css += '@font-face{font-family:"ADG Arrow";src:url(%s) format("woff2");unicode-range:U+2190-21FF,U+25B6,U+25C0,U+2794,U+27A1}\n' % cafe[1]
js = (ROOT / "web/app.js").read_text(encoding="utf8")
# 홈피 배너 그림(web/img/b0~b5.webp) → m/ 파일로 넣고 앱 층에 주소 목록을 넘긴다
ban = []
for f in sorted((ROOT / "web/img").glob("b*.webp")):
    raw = f.read_bytes(); n = hashlib.sha1(raw).hexdigest()[:14] + ".webp"
    (out / "m" / n).write_bytes(raw); ban.append("m/" + n)
if len(ban) != 6:
    sys.exit(f"[멈춤] 배너 그림이 6장이 아님({len(ban)})")
js = js.replace('"__A_BAN__"', "[" + ",".join('"%s"' % b for b in ban) + "]")
layer = f'<style id="app-style">\n{css}</style>\n<div id="a-sb"></div><nav class="a-tabs" id="a-tabs"></nav>\n<script id="app-ui">\n{js}</script>\n'
i = s.rindex("</body>")
s = s[:i] + layer + s[i:]
(out / "index.html").write_text(s, encoding="utf8", newline="\n")

# ---- v100 환승 안내 그림(web/transfer-guide.html, 팀이 만든 파일) → www/transfer-guide.html ----
#   그림(캐릭터 3장)은 m/ 파일로 빼고, 실제 경로 값(노선 색 · 이름, 출구 없음)을 받을 수 있게 몇 곳만 바꾼다.
#   ?embed=1 이면 무대(그림)만 보인다: 실시간 안내 카드 위 작은 칸. 그냥 열면 원래 화면 그대로(크게 보기).
g = (ROOT / "web/transfer-guide.html").read_text(encoding="utf8")
g = re.sub(r"data:(%s);base64,([A-Za-z0-9+/=]{1500,})" % "|".join(map(re.escape, EXT)), ext, g)


def gpatch(old, new):
    global g
    if g.count(old) != 1:
        sys.exit(f"[멈춤] 환승 안내 파일에서 바꿀 곳을 못 찾음({g.count(old)}): {old[:70]}")
    g = g.replace(old, new)


gpatch("metroDirectionKo:'노포',example:true}", "metroDirectionKo:'노포',metroColor:'#de9855',example:true}")
gpatch('fill="#de9855"', 'fill="${esc(/^#[0-9a-fA-F]{3,8}$/.test(config.metroColor)?config.metroColor:\'#de9855\')}"')
gpatch("+txt(82,54,local('Line','호선')+' '+config.metroLine,12,'#d6eada',700)",
       "+txt(82,54,val('metroLabelEn')?val('metroLabelEn'):local('Line','호선')+' '+config.metroLine,12,'#d6eada',700)")
gpatch("enter?local('Metro entrance','지하철 입구'):local(`Exit ${config.exitNumber}`,`${config.exitNumber}번 출구`)",
       "enter?local('Metro entrance','지하철 입구'):miss.exit?local('Exit','나가는 곳'):local(`Exit ${config.exitNumber}`,`${config.exitNumber}번 출구`)")
gpatch("if(state.export)document.documentElement.classList.add('export-mode');",
       "if(state.export)document.documentElement.classList.add('export-mode');if(new URLSearchParams(location.search).has('embed'))document.documentElement.classList.add('embed');")
# v105 이번 경로에 없는 장면(예: 지하철만 타는 길에서 버스 장면으로 넘길 때)은 번호 · 이름이 빈칸이었다 → 원본의 예시 값을 쓰고 '예시' 표시를 단다
gpatch("if(data.example===false&&config.example)for(const key of Object.keys(config))if(key!=='example')config[key]='—';", "")
gpatch(".slice(0,key==='busNumber'?8:28)}", ".slice(0,key==='busNumber'?8:28)}for(const g in GRP){const [main,...pre]=GRP[g];if(miss[g]=!config[main])for(const k in EX)if(pre.some(p=>k.startsWith(p)))config[k]=EX[k]}")
gpatch("function configure(data={}){", "const EX={...config},miss={},GRP={exit:['exitNumber','exitNumber'],stop:['stopNameKo','stopName'],bus:['busNumber','bus','destination'],metro:['metroLine','metro']},NEED={exit:'exit',stop:'stop',match:'bus','tap-on':'bus',platform:'metro'};\nfunction configure(data={}){")
gpatch("$('#example').hidden=!config.example;", "$('#example').hidden=state.complete||!(config.example||miss[NEED[step[0]]]);")
gpatch("txt(74,65,config.busNumber,23,'white',780,'middle')", "(val('busGuEn')?txt(74,53,val('busGuEn'),9,'white',750,'middle')+txt(74,69,config.busNumber,17,'white',780,'middle'):txt(74,65,config.busNumber,23,'white',780,'middle'))")
# v105 중국어 · 일본어: 글자는 web/transfer-lang.json. 원본은 한 · 영만 있어 중 · 일 화면에서도 영어가 나왔다(2026-12-14 사용자 요청)
#   오른쪽 위는 앱과 같은 네 언어 버튼(한국어 · English · 中文 · 日本語). 전에는 둘만 오가서 한국어 앱에서는 중국어 · 일본어를 고를 수 없었다
TL = json.loads((ROOT / "web/transfer-lang.json").read_text(encoding="utf8"))
gpatch("const T=()=>ui[state.lang];",
       "Object.assign(ui," + J(TL["ui"]) + ");const TL_STEP=" + J(TL["steps"]) + ",TL_LABEL=" + J(TL["label"]) + ";\n"
       "for(const f of Object.values(flows))for(const s of f)s.push(...TL_STEP[s[0]]);\n"
       "const TI={en:1,ko:2,zh:5,ja:7},DI={en:3,ko:4,zh:6,ja:8};\n"
       "const cjk=()=>state.lang==='zh'||state.lang==='ja';\n"
       "const T=()=>ui[state.lang];")
gpatch("function local(en,ko){return state.lang==='ko'?ko:en}",
       "function local(en,ko){if(!cjk())return state.lang==='ko'?ko:en;const i=state.lang==='zh'?0:1,m=/^(.+)번 출구$/.exec(ko);return m?m[1]+TL_LABEL['번 출구'][i]:(TL_LABEL[ko]||[en,en])[i]}")
#   한자 · 가나는 로마자보다 넓어서 글자 수가 아니라 폭으로 자른다(로마자 1, 한자 1.8)
gpatch("function short(s,n=18){s=String(s);",
       "function short(s,n=18){s=String(s);if(cjk()){const w=c=>c>'\\u2e7f'?1.8:1,a=[...s];if(a.reduce((t,c)=>t+w(c),0)<=n)return s;let t=1,o='';for(const c of a){t+=w(c);if(t>n)break;o+=c}return o.trimEnd()+'…'}")
gpatch("short(val('destinationEn','destinationKo'),16)", "short(val('destinationEn','destinationKo'),cjk()?13:16)")
gpatch("short(val('destinationEn','destinationKo'),17)", "short(val('destinationEn','destinationKo'),cjk()?13:17)")
#   한자 7자 이름(海云台海水浴场)이 체크 표시에 닿지 않게 중 · 일만 조금 작게
gpatch("cjk()?13:17),19,", "cjk()?13:17),cjk()?16.5:19,")
gpatch("txt(200,81,dest,12,", "txt(200,81,dest,cjk()?11:12,")
gpatch("flows[state.flow][state.step][state.lang==='en'?1:2]", "flows[state.flow][state.step][TI[state.lang]]")
gpatch("step[state.lang==='en'?1:2]", "step[TI[state.lang]]")
gpatch("step[state.lang==='en'?3:4]", "step[DI[state.lang]]")
gpatch("local(`Step ${i+1}: ${s[1]}`,`${i+1}단계: ${s[2]}`)", "cjk()?`${t.step} ${i+1}: ${s[TI[state.lang]]}`:local(`Step ${i+1}: ${s[1]}`,`${i+1}단계: ${s[2]}`)")
gpatch("document.documentElement.lang=state.lang;", "document.documentElement.lang=state.lang==='zh'?'zh-CN':state.lang;")
gpatch("$('#language').textContent=state.lang==='en'?'한국어':'English';$('#language').setAttribute('aria-label',state.lang==='en'?'Switch to Korean':'영어로 전환');",
       "document.querySelectorAll('#language button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.l===state.lang)));")
gpatch('<button class="language" id="language">한국어</button>',
       '<div class="langs" id="language" role="group" aria-label="Language"><button type="button" data-l="ko" lang="ko">한국어</button><button type="button" data-l="en" lang="en">English</button><button type="button" data-l="zh" lang="zh-CN">中文</button><button type="button" data-l="ja" lang="ja">日本語</button></div>')
gpatch("function language(lang){state.lang=lang==='ko'?'ko':'en';", "function language(lang){state.lang=ui[lang]?lang:'en';")
gpatch("$('#language').addEventListener('click',()=>language(state.lang==='en'?'ko':'en'))", "$('#language').addEventListener('click',e=>{const b=e.target.closest('[data-l]');if(b)language(b.dataset.l)})")
#   역 · 정류장 · 노선 이름도 언어마다 따로 받아, 그림 안에서 언어를 바꾸면 이름도 같이 바뀐다
gpatch("function val(en,ko){return state.lang==='ko'?config[ko]:config[en]}",
       "const LK={ko:'Ko',en:'En',zh:'Zh',ja:'Ja'};function val(en){return config[en.slice(0,-2)+LK[state.lang]]}")
gpatch("const config={", "const config={destinationZh:'博物馆',destinationJa:'博物館',stopNameZh:'西面站',stopNameJa:'西面駅',metroDirectionZh:'老圃站',metroDirectionJa:'老圃駅',metroLabelKo:'1호선',metroLabelEn:'Line 1',metroLabelZh:'1号线',metroLabelJa:'1号線',busGuKo:'',busGuEn:'',busGuZh:'',busGuJa:'',")
gpatch("</style></head>", r"""
.langs{display:flex;border:1px solid var(--line);border-radius:20px;background:white;padding:2px}.langs button{border:0;background:transparent;color:var(--muted);font-size:11px;font-weight:700;min-height:28px;padding:0 8px;border-radius:16px;white-space:nowrap}.langs button[aria-pressed="true"]{background:var(--primary);color:white}.brand{white-space:nowrap;min-width:0}.export-mode .langs{display:none}@media(max-width:350px){.brand-mark{display:none}.langs button{padding:0 6px}}
html:lang(zh){font-family:Inter,-apple-system,BlinkMacSystemFont,"Segoe UI","PingFang SC","Noto Sans SC","Microsoft YaHei",sans-serif}html:lang(ja){font-family:Inter,-apple-system,BlinkMacSystemFont,"Segoe UI","Hiragino Sans","Noto Sans JP","Yu Gothic UI",Meiryo,sans-serif}
</style></head>""")
gpatch("</style></head>", "\nhtml.embed,html.embed body{background:transparent;overflow:hidden}html.embed .guide{display:block;height:100%;min-height:0;max-height:none;max-width:none;padding:0;background:transparent}html.embed .guide>:not(.stage){display:none!important}html.embed .stage{height:100%;border:0;border-radius:0}\n</style></head>")
(out / "transfer-guide.html").write_text(g, encoding="utf8", newline="\n")
print(f"index.html {len(s.encode()) / 1e6:.1f}MB, 파일 {len(list((out / 'm').iterdir()))}개")
