# 어데GO 여행 기록장 배포 방법 · PythonAnywhere · v97

> 작성 2026-12-09. 서버 코드: `server/tripboard_server.py`(내 PC용) · `server/wsgi_app.py`(PythonAnywhere용).
> `wsgi_app.py`는 내 PC에서 임시 폴더로 시험만 했고, PythonAnywhere에 실제로 올려 보지는 않았다.

## 먼저 알아 둘 것

- **팀 합의:** `spec/spec.md` Cut C2는 'DB·로그인'을 뺐다. 공개 서버에 글을 쌓는 것은 이 결정을 바꾸는 일이라 팀과 먼저 맞춘다.
- **올라가는 것:** 별명(20자) · 제목(80자) · 후기(3000자) · 기록 코드(AGO1:…) · 구 목록 · 올린 시각.
- **안 올라가는 것:** 사진 · 위치 · 연락처 · 로그인 정보 · 접속 주소(IP). 접속 주소는 도배를 막는 데에만 메모리에서 잠깐 쓰고 저장하지 않는다.
- **인증키 없음.** 이 문서와 코드에 키를 적지 않는다(CLAUDE.md).
- 글은 **해외 서버**(PythonAnywhere)에 저장된다.
- 공개되면 **누구나 글을 올릴 수 있다.** 지우는 방법은 아래 '운영'에 있다.

## 왜 PythonAnywhere인가 (2026-12-09 비교)

글을 파일(`tripPosts.json`)에 저장하므로, 서버가 다시 켜져도 파일이 남는 곳이어야 한다.

| 서비스 | 무료로 되는 것 | 글이 남나 | 걸리는 점 |
|---|---|---|---|
| **PythonAnywhere** | 저장 공간 512MiB · 웹앱 1개 | 남음 | 무료 웹앱은 한 달마다 연장해야 함 |
| Railway | 30일 체험(5달러) 뒤 무료 요금제 | 남음(볼륨) | 무료 사용량 월 1달러/5달러, 문서마다 다름 [확인 필요] · 오래 안 쓰면 잠듦 |
| Render | 무료 웹 서비스 | **사라짐** | 무료에선 디스크를 못 붙임 · 15분 동안 접속이 없으면 잠듦 |
| Fly.io | 무료 요금제 공지(2026-11-23)와 '체험판뿐'이라는 자료가 엇갈림 | 남음(볼륨) | 조건 [확인 필요] |

## 배포 순서

### 1. 가입 (직접)
- https://www.pythonanywhere.com → **Pricing & signup** → **Create a Beginner account**(무료)
- 정한 **아이디**가 주소가 된다: `https://아이디.pythonanywhere.com`

### 2. 폴더 만들고 파일 3개 올리기
위 메뉴 **Files**에서 `adego` 폴더를 만들고, 그 안에 `server` 폴더를 만든다.

| 내 PC | PythonAnywhere |
|---|---|
| `busan-routes_초안_v97.html` | `/home/아이디/adego/` |
| `server/tripboard_server.py` | `/home/아이디/adego/server/` |
| `server/wsgi_app.py` | `/home/아이디/adego/server/` |

- **이 3개만** 올린다. `raw/` 후기나 다른 파일은 올리지 않는다.
- v97은 약 35MB라 올리는 데 시간이 걸린다. 한 파일당 올릴 수 있는 크기 제한은 [확인 필요].

### 3. 웹앱 만들기
- 위 메뉴 **Web** → **Add a new web app** → **Next**
- **Manual configuration**을 고른다(Flask·Django 말고).
- Python 버전은 목록에서 가장 높은 3.x를 고른다.

### 4. WSGI 설정 파일 고치기
Web 화면의 **Code** 칸에서 **WSGI configuration file** 링크(`/var/www/아이디_pythonanywhere_com_wsgi.py`)를 누른다.
안의 내용을 **전부 지우고** 아래로 바꾼 뒤 **Save**. `아이디`는 본인 아이디로 바꾼다.

```python
import sys
sys.path.insert(0, "/home/아이디/adego/server")
from wsgi_app import application
```

### 5. 켜기
- Web 화면 맨 위의 초록색 **Reload** 버튼을 누른다.
- `https://아이디.pythonanywhere.com`을 연다.
- **Security** 칸의 **Force HTTPS**를 켠다.

### 6. 확인하기
- `https://아이디.pythonanywhere.com/api/health` → `{"ok": true}`가 나오면 서버가 살아 있다.
- 사이트의 📒 내 여행 기록 → 기록장에 글을 하나 올린다. '미리보기예요' 안내가 **안 보여야** 서버에 연결된 것이다.
- **Files**에 `adego/server/data/tripPosts.json`이 생겼는지 본다.

## 운영

- **한 달마다 연장:** Web 화면의 **Run until 1 month from today** 버튼을 누른다. 안 누르면 사이트가 멈춘다. 저장된 글은 남는다.
- **글 지우기:** Files에서 `tripPosts.json`을 열어 그 글의 `{ … }` 덩어리를 지우고(앞뒤 쉼표 주의) 저장한 뒤 **Reload**를 누른다.
- **v97을 고치면:** html 파일만 다시 올리고 **Reload**를 누른다.
- **안 열릴 때:** Web 화면의 **Error log** 마지막 몇 줄을 확인한다.

## 내 PC에서 돌릴 때 (배포 전 시험)

```
python3 server/tripboard_server.py          # 이 PC만      → http://localhost:8797
python3 server/tripboard_server.py --lan    # 같은 Wi-Fi  → http://<이 PC IP>:8797
python3 server/wsgi_app.py                  # PythonAnywhere와 같은 방식 시험 → http://localhost:8798
```
- v97을 파일(더블클릭)로 열면 서버에 연결되지 않고, 글이 그 브라우저에만 저장된다(미리보기).
- 글 파일 `server/data/`는 `server/.gitignore`로 GitHub에 올리지 않는다.

## 서버가 받는 것 (API)

| 주소 | 하는 일 |
|---|---|
| `GET /` | v97 화면 (다른 파일은 내보내지 않음) |
| `GET /api/posts` | 최근 글 60개, 새 글 먼저 |
| `POST /api/posts` | 새 글 `{nick, title, body, code, route}` → `{id}`. 올린 시각은 서버가 붙임 |
| `GET /api/health` | 살아 있는지 확인 |

- 고치기·지우기 API는 없다.
- 같은 접속에서는 10분에 10글까지 올릴 수 있다.
- 요청 하나는 64KB까지 받는다. 기록 코드는 `AGO1:`로 시작해야 하고 20000자 미만이어야 한다.

## 출처

| 사실 | 매체·날짜 | URL | 원천 | 확인 상태 · 확인일 |
|---|---|---|---|---|
| PythonAnywhere 무료: 디스크 512MiB · 웹앱 1개 · 1개월마다 연장 | PythonAnywhere 도움말 | https://help.pythonanywhere.com/pages/FreeAccountsFeatures/ | 공식 | 검색 결과로 확인 · 2026-12-09 |
| PythonAnywhere 디스크 512MiB | PythonAnywhere 도움말 | https://help.pythonanywhere.com/pages/DiskQuota | 공식 | 검색 결과로 확인 · 2026-12-09 |
| Render 무료: 디스크 불가 · 15분 뒤 잠듦 | Render 문서 | https://render.com/docs/free | 공식 | 검색 결과로 확인 · 2026-12-09 |
| Render 디스크는 유료 서비스만 | Render 문서 | https://render.com/docs/disks | 공식 | 검색 결과로 확인 · 2026-12-09 |
| Railway 30일 체험 · 5달러 · 이후 무료 요금제 | Railway 문서 | https://docs.railway.com/pricing/free-trial | 공식 | 월 사용량 금액은 문서끼리 다름 [확인 필요] · 2026-12-09 |
| Fly.io 무료 요금제 월 5달러 | Fly.io 변경 기록 · 2026-11-23 | https://fly.io/changelog/introducing-the-free-plan.md | 공식 | 다른 자료와 엇갈림 [확인 필요] · 2026-12-09 |
