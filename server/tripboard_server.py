"""어데GO 여행 기록장 서버 (내 PC용) · v97과 짝

- 추가 설치 없이 Python 3 표준 라이브러리만 쓴다.
- 실행:  python3 server/tripboard_server.py            → http://localhost:8797
         python3 server/tripboard_server.py --lan      → 같은 Wi-Fi의 휴대폰에서도 열림
- 화면:  busan-routes_초안_v97.html 한 파일만 내보낸다(저장소의 다른 파일·raw/ 후기는 내보내지 않음).
- API:   GET  /api/posts   최근 글 60개(새 글 먼저)
         POST /api/posts   새 글 {nick, title, body, code, route} → {id}
         고치기·지우기는 없다(Firestore 규칙과 같음). 지울 글은 server/data/tripPosts.json에서 직접 지운다.
- 저장:  server/data/tripPosts.json (git에 올리지 않음, .gitignore)
- 받는 것: 별명(20자) · 제목(80자) · 후기(3000자) · 기록 코드(AGO1:…) · 구 목록(200자). 올린 시각은 서버가 붙인다.
  사진 · 위치 · 연락처 · 로그인 정보 · IP 주소는 받지도 저장하지도 않는다(CLAUDE.md '개인정보와 인증키').
- 인증키 없음.
"""
import argparse
import json
import os
import re
import secrets
import threading
import time
from datetime import datetime, timezone
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PAGE = os.path.join(ROOT, "busan-routes_초안_v97.html")
DATA_DIR = os.path.join(os.path.dirname(os.path.abspath(__file__)), "data")
DATA = os.path.join(DATA_DIR, "tripPosts.json")

LIST_N = 60          # 한 번에 보여 줄 글 수 (v96 Firestore 질의와 같음)
KEEP_N = 2000        # 파일에 남길 최대 글 수
MAX_BODY = 64 * 1024 # 요청 하나의 최대 크기(바이트)
CODE_RE = re.compile(r"^AGO1:[A-Za-z0-9_-]{8,}$")
RATE_N, RATE_SEC = 10, 600   # 같은 접속에서 10분에 10글까지 (주소는 메모리에만, 저장 안 함)

lock = threading.Lock()
recent = {}  # 접속 주소 → 올린 시각 목록 (메모리에만)


def load_posts():
    try:
        with open(DATA, encoding="utf-8") as f:
            a = json.load(f)
        return a if isinstance(a, list) else []
    except (FileNotFoundError, json.JSONDecodeError):
        return []


def save_posts(a):
    os.makedirs(DATA_DIR, exist_ok=True)
    tmp = DATA + ".tmp"
    with open(tmp, "w", encoding="utf-8") as f:
        json.dump(a[:KEEP_N], f, ensure_ascii=False, indent=1)
    os.replace(tmp, DATA)


def clean_text(v, limit):
    if not isinstance(v, str):
        return ""
    v = "".join(c for c in v if c in "\n\t" or ord(c) >= 32)
    return v.strip()[:limit]


def validate(j):
    if not isinstance(j, dict):
        return None, "글 모양이 틀렸어요"
    title = clean_text(j.get("title"), 80)
    code = j.get("code")
    if not title:
        return None, "제목(한 줄 소감)이 비었어요"
    if not isinstance(code, str) or len(code) >= 20000 or not CODE_RE.match(code):
        return None, "기록 코드가 틀렸어요"
    post = {
        "id": secrets.token_urlsafe(9),
        "nick": clean_text(j.get("nick"), 20),
        "title": title,
        "body": clean_text(j.get("body"), 3000),
        "code": code,
        "route": clean_text(j.get("route"), 200),
        "at": datetime.now(timezone.utc).isoformat(timespec="milliseconds").replace("+00:00", "Z"),
    }
    return post, ""


def rate_ok(addr):
    now = time.time()
    a = [t for t in recent.get(addr, []) if now - t < RATE_SEC]
    if len(a) >= RATE_N:
        recent[addr] = a
        return False
    a.append(now)
    recent[addr] = a
    return True


class Handler(BaseHTTPRequestHandler):
    server_version = "AdeGOBoard/1"

    def log_message(self, fmt, *args):
        # 접속 주소는 찍지 않는다. 요청 줄만 짧게.
        print(time.strftime("%H:%M:%S"), fmt % args)

    def send_json(self, code, obj):
        b = json.dumps(obj, ensure_ascii=False).encode("utf-8")
        self.send_response(code)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(b)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(b)

    def path_only(self):
        return self.path.split("?", 1)[0].split("#", 1)[0]

    def do_GET(self):
        p = self.path_only()
        if p == "/api/posts":
            with lock:
                a = load_posts()
            return self.send_json(200, {"posts": a[:LIST_N]})
        if p == "/api/health":
            return self.send_json(200, {"ok": True})
        if p in ("/", "/index.html", "/busan-routes_%EC%B4%88%EC%95%88_v97.html"):
            return self.send_page()
        self.send_json(404, {"error": "없는 주소예요"})

    def send_page(self):
        try:
            size = os.path.getsize(PAGE)
            f = open(PAGE, "rb")
        except OSError:
            return self.send_json(500, {"error": "busan-routes_초안_v97.html을 찾지 못했어요"})
        with f:
            self.send_response(200)
            self.send_header("Content-Type", "text/html; charset=utf-8")
            self.send_header("Content-Length", str(size))
            self.send_header("Cache-Control", "no-cache")
            self.end_headers()
            while True:
                chunk = f.read(1 << 20)
                if not chunk:
                    break
                self.wfile.write(chunk)

    def do_POST(self):
        if self.path_only() != "/api/posts":
            return self.send_json(404, {"error": "없는 주소예요"})
        try:
            n = int(self.headers.get("Content-Length") or 0)
        except ValueError:
            n = 0
        if n <= 0 or n > MAX_BODY:
            return self.send_json(413, {"error": "글이 너무 길어요"})
        try:
            j = json.loads(self.rfile.read(n).decode("utf-8"))
        except (UnicodeDecodeError, json.JSONDecodeError):
            return self.send_json(400, {"error": "글 모양이 틀렸어요"})
        post, err = validate(j)
        if not post:
            return self.send_json(400, {"error": err})
        with lock:
            if not rate_ok(self.client_address[0]):
                return self.send_json(429, {"error": "잠시 뒤 다시 올려 주세요"})
            a = load_posts()
            a.insert(0, post)
            save_posts(a)
        self.send_json(201, {"id": post["id"]})


def main():
    ap = argparse.ArgumentParser(description="어데GO 여행 기록장 서버")
    ap.add_argument("--port", type=int, default=8797)
    ap.add_argument("--lan", action="store_true", help="같은 Wi-Fi의 다른 기기에서도 열 수 있게")
    a = ap.parse_args()
    host = "0.0.0.0" if a.lan else "127.0.0.1"
    srv = ThreadingHTTPServer((host, a.port), Handler)
    print(f"어데GO 여행 기록장 서버: http://localhost:{a.port}  (끄기: Ctrl+C)")
    if a.lan:
        print("같은 Wi-Fi 기기에서는 http://<이 PC의 IP>:%d 로 여세요" % a.port)
    print("글 저장 위치:", DATA)
    try:
        srv.serve_forever()
    except KeyboardInterrupt:
        pass


if __name__ == "__main__":
    main()
