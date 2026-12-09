"""어데GO 여행 기록장 · PythonAnywhere(WSGI)용 입구

내 PC에서는 tripboard_server.py를 그대로 쓰고, PythonAnywhere에서는 이 파일의 `application`을 쓴다.
글 검사·저장 규칙은 tripboard_server.py와 같은 함수를 가져다 쓴다(한 곳만 고치면 둘 다 바뀜).

PythonAnywhere 폴더 모양(예: 아이디가 adego):
  /home/adego/adego/busan-routes_초안_v97.html
  /home/adego/adego/server/tripboard_server.py
  /home/adego/adego/server/wsgi_app.py
  /home/adego/adego/server/data/tripPosts.json   ← 첫 글을 올리면 생김

내 PC에서 시험:  python3 server/wsgi_app.py  → http://localhost:8798
"""
import json
import os
import sys
import time

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import tripboard_server as tb  # noqa: E402

PAGE_PATHS = ("/", "/index.html", "/busan-routes_초안_v97.html")


def _json(start_response, status, obj):
    b = json.dumps(obj, ensure_ascii=False).encode("utf-8")
    start_response(status, [
        ("Content-Type", "application/json; charset=utf-8"),
        ("Content-Length", str(len(b))),
        ("Cache-Control", "no-store"),
    ])
    return [b]


def _page(environ, start_response):
    try:
        size = os.path.getsize(tb.PAGE)
        f = open(tb.PAGE, "rb")
    except OSError:
        return _json(start_response, "500 Internal Server Error",
                     {"error": "busan-routes_초안_v97.html을 찾지 못했어요"})
    start_response("200 OK", [
        ("Content-Type", "text/html; charset=utf-8"),
        ("Content-Length", str(size)),
        ("Cache-Control", "no-cache"),
    ])
    wrapper = environ.get("wsgi.file_wrapper")
    if wrapper:
        return wrapper(f, 1 << 20)

    def chunks():
        with f:
            while True:
                c = f.read(1 << 20)
                if not c:
                    break
                yield c
    return chunks()


def _client(environ):
    # PythonAnywhere는 앞단 프록시를 거치므로 X-Real-IP가 실제 접속 주소. 메모리에서 도배 막기에만 쓰고 저장하지 않는다.
    return environ.get("HTTP_X_REAL_IP") or environ.get("REMOTE_ADDR") or "?"


def application(environ, start_response):
    method = environ.get("REQUEST_METHOD", "GET")
    raw = environ.get("PATH_INFO", "/")
    try:
        path = raw.encode("latin-1").decode("utf-8")  # WSGI는 경로를 latin-1로 넘긴다 → 한글 파일 이름 복원
    except (UnicodeEncodeError, UnicodeDecodeError):
        path = raw

    if path == "/api/posts" and method == "GET":
        with tb.lock:
            a = tb.load_posts()
        return _json(start_response, "200 OK", {"posts": a[:tb.LIST_N]})

    if path == "/api/posts" and method == "POST":
        try:
            n = int(environ.get("CONTENT_LENGTH") or 0)
        except ValueError:
            n = 0
        if n <= 0 or n > tb.MAX_BODY:
            return _json(start_response, "413 Payload Too Large", {"error": "글이 너무 길어요"})
        try:
            j = json.loads(environ["wsgi.input"].read(n).decode("utf-8"))
        except (UnicodeDecodeError, json.JSONDecodeError):
            return _json(start_response, "400 Bad Request", {"error": "글 모양이 틀렸어요"})
        post, err = tb.validate(j)
        if not post:
            return _json(start_response, "400 Bad Request", {"error": err})
        with tb.lock:
            if not tb.rate_ok(_client(environ)):
                return _json(start_response, "429 Too Many Requests", {"error": "잠시 뒤 다시 올려 주세요"})
            a = tb.load_posts()
            a.insert(0, post)
            tb.save_posts(a)
        return _json(start_response, "201 Created", {"id": post["id"]})

    if path == "/api/health":
        return _json(start_response, "200 OK", {"ok": True})

    if method == "GET" and path in PAGE_PATHS:
        return _page(environ, start_response)

    return _json(start_response, "404 Not Found", {"error": "없는 주소예요"})


if __name__ == "__main__":
    from wsgiref.simple_server import make_server
    print(time.strftime("%H:%M:%S"), "WSGI 시험 서버: http://localhost:8798")
    make_server("127.0.0.1", 8798, application).serve_forever()
