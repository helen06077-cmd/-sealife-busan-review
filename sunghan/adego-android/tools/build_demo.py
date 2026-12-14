"""시연용 파일 하나 만들기: 휴대폰 틀 + 앱 화면을 '한 파일'에 모두 담는다.
사용: python -X utf8 tools/build_demo.py "출력.html"   (먼저 tools/build_web.py로 assets/www를 만들어 둘 것)
 - 사진·글꼴·영상(m/ 폴더)을 다시 글자(data:)로 넣고, 앱 HTML 전체를 base64로 감싸 틀 안 iframe(srcdoc)에 넣는다.
 - 그래서 다른 노트북(맥 Safari 포함)에서 폴더 없이 파일 하나만 열어도 나온다. 내 PC 파일 읽기 제한(file://)에 걸리지 않는다."""
import base64, json, re, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
www = ROOT / "app/src/main/assets/www"
out = Path(sys.argv[1])
MIME = {"jpg": "image/jpeg", "webp": "image/webp", "png": "image/png", "gif": "image/gif", "webm": "video/webm", "woff2": "font/woff2"}
s = (www / "index.html").read_text(encoding="utf8")


def inline(m):
    f = www / "m" / m[1]
    return f"data:{MIME[m[2]]};base64," + base64.b64encode(f.read_bytes()).decode()


s, n = re.subn(r"\bm/([0-9a-f]{14}\.(jpg|webp|png|gif|webm|woff2))\b", inline, s)
left = re.findall(r"\bm/[0-9a-f]{14}\.\w+", s)
if left:
    sys.exit(f"[멈춤] 못 넣은 파일: {left[:3]}")
# 환승 안내 그림(transfer-guide.html)도 안에 넣는다. 시연 파일 옆에는 이 파일이 없어서 '파일이 삭제되었을 수 있음' 오류가 떴다(v104에서 고침)
guide = re.sub(r"\bm/([0-9a-f]{14}\.(jpg|webp|png|gif|webm|woff2))\b", inline, (www / "transfer-guide.html").read_text(encoding="utf8"))
mark = '<script id="app-ui">'
if s.count(mark) != 1 or guide.count("<head>") != 1:
    sys.exit("[멈춤] 환승 안내 그림을 넣을 자리를 못 찾음")
# srcdoc 화면에서는 주소 바꾸기(replaceState)가 막혀 오류가 나므로 조용히 넘긴다
s = s.replace(mark, "<script>window.ADG_TG_HTML=" + json.dumps(guide, ensure_ascii=False).replace("<", "\\u003c")
              + ";(()=>{const r=history.replaceState.bind(history);history.replaceState=(...a)=>{try{r(...a)}catch(e){}}})();</script>\n" + mark)
app = base64.b64encode(s.encode("utf8")).decode()

frame = (ROOT / "demo.html").read_text(encoding="utf8")
frame = frame.replace('<iframe src="app/src/main/assets/www/index.html" title="어데GO 앱"></iframe>',
                      '<iframe id="app" title="어데GO 앱"></iframe><p id="wait">어데GO 여는 중…</p>')
if 'id="app"' not in frame:
    sys.exit("[멈춤] demo.html의 iframe 줄을 못 찾음")
frame = frame.replace("</style>", "  #wait{position:absolute;left:0;right:0;top:45%;margin:0;text-align:center;color:#6b4a35;font-weight:700;z-index:-1}\n</style>")
frame = frame.replace("</body>", f"""<script>
/* 앱 화면 전체(base64)를 풀어 iframe에 넣는다. srcdoc이라 폴더·파일 읽기 권한이 필요 없다 */
const APP="{app}";
(function(){{ const b=atob(APP), u=new Uint8Array(b.length); for(let i=0;i<b.length;i++) u[i]=b.charCodeAt(i);
  document.getElementById("app").srcdoc=new TextDecoder().decode(u); }})();
</script>
</body>""")
out.write_text(frame, encoding="utf8", newline="\n")
print(f"{out.name}: {out.stat().st_size / 1e6:.1f}MB, 파일 {n}곳을 안에 넣음")
