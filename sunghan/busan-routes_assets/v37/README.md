# v37 자료 (2026-11-27)

`busan-routes_초안_v37.html`은 `busan-routes_tools/build-v37.py`로 v36에서 만든다. v36 파일은 고치지 않았다.

## 다시 만드는 법
1. (키가 있을 때) PowerShell에서 키를 환경 변수로만 넣고 실행한다. 키는 파일 어디에도 적지 않는다.
   ```
   $env:KAKAO_REST_KEY = "…"; $env:DATA_GO_KR_KEY = "…"
   python busan-routes_tools\fetch-v37-geo.py --probe   # BIMS 응답 칸 이름 한 번 확인
   python busan-routes_tools\fetch-v37-geo.py
   ```
   → `store-coords.json`(가게 좌표), `bus-path.json`(버스 노선 선), `fetch-v37.log`. BIMS 원자료는 `sunghan/raw/bims-v37/`에만 둔다.
2. `python busan-routes_tools\make-fonts.py <v36.html> busan-routes_assets\v37\fonts-v37.css` (글꼴 다시 만들 때만, fontTools·brotli 필요)
3. `python -I busan-routes_tools\build-v37.py <v36.html> <v37.html>` — 1의 json이 있으면 좌표·버스 선을 바꾸고, 없으면 v36처럼 둔다.
4. 커뮤니티 페이지: `community-src.html`을 고친 뒤 `/*FONTS*/` 자리에 `fonts-v37.css`를 넣어 `community.html`을 만들고 다시 올린다.

## 출처
| 사실 | 매체·날짜 | URL | 원천 | 확인 상태 · 확인일 |
|---|---|---|---|---|
| 가게 정확 좌표(카카오맵 장소 ID가 같은 결과) | 카카오 Local API 키워드·주소 검색 | https://developers.kakao.com/docs/latest/ko/local/dev-guide | 기관 API | 스크립트만 작성, 아직 실행 전 [확인 필요] · 2026-11-27 |
| 버스 노선별 정류장 순서·좌표 | 부산광역시_부산버스정보시스템(BIMS), 공공데이터포털 | https://www.data.go.kr (BusanBIMS busInfo·busInfoByRouteId) | 기관 API | 스크립트만 작성, 응답 칸 이름은 `--probe`로 확인 필요 [확인 필요] · 2026-11-27 |
| 정류장 사이 차도 | FOSSGIS OSRM, © OpenStreetMap contributors (ODbL) | https://routing.openstreetmap.de/about.html | 공개 길찾기 | 3개 정류장 시험 요청으로 작동 확인 · 2026-11-27 |
| 카페24 써라운드·써라운드 에어 | 카페24 무료 글꼴(눈누 배포본) | https://fonts.cafe24.com | 회사 배포 | 웹 임베딩 허용 여부 원문 [확인 필요] · 2026-11-27 |
| Pretendard | SIL OFL 1.1 | https://github.com/orioncactus/pretendard | 오픈소스 | LICENSE 받음(fonts/LICENSE-pretendard.txt) · 2026-11-27 |
| Mochiy Pop One · Zen Maru Gothic · ZCOOL KuaiLe | Google Fonts, SIL OFL 1.1 | https://fonts.google.com | 오픈소스 | OFL 받음(fonts/OFL-*.txt) · 2026-11-27 |

## 커뮤니티(여행 기록장)
- 주소: https://claude.ai/artifact/C1VvTL3MmQJCdyZ5vTWgVi (지금은 나만 볼 수 있음. Share 메뉴에서 공유해야 다른 사람이 연다)
- 담는 것: 장소 이름·시각·종류, 구, 동행 종류, 달, 다녀온 곳 수, 글쓴이가 정한 이름(비우면 익명), 한 줄 후기. 사진·위치 기록·연락처는 담지 않는다.
- 저장: `posts/<사용자 id>` = {trips: 최대 20개}, `likes/<사용자 id>` = {ids}. 모두 읽기, 자기 것만 쓰기, 페이지 주인은 모두 지우기 가능.
