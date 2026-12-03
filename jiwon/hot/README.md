# 요즘 뜨는 곳 · 주간 자동 갱신

| 누가 | 언제 | 할 일 |
|---|---|---|
| 팀원(사람) | 매주 일요일까지 | 인스타 CSV를 `jiwon/요즘뜨는곳_CSV올리기/`에 `YYYY-MM-DD.csv` 이름으로 올린다 (열은 지금 CSV와 같게: 순위, 가게·장소명, 업종, 게시물 수, 등장 해시태그, 첫 게시일, 최근 게시일, 게시물 링크(전체)) |
| GitHub Actions | CSV를 올린 즉시 | 새 장소만 카카오맵에서 찾아 위치·카테고리·동네를 정하고 `hot-data.js`를 갱신·커밋 |
| GitHub Actions | 매주 월요일 06:00 | 이번 주 CSV가 없으면 알림 이슈를 연다. 위치 못 찾은 곳을 다시 조회한다 |
| 팀원(사람) | 갱신 뒤 | `last-run.md`의 '위치 확인 필요'·'지점이 여러 곳' 장소를 보고, 틀린 것은 `overrides.json`에 고친다 |

- 화면(`busan-routes_초안_v42.html`)은 옆의 `hot/hot-data.js`를 읽는다. 이 파일이 없으면 HTML 안에 넣어 둔 데이터를 쓴다.
- HTML 한 파일만 따로 나눠 줄 때는 `python jiwon/hot/update_hot.py --inline`으로 HTML 안 데이터도 맞춘다.
- 장소마다 카카오 좌표 `xy`([위도, 경도])도 저장한다. 화면의 '＋ 내 경로에 넣기'가 이 좌표로 이동 시간·지도 경로를 계산한다 (좌표 없는 장소는 버튼이 안 보임).
- 이미 아는 장소는 다시 조회하지 않는다(띄어쓰기만 다른 이름도 같은 장소). 손으로 고친 값은 `overrides.json`이 항상 이긴다.
- 비밀값 `KAKAO_REST_KEY`는 저장소 Settings → Secrets and variables → Actions에만 넣는다. 파일에 적지 않는다.
