# MVP 진단 — 어데GO · hyebeen · 2026-12-14

> **정한 사람 · 날:** hyebeen · 2026-12-14 ("진단 저장 — 여행 기록장 화면, 일정 만들기·지도 따라가기 지킴")
> **기준 판:** `origin/main` 커밋 `01b147e`(2026-12-14). 지금 브랜치(`hyebeen/tripboard-server`)를 바꾸지 않고 `git show`로 읽음.
> **잰 방법:** 줄 수는 `wc -l`, 용량은 `git cat-file -s`(1 KB = 1,024 바이트). 재지 않은 것은 '모름'.
> **함께 볼 문서:** `spec/spec.md`(팀 공식 v1, 2026-11-30) · `sunghan/spec/spec-v2.md`(MVP v2, 2026-12-14) · `sunghan/spec/mvp-audit.md` · `jiwon/board/README.md` · `server/DEPLOY.md`(이 브랜치에만 있음)

## 오늘의 결정

| 항목 | 정한 것 |
|---|---|
| **오늘 고치거나 고도화할 화면 1개** | **여행 기록장 화면** — `jiwon/board/index.html`(웹 v100의 `📒 내 여행 기록` → 🌏 여행 기록장) |
| **그대로 지킬 기능 1** | **일정 만들기** (설문 → 코스) |
| **그대로 지킬 기능 2** | **지도에서 따라가기** (실시간 안내) |

- sunghan은 같은 날 '앱 4단계 추천 결과 화면'을 골랐다(`spec-v2.md` 1절). 여행 기록장은 그 화면과 겹치지 않는다.

---

## 1. 최신 서비스 핵심 파일 (main 기준)

어디에 배포됐는지는 **모름**. main에는 배포 설정 파일이 없고, GitHub Actions 2개(`hot-weekly.yml` · `weekly-report-sunghan.yml`)만 있다.

| 구분 | 경로 | 줄 수 | 용량 |
|---|---|---|---|
| 웹 원본(기준 판) | `jiwon/busan-routes_초안_v100.html` | 12,979 | 35,145.3 KB |
| 경량판 HTML | `sunghan/adego-light/index.html` | 5,090 | 375.3 KB |
| 경량판 JS 전체 | `sunghan/adego-light/assets/js/` (28개) | 모름 | 8,252.4 KB |
| └ 일정 만들기 | `sunghan/adego-light/assets/js/07-main.js` | 2,707 | 1,575.6 KB |
| └ 길 자료 | `03-road-data.js` · `04-road-data-v10.js` | 1 · 1 | 2,903.7 KB · 1,937.0 KB |
| 앱 v105 화면 | `sunghan/adego-android/web/app.js` · `app.css` | 573 · 470 | 61.7 KB · 46.8 KB |
| 앱 빌드 | `sunghan/adego-android/tools/build_web.py` | 343 | 34.4 KB |
| **여행 기록장(오늘 고칠 화면)** | `jiwon/board/index.html` | 451 | 43.9 KB |
| 기록장 서버(이 브랜치에만 있음) | `server/tripboard_server.py` · `server/wsgi_app.py` | 188 · 113 | 모름 |
| 스펙 | `spec/spec.md` · `sunghan/spec/spec-v2.md` · `CLAUDE.md` | 155 · 132 · 21 | 16.8 · 9.0 · 1.2 KB |
| brand | `brand/hero.png` · `brand/hero-cutout.png` | 그림이라 해당 없음 | 1,242.8 KB · 1,242.8 KB (두 파일 내용이 같음) |
| video | `video/remotion-test/src/AdegoTest.tsx` | 177 | 6.4 KB |

## 2. 바이브코딩 부채 3곳

| 번호 | 위치(파일) | 왜 고치기 어려운가 | 스펙으로 정비하면 무엇이 좋아지나 |
|---|---|---|---|
| 1 | `spec/spec.md` ↔ `jiwon/busan-routes_초안_v100.html` | 공식 스펙 v1의 제약은 '파일 하나 · 인터넷 없이 · localStorage 없음 · 실제 지도 Cut · 언어 바꾸기 Cut'이다. 그런데 v100에는 `localStorage` 56곳, `fetch(` 11곳, `openstreetmap` 44곳, `navigator.geolocation` 20곳이 있고, 첫 화면에서 언어도 고른다. 최신 스펙 `spec-v2.md`는 개인 폴더에 있고, `CLAUDE.md`는 아직 v1을 기준으로 가리킨다. | 지금 실제로 있는 기능을 Must에 다시 적고 Cut을 새로 정하면, 맞는 동작인지 한 문서로 판단할 수 있다. |
| 2 | `jiwon/busan-routes_초안_v100.html` (단일 파일) | 12,979줄, 35,145.3 KB다. 가장 긴 줄(5,033번째 줄)은 14,474,354자이고, `base64,`가 406곳 있다. 판마다 `<script>`(40개)와 `<style>`(62개)를 덧대서(`id="v25-script"` ~ `id="v100-cm"`) 뒤 블록이 앞 블록을 덮어쓴다. 경량판도 이 구조를 JS 28개로 자른 것이라 열 때 8,252.4 KB를 모두 불러온다. | 화면 · 기능 단위(설문 · 일정 만들기 · 지도 · 기록)로 나눌 기준이 생기고, 한 판을 고칠 때 덮어쓰는 블록을 찾지 않아도 된다. |
| 3 | `sunghan/adego-android/tools/build_web.py` · `web/app.js` | 앱은 v100 HTML의 글자를 찾아 바꿔서 만든다(`patch()` · `gpatch()`, 바꾸기 호출 16곳). 바꿀 글을 못 찾으면 빌드가 멈춘다. 결과 화면(`wzRes()` 444줄 · `paintSum()` 321줄)은 일정 자료 대신 화면 글자를 다시 읽는다(`tx()` 438줄). | 일정 자료 모양(`CUR_TRIP` · `legInfo`)을 스펙에 계약으로 적으면, 웹 문구 수정과 앱 빌드가 서로 묶이지 않는다. |

## 3. 오늘 고칠 화면 — 여행 기록장

### 지금 상태 (읽은 것)

| 항목 | 내용 | 근거 |
|---|---|---|
| 화면 | 블로그형 기록장. 글 목록(전체 · 내 글 · 스크랩 · 내 여행), 글쓰기, 여행 길 붙이기, 글 보기, '이 길로 일정 가져오기' | `jiwon/board/README.md` |
| 앱과 잇는 곳 | `localStorage` 키 `busanTripCurrent` · `busanTripLog` · `busanTripScrap` · `busanTripImport` · `busanTripBoardDemo` | `jiwon/board/index.html` |
| 글을 모으는 곳 ① | Firebase Firestore `tripPosts`. v100의 `BOARD={projectId:"",apiKey:""}`가 비어 있어 **'미리보기'** 상태이고, 올린 글이 그 브라우저에만 보인다 | `jiwon/board/README.md` · v100 |
| 글을 모으는 곳 ② | 파이썬 서버 `GET/POST /api/posts`(최근 60개). **v97 기준이고 이 브랜치에만 있으며 main에는 없다.** PythonAnywhere에는 아직 올려 보지 않았다 | `server/tripboard_server.py:7-8` · `server/DEPLOY.md` |

### 고치기 어려운 점

1. **글을 모으는 곳이 두 갈래다.** main(v100)에는 Firebase가 있고, 이 브랜치(v97)에는 파이썬 서버가 있다. 어느 쪽이 정식인지 정한 문서가 없다 [확인 필요].
2. **스펙과 어긋난다.** 공식 스펙 Cut C2가 'DB · 로그인'을 뺐는데, 공개 서버에 글을 쌓는 것은 이 결정을 바꾸는 일이다(`server/DEPLOY.md`에도 적혀 있음). 팀 합의가 아직 없다 [확인 필요].
3. **앱과 기록장이 `localStorage` 키 5개로만 이어진다.** 키 이름이나 기록 코드 모양(`AGO1:…`)이 바뀌면 '이 길로 일정 가져오기'가 소리 없이 깨진다.

### 오늘 정할 것 (스펙으로 적을 것)

- [ ] 글 저장소 하나 고르기: Firebase / 파이썬 서버 / 미리보기(이 브라우저에만) 유지 — **팀 결정 필요**
- [ ] Cut C2를 바꿀지 팀과 맞추기 (바꾼다면 `spec/spec.md`에 적기)
- [ ] 앱 ↔ 기록장 계약 표 만들기: `localStorage` 키 5개의 이름 · 값 모양 · 누가 쓰고 누가 읽는지
- [ ] 올라가는 것 / 안 올라가는 것 표를 한 곳에 두기 (지금은 `jiwon/board/README.md`와 `server/DEPLOY.md`에 따로 있고, 후기 길이가 3,000자로 적힌 곳은 `server/DEPLOY.md`뿐)

## 4. 그대로 지킬 기능 2개

| # | 기능 | 맡은 코드 | 지금 확인된 것 | 오늘 깨졌는지 보는 법 |
|---|---|---|---|---|
| K1 | **일정 만들기** (동행 · 계절 · 이동 · 패스 · 구 · 날짜 → 코스) | `sunghan/adego-light/assets/js/07-main.js` (v100 안의 같은 코드) | 96개 조합 중 96개가 원본과 같음, 0.2초 안에 다시 그림, JS 오류 0건 (2026-12-14 헤드리스 Edge, `sunghan/adego-light/README.md`) | 기록장을 고친 뒤 같은 96개 조합을 다시 돌려 96개 중 96개가 같은지 본다 |
| K2 | **지도에서 따라가기** (걷기 → 타기 → 내리기, 환승 안내) | v100 지도 · 길 자료(`03-road-data.js` · `04-road-data-v10.js`), 앱 `web/app.js` | 앱 v105에 4개 언어 환승 안내가 들어감 (`sunghan/adego-android/README.md`). `spec-v2.md`가 '그대로'로 묶음 | 일정 하나를 만들어 '지도에서 따라가기'를 누르고, 첫 구간 안내가 뜨는지와 콘솔 오류가 0줄인지 본다 |

- 기록장의 '이 길로 일정 가져오기'는 `busanTripImport`로 K1 일정을 바꾼다. **기록장을 고칠 때 이 키의 값 모양은 바꾸지 않는다.**
- 위치(`navigator.geolocation`)는 화면에서만 쓰고 기록장 글에 넣지 않는다(`CLAUDE.md` 개인정보).

## 남은 [확인 필요]

1. 지금 배포 · 운영 중인 주소 (main에 배포 설정이 없음)
2. 기록장 글 저장소를 Firebase와 파이썬 서버 중 어느 쪽으로 할지
3. Cut C2('DB · 로그인')를 바꿀지 팀 합의
4. Firebase 무료 요금제 한도 (`jiwon/board/README.md`에 이미 [확인 필요]로 적혀 있음)
