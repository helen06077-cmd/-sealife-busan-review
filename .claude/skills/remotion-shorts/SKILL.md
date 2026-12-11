---
name: remotion-shorts
description: "우리 팀(어데GO) 세로 쇼츠 영상(9:16 · 1080x1920 · 30fps)을 Remotion으로 만들거나 고치거나 렌더할 때 쓴다. 10초 템플릿(video/remotion-test)의 화면 · 색 · 자막 · 렌더 규칙과 30초(900프레임) 확장 방법이다. 그림 생성 문장은 brand-visual, 자막 말투는 adego-writing을 따른다."
---

# 어데GO 세로 쇼츠 규칙 (remotion-shorts)

> **만든 날 · 근거:** 2026-12-11 · `video/remotion-test` 10초 템플릿을 렌더하고 확인한 결과(커밋 `5ab12b2`, 브랜치 `sunghan/remotion-test`)
> - 색 · 글꼴은 `.claude/skills/brand-visual/SKILL.md`(2026-12-10 팀 확정)를 따른다. 둘이 다르면 **brand-visual을 따른다.**
> - 숫자 · 출처 규칙은 `CLAUDE.md`를 따른다.

## 목적

누가 만들어도 세로 쇼츠가 같은 크기 · 같은 여백 · 같은 색으로 나오고, 휴대폰 화면 UI(제목 · 버튼 · 설명 글)에 자막이 가리지 않게 한다.

- **기준 코드:** `video/remotion-test/src/` (`theme.ts` · `Root.tsx` · `AdegoTest.tsx`)
- **기준 결과:** `video/remotion-test/out.mp4` (git 제외 · 각자 PC에서 렌더)

## 1. 화면 크기와 Safe Zone

| 항목 | 값 | 어디에 |
|---|---|---|
| 크기 | 1080 × 1920 (9:16) | `theme.ts` `video.width/height` |
| 프레임 | 30fps | `video.fps` |
| 길이 | 10초 = 300프레임 · 30초 = 900프레임 | `video.durationInFrames` |
| 위 여백 | 15% = **288px** | `safe.top` |
| 아래 여백 | 22% = **422px** | `safe.bottom` |
| 오른쪽 여백 | 18% = **194px** | `safe.right` (좋아요 · 댓글 버튼 자리) |
| 왼쪽 여백 | 64px (우리가 정한 값) | `safe.left` |

- 글자 · 숫자 · 로고를 놓을 수 있는 곳은 **가로 64~886px, 세로 288~1498px**(822 × 1210) 안뿐이다.
- Safe Zone 밖에는 배경 영상과 scrim만 둔다.
- 9:16 비율은 brand-visual에서 아직 **[확인 필요]**다. 팀이 정하기 전까지 이 스킬의 9:16을 쓰고, 결과물 설명에 [확인 필요]를 적는다.

## 2. 자막 쌓기와 한글 글꼴

- 자막을 담는 상자는 **`display: 'flex'` + `flexDirection: 'column'`**으로 한 줄씩 세로로 쌓는다. 줄 바꿈을 `<br>`이나 공백으로 맞추지 않는다.
- 한 줄에 한 덩어리 뜻만 넣는다. 예: `부산 여행,` / `차 없이` / `어디 가지?`
- `wordBreak: 'keep-all'`을 넣어 한글 낱말 가운데서 줄이 끊기지 않게 한다.
- 글꼴은 `theme.ts`의 묶음을 쓴다.

| 쓰임 | 값 |
|---|---|
| 자막 (본문) | `subtitleFont` = `'Pretendard', 'Noto Sans KR', 'Malgun Gothic', sans-serif` |
| 제목 · 로고 글자 | `fonts.title`(Cafe24 Ssurround) 뒤에 `subtitleFont`를 이어 붙임 |
| 굵기 | 400 · 700만 |

- Pretendard · Cafe24 글꼴 파일은 아직 프로젝트에 없다. PC에 안 깔려 있으면 **맑은 고딕으로 나온다.** 글꼴 파일을 `public/`에 넣어 불러올지는 [확인 필요].
- 글자 크기 기준(1080 폭): 큰 줄 96px · 보조 줄 60~68px · 출처 줄 30px · 카운트업 숫자 220px.

## 3. 색 · scrim · 배경 영상

### 색 (brand-visual 그대로)

| 자리 | 색 번호 | 쇼츠에서 쓰는 곳 |
|---|---|---|
| 주색 | **#3FB8AF** (바다 민트) | 띠 · 면만. **글자색 금지** |
| 보조색 | #ACDBE6 (바다) | 면 · 띠 |
| 배경색 | #FBF6E6 (크림) | **자막 글자색**(흰색 대신) · 배경 영상이 없을 때 바탕 |
| 강조색 | #F4876F (노을 산호) | 카운트업 숫자 |
| 글자 후보 | #5A4232 (진갈색) [확인 필요] | scrim 색 |

- 흰색 #FFFFFF · 검정은 쓰지 않는다. 부탁문에 "흰 자막"이 있어도 크림 #FBF6E6으로 쓴다.
- #3FB8AF와 #F4876F를 맞붙이지 않는다(밝기 차 1.02:1).

### scrim (글자 뒤 어두운 막)

| 층 | 값 |
|---|---|
| 화면 전체 | `rgba(90, 66, 50, 0.55)` = #5A4232 · 55% |
| 자막 상자 | `rgba(90, 66, 50, 0.82)` = #5A4232 · 82% · 모서리 40px · 안쪽 여백 56px 52px |

- **[확인 필요]** brand-visual은 투명도로 만든 중간색을 금지한다. scrim은 쇼츠 부탁문의 요구라 예외로 썼다. 팀이 정하면 이 표를 고친다.
- 그라데이션은 쓰지 않는다. 배경 영상이 없으면 크림 #FBF6E6 단색 바탕에 주색 띠를 둔다.

### 배경 영상: `public/` + `staticFile()`

1. 영상을 `video/remotion-test/public/`에 **영문 · 숫자 · 하이픈 이름**으로 복사한다. 예: `jiwon/demo/v51 쇼츠 티저.mp4` → `public/teaser-v51-shorts.mp4`
2. 코드에서는 `staticFile('teaser-v51-shorts.mp4')`로만 부른다. `../../jiwon/...` 같은 상대 경로나 `C:\` 경로를 쓰지 않는다.
3. 영상은 `<OffthreadVideo src={staticFile(...)} trimBefore={프레임} muted />`로 넣는다. `startFrom`은 옛 이름이라 `trimBefore`를 쓴다.
4. `public/*.mp4`는 git에서 빠져 있다. 다른 PC에서는 1번 복사부터 다시 한다.
5. 팀 영상에 제목 · 말풍선 글씨가 이미 박혀 있으면 `scale(1.42~1.5)` · `transformOrigin: '50% 46%'`로 휴대폰 화면만 남기고 박힌 글씨를 화면 밖으로 민다.

- 쓸 수 있는 세로 영상: `jiwon/demo/v51 쇼츠 티저.mp4` (1080×1920 · 27.2초). **v51 화면이라 지금 없는 '테마' 화면이 8~10초쯤에 나온다.** v54 이후 세로 영상이 생기면 바꾼다.
- `demoday/assets/teaser-v54-15s.mp4`는 1280×720 가로라 세로로 자르면 흐려진다.
- 블로그 장소 사진 · 실제 인물 얼굴은 배경으로 쓰지 않는다(brand-visual · CLAUDE.md).

## 4. 숫자 카운트업

- 근거 원문이 있는 숫자만 쓰고, **분모와 출처 줄을 같은 화면에** 넣는다.
  - 예: `아쿠아리움 리뷰 98건 중` / **`14`**`건` / `주차가 불편했다는 리뷰` / `씨라이프 부산아쿠아리움 카카오맵 리뷰 · 2026-11-16 수집`
  - 근거: `pitch/script.md` 2장 · `inputs/team_reviews.csv`
- 리뷰를 우리가 요약한 말에는 따옴표를 붙이지 않는다. 따옴표는 원문 그대로 옮길 때만 쓴다.
- 카운트업은 `Math.round(interpolate(frame, [시작, 시작+42], [0, 목표], clamp))`. 숫자가 다 오른 뒤 10프레임 넘게 멈춰 있게 한다.

## 5. 순서: 정지 화면 먼저, 그다음 렌더

PowerShell에서 `npx`가 막히면 `npx.cmd` · `npm.cmd`를 쓴다. Node를 막 깔아 `node`를 못 찾으면 새 터미널을 열거나 아래 첫 줄을 실행한다.

```powershell
$env:Path = [Environment]::GetEnvironmentVariable('Path','Machine') + ';' + [Environment]::GetEnvironmentVariable('Path','User')
cd video/remotion-test
npm.cmd install                       # 처음 한 번
npx.cmd tsc --noEmit                  # 타입 오류 0개 확인
npx.cmd remotion still AdegoTest out/still-45.png --frame=45 --scale=0.5
npx.cmd remotion still AdegoTest out/still-140.png --frame=140 --scale=0.5
npx.cmd remotion render AdegoTest out.mp4
npx.cmd remotion ffprobe -v error -show_entries stream=width,height,r_frame_rate,nb_frames:format=duration -of compact out.mp4
```

1. **씬마다 정지 화면 1장**을 뽑는다. 씬 가운데쯤, 카운트업은 다 오른 직후 프레임으로 뽑는다(10초 템플릿: 45 · 140 · 195 · 285).
2. 정지 화면에서 네 가지를 본다.
   - 잘림: 글자가 상자나 화면 밖으로 나가지 않았나
   - Safe Zone: 자막 상자가 가로 886px · 세로 288~1498px 안에 있나(`--scale=0.5`면 443px · 144~749px)
   - 읽힘: 크림 글자가 scrim 위에서 또렷한가
   - 숫자: 분모 · 출처 줄이 같이 보이나
3. 넷 다 맞으면 렌더한다.
4. `ffprobe` 결과가 `1080 · 1920 · 30/1 · nb_frames=300(30초면 900) · duration=10.0(30초면 30.0)`인지 확인하고 보고한다.

## 6. 30초(900프레임)로 늘릴 때 씬 나누기

10초 템플릿의 `frame < 90` 같은 조건문을 늘리지 말고, **씬을 컴포넌트로 나눠 `<Sequence>`로 잇는다.** 각 씬 안에서는 `useCurrentFrame()`이 0부터 다시 센다.

| 씬 | 프레임 | 초 | 내용 | 배경 컷 |
|---|---|---|---|---|
| 1 훅 | 0~90 | 0~3 | 질문 한 줄 | 시작 화면 |
| 2 문제 | 90~270 | 3~9 | 카운트업 숫자 1개 + 분모 · 출처 | 시작 화면 |
| 3 해결 ① | 270~420 | 9~14 | 네 가지 고르기(동행 · 기간 · 이동 방법 · 구) | 고르기 화면 |
| 4 해결 ② | 420~600 | 14~20 | 구별 경로 · 하루 일정 | 일정 화면 |
| 5 해결 ③ | 600~780 | 20~26 | 지도에서 따라가기 | 경로 화면 |
| 6 아웃트로 | 780~900 | 26~30 | 어데GO 로고 글자 + 주색 띠 + 한 줄 | 마지막 컷 |

- `theme.ts`의 `video.durationInFrames`를 900으로 바꾸거나, 30초용 `<Composition id="AdegoShorts30">`을 따로 등록한다.
- 씬 경계 앞뒤 10프레임은 투명도로 넘긴다(`fadeInOut`).
- 한 씬에는 자막 2~4줄만 둔다. 6초 넘는 씬은 줄을 차례로 띄운다(8프레임 간격).
- 정지 화면은 씬마다 1장(6장), 렌더 뒤 `nb_frames=900`을 확인한다.
- 각 씬에 어떤 화면을 넣을지와 자막은 v72 결정(경로 화면 하나, 테마 · 현지인 길 없음)에 맞춘다. 맞는 화면 영상이 없으면 [확인 필요]로 남긴다.

## 하지 말 것

- 비워 둘 여백(위 288 · 아래 422 · 오른쪽 194px)에 글자 · 숫자 · 로고 넣기
- 흰색 · 검정 글자, #3FB8AF 글자, 그라데이션 배경
- `staticFile` 없이 영상 경로 쓰기, 한글 · 공백 파일 이름을 `public/`에 두기
- 출처 · 분모 없는 숫자, 요약에 따옴표 붙이기
- 정지 화면 확인 없이 바로 `render`
- `out.mp4` · `public/*.mp4` · `.claude/skills/`(remotion-test 안 연결 폴더)를 git에 올리기

## 자주 틀리는 곳

1. **`node`를 못 찾음:** winget으로 깐 직후 열려 있던 터미널은 PATH가 옛것이다 → 새 터미널을 열거나 5절 첫 줄을 실행한다.
2. **Remotion에 딸린 ffmpeg의 필터 부족:** `fps` · `tile` · `hstack` 필터가 없다 → 장면 확인은 `-ss 초 -frames:v 1`로 한 장씩 뽑는다.
3. **스킬이 git에 두 벌:** `npx remotion skills add`가 만든 `video/remotion-test/.claude/skills/`는 `.agents/skills/`로 가는 연결(junction)인데 git은 진짜 파일로 센다 → `.gitignore`에 `.claude/skills/`를 둔다.
4. **글꼴이 맑은 고딕으로 나옴:** Pretendard · Cafe24가 PC에 없어서다. 오류가 아니다.
5. **배경 영상에 박힌 글씨가 자막과 겹침:** 3절 5번처럼 확대하고 scrim을 깐다.
