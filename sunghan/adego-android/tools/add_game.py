"""어데GO 앱 화면(HTML 한 장)에 게임 층(web/game)을 얹는다.

사용 1 — 시연 파일에서 바로: python -X utf8 tools/add_game.py demo "C:/.../AdeGO_v107_demo.html" "C:/.../AdeGO_v108_demo.html"
사용 2 — 앱 폴더(build_web.py 다음): python -X utf8 tools/add_game.py www app/src/main/assets/www/index.html

원래 앱 코드는 아래 HOOKS와 map_hooks.py(지도 · 실시간 안내)에 적은 곳만 바꾼다. 그 글을 못 찾으면 멈춘다. 나머지는 모두 맨 끝에 덧붙인다."""
import base64, json, re, sys
from pathlib import Path
from map_hooks import patch
from no_source import strip_sources

ROOT = Path(__file__).resolve().parent.parent
GAME = ROOT / "web/game"
MARK = "<!-- adego-game -->"

HOOKS = [
    # v111(12-20) 여행 기록: 게임 층이 앱보다 먼저 일정을 만들어 첫 일정이 늘 'v36에서 넘어온 일정'으로 잡혀 'v37 전 일정'이 붙었다(손님에겐 뜻 없는 말) → 안 보인다
    ('x.old?L("v37 전 일정","From before v37"):""', '""'),
    # 첫 실행에 routeState가 이미 있으면(앱 기본값 · 게임 층이 먼저 씀) 'v36에서 넘어온 일정'으로 보고 기록을 하나 만들었다 → 처음 쓰는 손님 기록장에 만든 적 없는 '수영구 · 연인' 일정이 떴다. 이 앱엔 v36 사용자가 없으니 옮기지 않는다(빈 목록만 만들고, 있는 기록은 그대로)
    ('if(had) remember(true); else save([]);', 'if(localStorage.getItem("busanTripLog")==null) save([]);'),
    # '⚡ 바로 코스 받기'는 누구랑을 묻지 않아 속 값 '연인'이 기록에 찍혔다 → 바로 코스로 만든 기록은 '⚡ 바로 코스'로
    ('x.rec.done=Math.max(x.rec.done||0,r.done); x.rec.at=r.at;', 'x.rec.done=Math.max(x.rec.done||0,r.done); x.rec.at=r.at; x.rec.qk=r.qk;'),
    ('return {v:1,at,s,d,done,total};', 'return {v:1,at,s,d,done,total,qk:(window.ADG_QKNOW&&ADG_QKNOW())?1:0};'),
    ('ty=TYPES.find(t=>t[0]===(r.s||{}).type);', 'ty=r.qk?null:TYPES.find(t=>t[0]===(r.s||{}).type);'),
    ('r.total?`${L("다녀옴","Visited")} ${r.done||0}/${r.total}`:"",', 'r.qk?L("⚡ 바로 코스","⚡ Quick course"):"", r.total?`${L("다녀옴","Visited")} ${r.done||0}/${r.total}`:"",'),
    # v111: 뜨는 곳 '＋ 내 경로에 넣기'가 중 · 일 화면에서 영어로 나왔다(앱 번역표에 없음)
    ('${LL("＋ 내 경로에 넣기","＋ Add to my route")}</button>', '${state.lang==="ja"?"＋ ルートに追加":state.lang==="zh"?(window.ADG_HANT?ADG_HANT.t("＋ 加入我的路线"):"＋ 加入我的路线"):LL("＋ 내 경로에 넣기","＋ Add to my route")}</button>'),
    # v111(12-20): 뜨는 곳 카드의 두 번째 분류(카카오맵 '디저트카페' 등)가 영 · 중 · 일 화면에도 한글로 나왔다 → web/game/kc.json. 없는 말은 앱 CAT_EN, 그래도 없으면 한글
    ('(k=>isKo()?k:LL(k,k))', '(k=>{ if(isKo()) return k; const x=(' + (GAME / "kc.json").read_text(encoding="utf8").replace("\n", "") + ')[k], l=state.lang; return x?(l==="zh"?(window.ADG_HANT?ADG_HANT.t(x[1]):x[1]):l==="ja"?x[2]:x[0]):LL(k,(typeof CAT_EN!=="undefined"&&CAT_EN[k])||k); })'),
    # v111(2026-12-20): 영 · 중 · 일 화면에 한글 이름만 나오던 식당 · 카페 121곳에 영문 이름(web/game/food-en.json), 그래도 없는 곳은 로마자(roma.js)
    ('const FN = n => L(n, FOOD_EN[n] || n);', 'Object.assign(FOOD_EN, ' + (GAME / "food-en.json").read_text(encoding="utf8").strip() + ');\n' + (GAME / "roma.js").read_text(encoding="utf8") + '\nconst FN = n => L(n, FOOD_EN[n] || ADG_ROMA(n));'),
    # v111(2026-12-20): '⚡ 바로 코스 받기'로 지금 출발한 일정은 일정표 시각과 견주지 않는다(시각은 앱이 하루 일정으로 잡은 값이라 '늦음'이 잘못 뜬다). game.js의 ADG_QKNOW
    ('if(plan!=null&&isToday(t)){', 'if(plan!=null&&isToday(t)&&!(window.ADG_QKNOW&&ADG_QKNOW())){'),
    # 여행 카드를 보낼 때 소개 글도 함께 간다(2026-12-17). 예전에는 그림만 갔다
    ('N.shareImage(await b64(d.files[0]),d.title||"어데GO"); return;', 'const im=await b64(d.files[0]); if(d.text&&N.shareImageText) N.shareImageText(im,d.title||"어데GO",d.text); else N.shareImage(im,d.title||"어데GO"); return;'),
    # 처음 온 20~30대 타겟(2026-12-17): 대표 명소에 점수를 더하고, 그곳에는 '검색 순위에 없어 직접 넣은 곳'을 붙이지 않는다(region.js)
    ('    if(pass && PASS[name]) score += ', '    if(a.icon) score += a.icon;\n    if(pass && PASS[name]) score += '),
    ('const cand=spots.filter(s=>s!==night && ', 'const cand=spots.filter(s=>s!==night && !s.a.dusk && '),
    ('if(s.a.manual) warn.push(', 'if(s.a.icon); else if(s.a.manual) warn.push('),
    # v111(2026-12-21 덮어씀): 구 직접 고르기 단추 순서 — 서면·전포 같은 큰 동네 먼저(조원 요청): 서면 → 광안리 → 해운대 → 남포 → 영도 → 오륙도 → 송도 → 동래, 나머지는 원래 순서
    ('const gusFor=()=>[...TOP8,...GUS.filter(g=>!TOP8.includes(g))];', 'const MAJOR_GU=["부산진구","해운대구","수영구","중구","영도구","남구","서구","동래구"];\nconst gusFor=()=>[...MAJOR_GU,...GUS.filter(g=>!MAJOR_GU.includes(g))];'),
    # 하단 탭 맨 앞에 '방'
    ('const TABS=[["route","🗺️"', 'const TABS=[["home","🏠",()=>M("방","Room","房间","部屋")],["route","🗺️"'),
    ('function go(t){\n', 'function go(t){\n  if(t==="home"){ if(dlg.open) closeLog(()=>window.ADG_GAME.home()); else window.ADG_GAME.home(); return; }\n'),
    # 아이콘을 도트로 (그림은 art.js의 iconURL)
    ('<i aria-hidden="true">${ic}</i><span>${t()}</span>', '<i aria-hidden="true"${window.ADG_ART?` style="background-image:url(${ADG_ART.iconURL[k]})"`:""}>${ic}</i><span>${t()}</span>'),
    # '어디로 도착해요?'(김해공항 · 부산역)는 묻지도 보여 주지도 않는다. 예전에 고른 값도 무시한다
    ('const arrNow=()=>{ const v=ls("adgArr"); return ARR[v]?v:""; };', 'const arrNow=()=>"";'),
    ('function paintArrPick(){\n', 'function paintArrPick(){ return;\n'),
    # 켤 때 옛 인트로가 잠깐 보이던 것: '준비 끝' 신호를 게임 첫 그림 뒤로 미룬다(BOOT의 ADG_BOOT)
    ('setTimeout(()=>N&&N.ready(),0);', ''),
    # 마지막 날 '귀가' 문구 (세 곳 이름을 늘어놓던 것을 쉬운 말로, 2026-12-16). 중 · 일은 영어 글을 열쇠로 찾는다
    ('L("부산역·김해공항·사상터미널 방향으로 이동","Head to Busan Station, Gimhae Airport or Sasang Terminal")', 'L("여행 끝! 기차·비행기 시간에 맞춰 출발하세요","Trip complete! Leave in time for your train or flight")'),
    ('"Head to Busan Station, Gimhae Airport or Sasang Terminal": ["前往釜山站·金海机场·沙上客运站", "釜山駅・金海空港・沙上ターミナル方面へ移動"]', '"Trip complete! Leave in time for your train or flight": ["旅行结束！请按火车·飞机时间出发", "旅はおしまい！列車・飛行機の時間に合わせて出発しましょう"]'),
    # 외국어 화면에서만 경로 밑에 붙던 교통 · 환승 안내 칸('First time on Busan transit?')을 뺀다(2026-12-16). 한국어 화면과 같아진다
    ('const foreign=state.lang!=="ko", tab=', 'const foreign=false, tab='),
    # 지도 탭 '내 경로' 목록의 '🔁 환승 안내' 줄을 뺀다(2026-12-16). 지도에서 역을 눌렀을 때 나오는 안내는 그대로
    ('  function xgRouteBtns(){\n', '  function xgRouteBtns(){ return;\n'),
    # 갈림길(trail.js): 장소 하나를 바꿔도 다녀온 순서를 잃지 않게 하고, 지금 몇 번째인지 알려 준다
    ("if(s&&s.sig===sig&&Number.isInteger(s.done)) routeDone=Math.min(Math.max(s.done,0),routeStops.length);}catch{}", "if(s&&s.sig===sig&&Number.isInteger(s.done)) routeDone=Math.min(Math.max(s.done,0),routeStops.length);}catch{}\n      if(window.ADG_KEEP!=null){ routeDone=Math.min(window.ADG_KEEP,routeStops.length); window.ADG_KEEP=null; saveRoute(); }"),
    ("window.ADG_LOC={navOn:", "window.ADG_LOC={stops:()=>routeStops,done:()=>routeDone,again:()=>{ if(liveMe()&&NV) reroute(); else { if(NV) stopNav(true); quickNav(); } },navOn:"),
    # 사업성 분석 5.2(2026-12-18): 앱의 구 고르기 단추도 동네 이름(좁아서 '광안리'처럼 앞 이름 하나)을 먼저, 구 이름은 작게(region.js의 areas)
    ('<span class="nm">${E(GN(g))}</span>', '<span class="nm">${E(ADG_REGION.areaShort(g))}</span><small class="a-gun">${E(GN(g))}</small>'),
    # 인터넷에서 받던 글꼴 표(galmuri.css)가 올 때까지 뒤 화면 전체가 멈췄다 → 기다리지 않게 한다(2026-12-17)
    ('<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/galmuri/dist/galmuri.css">', '<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/galmuri/dist/galmuri.css" media="print" onload="this.media=\'all\'">'),
    # ---- v110 (2026-12-18, 피칭 피드백 · 복잡함 점검) ----
    # v110: 확인 안 된 역 번호(fix110.js가 비운 칸)는 붙이지 않는다
    ("return (x.length?x:a).map(v=>v[1]).join('·'); }", "return (x.length?x:a).map(v=>v[1]).filter(Boolean).join('·'); }"),
    # 여행 기록 탭: 먼저 여행 카드 · 탐험 도감 · 미니홈피 고르기(game.js의 logHub). 미니홈피는 ADG_LOGDIRECT를 켜고 연다
    ('  if(t==="log"){ openLog(); return; }', '  if(t==="log"){ if(!window.ADG_LOGDIRECT&&window.ADG_GAME&&ADG_GAME.logHub){ ADG_GAME.logHub(); return; } window.ADG_LOGDIRECT=0; openLog(); return; }'),
    # 지도: 일정이 있으면 일정 장소만 크고 진하게(날마다 색 하나), 나머지는 작고 흐리게. 구별 색 12가지는 일정이 없을 때만
    ("    return Leaf.divIcon({className:'bookmark-marker',html:`<span style=\"--pc:${guc(p.gu).c}\" class=\"bookmark-pin ${p.kind}${selected===p.id?' active':saved.has(p.key)?' saved':''}\"></span>`,iconSize:[22,22],iconAnchor:[11,11],popupAnchor:[0,-10]});",
     "    const mine=routeKeys.size>0, dy=mine&&routeKeys.has(p.key)?Math.max(0,currentTrip.findIndex(d=>d.items.some(it=>it.q&&norm(it.q)===p.key))):-1, pc=dy>=0?ADG_DAYC[dy%3]:mine?'#a39a8f':guc(p.gu).c, z=dy>=0?28:22;\n    return Leaf.divIcon({className:'bookmark-marker'+(mine?(dy>=0?' adg-mine':' adg-dim'):''),html:`<span style=\"--pc:${pc}\" class=\"bookmark-pin ${p.kind}${selected===p.id?' active':saved.has(p.key)?' saved':''}\"></span>`,iconSize:[z,z],iconAnchor:[z/2,z/2],popupAnchor:[0,-10]});"),
    ('    byId("map-legend").hidden=true;\n    /* v6: 지역 필터로', '    byId("map-legend").hidden=true;\n    { let lg=byId("adg-daylg"); if(!lg){ lg=document.createElement("div"); lg.id="adg-daylg"; lg.className="adg-lg"; document.querySelector(".map-canvas-wrap").appendChild(lg); }   /* 앱의 범례(map-legend)는 휴대폰에서 숨겨져서 따로 둔다 */\n      if(routeKeys.size){ lg.innerHTML=`${currentTrip.map((d,i)=>`<span><i style="background:${ADG_DAYC[i%3]}"></i>${html(M4(`${i+1}일차`,`Day ${i+1}`,`第${i+1}天`,`${i+1}日目`))}</span>`).join("")}<span><i class="o"></i>${html(M4("다른 곳","Other places","其他地点","ほかの場所"))}</span>`; lg.hidden=false; } else lg.hidden=true; }\n    /* v6: 지역 필터로'),
    ('    if(routeOn()){drawRoute();return;}', '    if(routeOn()){ const lg=byId("adg-daylg"); if(lg) lg.hidden=true; drawRoute();return;}'),
    # 어르신과 함께(동행 고르기)를 다시 보이게. 고르면 걷는 속도를 늦추고(앱 원래 기능), 걷기가 10분 넘는 구간은 택시로 잡는다
    ('fam={ad:2,ch:fam.ch?1:0,se:0};', 'fam={ad:2,ch:fam.ch?1:0,se:fam.se?1:0};'),
    ('const rows=FAM_ROWS.filter(r=>r[0]==="ch").map(', 'const rows=FAM_ROWS.filter(r=>r[0]==="ch"||r[0]==="se").map('),
    ('계단·오르막이 많은 곳과 체험 활동은 빼요.","With <b>seniors</b>: slower walking, and we skip steep places and active experiences.","有<b>长者</b>同行：放慢步行速度，避开台阶多、坡陡的地方和体验活动。","<b>シニア</b>と一緒なので、歩く速さをゆっくりにして、階段・坂の多い場所や体験は外します。")',
     '계단·오르막이 많은 곳과 체험 활동은 빼요. 10분 넘게 걸어야 하는 구간에는 택시로 가는 단추를 보여 드려요.","With <b>seniors</b>: slower walking, no steep places or active experiences, and a taxi option wherever the walk is over 10 minutes.","有<b>长者</b>同行：放慢步行速度，避开台阶多、坡陡的地方和体验活动，步行超过10分钟的路段可以选择改坐出租车。","<b>シニア</b>と一緒なので、歩く速さをゆっくりにして、階段・坂の多い場所や体験は外し、10分以上歩く区間はタクシーも選べます。")'),
    ('실내·체험 장소를 먼저 넣어요.","With <b>kids</b>: slower walking, and indoor and hands-on places come first.","有<b>儿童</b>同行：放慢步行速度，优先安排室内和体验场所。","<b>子ども</b>と一緒なので、歩く速さをゆっくりにして、屋内・体験スポットを先に入れます。")',
     '실내·체험 장소를 먼저 넣어요. 10분 넘게 걸어야 하는 구간에는 택시로 가는 단추를 보여 드려요.","With <b>kids</b>: slower walking, indoor and hands-on places first, and a taxi option wherever the walk is over 10 minutes.","有<b>儿童</b>同行：放慢步行速度，优先安排室内和体验场所，步行超过10分钟的路段可以选择改坐出租车。","<b>子ども</b>と一緒なので、歩く速さをゆっくりにして、屋内・体験スポットを先に入れ、10分以上歩く区間はタクシーも選べます。")'),
    ('M("아이와 함께 가면 위에서 골라 주세요. 걷는 속도와 장소를 맞춰 줘요."', 'M("아이나 어르신과 함께 가면 위에서 골라 주세요. 걷는 속도와 장소, 이동 방법을 맞춰 줘요."'),
    ('"Traveling with kids? Pick above and we\'ll adjust the pace and places.","如有儿童同行，请在上面选择，我们会调整步行速度和地点。","子どもと一緒なら上で選んでね。歩く速さと場所を合わせます。")', '"Traveling with kids or seniors? Pick above and we\'ll adjust the pace, places and rides.","如有儿童或长者同行，请在上面选择，我们会调整步行速度、地点和交通方式。","子どもやシニアと一緒なら上で選んでね。歩く速さ・場所・移動手段を合わせます。")'),
    ('  /* v90: 기장군(오시리아) 장소끼리는 걷기만 */\n', '  /* v110: 어르신 · 아이와 함께면 걷기가 10분 넘는 구간(그냥 걷기, 또는 대중교통 앞뒤로 걷는 합)에 택시를 고를 수 있게 표시만 한다(바꾸는 건 손님, web/game/taxi.js) */\n  if((state.type==="o"||state.type==="k")&&!g.hr){ const tw=g.rec==="walk"?walk.min:g.rec==="subway"?tripWalk(g.sub):g.rec==="bus"?tripWalk(g.bus):g.rec==="mix"?tripWalk(g.mix):g.rec==="stx"?tripWalk(g.stx):0; if(tw>10&&g.taxi&&g.taxi.min!=null) g.easyTaxi=1; }\n  /* v90: 기장군(오시리아) 장소끼리는 걷기만 */\n'),
    # v110: 손님이 🚕로 고른 구간만 택시(web/game/taxi.js의 ADG_TX). 일정표 · 시각 · 지도 · 실시간 안내가 모두 legPickRaw를 거친다
    ('function legPickRaw(g,mv){\n', 'function legPickRaw(g,mv){\n  if(window.ADG_TX&&ADG_TX.on(g)) return ["taxi",g.taxi.min];   /* v110: 손님이 고른 택시 구간 */\n'),
    # 지금 위치 → 다음 곳 구간에 목적지 표시(_to). 원래 함수는 legInfoPt0으로 두어 map_hooks.py가 고치는 줄은 그대로 남긴다
    ('function legInfoPt(P,b){ const B=COORDS[b];', 'function legInfoPt(P,b){ const g=legInfoPt0(P,b); if(g) g._to=b; return g; }\nfunction legInfoPt0(P,b){ const B=COORDS[b];'),
    ('function usedDetail(m,g,a,b){\n', 'function usedDetail(m,g,a,b){\n  if(m==="taxi"&&window.ADG_TX&&ADG_TX.on(g)) return ADG_TX.why(g);\n'),
    ('    + (used!=="walk"?`<div class="leg-detail">${esc(usedDetail(used,g,a,b))}</div>`:"")\n', '    + (used!=="walk"?`<div class="leg-detail">${esc(usedDetail(used,g,a,b))}</div>`:"")\n    + (window.ADG_TX?ADG_TX.btn(g,used):"")\n'),
    # 영 · 중 · 일 화면은 장소 · 길찾기 링크를 구글 지도로 먼저(카카오맵은 한국어 화면). 피칭 질문: 외국인은 카카오맵을 깔아야 하나
    ('const placeURL = n => KIDS[n] ?', 'const placeURL = n => state.lang!=="ko"&&COORDS[n] ? `https://www.google.com/maps/search/?api=1&query=${COORDS[n][0]},${COORDS[n][1]}` : KIDS[n] ?'),
    ('  links.push([`https://www.google.com/maps/dir/?api=1&origin=${E(gq(a))}&destination=${E(gq(b))}&travelmode=transit`, L("구글 지도","Google Maps")]);\n  return links;', '  links.push([`https://www.google.com/maps/dir/?api=1&origin=${E(gq(a))}&destination=${E(gq(b))}&travelmode=transit`, L("구글 지도","Google Maps")]);\n  if(state.lang!=="ko") links.unshift(links.pop());   /* v110: 영 · 중 · 일 화면은 구글 지도를 맨 앞에 */\n  return links;'),
    # 기록장: 글마다 '🚩 신고 · 숨기기'. 이 기기에서 바로 숨기고, DB에 trip_reports 표가 있으면 신고도 남긴다(README)
    ('    try{ posts=(await fetchPosts()).map(p=>({...p,rec:dec(p.code)})).filter(p=>p.rec); }', '    try{ const hid=(()=>{ try{ return new Set(JSON.parse(localStorage.getItem("adgHide")||"[]")); }catch(e){ return new Set(); } })(); posts=(await fetchPosts()).map(p=>({...p,rec:dec(p.code)})).filter(p=>p.rec&&!hid.has(scrapKey(p))); }'),
    ('  async function loadBoard(){\n', '  window.ADG_BOARD={reload(){ posts=null; if(dlg.open) paint(); }, async report(id,why){ if(!SB||!id) return false; try{ await sbJson("/rest/v1/trip_reports","POST",{post_id:id,why:String(why||"").slice(0,40)},false,"return=minimal"); return true; }catch(e){ return false; } }};\n  async function loadBoard(){\n'),
    ('${phThumb98(p,i,src)}<span class="tl37-meta">${esc2(meta)}</span><div class="tl37-acts">', '${phThumb98(p,i,src)}<span class="tl37-meta">${esc2(meta)}</span>${src==="b"&&p.id!==EX_POST.id?`<button type="button" class="adg-rep" data-rep="${esc2(scrapKey(p))}" data-id="${esc2(p.id||"")}">🚩 ${esc2(state.lang==="zh"?"举报 · 隐藏":state.lang==="ja"?"通報・非表示":state.lang==="en"?"Report · hide":"신고 · 숨기기")}</button>`:""}<div class="tl37-acts">'),
    # 게임 층이 쓰는 손잡이
    ('window.appBack=()=>{\n', '''window.ADG_APP={go,wzGo,wzPaint,resultModel,ARR,CC,WALK,setLang,
  ride(){ let o=$("a-tgbig"); if(!o){ o=document.createElement("div"); o.id="a-tgbig"; o.setAttribute("role","dialog"); o.setAttribute("aria-modal","true"); B.appendChild(o); o.addEventListener("click",e=>{ if(e.target.closest("[data-tg=close]")) tgClose(); }); }
    o.innerHTML=`<button type="button" class="tg-close" data-tg="close">✕ ${M("닫기","Close","关闭","閉じる")}</button><iframe title="${M("환승 안내","Transfer guide","换乘指南","乗り換え案内")}"></iframe>`;
    const f=o.querySelector("iframe"), l=state.lang; f.addEventListener("load",()=>{ const a=tgApi(f); if(a) a.setLanguage(l); }); tgLoad(f,0); o.hidden=false; TG.big=o; },
  rideClose:tgClose,repaint:paintTabs};
window.appBack=()=>{
'''),
]


# 켤 때(2026-12-17): 첫 인트로 그림을 앱보다 먼저 그린다(boot.js). 게임 층이 준비되면 ADG_BOOT()가 걷는다. 못 뜨면 다 읽은 8초 뒤에 저절로 걷는다
# 덮여 있는 동안 뒤 화면(.wrap)은 글자 배치를 미룬다(content-visibility) → 켜지는 시간이 줄어든다
BOOT = """<style id="game-boot">html[data-gboot]::after{content:"";position:fixed;inset:0;z-index:2147483646;background:#bfe6f0}html[data-gboot] .wrap{content-visibility:hidden}</style>
<script>(function(h){h.setAttribute("data-gboot","");var d=0;window.ADG_BOOT=function(){if(d)return;d=1;performance.mark("boot");h.removeAttribute("data-gboot");var e=document.getElementById("g-pre");e&&e.remove();try{window.AdeApp&&AdeApp.ready()}catch(x){}try{parent!==window&&parent.ADG_PRE_OFF&&parent.ADG_PRE_OFF()}catch(x){}};addEventListener("load",function(){setTimeout(ADG_BOOT,8000)})})(document.documentElement)</script>
"""
VIEW = '<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">'


def b64(p):
    return base64.b64encode(p.read_bytes()).decode()


def js(f):
    return (GAME / f).read_text(encoding="utf8").replace("</script", "<\\/script")


def art_js():
    """첫 그림에 필요한 것: 도트 그림 코드 · 걷기 그림 · 제목 그림(언어별, web/game/logo.json) · boot.js"""
    spr = json.dumps({k: "data:image/png;base64," + b64(GAME / "sprites" / f"{k}.png") for k in ("butter", "haeri", "naru")})
    return f'window.ADG_SPR={spr};window.ADG_LOGO={(GAME / "logo.json").read_text(encoding="utf8")};\n{js("art.js")}{js("boot.js")}'


# 시연 파일에서 앱 화면을 푸는 코드. 사진 · 영상은 한 덩어리(BIN)로 한 번만 감싸 두고, 열 때 조각(blob) 주소로 바꿔 넣는다
LOADER = """(function(){ const $=i=>document.getElementById(i), t=$("a-html").textContent.replace(/@@adg-s/g,"<"+"/script").replace(/@@adg-c/g,"<"+"!--");
  const b=atob($("a-bin").textContent), u=new Uint8Array(b.length); for(let i=0;i<b.length;i++) u[i]=b.charCodeAt(i);
  const all=new Blob([u]), url=JSON.parse($("a-idx").textContent).map(([a,z,m])=>URL.createObjectURL(all.slice(a,z,m)));
  $("app").srcdoc=t.replace(/@@adg-m(\\d+);/g,(_,i)=>url[i]); $("a-html").remove(); $("a-bin").remove(); })();"""


def early_body(f):
    """<body>를 큰 도로 자료(5MB) 앞으로 옮긴다. 실행 순서는 그대로이고, 앱(MainActivity의 Gated)이 첫 그림을 먼저 보여 줄 수 있다"""
    m = re.search(r"</head>\s*<body[^>]*>", f)
    i = f.index('<script id="road-data">')
    if not m or i > m.start():
        raise SystemExit("[멈춤] road-data 앞으로 <body>를 옮길 수 없다")
    return f[:i] + m[0] + "\n" + f[i:m.start()] + f[m.end():]


def pack(app, out):
    """시연 파일 하나로 묶기. 예전에는 사진을 두 번 감싸 63MB였다(2026-12-17 고침)"""
    blob, idx, seen = bytearray(), [], {}

    def take(m):
        k = m[0]
        if k not in seen:
            d = base64.b64decode(m[2] + "=" * (-len(m[2]) % 4))
            seen[k] = len(idx)
            idx.append([len(blob), len(blob) + len(d), m[1]])
            blob.extend(d)
        return f"@@adg-m{seen[k]};"

    if "@@adg-" in app:
        sys.exit("[멈춤] 앱 화면에 이미 @@adg- 표시가 있다")
    app = re.sub(r"data:(image/(?:jpeg|webp)|video/webm);base64,([A-Za-z0-9+/]{1500,}=*)", take, app)
    app = app.replace("</script", "@@adg-s").replace("<!--", "@@adg-c")
    f = (ROOT / "demo.html").read_text(encoding="utf8")
    old = '<iframe src="app/src/main/assets/www/index.html" title="어데GO 앱"></iframe>'
    if f.count(old) != 1 or f.count("</body>") != 1:
        sys.exit("[멈춤] demo.html의 iframe 줄을 못 찾음")
    icon = ROOT / "web/game/icon-192.png"
    f = f.replace("</head>", f'<link rel="icon" href="data:image/png;base64,{b64(icon)}">\n</head>')
    f = f.replace(old, f"""<iframe id="app" title="어데GO 앱"></iframe><div id="pre" style="position:absolute;z-index:1;left:14px;top:14px;width:390px;height:844px;border-radius:44px;overflow:hidden;background:#bfe6f0"></div>""")
    f = f.replace("</body>", f"""<script>{art_js()}
ADG_PRE(document.getElementById("pre")); window.ADG_PRE_OFF=()=>{{ const e=document.getElementById("pre"); e&&e.remove(); }};</script>
<script type="text/plain" id="a-idx">{json.dumps(idx)}</script>
<script type="text/plain" id="a-html">{app}</script>
<script type="text/plain" id="a-bin">{base64.b64encode(blob).decode()}</script>
<script>{LOADER}</script>
</body>""")
    out.write_text(f, encoding="utf8", newline="\n")
    print(f"{out.name}: {out.stat().st_size / 1e6:.1f}MB (사진 · 영상 {len(idx)}개)")


def ride(h):
    """환승 안내 화면(팀 원본)에 도트 그림을 붙인다. 그리는 한 줄만 바꾸고 나머지는 끝에 덧붙인다"""
    old = "art.innerHTML=fn(clamp(p))"
    if h.count(old) != 1 or "ADG_PIX" in h:
        sys.exit("[멈춤] 환승 안내 화면에서 그리는 줄을 찾지 못했다(또는 이미 붙어 있다)")
    h = h.replace(old, "window.ADG_ENV={config,state,miss,val,local,short,cjk,draw};if(window.ADG_PIX)ADG_PIX(kind,clamp(p));else " + old)
    i = h.rindex("</body>")
    return h[:i] + f'<style>{(GAME / "ride.css").read_text(encoding="utf8")}</style><script>\n{(GAME / "ride.js").read_text(encoding="utf8")}</script>' + h[i:]


def ride_demo(s):
    """시연 파일은 환승 안내 화면이 글(ADG_TG_HTML)로 들어 있다"""
    m = re.search(r'window\.ADG_TG_HTML=("(?:[^"\\]|\\.)*")', s)
    if not m:
        sys.exit("[멈춤] 시연 파일에 ADG_TG_HTML이 없다")
    return s[:m.start(1)] + json.dumps(ride(json.loads(m[1])), ensure_ascii=False).replace("<", "\\u003c") + s[m.end(1):]


def add(s):
    # 옛 첫 화면(글자 위 캐릭터 자리 맞추기)은 게임 인트로에 가려 안 보인다 → 켤 때 계산하지 않는다(2026-12-17)
    pf = "function perchFit(){\n"
    if s.count(pf) != 1:
        raise SystemExit("[멈춤] perchFit을 못 찾음")
    s = s.replace(pf, pf + "  if(window.ADG_SPR) return;\n")
    if MARK in s:
        sys.exit("[멈춤] 이미 게임 층이 들어 있다. 게임 층이 없는 파일을 넣는다")
    for old, new in HOOKS:
        if s.count(old) != 1:
            sys.exit(f"[멈춤] 한 번 있어야 할 글이 {s.count(old)}번 있음: {old[:60]}")
        s = s.replace(old, new)
    # 빠졌던 정류장·마을버스(web/game/bus.js). 이동 계산이 처음 돌기 전에 표에 더한다
    at = 'window.PUB_OF["청사포 다릿돌전망대"]=window.PUB_OF["다릿돌전망대"];\n})();\n'
    if s.count(at) != 1:
        sys.exit("[멈춤] 지역 파일을 넣을 자리를 찾지 못했다")
    s = s.replace(at, at + js("region.js"))
    at = "\nconst BUS_CACHE={};"
    if s.count(at) != 1:
        sys.exit("[멈춤] 버스 표를 넣을 자리를 찾지 못했다")
    s = s.replace(at, "\n" + (GAME / "bus.js").read_text(encoding="utf8") + "\n" + (GAME / "fix110.js").read_text(encoding="utf8") + "\n" + (GAME / "taxi.js").read_text(encoding="utf8") + at)   # v110: 걷는 거리 · 바뀐 정류장 이름 · 확인 안 된 역 번호
    # 감천 정류장은 이제 '감정초등학교'가 아니라 '감천문화마을.부산교육역사관'으로 나온다(설명 글은 두 곳에 똑같이 들어 있다)
    for old, new in (("사하구1-1을 타고 감정초등학교에서 내려", "사하구1-1을 타고 감천문화마을.부산교육역사관에서 내려"),
                     ("Saha-gu 1-1 to Gamjeong Elementary School", "Saha-gu 1-1 to Gamcheon Culture Village / Busan Education History Museum"),
                     ("在Gamjeong小学下车", "在甘川文化村·釜山教育历史馆下车"), ("カムジョン小学校下車", "甘川文化村・釜山教育歴史館下車")):
        if s.count(old) != 2:
            sys.exit(f"[멈춤] 감천 설명 글이 두 번이 아니라 {s.count(old)}번 있음: {old}")
        s = s.replace(old, new)
    s = patch(s)
    # v111(12-20): 지도 탭을 처음 열 때 지도 칸 크기가 정해지기 전에 '부산 전체' 핀 맞추기(fitPins)가 돌아, 백양산 숲 한가운데 14단계로 확대된 채 시작했다(핀도 안 보임). 크기가 잡힌 뒤 처음 한 번만 다시 맞춘다
    at = "if(showMap){initMap();updateItinerary();filter();requestAnimationFrame(()=>map?.invalidateSize());"
    if s.count(at) != 1:
        sys.exit("[멈춤] 지도 탭 여는 곳(showMap)을 찾지 못했다")
    s = s.replace(at, at + "if(map&&!map._adgFit){ map._adgFit=1; setTimeout(()=>{ if(!map||byId('map-view').hidden) return; map.invalidateSize(); if(!userMoved&&!selected&&mapMode()==='explore'){ const pts=visible.map(p=>p.coords), mr=byId('busan-map').getBoundingClientRect(), sb=byId('map-sidebar').getBoundingClientRect(), over=sb.width>=mr.width*.9?Math.max(0,mr.bottom-sb.top):0; if(pts.length) map.fitBounds(Leaf.latLngBounds(pts),{paddingTopLeft:[24,64],paddingBottomRight:[24,over+16],maxZoom:detailZoom(14),animate:false}); if(pts.length&&map.getZoom()<10) map.setZoomAround(Leaf.point(mr.width/2,(64+mr.height-over-16)/2),10,{animate:false}); } },350); }   /* 작은 화면에서 10단계보다 멀어지면 섬 마을 숲 그림이 사라져 빈 지도가 된다 → 10단계에서 멈춤 */   /* 아래 목록 시트에 가리지 않는 칸 안에 부산이 들어오게 */")
    # v111(12-20 지도 다시 보기): 영 · 중 · 일 실시간 안내의 한글 역 · 정류장 이름은 표지판과 맞춰 보라고 일부러 두는데, 설명 없이 굵게 나와 번역이 빠진 것처럼 보였다 → 앞에 작게 '표지판 글자' 표시
    at = 'if(ko) info+=`<span class="lg-ko" lang="ko">${html(ko)}</span>`;'
    if s.count(at) != 3:
        sys.exit(f"[멈춤] 실시간 안내의 한글 이름 줄이 3번이 아니라 {s.count(at)}번 있음")
    s = s.replace(at, 'if(ko) info+=`<span class="lg-ko" lang="ko">${G(\'\',\'<small lang="en">On signs</small>\',\'<small lang="zh">标牌上写</small>\',\'<small lang="ja">看板の表記</small>\')}${html(ko)}</span>`;')
    # 영 · 중 · 일 화면의 장소 창 링크는 구글 지도로 열리는데(placeURL 훅) 단추 이름은 'Kakao Map'으로 남아 있었다
    at = "<span>${T('카카오맵','Kakao Map')}</span>${EXT_IC}</a><a class=\"map-btn\" href=\"https://www.google.com/maps/dir/"
    if s.count(at) != 1:
        sys.exit(f"[멈춤] 장소 창 지도 링크 이름을 찾지 못했다({s.count(at)}번)")
    s = s.replace(at, at.replace("${T('카카오맵','Kakao Map')}", "${/google\\.com/.test(p.url||'')?T('구글 지도','Google Maps'):T('카카오맵','Kakao Map')}"))
    # v111(12-20 사용자 결정): 팀 자료의 '(설명 [확인 필요])' 꼬리표는 손님 화면에서 숨긴다(자료 속 chk 표시는 그대로)
    for at, to in (('(META[n].chk ? L(" (설명 [확인 필요])"," (description unverified)") : "")', '""'),
                   ("+(META[name].chk?' (설명 [확인 필요])':'')", ""),
                   ("+(META[name].chk?' (description unverified)':'')", ""),
                   ('${x.chk?L(" · 설명 [확인 필요]"," · description unverified"):""}', ""),
                   ("${h.chk?T(' · 설명 [확인 필요]',' · description unverified'):''}", ""),
                   ("미디어아트 상영 (지금 운영 시간 [확인 필요])", "미디어아트 상영 (지금 운영 시간은 현장에서 확인)")):
        if s.count(at) != 1:
            sys.exit(f"[멈춤] '확인 필요' 꼬리표 자리가 한 번이 아니라 {s.count(at)}번 있음: {at[:50]}")
        s = s.replace(at, to)
    # v111(12-20 사용자 결정): 맛집 줄의 '→ 믿음 점수 4.70'(영 trust · 중 信任分 · 일 信頼スコア)은 손님 화면에서 숨긴다. 고르는 계산(trustScore)은 그대로
    for at, to in ((" → 믿음 점수 ${trustScore(r).toFixed(2)}", ""),
                   (" reviews → trust ${trustScore(r).toFixed(2)} · Sign:", " reviews · Sign:"),
                   (r"\\ reviews\\ →\\ trust\\ ([\\s\\S]*?)\\ ·\\ Sign:", r"\\ reviews\\ ·\\ Sign:"),
                   ("评价{2}条 → 信任分{3} · 招牌：{4} · 地址：{5}{6}", "评价{2}条 · 招牌：{3} · 地址：{4}{5}"),
                   ("口コミ{2}件 → 信頼スコア{3} · 看板：{4} · 住所：{5}{6}", "口コミ{2}件 · 看板：{3} · 住所：{4}{5}"),
                   (" · 믿음 점수 ${trustScore(p).toFixed(2)}", ""),
                   (" · trust ${trustScore(p).toFixed(2)}", "")):
        if s.count(at) != 1:
            sys.exit(f"[멈춤] 믿음 점수 표시 자리가 한 번이 아니라 {s.count(at)}번 있음: {at[:50]}")
        s = s.replace(at, to)
    # v111(12-20 여행 기록 다시 보기): 중 · 일 미니홈피에서 별명 기본값 'Ade-GO traveller'와 오늘 기분('excited ♡' 등)이 영어로 남았고, 일본어 · 중국어 안내가 '이 휴대폰' 대신 '이 브라우저'라고 했다
    at = '"Trip Board":["旅行记录墙","旅の記録ボード"],'
    if s.count(at) != 1:
        sys.exit("[멈춤] 미니홈피 번역표 자리를 찾지 못했다")
    s = s.replace(at, at + '"Ade-GO traveller":["去哪GO旅行者","どこGO旅人"],"excited ♡":["心动 ♡","わくわく ♡"],"thrilled ★":["超兴奋 ★","ノリノリ ★"],"happy ♪":["幸福 ♪","しあわせ ♪"],"chill ~":["悠闲 ~","のんびり ~"],"hungry 🍜":["饿了 🍜","はらぺこ 🍜"],"tired ㅠ":["累了 💦","へとへと 💦"],"sea mood 🌊":["想看海 🌊","海気分 🌊"],')
    for at, to in (("在这个浏览器里做的行程", "在这部手机里做的行程"), ("このブラウザで作った旅", "このスマホで作った旅")):
        if s.count(at) != 2:
            sys.exit(f"[멈춤] '{at}'이 두 번이 아니라 {s.count(at)}번 있음")
        s = s.replace(at, to)
    # v111(12-20 지도 다시 보기 3): 지도 일정 목록 · 실시간 안내의 '명소 · 저녁' 꼬리말은 저장된 일정에 만든 때 언어로 박혀 있어서, 일본어로 짠 뒤 한국어로 바꾸면 '18:00 · 夕食'처럼 남았다 → 보여 줄 때 지금 언어로 다시 고친다
    at = "routeStops.push({p,q:it.q,day:di,gu:day.gu,kind:it.kind,t:it.t,label:it.label});"
    if s.count(at) != 1:
        sys.exit("[멈춤] 지도 일정 목록(syncRoute)의 꼬리말 자리를 찾지 못했다")
    s = s.replace(at, at.replace("label:it.label", 'label:(l=>{ if(typeof l!=="string") return l; for(const [k,e] of [["명소","Sight"],["맛집","Restaurant"],["카페","Cafe"],["점심","Lunch"],["저녁","Dinner"],["숙소","Stay"],["귀가","Return"],["☔ 비 피하기 카페","☔ Rainy-day cafe"]]){ const x=(typeof I18N_X!=="undefined"&&I18N_X[e])||[]; const h=window.ADG_HANT&&ADG_HANT.t?[x[0]&&ADG_HANT.t(x[0])]:[]; if(l===k||l===e||l===x[0]||l===x[1]||(h[0]&&l===h[0])) return L(k,e); } return l; })(it.label)'))
    # 도착 카드 '17:33에 나서면 다음 ○○(18:00)에 맞아요'가 그 시각이 이미 지났어도 나왔다(밤 12시에 '17:33에 나서면') → 지났으면 '지금 나서면 다음 ○○까지'
    at = "const go=pm-L0.min; tip=G(`${minClock(go)}에 나서면"
    if s.count(at) != 1:
        sys.exit("[멈춤] 도착 카드의 '나서면' 줄을 찾지 못했다")
    s = s.replace(at, "const go=pm-L0.min, nowM=(d=>d.getHours()*60+d.getMinutes())(new Date()); tip=nowM>go?G(`지금 나서면 다음 ${nameOf(nx.p)}까지`,`Head to ${nameOf(nx.p)} next`,`接下来去${nameOf(nx.p)}`,`次は${nameOf(nx.p)}へ`):G(`${minClock(go)}에 나서면")
    # 일 · 중 장소 창의 '길찾기' 단추가 'Directions'로 남았다(번역표에 없음)
    at = '"Google Maps": ["谷歌地图", "Googleマップ"],'
    if s.count(at) != 1:
        sys.exit(f"[멈춤] 번역표의 Google Maps 줄이 {s.count(at)}번 있음")
    s = s.replace(at, at + ' "Directions": ["路线", "経路"],')
    # v111(12-21 경로 다시 보기 3): 맛집 종류 20가지가 번역표(CAT_EN)에 없어 영 · 중 · 일 화면에 '삼겹살 · ★4.9'처럼 한글로 나왔다. '가게마다 달라요'의 영어도 중 · 일 번역이 없었다
    CATS = [("종교", "Religious site", "宗教场所", "宗教施設"), ("패밀리레스토랑", "Family restaurant", "家庭餐厅", "ファミリーレストラン"),
            ("일본식라면", "Japanese ramen", "日式拉面", "ラーメン"), ("관광명소", "Attraction", "景点", "観光スポット"), ("북카페", "Book café", "书店咖啡馆", "ブックカフェ"),
            ("레저/스포츠", "Leisure & sports", "休闲运动", "レジャー・スポーツ"), ("순대", "Sundae (Korean blood sausage)", "韩式血肠", "スンデ"),
            ("놀거리", "Things to do", "游玩", "遊び"), ("문화생활시설", "Culture venue", "文化设施", "文化施設"), ("기사식당", "Taxi drivers' diner", "司机食堂", "運転手食堂"),
            ("죽", "Rice porridge (juk)", "粥", "お粥"), ("쌈밥", "Ssambap (leaf wraps)", "包饭", "サムパプ"), ("해장국", "Haejangguk (hangover soup)", "解酒汤", "ヘジャンクク"),
            ("게,대게", "Crab", "螃蟹", "カニ"), ("추어", "Loach soup (chueotang)", "泥鳅汤", "ドジョウ汁"), ("해산물뷔페", "Seafood buffet", "海鲜自助", "シーフードビュッフェ"),
            ("삼겹살", "Pork belly (samgyeopsal)", "五花肉", "サムギョプサル"), ("직접 추가", "Added by you", "自己添加", "自分で追加"),
            ("스테이크,립", "Steak & ribs", "牛排·肋排", "ステーキ・リブ"), ("전통찻집", "Traditional tea house", "传统茶馆", "伝統茶房")]
    at = "const CAT_EN = {"
    if s.count(at) != 1:
        sys.exit("[멈춤] 맛집 종류 번역표(CAT_EN)를 찾지 못했다")
    s = s.replace(at, at + "".join(f'"{k}":"{e}",' for k, e, z, j in CATS))
    at = '"Google Maps": ["谷歌地图", "Googleマップ"],'
    if s.count(at) != 1:
        sys.exit("[멈춤] 번역표의 Google Maps 줄을 찾지 못했다(종류 번역)")
    s = s.replace(at, at + "".join(f' "{e}": ["{z}", "{j}"],' for k, e, z, j in CATS) + ' "varies by stall": ["各摊位不同", "店ごとに違います"], "varies by shop": ["各店不同", "店ごとに違います"],')
    # v111(12-21 뜨는 곳 다시 보기): 중 · 일 화면 해시태그가 영어로(#BurrataSandwich), '몇 일차에 넣을까요?' 창이 영어 + 'Closest駅移動'처럼 섞여 나왔다 → 네 언어
    tj = json.dumps(json.loads((ROOT / "web/game/hot-tags-cjk.json").read_text(encoding="utf8")), ensure_ascii=False)
    H4 = 'const H4=(k,e,z,j)=>state.lang==="zh"?z:state.lang==="ja"?j:LL(k,e);'
    for a, b in [
        ("(isKo()||!Array.isArray(it.te)?it.tg:it.te).map(", "(isKo()||!Array.isArray(it.te)?it.tg:(state.lang===\"zh\"||state.lang===\"ja\")?it.tg.map((t,i)=>(HOT_TJ[t]||[])[state.lang===\"zh\"?0:1]||it.te[i]||t):it.te).map("),
        ("const best=rows.slice().sort((a,b)=>a.extra-b.extra)[0];", "const best=rows.slice().sort((a,b)=>a.extra-b.extra)[0]; " + H4),
        ('${esc(LL(`‘${nm}’ 몇 일차에 넣을까요?`,`Which day for ‘${nm}’?`))}', '${esc(H4(`‘${nm}’ 몇 일차에 넣을까요?`,`Which day for ‘${nm}’?`,`把“${nm}”加到第几天？`,`「${nm}」を何日目に入れますか？`))}'),
        ('${LL("그날 장소들 사이에서 가장 덜 돌아가는 자리에 끼워요. 시각·이동은 다시 계산돼요.","It goes where it adds the least detour that day. Times and travel are recalculated.")}', '${H4("그날 장소들 사이에서 가장 덜 돌아가는 자리에 끼워요. 시각·이동은 다시 계산돼요.","It goes where it adds the least detour that day. Times and travel are recalculated.","会插在当天绕路最少的位置，时间和交通会重新计算。","その日いちばん遠回りにならない場所に入れます。時間と移動は計算し直します。")}'),
        ('${LL(`${r.i+1}일차`,`Day ${r.i+1}`)}', '${H4(`${r.i+1}일차`,`Day ${r.i+1}`,`第${r.i+1}天`,`${r.i+1}日目`)}'),
        ('${LL("넣기 →","Add →")}', '${H4("넣기 →","Add →","加入 →","入れる →")}'),
        ('${esc(LL(`가장 가까운 곳: ${SN_(r.near)} (직선 ${hotKm(r.km)})`,`Closest stop: ${SN_(r.near)} (${hotKm(r.km)})`))}', '${esc(H4(`가장 가까운 곳: ${SN_(r.near)} (직선 ${hotKm(r.km)})`,`Closest stop: ${SN_(r.near)} (${hotKm(r.km)})`,`最近的地点：${SN_(r.near)}（直线 ${hotKm(r.km)}）`,`いちばん近い場所：${SN_(r.near)}（直線 ${hotKm(r.km)}）`))}'),
        ('${LL("덜 돌아가요 · 추천","Least detour · suggested")}', '${H4("덜 돌아가요 · 추천","Least detour · suggested","绕路最少 · 推荐","遠回りが少ない · おすすめ")}'),
        ('🔥 ${LL("요즘 뜨는 곳","Trending")}</span><h3 id="dlgtitle">', '🔥 ${H4("요즘 뜨는 곳","Trending","热门地点","いま話題")}</span><h3 id="dlgtitle">')]:
        if s.count(a) != 1:
            sys.exit("[멈춤] 뜨는 곳 글이 1번이 아니라 %d번: %s" % (s.count(a), a[:60]))
        s = s.replace(a, b)
    at = "const best=rows.slice()"
    i = s.index("<script>")
    s = s[:i] + "<script>window.HOT_TJ=" + tj + ";</script>" + s[i:]
    # v111(12-21 뜨는 곳): '게시물 더 보기' 목록이 주소 꼬리('/p/DUKOryqAXSE/')로 나왔다 → '게시물 2 · 게시물 3'. 영어 'Map'은 무슨 지도인지 몰라 'Kakao Map'
    for a, b in [
        ('${esc(u.replace("https://www.instagram.com",""))}</a></li>`).join("")}', '${esc(state.lang==="zh"?`帖子 ${k+2}`:state.lang==="ja"?`投稿 ${k+2}`:LL(`게시물 ${k+2}`,`Post ${k+2}`))}</a></li>`).join("")}'),
        ('${extra.map(u=>`<li><a href="${esc(u)}"', '${extra.map((u,k)=>`<li><a href="${esc(u)}"'),
        ('it.ku?"🗺️ Map":"🗺️ Find on map")', 'it.ku?(state.lang==="zh"?"🗺️ Kakao地图":state.lang==="ja"?"🗺️ カカオマップ":"🗺️ Kakao Map"):"🗺️ Find on map")')]:
        if s.count(a) != 1:
            sys.exit("[멈춤] 뜨는 곳 글이 1번이 아니라 %d번: %s" % (s.count(a), a[:60]))
        s = s.replace(a, b)
    # v111(12-21 여행 기록 다시 보기): 중 · 일 화면 미니홈피 프로필 수정 · 공유 창 · 기록 줄이 영어였다. 중국어 '기록장' 탭은 버스 '타기(Board)' 번역 '乘车'로 나왔다
    LOGX = [("All areas", "全部街区", "全エリア"), ("Nickname", "昵称", "ニックネーム"), ("My character", "我的角色", "わたしのキャラ"), ("Today's mood", "今天的心情", "今日の気分"), ("About me (up to 3 lines)", "自我介绍（最多3行）", "自己紹介（3行まで）"),
            ("Saved in this phone only. No real names or contacts.", "只保存在这部手机里。请不要写真名和联系方式。", "このスマホにだけ保存されます。本名や連絡先は書かないでね。"),
            ("Off to see the Busan sea~", "去釜山看海啦~", "釜山の海を見に行こう~"),
            ("Send your minihompy to a friend", "把我的迷你小窝发给朋友", "ミニホムピを友だちに送る"), ("Send this post to a friend", "把这条发给朋友", "この投稿を友だちに送る"),
            ("Share from phone", "用手机分享", "スマホで共有"), ("KakaoTalk, Instagram, messages…", "KakaoTalk · Instagram · 短信等", "カカオトーク・Instagram・メッセージなど"),
            ("Instagram image", "Instagram 图片", "Instagram用の画像"), ("Saves your minihompy as a picture. Pick a shape", "把迷你小窝保存成图片，请选择形状", "ミニホムピを画像で保存します。形を選んでね"),
            ("Portrait", "竖版", "縦"), ("Phone layout · for Stories", "手机画面 · 适合快拍", "スマホ画面 · ストーリー用"), ("Landscape", "横版", "横"), ("PC layout · for posts", "电脑画面 · 适合帖子", "PC画面 · 投稿用"),
            ("For KakaoTalk, pick it in ‘Share from phone’ or paste the copied URL into a chat.", "KakaoTalk 请在“用手机分享”里选择，或复制网址贴到聊天室。", "カカオトークは「スマホで共有」で選ぶか、URLをコピーしてトークに貼ってね。"),
            ("⚡ Quick course", "⚡ 快速路线", "⚡ すぐコース")]
    at = '"Google Maps": ["谷歌地图", "Googleマップ"],'
    if s.count(at) != 1:
        sys.exit("[멈춤] 번역표의 Google Maps 줄을 찾지 못했다(기록)")
    s = s.replace(at, at + "".join(" %s: %s," % (json.dumps(e, ensure_ascii=False), json.dumps([z, j], ensure_ascii=False)) for e, z, j in LOGX))
    for a, b in [('const meta=[r.at, L(`${r.d.length}일`,`${r.d.length} day${r.d.length>1?"s":""}`)', 'const meta=[r.at, (typeof state!=="undefined"&&state.lang==="zh")?`${r.d.length}天`:(typeof state!=="undefined"&&state.lang==="ja")?`${r.d.length}日間`:L(`${r.d.length}일`,`${r.d.length} day${r.d.length>1?"s":""}`)')]:
        if s.count(a) != 1:
            sys.exit("[멈춤] 기록 글이 1번이 아니라 %d번: %s" % (s.count(a), a[:60]))
        s = s.replace(a, b)
    a = '${esc2(L("기록장","Board"))}'
    if s.count(a) < 2:
        sys.exit("[멈춤] 미니홈피 기록장 글을 찾지 못했다")
    s = s.replace(a, '${esc2((typeof state!=="undefined"&&state.lang==="zh")?"记录墙":L("기록장","Board"))}')
    # v111(12-21 경로 다시 보기): 휴관일 · 운영 시간 알림이 이름이 '처음 나오는' 카드에 붙었다. 자갈치시장 카드의 '비 오면? 실내 플랜 B'에 부산영화체험박물관이 적혀 있어 박물관 월요일 휴관 알림이 자갈치시장 카드에 들어갔다 → 카드 머리(이름 줄)로 찾는다
    a = "lis.find(x=>x.textContent.includes(it.name))"
    if s.count(a) != 2:
        sys.exit("[멈춤] 휴관 · 운영 시간 카드 찾기가 2번이 아니라 %d번" % s.count(a))
    s = s.replace(a, "(lis.find(x=>(x.querySelector('.li-head')||x).textContent.includes(it.name))||lis.find(x=>!x.querySelector('.li-head')&&x.textContent.includes(it.name)))")
    # v111(12-21 여행 기록 다시 보기): 기록장 글 줄이 중 · 일에서 '2 days', '10駅移動 · 10站'(버스 '정거장' 번역이 붙음), 장소 이름은 영어로 나왔다
    ZJ = '(typeof state!=="undefined"&&state.lang)'
    for a, b, n in [
        ('state.lang==="ko"?x[2]:(x[3]||x[2])', 'state.lang==="ko"?x[2]:(typeof SN==="function"&&typeof META!=="undefined"&&META[x[2]]?SN(x[2]):(x[3]||x[2]))', 4),
        ('L(`${stops}곳`,`${stops} stops`)', '(' + ZJ + '==="zh"?`${stops}个地点`:' + ZJ + '==="ja"?`${stops}か所`:L(`${stops}곳`,`${stops} stops`))', 1),
        ('return [L(`${r.d.length}일`,`${r.d.length} day${r.d.length>1?"s":""}`)', 'return [(' + ZJ + '==="zh"?`${r.d.length}天`:' + ZJ + '==="ja"?`${r.d.length}日間`:L(`${r.d.length}일`,`${r.d.length} day${r.d.length>1?"s":""}`))', 1)]:
        if s.count(a) != n:
            sys.exit("[멈춤] 기록장 글 줄이 %d번이 아니라 %d번: %s" % (n, s.count(a), a[:50]))
        s = s.replace(a, b)
    # v111: 위치를 못 받은 실시간 안내는 '바로 코스 받기'에서 고른 출발 기준(서면역 · 해운대역 등)에서 길을 그린다. 고른 게 없으면 원래대로 부산역(game.js의 ADG_FROM). 지도 코드(map_hooks)가 들어간 뒤라 여기서 바꾼다
    at = "const c=stCoordOf('부산역'); return c?{c,n:['부산역','Busan Station']}:null;"
    if s.count(at) != 1:
        sys.exit("[멈춤] 실시간 안내의 출발 기준(autoFrom)을 찾지 못했다")
    s = s.replace(at, "const F=window.ADG_FROM&&ADG_FROM(); if(F) return F; " + at)
    pre = f'\n<script id="game-art">{art_js()}\ntry{{if(!(parent!==window&&parent.ADG_PRE_OFF)){{performance.mark("pre0");const e=ADG_PRE(document.documentElement);performance.mark("pre1");e.style.position="fixed";requestAnimationFrame(()=>requestAnimationFrame(()=>{{performance.mark("pre2");try{{window.AdeApp&&AdeApp.ready()}}catch(x){{}}}}))}}}}catch(x){{console.error("pre",x)}}</script>\n'
    font = "".join(f'@font-face{{font-family:"Galmuri11";font-weight:{w};src:url(data:font/woff2;base64,{b64(GAME / f)}) format("woff2");font-display:swap}}\n'
                   for f, w in (("Galmuri11.woff2", 400), ("Galmuri11-Bold.woff2", 700)))
    ars = json.dumps(json.loads((ROOT / "web/numbers.json").read_text(encoding="utf8"))["ars"])   # 정류장 번호(기준 파일보다 새것)
    # 도트 글꼴: Galmuri 2.40.3 (SIL OFL 1.1, web/game/Galmuri-LICENSE.txt)
    tail = f'{MARK}\n<style id="game-style">\n{font}{(GAME / "game.css").read_text(encoding="utf8")}</style>\n<script id="game-map">\n{js("track.js")}{js("map.js")}Object.assign(BUS_ARS,{ars});</script>\n<script id="game-music">\n{js("music.js")}</script>\n<script id="game-trail">\nwindow.ADG_HANT_TAB={(GAME / "hant.json").read_text(encoding="utf8")};\n{js("help.js")}{js("voice.js")}{js("trail.js")}{js("life.js")}</script>\n<script id="game-js">\n{js("theme.js")}{js("game.js")}</script>\n'
    i = s.rindex("</body>")
    s = s[:i] + tail + s[i:]
    if s[:300].count("<head>") != 1:
        sys.exit("[멈춤] 시작 덮개를 넣을 <head>를 찾지 못했다")
    s = s.replace("<head>", "<head>" + BOOT, 1)
    if s.count(VIEW) != 1:
        sys.exit("[멈춤] 첫 그림을 넣을 자리(viewport)를 찾지 못했다")
    s = s.replace(VIEW, VIEW + pre, 1)   # 화면 폭이 정해진 뒤라야 크기를 바로 잰다
    s = strip_sources(s)   # 화면 속 출처를 지운다(no_source.py)
    # v111(12-21): 시장 영업 시간 메모 '가게마다 달라요'가 중 · 일 화면에 영어로 나왔다(두 언어만 넘김) → 네 언어
    for a, b in [('"varies by stall"]', '"varies by stall","各摊位不同","店ごとに違います"]'), ('"varies by shop"]', '"varies by shop","各店不同","店ごとに違います"]'), ("M(c.note[0],c.note[1])", "M(c.note[0],c.note[1],c.note[2],c.note[3])")]:
        if s.count(a) < 1:
            sys.exit("[멈춤] 영업 시간 메모를 찾지 못했다: " + a)
        s = s.replace(a, b)
    return s


def main():
    kind, src = sys.argv[1], Path(sys.argv[2])
    if kind == "pack":   # 앱 화면(demo의 네 번째 값으로 나온 파일)을 고친 뒤 다시 묶기: pack app.html demo.html
        pack(src.read_text(encoding="utf8"), Path(sys.argv[3]))
        return
    if kind == "www":
        src.write_text(early_body(add(src.read_text(encoding="utf8"))), encoding="utf8", newline="\n")
        t = src.with_name("transfer-guide.html")
        t.write_text(ride(t.read_text(encoding="utf8")), encoding="utf8", newline="\n")
        print("ok", src)
        return
    out = Path(sys.argv[3])
    if out.resolve() == src.resolve():
        sys.exit("[멈춤] 원본 시연 파일에 덮어쓰지 않는다")
    d = src.read_text(encoding="utf8")
    m = re.search(r'const APP="([^"]+)"', d)
    app = add(ride_demo(base64.b64decode(m[1]).decode("utf8")))
    # 시연용 휴대폰 틀의 카메라 구멍만큼 위쪽을 비운다(실제 앱은 안드로이드가 --sa-top을 준다)
    app = app.replace('<style id="game-style">', '<style>html.g-on{--sa-top:34px}</style>\n<style id="game-style">', 1)
    if len(sys.argv) > 4:
        Path(sys.argv[4]).write_text(app, encoding="utf8", newline="\n")   # 확인용: 휴대폰 틀 없는 앱 화면
    pack(app, out)


main()
