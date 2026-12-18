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
    # 여행 카드를 보낼 때 소개 글도 함께 간다(2026-12-17). 예전에는 그림만 갔다
    ('N.shareImage(await b64(d.files[0]),d.title||"어데GO"); return;', 'const im=await b64(d.files[0]); if(d.text&&N.shareImageText) N.shareImageText(im,d.title||"어데GO",d.text); else N.shareImage(im,d.title||"어데GO"); return;'),
    # 처음 온 20~30대 타겟(2026-12-17): 대표 명소에 점수를 더하고, 그곳에는 '검색 순위에 없어 직접 넣은 곳'을 붙이지 않는다(region.js)
    ('    if(pass && PASS[name]) score += ', '    if(a.icon) score += a.icon;\n    if(pass && PASS[name]) score += '),
    ('const cand=spots.filter(s=>s!==night && ', 'const cand=spots.filter(s=>s!==night && !s.a.dusk && '),
    ('if(s.a.manual) warn.push(', 'if(s.a.icon); else if(s.a.manual) warn.push('),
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
    ('function legInfoPt(P,b){ const B=COORDS[b]; if(!P||!B||!P.every(Number.isFinite)) return null; const r=ROAD_LIVE[\'@\'+P[0].toFixed(5)+\',\'+P[1].toFixed(5)+\'\\t\'+b+\'|f\']; return legCore(P,B,null,b,r&&r.d); }',
     'function legInfoPt(P,b){ const B=COORDS[b]; if(!P||!B||!P.every(Number.isFinite)) return null; const r=ROAD_LIVE[\'@\'+P[0].toFixed(5)+\',\'+P[1].toFixed(5)+\'\\t\'+b+\'|f\']; const g=legCore(P,B,null,b,r&&r.d); if(g) g._to=b; return g; }'),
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
    pre = f'\n<script id="game-art">{art_js()}\ntry{{if(!(parent!==window&&parent.ADG_PRE_OFF)){{performance.mark("pre0");const e=ADG_PRE(document.documentElement);performance.mark("pre1");e.style.position="fixed";requestAnimationFrame(()=>requestAnimationFrame(()=>{{performance.mark("pre2");try{{window.AdeApp&&AdeApp.ready()}}catch(x){{}}}}))}}}}catch(x){{console.error("pre",x)}}</script>\n'
    font = "".join(f'@font-face{{font-family:"Galmuri11";font-weight:{w};src:url(data:font/woff2;base64,{b64(GAME / f)}) format("woff2");font-display:swap}}\n'
                   for f, w in (("Galmuri11.woff2", 400), ("Galmuri11-Bold.woff2", 700)))
    ars = json.dumps(json.loads((ROOT / "web/numbers.json").read_text(encoding="utf8"))["ars"])   # 정류장 번호(기준 파일보다 새것)
    # 도트 글꼴: Galmuri 2.40.3 (SIL OFL 1.1, web/game/Galmuri-LICENSE.txt)
    tail = f'{MARK}\n<style id="game-style">\n{font}{(GAME / "game.css").read_text(encoding="utf8")}</style>\n<script id="game-map">\n{js("track.js")}{js("map.js")}Object.assign(BUS_ARS,{ars});</script>\n<script id="game-music">\n{js("music.js")}</script>\n<script id="game-trail">\nwindow.ADG_HANT_TAB={(GAME / "hant.json").read_text(encoding="utf8")};\n{js("help.js")}{js("voice.js")}{js("trail.js")}{js("life.js")}</script>\n<script id="game-js">\n{js("game.js")}</script>\n'
    i = s.rindex("</body>")
    s = s[:i] + tail + s[i:]
    if s[:300].count("<head>") != 1:
        sys.exit("[멈춤] 시작 덮개를 넣을 <head>를 찾지 못했다")
    s = s.replace("<head>", "<head>" + BOOT, 1)
    if s.count(VIEW) != 1:
        sys.exit("[멈춤] 첫 그림을 넣을 자리(viewport)를 찾지 못했다")
    s = s.replace(VIEW, VIEW + pre, 1)   # 화면 폭이 정해진 뒤라야 크기를 바로 잰다
    return strip_sources(s)   # 화면 속 출처를 지운다(no_source.py)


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
