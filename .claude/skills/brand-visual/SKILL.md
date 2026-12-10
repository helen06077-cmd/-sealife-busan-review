---
name: brand-visual
description: "우리 팀(어데GO) 그림 · 포스터 · SNS 이미지를 만들거나 그림 생성 문장(프롬프트)을 쓸 때 쓴다. 팀 공식 그림 규칙이다. 글의 말투를 정할 때는 쓰지 않는다(adego-writing)."
---

# 어데GO 그림 규칙 (팀 공식 · brand-visual)

> **정한 날 · 사람:** 2026-12-10 · 팀 확정 (sunghan이 대화에서 확정)
> - 기준 그림은 황혜빈 안(`황혜빈/brand/hero.png`)으로 정했다. 오른쪽 아래 Gemini 워터마크(✦)를 지운 뒤 맨 위 `brand/`에 복사했다.
> - 주색은 **#3FB8AF**(바다 민트)로 정했다. 황혜빈 안의 #3F8FA3을 바꾼 것이다.
> - 보조색 · 배경색 · 강조색 · 글꼴 · 화풍 · 캐릭터 이름은 황혜빈 안(`brand-visual-황혜빈`)을 그대로 따른다.
> - 팀원별 스킬(`brand-visual-sunghan`, `brand-visual-황혜빈`)과 이 스킬이 서로 다르면 **이 스킬을 따른다.**

## 목적

어데GO의 그림이 어느 장면에서나 같은 캐릭터 · 같은 색 · 같은 그림체로 나오게 한다.

- **기준 그림:** `brand/hero.png` (1344×756 · 16:9 · 바탕 투명 PNG · 워터마크 지움)
- **바탕을 오린 그림:** `brand/hero-cutout.png` (`hero.png`와 같은 그림. 바탕이 이미 투명하다)
- **글과 그림이 다르면 기준 그림을 따른다.**

### 색 4가지

| 자리 | 색 번호 | 근거 |
|---|---|---|
| 주색 | **#3FB8AF** (바다 민트) | 2026-12-10 팀 확정 (#3F8FA3을 바꿈) |
| 보조색 | #ACDBE6 (바다) | `brand-visual-황혜빈` · v97 `--sea` |
| 배경색 | #FBF6E6 (크림) | `brand-visual-황혜빈` · v97 `--bg` |
| 강조색 | #F4876F (노을 산호) | `brand-visual-황혜빈` · v97 `--accent` |

- 위 4색 밖의 색(흰색 #FFFFFF · 검정 포함)과 그라데이션, 투명도로 만든 중간색은 쓰지 않는다. 단, `hero.png` 캐릭터 그림 안의 색은 그림 그대로 둔다.
- **글자 색 (계산값):**
  - #3FB8AF는 **글자색으로 쓰지 않는다.** #FBF6E6 바탕과의 대비가 2.24:1로, 큰 글씨 기준(3:1)에도 못 미친다. 주색은 로고 도형 · 버튼 · 띠 · 면에만 쓴다.
  - #3FB8AF 바탕 위에 #FBF6E6 글자를 올려도 2.24:1이다. 버튼 · 띠 안 글자도 이 조합으로는 쓰지 않는다.
  - 글자색은 4색 안에 없다. **글자색 [확인 필요].** 후보는 진갈색 #5A4232다(#FBF6E6 바탕 8.6:1, #3FB8AF 바탕 3.84:1, #ACDBE6 바탕 6.21:1). 팀이 정하기 전까지 글자가 필요하면 이 후보를 쓰고, 쓴 곳에 [확인 필요]를 적는다.
  - #3FB8AF와 #F4876F는 밝기가 거의 같다(1.02:1). 둘을 바로 맞붙이면 경계가 흐려지므로 사이에 #FBF6E6 여백이나 선을 둔다.

### 화풍 · 비율 · 글꼴

| 항목 | 값 | 근거 |
|---|---|---|
| 화풍 | 굵고 둥근 짙은 갈색 외곽선, 그림자 없는 평평한 파스텔 채색, 분홍 볼터치의 동글동글한 캐릭터, 맑은 낮의 부드럽고 고른 빛 | 기준 그림을 보고 읽음 |
| 비율 · 발표 · 데모 화면 · 티저 | 16:9 | `demoday/assets/` 그림 크기 · `pitch/script.md:136` |
| 비율 · 인스타그램 피드 · 숏폼 | [확인 필요] (4:5 · 1:1 · 9:16은 팀이 아직 정하지 않음) | — |
| 제목 글꼴 | Cafe24 Ssurround | `brand-visual-황혜빈` · v97 `--display` |
| 본문 글꼴 | Pretendard (400 · 700) | `brand-visual-황혜빈` · v97 `--body` |
| 말풍선 글꼴 | Cafe24 Ssurround Air | `brand-visual-황혜빈` · v97 `--hand` |

### 고정 묘사 (장면이 바뀌어도 그대로 붙인다)

**한국어**
부산을 여행하는 동글동글한 세 친구. 해리는 하얀 갈매기로, 머리 위에 꼬불한 깃털 하나, 목에 묶은 민트색 손수건, 끈으로 멘 산호색 카메라, 회색 날개 끝, 주황 발을 가졌다. 버터는 노릇한 식빵 모양의 새로, 이마에 꼬불한 깃털, 파란 삼각 스카프, 흰 날개, 주황 발을 가졌다. 나루는 하늘색 물고기로, 남색 줄무늬, 흰 배, 진한 파란 등지느러미와 꼬리를 가졌고, 빨간 핀 하나만 있는 글자 없는 지도를 들고 노란 허리 가방을 찼다. 셋 다 점 같은 눈, 분홍 볼터치, 입을 작게 벌리고 웃는 얼굴이다.

**English**
Three round, chubby friends traveling in Busan. Haeri is a white seagull with one curly feather on top of the head, a mint neckerchief tied at the neck, a coral camera on a strap, gray wing tips and orange feet. Butter is a golden toast-bread-shaped bird with a curly feather on the forehead, a blue triangle scarf, white wings and orange feet. Naru is a sky-blue fish with navy stripes, a white belly and a deep-blue dorsal fin and tail, holding a map with no writing and only one red pin, and wearing a yellow waist pouch. All three have dot eyes, pink blush cheeks and a small open-mouth smile.

## 순서

그림을 부탁받으면 이 차례로 한다.

1. **기준 그림을 함께 첨부하라고 알린다.** 그림 도구에 `brand/hero.png`를 먼저 올려야 생김새가 바뀌지 않는다.
2. **고정 묘사와 색 번호를 붙인다.** 위 고정 묘사(한 · 영)와 색 넷을 그대로 넣는다. 장면에 나오지 않는 친구는 묘사에서 뺀다.
3. **바꿀 것만 적는다.** 장면 · 구도 · 여백 · 비율처럼 이번에 달라지는 것만 새로 쓴다. 고정 묘사의 낱말은 고치지 않는다.
4. **나온 그림을 네 가지로 점검한다.**
   - 얼굴: 점 눈 · 분홍 볼 · 작게 벌린 입이 기준 그림과 같은가
   - 색: 소품 색(민트 손수건 · 산호 카메라 · 파란 스카프 · 노란 가방)과 배경 톤이 색 표와 맞는가
   - 비율: 부탁한 채널 비율로 나왔고, 캐릭터의 몸 비율이 기준 그림과 같은가
   - 화풍: 짙은 갈색 굵은 선과 평평한 파스텔 채색인가 (3D · 사진풍 · 그라데이션이 아닌가)
   - 어긋나면 다시 돌리기 전에 어느 낱말을 고칠지 먼저 적는다.

## 하지 말 것

- **그림 안 글자 · 숫자 · 로고 · 간판 글씨 (깃발 · 지도 포함):** 깃발 오타 "BUAN"이 실제로 나왔다. 글자는 그림 밖에서 글꼴로 올린다. (`sunghan/brand/image-prompt.md` 5절)
- **실제 인물 얼굴, 사진 같은 사람, 닉네임:** `CLAUDE.md` 「닉네임·얼굴은 공개 자료에 넣지 않는다」
- **이미 있는 캐릭터 · 마스코트와 닮은 모습:** image-prompt 5절
- **자동차 · 주차장:** 차 없이 다니는 여행 (`spec/spec.md`) · image-prompt 5절
- **군중, 1위 트로피 · 별점 · '최고' 표시:** image-prompt 5절
- **지도 위 경로선 · 'N분' 표시:** 걷는 길이를 모른다 (image-prompt 5절)
- **블로그 장소 사진을 섞거나 배경으로 쓰기:** `hyebeen/CLAUDE.md` 「내 PC에서만 보는 시안용」
- **캐릭터 이름을 모래 · 꼬미 · 파도(황혜빈 안)로 쓰기:** 2026-12-10 사람이 정한 이름은 버터(식빵 새) · 해리(갈매기) · 나루(물고기)
- **옛 주색 #3F8FA3, 임시 색 #3F7D58 · #2E4A62를 주색으로 쓰기:** 2026-12-10 주색은 #3FB8AF
- **#3FB8AF를 글자색으로 쓰기:** 대비 2.24:1 (위 「글자 색」)
- **워터마크(✦)가 남은 원본 `황혜빈/brand/hero.png`를 쓰기:** 지운 그림은 `brand/hero.png`

## 출력 예시

부탁: "세 친구가 바닷가를 걷는 발표용 표지 그림 프롬프트 써 줘"

| 유지할 것 | 바꿀 것 |
|---|---|
| (기준 그림 `brand/hero.png` 첨부) 고정 묘사 English 전체 + "Same art style as the reference image: thick rounded dark-brown outlines, flat pastel coloring, pink blush cheeks. Palette: #3FB8AF main, #ACDBE6 sub, #FBF6E6 background tone, #F4876F accents. No text, letters, numbers, logos or signboards anywhere (including flags and the map). No cars, no other people, no route lines, no watermark." | "16:9 landscape. Haeri, Butter and Naru walk side by side on a seaside path in Busan on a clear morning, looking at Naru's map together. Characters grouped in the right third; the left 45% is calm sky and sea, left empty for a title." |

## 자주 틀리는 곳

1. **그림 속 글씨:** 제목 · 이름 · 깃발 글씨가 들어가고 오타("BUAN")가 난다 → 하지 말 것 문장을 꼭 붙이고, 글자는 그림 밖에서 글꼴로 올린다.
2. **옛 주색:** 팀원 주문서 · 옛 초안 html과 앱(`--primary`)에는 아직 #3F8FA3이 남아 있다 → 그림 문장에는 #3FB8AF를 쓴다.
3. **주색 글자:** #3FB8AF로 제목을 쓰면 크림 바탕에서 잘 안 읽힌다 → 글자는 글자색(후보 #5A4232, [확인 필요])으로 쓴다.
4. **워터마크:** 생성기에서 새로 받은 그림에는 오른쪽 아래 ✦가 다시 붙는다 → 쓰기 전에 지운다.
