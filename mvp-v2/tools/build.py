"""팀 MVP v2 만들기: 앱 v105 + 혜빈 기록장 → mvp-v2/
사용(저장소 맨 위에서): python -X utf8 mvp-v2/tools/build.py

1. 웹 초안 v100에서 블로그 사진을 뺀다(저작권)
2. 앱의 tools/build_web.py를 임시 폴더에서 돌려 앱 화면을 만든다
3. 큰 스크립트를 assets/js/로 나누고, 휴대폰 앱에만 맞던 곳을 웹에 맞게 바꾼다
4. '여행 기록'을 board/(혜빈 기록장)로 잇는다
팀원 폴더는 읽기만 한다. 바꿀 글을 못 찾거나 크기 · 블로그 사진 · DB 주소 점검에 걸리면 멈춘다.
index.html · transfer-guide.html · m/ · assets/ · board/ 는 이 명령이 새로 만든다. 손으로 고치지 않는다."""
import re, shutil, subprocess, sys, tempfile
from pathlib import Path

OUT = Path(__file__).resolve().parent.parent
REPO = OUT.parent
DRAFT = REPO / "jiwon/busan-routes_초안_v100.html"
APP = REPO / "sunghan/adego-android"
BOARD = REPO / "hyebeen/mvp-v2"
TEAM = Path(__file__).resolve().parent / "team.js"
DB = Path(__file__).resolve().parent / "db.js"   # 기록장 Supabase 연결 (설정은 mvp-v2/config.js, git에 안 올림)
LIMIT = 500 * 1000


def swap(text, old, new):
    if text.count(old) != 1:
        sys.exit(f"[멈춤] 한 번 있어야 할 글이 {text.count(old)}번 있음: {old[:70]}")
    return text.replace(old, new)


def swap_re(text, pattern, new):
    text, n = re.subn(pattern, lambda m: new, text, flags=re.S)
    if n != 1:
        sys.exit(f"[멈춤] 한 번 있어야 할 곳이 {n}번 있음: {pattern[:70]}")
    return text


def save(path, text):
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(text, encoding="utf8", newline="\n")


# 1 · 2. 블로그 사진 줄 3개를 빈 목록으로 바꾼 초안으로 앱 화면을 만든다
draft = DRAFT.read_text(encoding="utf8")
first = iter(["window.BLOG_OF={};", "", ""])
draft, n = re.subn(r"^(?:window\.BLOG_OF=|Object\.assign\(window\.BLOG_OF,).*$", lambda m: next(first), draft, flags=re.M)
if n != 3:
    sys.exit(f"[멈춤] 블로그 사진 줄이 3개여야 하는데 {n}개")
with tempfile.TemporaryDirectory() as tmp:
    tmp = Path(tmp)
    save(tmp / "draft.html", draft)
    for d in ("web", "tools"):
        shutil.copytree(APP / d, tmp / "app" / d)
    subprocess.run([sys.executable, "-X", "utf8", str(tmp / "app/tools/build_web.py"), str(tmp / "draft.html")], check=True)
    www = tmp / "app/app/src/main/assets/www"
    s = (www / "index.html").read_text(encoding="utf8")
    guide = (www / "transfer-guide.html").read_text(encoding="utf8")
    for d in ("m", "assets", "board"):
        shutil.rmtree(OUT / d, ignore_errors=True)
    # 앱 화면이나 환승 그림이 실제로 부르는 파일만 가져온다
    used = set(re.findall(r"m/[0-9a-f]{14}\.\w+", s + guide))
    (OUT / "m").mkdir()
    for f in used:
        shutil.copy2(www / f, OUT / f)
save(OUT / "transfer-guide.html", guide)

# 3. 휴대폰 앱 → 웹
# v110 바로잡기(tools/fix110.js, 앱 게임판과 같은 파일): 걷기 실측 · 바뀐 정류장 이름 · 확인 안 된 역 번호.
# 이동 계산이 처음 돌기 전, 표(WALK_D · BUS_STOPS · STOP_TR · STN_NO)가 다 생긴 자리에 넣는다. 결과는 07-main.js 안에 들어간다
s = swap(s, "\nconst BUS_CACHE={};", "\n" + (Path(__file__).resolve().parent / "fix110.js").read_text(encoding="utf8") + "\nconst BUS_CACHE={};")
# 비워 둔 역 번호는 붙이지 않는다(안 그러면 영어 화면에 '(No. )'가 뜬다)
s = swap(s, "return (x.length?x:a).map(v=>v[1]).join('·'); }", "return (x.length?x:a).map(v=>v[1]).filter(Boolean).join('·'); }")
# 오시리아 안 '걷기만'도 15분 안일 때만(앱 v110과 같게). 안 그러면 국립부산과학관 → 용궁해물칼국수를 34분 걷기로 추천한다
s = swap(s, "  if(a&&b&&window.GJ_WALK&&GJ_WALK.has(a)&&GJ_WALK.has(b)){", "  if(walk.min<=WALK_OK&&a&&b&&window.GJ_WALK&&GJ_WALK.has(a)&&GJ_WALK.has(b)){")
# v110 택시는 손님이 고른다(tools/taxi.js, 앱 게임판과 같은 파일): 아이 · 어르신과 함께일 때 걷기가 10분 넘는 구간에
# 일정표 '🚕 택시로 가기' 단추만 보이고, 누른 구간만 택시로 계산한다. 일정표 · 시각 · 지도 · 실시간 안내가 모두 legPickRaw를 거친다
s = swap(s, "\nconst BUS_CACHE={};", "\n" + (Path(__file__).resolve().parent / "taxi.js").read_text(encoding="utf8") + "\nconst BUS_CACHE={};")
s = swap(s, "  /* v90: 기장군(오시리아) 장소끼리는 걷기만 */\n", '  /* v110: 아이 · 어르신과 함께면 걷기가 10분 넘는 구간(그냥 걷기, 또는 대중교통 앞뒤로 걷는 합)에 택시를 고를 수 있게 표시만 한다(바꾸는 건 손님, tools/taxi.js) */\n  if((state.type==="o"||state.type==="k")&&!g.hr){ const tw=g.rec==="walk"?walk.min:g.rec==="subway"?tripWalk(g.sub):g.rec==="bus"?tripWalk(g.bus):g.rec==="mix"?tripWalk(g.mix):g.rec==="stx"?tripWalk(g.stx):0; if(tw>10&&g.taxi&&g.taxi.min!=null) g.easyTaxi=1; }\n  /* v90: 기장군(오시리아) 장소끼리는 걷기만 */\n')
s = swap(s, "function legPickRaw(g,mv){\n", 'function legPickRaw(g,mv){\n  if(window.ADG_TX&&ADG_TX.on(g)) return ["taxi",g.taxi.min];   /* v110: 손님이 고른 택시 구간 */\n')
s = swap(s, "function legInfoPt(P,b){ const B=COORDS[b];", "function legInfoPt(P,b){ const g=legInfoPt0(P,b); if(g) g._to=b; return g; }\nfunction legInfoPt0(P,b){ const B=COORDS[b];")
s = swap(s, "function usedDetail(m,g,a,b){\n", 'function usedDetail(m,g,a,b){\n  if(m==="taxi"&&window.ADG_TX&&ADG_TX.on(g)) return ADG_TX.why(g);\n')
s = swap(s, '    + (used!=="walk"?`<div class="leg-detail">${esc(usedDetail(used,g,a,b))}</div>`:"")\n', '    + (used!=="walk"?`<div class="leg-detail">${esc(usedDetail(used,g,a,b))}</div>`:"")\n    + (window.ADG_TX?ADG_TX.btn(g,used):"")\n')
s = swap(s, '실내·체험 장소를 먼저 넣어요.","With <b>kids</b>: slower walking, and indoor and hands-on places come first.","有<b>儿童</b>同行：放慢步行速度，优先安排室内和体验场所。","<b>子ども</b>と一緒なので、歩く速さをゆっくりにして、屋内・体験スポットを先に入れます。")',
         '실내·체험 장소를 먼저 넣어요. 10분 넘게 걸어야 하는 구간에는 택시로 가는 단추를 보여 드려요.","With <b>kids</b>: slower walking, indoor and hands-on places first, and a taxi option wherever the walk is over 10 minutes.","有<b>儿童</b>同行：放慢步行速度，优先安排室内和体验场所，步行超过10分钟的路段可以选择改坐出租车。","<b>子ども</b>と一緒なので、歩く速さをゆっくりにして、屋内・体験スポットを先に入れ、10分以上歩く区間はタクシーも選べます。")')
# v110 '어르신과 함께'를 다시 보이게(앱 게임판 add_game.py와 같은 글): 동행 목록 · 저장된 인원 · 안내 글. 어르신이면 택시 단추도 나온다
s = swap(s, 'fam={ad:2,ch:fam.ch?1:0,se:0};',
         'fam={ad:2,ch:fam.ch?1:0,se:fam.se?1:0};')
s = swap(s, 'const rows=FAM_ROWS.filter(r=>r[0]==="ch").map(',
         'const rows=FAM_ROWS.filter(r=>r[0]==="ch"||r[0]==="se").map(')
s = swap(s, '계단·오르막이 많은 곳과 체험 활동은 빼요.","With <b>seniors</b>: slower walking, and we skip steep places and active experiences.","有<b>长者</b>同行：放慢步行速度，避开台阶多、坡陡的地方和体验活动。","<b>シニア</b>と一緒なので、歩く速さをゆっくりにして、階段・坂の多い場所や体験は外します。")',
         '계단·오르막이 많은 곳과 체험 활동은 빼요. 10분 넘게 걸어야 하는 구간에는 택시로 가는 단추를 보여 드려요.","With <b>seniors</b>: slower walking, no steep places or active experiences, and a taxi option wherever the walk is over 10 minutes.","有<b>长者</b>同行：放慢步行速度，避开台阶多、坡陡的地方和体验活动，步行超过10分钟的路段可以选择改坐出租车。","<b>シニア</b>と一緒なので、歩く速さをゆっくりにして、階段・坂の多い場所や体験は外し、10分以上歩く区間はタクシーも選べます。")')
s = swap(s, 'M("아이와 함께 가면 위에서 골라 주세요. 걷는 속도와 장소를 맞춰 줘요."',
         'M("아이나 어르신과 함께 가면 위에서 골라 주세요. 걷는 속도와 장소, 이동 방법을 맞춰 줘요."')
s = swap(s, '"Traveling with kids? Pick above and we\'ll adjust the pace and places.","如有儿童同行，请在上面选择，我们会调整步行速度和地点。","子どもと一緒なら上で選んでね。歩く速さと場所を合わせます。")',
         '"Traveling with kids or seniors? Pick above and we\'ll adjust the pace, places and rides.","如有儿童或长者同行，请在上面选择，我们会调整步行速度、地点和交通方式。","子どもやシニアと一緒なら上で選んでね。歩く速さ・場所・移動手段を合わせます。")')
s = swap(s, '<style id="app-style">', '<style id="app-style">\n:root{--sa-top:env(safe-area-inset-top,0px);--sa-bottom:env(safe-area-inset-bottom,0px);--sa-left:env(safe-area-inset-left,0px);--sa-right:env(safe-area-inset-right,0px)}')
for a, b in [("이 휴대폰", "이 브라우저"), ("this phone", "this browser"), ("휴대폰 설정의 앱 권한에서", "주소창의 사이트 설정에서"),
             ("in your phone's app permission settings", "in your browser's site settings")]:
    s = s.replace(a, b)
s = swap_re(s, r'<script id="bgm-js">.*?</script>\n?', "")   # 음악 파일이 저장소에 없다
s = swap(s, '<meta charset="utf-8">', '<meta charset="utf-8">\n<link rel="icon" href="data:,">')
# 날짜가 없는 일정(지난 날짜의 기록을 가져온 경우)에 오늘 날짜를 지어내지 않고 달만 보인다
s = swap(s, "function resDate(i){ ", "function resDate(i){ if(!state.start) return i?\"\":M(`${state.month}월`,`Month ${state.month}`,`${state.month}月`,`${state.month}月`); ")
s = swap(s, "dateText:n===1?resDate(0):", "dateText:n===1||!state.start?resDate(0):")
# ?empty=1 : 일정이 없는 화면 확인용
s = swap(s, "function resultModel(){\n  try{", "function resultModel(){\n  if(/[?&]empty=1(&|$)/.test(location.search)) return null;\n  try{")

# 4. 여행 기록: 앱 안 기록장과 DB 연결을 끄고 board/로 잇는다
s = swap_re(s, r'const SUPA=\{url:"[^"]+",key:"[^"]+"\};', 'const SUPA={url:"",key:""};   /* 팀 MVP v2: DB 없음. 기록장은 board/ */')
s = swap_re(s, r"const SRV=[^\n;]*;", "const SRV=false;")
s = swap(s, '$("triplog-btn").addEventListener("click",open);', 'window.ADG_TRIP={remember,apply,dec,enc,now:recNow};')
s = swap_re(s, r"\n  fromHash\(\);[^\n]*", "")
s = swap_re(s, r'<script type="text/plain" id="h2c-src">(?:(?!</script>).){100000,}?</script>\n?', "")   # 앱 안 기록장의 그림 공유에만 쓰던 것
s = swap(s, "window.appBack=()=>{", "window.ADG_STEP=wzGo;\nwindow.appBack=()=>{")
s = swap(s, '"移動時間は目安です")}</p>`;\n}', '"移動時間は目安です")}</p><button type="button" class="a-res-more" data-team="log">📒 ${M("여행 기록장에 남기기","Save to Trip Board","保存到旅行记录","旅の記録に残す")}</button>'
         '<div class="a-ai" data-team="ai-box"><label class="a-ai-l" for="a-ai-text">✨ ${M("이 일정, 왜 나에게 맞을까요?","Why does this plan suit me?","这个行程为什么适合我？","この旅程が合う理由")}</label>'
         '<textarea id="a-ai-text" maxlength="300" rows="2" placeholder="${M("예: 부모님이랑 많이 걷지 않고 싶어요","e.g. Traveling with parents, not too much walking","例：和父母一起，不想走太多路","例：両親と一緒で、あまり歩きたくない")}"></textarea>'
         '<small class="a-ai-n">${M("외부 AI로 보내니 이름 · 전화번호는 쓰지 마세요","This goes to an external AI. Please do not write names or phone numbers.","内容会发送给外部 AI，请不要写姓名或电话号码。","外部AIに送ります。名前や電話番号は書かないでください。")}</small>'
         '<button type="button" class="a-res-more" data-team="ai">${M("추천 이유 보기","See why","查看推荐理由","おすすめの理由を見る")}</button><div class="a-ai-out" aria-live="polite"></div></div>`;\n}')
i = s.rindex("</body>")
# 결과 화면의 '이 추천 저장'도 기록장과 같은 db.js · config.js로 trip_posts에 저장한다
s = s[:i] + '<script src="config.js"></script>\n<script src="assets/db.js"></script>\n' + f'<script id="team">\n{TEAM.read_text(encoding="utf8")}</script>\n' + s[i:]

# 큰 스크립트를 파일로. 주석과 <style> 안 글은 건너뛰도록 앞에서부터 차례로 읽는다
no = 0
def script(m):
    global no
    if m[1] is None or "src=" in m[1] or "type=" in m[1] or (len(m[2].encode()) < 2000 and 'id="team"' not in m[1]):
        return m[0]
    no += 1
    i = re.search(r'id="([^"]+)"', m[1])
    name = f"{no:02d}-{i[1] if i else 'main'}.js"
    save(OUT / "assets/js" / name, m[2].strip("\n") + "\n")
    return f'<script{m[1]} src="assets/js/{name}"></script>'
s = re.sub(r"<!--.*?-->|<style\b[^>]*>.*?</style>|<script\b([^>]*)>(.*?)</script>", script, s, flags=re.S)
save(OUT / "index.html", s)

shutil.copytree(BOARD, OUT / "board")
b = (BOARD / "index.html").read_text(encoding="utf8")
b = swap_re(b, r"/\* 돌아갈 앱:[^\n]*\nconst APP_DEFAULT=[^\n]*\nconst APP_URL=[^\n]*", '/* 돌아갈 앱: 팀 MVP v2에서는 바로 위 폴더의 index.html */\nconst APP_URL="../index.html";')
b = swap(b, '<meta charset="utf-8">', '<meta charset="utf-8">\n<link rel="icon" href="data:,">')
# 기록장 → Supabase trip_posts: 새 글 1건 저장 + '전체 글' 위에 최신 20건 (supabase/schema.sql)
shutil.copy2(DB, OUT / "board/assets/db.js")
shutil.copy2(DB, OUT / "assets/db.js")
b = swap(b, '<script src="./assets/test-posts.js"></script>', '<script src="../config.js"></script>\n<script src="./assets/db.js"></script>\n<script src="./assets/test-posts.js"></script>')
b = swap(b, '$("#app").innerHTML=html; window.scrollTo(0,0);', '$("#app").innerHTML=html; window.scrollTo(0,0); if(window.ADG_DBX) ADG_DBX.list(h);')
b = swap(b, '    const r=dec(ED.code), all=loadPosts(), now=new Date().toISOString();',
         '    if(!ED.id&&window.ADG_DBX&&ADG_DBX.on()&&textOf(body).length>ADG_DBX.MAX){ msg.textContent=L(`본문 글자는 ${ADG_DBX.MAX}자까지예요 (지금 ${textOf(body).length}자)`,`Text can be up to ${ADG_DBX.MAX} characters (now ${textOf(body).length})`); $("#e-body").focus(); return; }\n'
         '    const r=dec(ED.code), all=loadPosts(), now=new Date().toISOString();')
# 저장: DB 결과를 기다린 뒤(그동안 두 번 누름 막음) 성공하면 '전체 글'로 가서 갱신된 목록을 보이고, 꺼져 있거나 실패하면 예전처럼 글 화면으로
b = swap(b, 'document.addEventListener("submit",e=>{', 'document.addEventListener("submit",async e=>{')
b = swap(b, '  if(f.dataset.form==="ed"){\n', '  if(f.dataset.form==="ed"){\n    if(f.dataset.busy) return;\n')
b = swap(b, '''    if(!savePosts(all)) return;
    put(K.nick,nick); if(!ED.id) try{ localStorage.removeItem(K.draft); }catch(err){}
    toast(ED.id?L("고쳤어요","Saved"):L("기록장에 올렸어요!","Published!")); ED=null; location.hash="#post="+encodeURIComponent(id);''',
'''    if(!savePosts(all)) return;
    const isNew=!ED.id; let shared=false;
    if(isNew&&window.ADG_DBX&&ADG_DBX.on()){ f.dataset.busy="1"; msg.textContent=L("'모두의 기록'에 올리는 중…","Sharing…");
      try{ shared=await ADG_DBX.save({title,body:textOf(body),trip_code:ED.code||null}); }finally{ delete f.dataset.busy; msg.textContent=""; } }
    put(K.nick,nick); if(isNew) try{ localStorage.removeItem(K.draft); }catch(err){}
    toast(isNew?L("기록장에 올렸어요!","Published!"):L("고쳤어요","Saved")); ED=null; location.hash=shared?"":"#post="+encodeURIComponent(id);''')
save(OUT / "board/index.html", b)

# 점검
files = [f for f in OUT.rglob("*") if f.is_file()]
size = (OUT / "index.html").stat().st_size
CONF = {"config.js", "config.example.js"}   # DB 주소와 공개 키를 두는 곳
text = "".join(f.read_text(encoding="utf8") for f in files if f.suffix in (".html", ".js") and f.name not in CONF)
every = text + "".join(f.read_text(encoding="utf8") for f in files if f.name in CONF)
bad = []
if size > LIMIT: bad.append(f"index.html이 {size/1000:.0f}KB")
if re.search(r"base64,[A-Za-z0-9+/=]{1500,}", text): bad.append("Base64가 남음")
if "supabase.co" in text: bad.append("DB 주소가 config.js 밖에 남음")
def jwt_role(t):
    import base64, json
    try: return json.loads(base64.urlsafe_b64decode(t.split(".")[1] + "==")).get("role", "")
    except Exception: return ""
if re.search(r"sb_secret_[A-Za-z0-9]", every) or any(jwt_role(t) == "service_role" for t in re.findall(r"eyJ[\w-]+\.eyJ[\w-]+\.[\w-]+", every)):
    bad.append("비밀 키(secret · service_role)가 있음")
if any(f.stat().st_size > 10_000_000 for f in files): bad.append("10MB 넘는 파일이 있음")
# Gemini 키는 Vercel 환경변수에만 (api/ai.js는 process.env로 읽음)
if re.search(r"AIza[0-9A-Za-z_-]{20,}", every) or re.search(r"GEMINI_API_KEY\s*[:=]\s*[\"']\w", every): bad.append("Gemini 키 값이 있음")
# 키가 AIza로 시작하지 않을 수도 있어, 이 PC의 .env.local에 든 값과도 맞춰 본다 (값은 출력하지 않음)
env = OUT / ".env.local"
m = re.search(r"^[ \t]*GEMINI_API_KEY[ \t]*=[ \t]*[\"']?([^\s\"']{20,})", env.read_text(encoding="utf-8-sig"), flags=re.M) if env.exists() else None
if m and m[1] in every: bad.append(".env.local의 Gemini 키가 배포 파일에 있음")
print(f"index.html {size/1000:.0f}KB, 스크립트 {no}개, 그림 · 글꼴 {len(used)}개, 모두 {sum(f.stat().st_size for f in files)/1e6:.1f}MB")
if bad: sys.exit("[멈춤] " + " · ".join(bad))
