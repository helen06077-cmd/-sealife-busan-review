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
    # 갈림길(trail.js): 장소 하나를 바꿔도 다녀온 순서를 잃지 않게 하고, 지금 몇 번째인지 알려 준다
    ("if(s&&s.sig===sig&&Number.isInteger(s.done)) routeDone=Math.min(Math.max(s.done,0),routeStops.length);}catch{}", "if(s&&s.sig===sig&&Number.isInteger(s.done)) routeDone=Math.min(Math.max(s.done,0),routeStops.length);}catch{}\n      if(window.ADG_KEEP!=null){ routeDone=Math.min(window.ADG_KEEP,routeStops.length); window.ADG_KEEP=null; saveRoute(); }"),
    ("window.ADG_LOC={navOn:", "window.ADG_LOC={stops:()=>routeStops,done:()=>routeDone,navOn:"),
    # 게임 층이 쓰는 손잡이
    ('window.appBack=()=>{\n', '''window.ADG_APP={go,wzGo,wzPaint,resultModel,ARR,CC,WALK,setLang,
  ride(){ let o=$("a-tgbig"); if(!o){ o=document.createElement("div"); o.id="a-tgbig"; o.setAttribute("role","dialog"); o.setAttribute("aria-modal","true"); B.appendChild(o); o.addEventListener("click",e=>{ if(e.target.closest("[data-tg=close]")) tgClose(); }); }
    o.innerHTML=`<button type="button" class="tg-close" data-tg="close">✕ ${M("닫기","Close","关闭","閉じる")}</button><iframe title="${M("환승 안내","Transfer guide","换乘指南","乗り換え案内")}"></iframe>`;
    const f=o.querySelector("iframe"), l=state.lang; f.addEventListener("load",()=>{ const a=tgApi(f); if(a) a.setLanguage(l); }); tgLoad(f,0); o.hidden=false; TG.big=o; },
  rideClose:tgClose,repaint:paintTabs};
window.appBack=()=>{
'''),
]


# 새 인트로의 첫 그림이 나올 때까지 화면을 하늘색으로 덮는다. 게임 층이 못 뜨면 다 읽은 8초 뒤에 저절로 걷는다
BOOT = """<style id="game-boot">html[data-gboot]::after{content:"";position:fixed;inset:0;z-index:2147483647;background:#bfe6f0}</style>
<script>(function(h){h.setAttribute("data-gboot","");var d=0;window.ADG_BOOT=function(){if(d)return;d=1;h.removeAttribute("data-gboot");try{window.AdeApp&&AdeApp.ready()}catch(e){}};addEventListener("load",function(){setTimeout(ADG_BOOT,8000)})})(document.documentElement)</script>
"""


def b64(p):
    return base64.b64encode(p.read_bytes()).decode()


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
    if MARK in s:
        sys.exit("[멈춤] 이미 게임 층이 들어 있다. 게임 층이 없는 파일을 넣는다")
    for old, new in HOOKS:
        if s.count(old) != 1:
            sys.exit(f"[멈춤] 한 번 있어야 할 글이 {s.count(old)}번 있음: {old[:60]}")
        s = s.replace(old, new)
    # 빠졌던 정류장·마을버스(web/game/bus.js). 이동 계산이 처음 돌기 전에 표에 더한다
    at = "\nconst BUS_CACHE={};"
    if s.count(at) != 1:
        sys.exit("[멈춤] 버스 표를 넣을 자리를 찾지 못했다")
    s = s.replace(at, "\n" + (GAME / "bus.js").read_text(encoding="utf8") + at)
    # 감천 정류장은 이제 '감정초등학교'가 아니라 '감천문화마을.부산교육역사관'으로 나온다(설명 글은 두 곳에 똑같이 들어 있다)
    for old, new in (("사하구1-1을 타고 감정초등학교에서 내려", "사하구1-1을 타고 감천문화마을.부산교육역사관에서 내려"),
                     ("Saha-gu 1-1 to Gamjeong Elementary School", "Saha-gu 1-1 to Gamcheon Culture Village / Busan Education History Museum"),
                     ("在Gamjeong小学下车", "在甘川文化村·釜山教育历史馆下车"), ("カムジョン小学校下車", "甘川文化村・釜山教育歴史館下車")):
        if s.count(old) != 2:
            sys.exit(f"[멈춤] 감천 설명 글이 두 번이 아니라 {s.count(old)}번 있음: {old}")
        s = s.replace(old, new)
    s = patch(s)
    font = "".join(f'@font-face{{font-family:"Galmuri11";font-weight:{w};src:url(data:font/woff2;base64,{b64(GAME / f)}) format("woff2");font-display:swap}}\n'
                   for f, w in (("Galmuri11.woff2", 400), ("Galmuri11-Bold.woff2", 700)))
    spr = json.dumps({k: "data:image/png;base64," + b64(GAME / "sprites" / f"{k}.png") for k in ("butter", "haeri", "naru")})
    ars = json.dumps(json.loads((ROOT / "web/numbers.json").read_text(encoding="utf8"))["ars"])   # 정류장 번호(기준 파일보다 새것)
    js = lambda f: (GAME / f).read_text(encoding="utf8").replace("</script", "<\\/script")
    # 도트 글꼴: Galmuri 2.40.3 (SIL OFL 1.1, web/game/Galmuri-LICENSE.txt)
    tail = f'{MARK}\n<style id="game-style">\n{font}{(GAME / "game.css").read_text(encoding="utf8")}</style>\n<script id="game">window.ADG_SPR={spr};\n{js("art.js")}</script>\n<script id="game-map">\n{js("track.js")}{js("map.js")}Object.assign(BUS_ARS,{ars});</script>\n<script id="game-music">\n{js("music.js")}</script>\n<script id="game-trail">\n{js("trail.js")}</script>\n<script id="game-js">\n{js("game.js")}</script>\n'
    i = s.rindex("</body>")
    s = s[:i] + tail + s[i:]
    if s[:300].count("<head>") != 1:
        sys.exit("[멈춤] 시작 덮개를 넣을 <head>를 찾지 못했다")
    s = s.replace("<head>", "<head>" + BOOT, 1)
    return strip_sources(s)   # 화면 속 출처를 지운다(no_source.py)


def main():
    kind, src = sys.argv[1], Path(sys.argv[2])
    if kind == "www":
        src.write_text(add(src.read_text(encoding="utf8")), encoding="utf8", newline="\n")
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
    d = d[:m.start(1)] + base64.b64encode(app.encode("utf8")).decode() + d[m.end(1):]
    out.write_text(d, encoding="utf8", newline="\n")
    print(f"{out.name}: {out.stat().st_size / 1e6:.1f}MB")


main()
