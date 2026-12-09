---
name: frontend-slides
description: 16:9 브라우저 인터랙티브 HTML 피치덱(키보드 화살표 탐색, 라이브 차트, 영상/데모 임베드, Chrome 16:9 PDF 인쇄 백업)을 생성하는 슬라이드 스킬 (L.L.M Academy 18일차 실습용)
---

# Frontend Slides Skill (HTML 인터랙티브 피치덱 규칙)

> L.L.M Academy 수업용 판입니다. 공개 스킬 frontend-slides(github.com/zarazhangrui/frontend-slides, MIT 라이선스, "Create beautiful slides on the web using a coding agent's frontend skills")의 생각, 곧 '설치할 것 없는 HTML 파일 하나에 CSS와 JS를 넣고, 16:9 고정 화면으로 발표한다'를 우리 반 피칭에 맞게 규칙 다섯으로 줄였습니다. 공개 스킬 원문이 아닙니다. 색과 말투는 팀의 `brand/persona.md`(없으면 `spec/design-brief.md` 또는 MVP 화면)에서 가져옵니다.

`pitch/outline.md`(없으면 저장소 최신 팀 문서)를 바탕으로 브라우저에서 동작하는 `pitch/index.html`을 만들 때 아래 5가지 규칙을 반드시 지킵니다.

## 1. 16:9 고정 프레임과 키보드 탐색
- 각 슬라이드는 `<section class="slide">`로 구분하고, 데스크톱 화면에서 16:9 비율(`width: 100vw; height: 100vh`)에 넘치지 않게 맞춥니다.
- `ArrowRight` / `Space` / `PageDown`으로 다음 장, `ArrowLeft` / `PageUp`으로 이전 장 이동, 우하단에 현재 장 번호(`3 / 10`)와 진행 막대를 표시합니다.

## 2. 한 장에 메시지 하나 — 발표용 큰 글씨
- 제목은 `clamp(2rem, 4vw, 3.4rem)`, 본문은 `clamp(1.1rem, 1.8vw, 1.5rem)` 이상으로 멀리 앉은 청중도 읽히게 키웁니다.
- 장마다 핵심 메시지 1문장 + 근거 숫자 1~2개 또는 시각 요소 1개만 남기고, 문단을 길게 늘어놓지 않습니다.
- 섹션 이름은 ① 문제 · ② 해결 · ③ 시장 · ④ BM · ⑤ MVP 데모 · ⑥ 팀·검증 · ⑦ 요청사항으로 씁니다.

## 3. 출처 · 분모 · `[가정]` 작은 글씨 표기
- 모든 숫자 아래에 작은 글씨(`0.9rem`)로 출처(공시·KOSIS·팀 조사 파일)와 분모, 또는 `[가정]` 표시를 붙입니다.

## 4. 인터랙티브 요소와 깨지지 않는 업로드 경로
- **`/demoday`에 단일 `pitch/index.html` 파일 1개만 올릴 때(40MB 이하)**: 이미지가 깨지지 않도록 Base64 data URI로 인라인 임베드하거나 순수 SVG를 씁니다. `../mvp/assets/` 같은 바깥 상대 경로는 절대 쓰지 않습니다.
- **영상(`teaser.mp4`)까지 포함해 Vercel(`npx vercel --prod`)로 배포할 때**: 영상·이미지를 `pitch/assets/`에 복사해 `./assets/` 상대 경로로 연결합니다.
- `[크]` 키비주얼 이미지와 15초 숏폼 티저(`<video controls muted playsinline>`) + 3컷 정지 화면 폴백을 넣고, 라이브 랜딩 데모 열기 버튼(`target="_blank"`)을 둡니다.
- `[데]` Chart.js CDN으로 손익/수요 차트를 넣고, 슬라이더 1개(`<input type="range">`)와 보수·기준·낙관 버튼을 누르면 차트 막대와 수치가 즉시 갱신되게 연결합니다.
- ⑤ MVP 데모 장의 버튼은 팀 최신 배포 주소를 새 탭으로 엽니다.

## 5. Chrome 16:9 PDF 백업 인쇄(`@media print`)
- `@media print`에 `@page { size: 1280px 720px; margin: 0; }`와 `break-after: page;`를 넣어 Chrome `Ctrl+P` → PDF 저장 시 슬라이드마다 한 장씩 깨짐 없이 출력되게 만듭니다.
- 배경색이 인쇄에서 사라지지 않게 `print-color-adjust: exact;`를 함께 넣고, 영상 자리에는 대표 이미지(`poster`)가 인쇄되게 합니다.
