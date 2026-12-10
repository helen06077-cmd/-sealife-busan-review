# 캐릭터 합성 프롬프트 · 부산 로컬 기획전 포스터 (2026-12-10 · jiwon)

> 근거: `.claude/skills/brand-visual-jiwon/SKILL.md`(2절 비주얼 DNA · 4절 하지 말 것 · 5절 2단 프롬프트) · `jiwon/brand/visual-set/brief.md` 0절 · `jiwon/brand/hero.png`
> '4번 장' = `jiwon/brand/visual-set/guideboard.html`의 ④ SNS 1:1 판. 그 판의 캐릭터는 `hero.png`의 세 캐릭터입니다.

## 1. 4번 장 (기준)

| 항목 | 내용 | 근거 |
|---|---|---|
| 판 | ④ SNS 템플릿 1:1 (600×600) | `visual-set/guideboard.html` |
| 캐릭터 그림 | `jiwon/brand/hero.png` (1941×740, 바탕 투명) — 왼쪽부터 모래 · 꼬미 · 파도 | hero-1(꼬미) + hero-2(모래 · 파도)를 합침. 그림 안 글자와 꼬미 발밑 그림자는 뺌 |
| 문구 | 라벨 "10월 원도심" · 제목 "같은 곳도 달마다 다르게 찾아요" · "용두산공원 10월 1.43배" / "7월 0.78배" · "(길찾기 검색 기준 · 2023~2025년 평균 대비)" · 로고 "어데GO" | `visual-set/brief.md` ④ |

### 캐릭터 색 (hero.png에서 뽑은 대표값)

> AI가 그린 그림이라 픽셀마다 조금씩 다릅니다. 아래는 대표값입니다.

| 캐릭터 | 부위별 HEX |
|---|---|
| 꼬미 | 몸 `#FECE5F` · 몸 가장자리 `#FAB34A` · 얼굴 `#FEF6DF` · 부리 `#FECC36` · 볼 `#F88158` · 발 `#F89A2A` · 반다나 `#205EDD` · 선 `#593827` |
| 모래 | 몸 `#FEFCF5` · 날개 `#DDD9DB` · 부리 · 발 `#FDC863` · 반다나 `#C0F7DC` · 카메라 `#FD9885` · 선 `#3F3633` |
| 파도 | 몸 `#A0DEFD` · 배 `#FEFBFA` · 줄무늬 `#364980` · 지느러미 `#699FE6` · 볼 `#FC9CAA` · 가방 `#FEF39B` · 선 `#504E5B` |

## 2. 유지할 것 (두 장면 공통)

| 항목 | 내용 | 근거 |
|---|---|---|
| 기준 이미지 | `jiwon/brand/hero.png` 첨부 | 4번 장 |
| 얼굴 · 비율 | 셋 다 2등신. 키는 꼬미 > 모래 > 파도 순으로 조금씩 다름(hero.png 그대로). 표정 · 눈 · 부리 · 볼 위치 그대로 | hero.png |
| 색 | 1절 캐릭터 색 표 그대로 | hero.png 추출 |
| 화풍 | 그림자 없는 파스텔 평면 채색. **외곽선은 셋 다 굵고 고른 진갈색(`#5A4232` 근처) 한 가지로 통일** | 스킬 2절 ② · 4절 '외곽선 섞기' |
| 하지 말 것 | 글자 · 로고 · 워터마크 · 자동차 · 거리 표지판 · 붐비거나 한산한 사람들 · 그림자 · 그라데이션 | 스킬 4절 · brief 0절 |

## 3. 바꿀 것

| 항목 | A. 해운대 겨울 바다 노을 | B. 전포동 카페거리 팝업 |
|---|---|---|
| 비율 | 4:5 세로 (포스터) | 4:5 세로 (포스터) |
| 배경 | 겨울 해 질 녘 해운대 모래사장과 잔잔한 바다. 수평선은 판 높이의 45% 지점 | 낮은 2~3층 카페 건물이 이어진 좁은 골목. 팝업 가게 하나의 차양과 빈 간판 |
| 위 1/3 | 구름 없는 맑은 노을 하늘. `#FBF6E6` · `#FFE7AD` 평면 띠 2단 (그라데이션 아님) | 건물 위로 보이는 맑은 하늘. `#FBF6E6` 한 가지 색 평면 |
| 캐릭터 위치 | 아래 1/3에 셋이 나란히, 모래 위에 섬 | 아래 1/3에 셋이 나란히, 팝업 가게 앞에 섬 |
| 강조 `#F4876F` 한 곳 | 수평선 위의 해 | 팝업 차양의 줄무늬 하나 |
| 그 밖의 색 | 바다 `#3F8FA3` · 모래사장 `#FFE7AD` | 건물 벽 `#FFE7AD` · 문 · 창틀 `#3F8FA3` |
| 장소 근거 | `jiwon/brand/worldview.md` · `jiwon/data/kakao-photos/photos.csv` | `jiwon/data/kakao-photos/photos.csv` · `photos2.csv` |

## 4. 합친 영어 프롬프트

### 공통 KEEP 블록 (A · B 둘 다 맨 앞에 붙임)

```
[KEEP — copy the attached hero.png exactly]
Use the three characters from the attached reference image exactly as drawn: same faces, same expressions, same proportions, same colors. Do not redesign, restyle, or add details.
Left to right: Morae (round white seagull), Kkomi (yellow fish-cake seagull), Pado (round sky-blue fish).
Kkomi colors: body #FECE5F, body edge #FAB34A, face #FEF6DF, beak #FECC36, cheeks #F88158, feet #F89A2A, bandana #205EDD.
Morae colors: body #FEFCF5, wings #DDD9DB, beak and feet #FDC863, bandana #C0F7DC, camera #FD9885.
Pado colors: body #A0DEFD, belly #FEFBFA, stripes #364980, fins #699FE6, cheeks #FC9CAA, bag #FEF39B.
Unify all outlines to the same thick even dark-brown line, near #5A4232.
Flat pastel colors, no shading, no gradients, no drop shadows.
```

### A. 해운대 겨울 바다 노을

```
[CHANGE — this poster only]
4:5 vertical poster. Background: Haeundae beach in Busan at winter sunset, calm sea, smooth sand.
Top third: completely empty clear sky for a headline, no clouds, no birds, no objects — two flat bands of #FBF6E6 and #FFE7AD.
Horizon at 45% height. Sea #3F8FA3, sand #FFE7AD. One coral #F4876F accent only: the setting sun on the horizon.
The three characters stand side by side on the sand in the lower third, facing the viewer.

[NEGATIVE]
No text, no letters, no logo, no watermark, no cars, no road signs, no crowds, no people, no buildings in the sky area, no gradients, no drop shadows.
```

### B. 전포동 카페거리 팝업

```
[CHANGE — this poster only]
4:5 vertical poster. Background: a narrow cafe street in Jeonpo-dong, Busan, with low two- to three-story cafe buildings and one small pop-up shop with an awning and a blank signboard.
Top third: completely empty clear sky above the rooftops for a headline, one flat color #FBF6E6, no clouds, no wires, no objects.
Building walls #FFE7AD, doors and window frames #3F8FA3. One coral #F4876F accent only: a single stripe on the pop-up awning.
The three characters stand side by side in front of the pop-up shop in the lower third, facing the viewer.

[NEGATIVE]
No text, no letters, no logo, no menu boards with writing, no watermark, no cars, no scooters, no road signs, no crowds, no people, no gradients, no drop shadows.
```

## 5. 점검 결과 (2026-12-10)

| # | 점검 | 결정 |
|---|---|---|
| 1 | hero.png는 꼬미(굵은 갈색 선)와 모래 · 파도(가는 회갈색 선)의 외곽선이 섞여 있음 → 스킬 4절과 충돌 | **외곽선 통일 한 줄을 KEEP에 넣음** (jiwon 결정). 그래서 KEEP의 '화풍 100% 동일'은 외곽선을 뺀 얼굴 · 비율 · 색 · 채색 방식에만 적용 |
| 2 | B 장면은 AI가 간판 · 메뉴판에 가짜 한글을 그리기 쉬움 | 생성 결과에서 확인 [확인 필요] |
| 3 | 해운대 노을 장면에 AI가 사람을 넣을 수 있음 ('붐빈다 · 한산하다'로 읽힐 위험) | 생성 결과에서 확인 [확인 필요] |
| 4 | 캐릭터 HEX는 AI 그림에서 뽑은 대표값 | 실제 원본 색 지정값이 생기면 1절 표를 바꿈 [확인 필요] |
