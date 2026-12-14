# 어데GO 안드로이드 앱 (v107)

웹 초안(`jiwon/busan-routes_초안_v100.html`)에 앱 층을 더해 만드는 WebView 앱입니다. 패키지 `kr.adego.busan`, versionCode 108, versionName 0.107.0.

## v107에서 바뀐 것
- **오디오디를 목록에서 뺌**: 영업하는지 확실하지 않음. 다시 넣으려면 `mvp-v2/live/맛집.csv`에 적음

## v106에서 바뀐 것
- **최신 목록 받기**: 켤 때 뜨는 곳 · 맛집 · 영업 상태를 팀 저장소에서 받음(`web/live-data.js`). 바꾸는 법은 `mvp-v2/README.md`

## v105에서 바뀐 것
- **환승 안내 그림 4개 언어**: 한국어 · English · 中文 · 日本語 버튼. 역 이름은 공식 중국어 · 일본어 표기
- **빠진 명소 64곳 추가**: 감천문화마을 · 흰여울문화마을 · 자갈치시장 등. 지도 검색과 장소 넣기(＋)에만 나오고, 자동 추천 순위는 예전 그대로
- **검색**: 띄어쓰기가 달라도, 다른 이름(168계단 · 깡통시장)이나 네 언어 이름으로도 찾음

## 만드는 법
JDK와 Android SDK, Python 3이 필요합니다. `local.properties`에 `sdk.dir`을 적고 Git Bash에서:

```
tools/build_apk.sh "../../jiwon/busan-routes_초안_v100.html"
```

`tools/build_web.py`가 초안에서 앱 화면(`app/src/main/assets/www`)을 만든 뒤 Gradle로 빌드합니다. 초안에서 바꿀 글을 못 찾으면 멈춥니다.

## 폴더
| 경로 | 내용 |
|---|---|
| `web/app.js` · `app.css` | 앱에만 있는 화면(하단 탭, 만들기 단계, 실시간 안내 그림) |
| `web/transfer-guide.html` | 팀의 환승 안내 그림 원본. 번역은 빌드할 때 넣음 |
| `web/transfer-lang.json` · `station-names.json` | 중국어 · 일본어 문구와 역 · 동 이름 |
| `web/places-extra.*` · `places-img/` · `places-walk.json` | 추가 명소 자료, 사진, 정류장까지 걷는 거리 |

## 올리지 않은 것
- **서명 키**(`keys/`): 없으면 정식 서명 APK를 만들 수 없습니다. 키는 담당자에게만 있습니다.
- **APK와 만들어진 앱 화면**: 맛집 · 카페 사진 일부가 블로그 사진이라 공개 저장소에 올리지 않습니다.

## 자료 출처
- 명소 이름 · 설명 · 사진: 부산광역시 부산명소정보(data.go.kr 15063481), 비짓부산(visitbusan.net). 시장 등 6곳 사진은 위키미디어 공용이며 작가 · 라이선스는 `places-extra.json`에 있음
- 검색량: 한국관광 데이터랩 내비게이션 검색(2023-01~2026-10)
- 역 이름: 부산교통공사 다국어 노선도(data.go.kr 15054958), 한자 역명(15043686), Wikidata, 한국어 위키백과
- 좌표 · 걷는 길: © OpenStreetMap contributors (ODbL)

## 아직 확인이 필요한 것
- 중국어 · 일본어 안내 문구의 원어민 확인, 실제 거리에서 걸어 보기
- 감천문화마을행 마을버스는 정류장 순서 자료가 없어 이동 추천이 택시로 나옴
