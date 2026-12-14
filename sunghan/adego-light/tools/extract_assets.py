"""한 파일짜리 초안 HTML을 가벼운 index.html + assets/ 로 나눈다. 원본은 고치지 않는다.

사용(sunghan/adego-light 폴더에서):
    python -X utf8 tools/extract_assets.py "../../jiwon/busan-routes_초안_v100.html"

1. Base64 그림 · 글꼴 · 영상 → assets/img, fonts, video (같은 파일은 한 번만)
2. 2KB 넘는 <script> → assets/js (순서와 실행 시점은 그대로)
3. 블로그 사진 → assets/blog (.gitignore로 Git에서 뺌. 없으면 초안의 예비 그림이 나온다)
찾을 글이 없거나 index.html이 500KB를 넘으면 멈춘다.
"""
import base64, hashlib, re, shutil, sys
from pathlib import Path

LIMIT = 500 * 1000
ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "assets"
KIND = {"image/webp": ("img", "webp"), "image/jpeg": ("img", "jpg"), "image/png": ("img", "png"), "image/gif": ("img", "gif"),
        "font/woff2": ("fonts", "woff2"), "video/webm": ("video", "webm")}
DATA = re.compile(r"data:(%s);base64,([A-Za-z0-9+/=]{1500,})" % "|".join(map(re.escape, KIND)))


def extract(text, folder=None):
    def one(m):
        raw = base64.b64decode(m[2], validate=True)
        sub, ext = KIND[m[1]]
        f = OUT / (folder or sub) / f"{hashlib.sha1(raw).hexdigest()[:12]}.{ext}"
        f.parent.mkdir(parents=True, exist_ok=True)
        f.write_bytes(raw)
        return f.relative_to(ROOT).as_posix()
    return DATA.sub(one, text)


def swap(text, old, new):
    if text.count(old) != 1:
        sys.exit(f"[멈춤] 한 번 있어야 할 글이 {text.count(old)}번 있음: {old[:70]}")
    return text.replace(old, new)


def write_js(name, code):
    f = OUT / "js" / name
    f.parent.mkdir(parents=True, exist_ok=True)
    f.write_text(code, encoding="utf8", newline="\n")


src = Path(sys.argv[1])
s = src.read_text(encoding="utf8")
shutil.rmtree(OUT, ignore_errors=True)

# 블로그 사진: 따로 모은다. 본문에는 빈 목록만 남고, assets/blog/blog-of.js가 있으면 먼저 채워져 있다
BLOG = re.compile(r"^(?:window\.BLOG_OF=|Object\.assign\(window\.BLOG_OF,).*$", re.M)
blog = BLOG.findall(s)
if len(blog) != 3:
    sys.exit(f"[멈춤] 블로그 사진 줄이 3개여야 하는데 {len(blog)}개")
blog_js = extract("\n".join(blog), "blog")
(OUT / "blog" / "blog-of.js").write_text(blog_js + "\n", encoding="utf8", newline="\n")
first = iter(["window.BLOG_OF=window.BLOG_OF||{};", "", ""])
s = BLOG.sub(lambda m: next(first), s)

s = extract(s)

# 스토리 캡처용 html2canvas(199KB): 공유 창에서 누를 때만 파일로 불러온다
H2C = re.compile(r'<script type="text/plain" id="h2c-src">(.*?)</script>', re.S)
bodies = [m for m in H2C.finditer(s) if len(m[1]) > 100000]
if len(bodies) != 1:
    sys.exit("[멈춤] html2canvas 칸을 못 찾음")
write_js("html2canvas.js", "(function(define,exports,module){\n" + bodies[0][1] + "\n}).call(window);\n")
s = s[:bodies[0].start()] + s[bodies[0].end():]
s = swap(s, 'const el=document.getElementById("h2c-src"); if(!el) return res(null);',
         'const el=document.createElement("script"); el.src="assets/js/html2canvas.js";')
s = swap(s, 'try{ (new Function("define","exports","module",el.textContent)).call(window); }catch(e){}',
         'el.onload=()=>res(window.html2canvas||null); el.onerror=()=>{ h2cP=null; res(null); }; document.head.appendChild(el);')
s = swap(s, "\n    res(window.html2canvas||null); }));", "\n    }));")

# 큰 스크립트를 파일로. 주석과 스크립트 안 글은 건너뛰도록 앞에서부터 차례로 읽는다
no = 0
def script(m):
    global no
    if m[1] is None or "src=" in m[1] or "type=" in m[1] or len(m[2].encode()) < 2000:
        return m[0]
    no += 1
    i = re.search(r'id="([^"]+)"', m[1])
    name = f"{no:02d}-{i[1] if i else 'main'}.js"
    write_js(name, m[2].strip("\n") + "\n")
    tag = f'<script{m[1]} src="assets/js/{name}"></script>'
    if "window.BLOG_OF=window.BLOG_OF||{};" in m[2]:
        tag = '<script src="assets/blog/blog-of.js"></script>\n' + tag
    return tag
s = re.sub(r"<!--.*?-->|<style\b[^>]*>.*?</style>|<script\b([^>]*)>(.*?)</script>", script, s, flags=re.S)

(ROOT / "index.html").write_text(s, encoding="utf8", newline="\n")
size = (ROOT / "index.html").stat().st_size
left = len(re.findall(r";base64,[A-Za-z0-9+/=]{200,}", s))
print(f"원본 {src.stat().st_size/1e6:.1f}MB → index.html {size/1000:.0f}KB, 남은 Base64 {left}개")
for d in sorted(p for p in OUT.iterdir()):
    fs = list(d.iterdir())
    print(f"  assets/{d.name}: {len(fs)}개, {sum(f.stat().st_size for f in fs)/1e6:.1f}MB")
if size > LIMIT or left:
    sys.exit(f"[멈춤] 목표({LIMIT//1000}KB 이하, Base64 0개)를 못 맞춤")
