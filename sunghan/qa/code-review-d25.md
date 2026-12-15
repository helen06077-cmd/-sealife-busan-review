# 어데GO MVP v2 코드 리뷰 (D25 · 2026-12-15)

- 대상: `mvp-v2/api/ai.js`(커밋 안 된 작업 판), `supabase/schema.sql`, `.gitignore`, `mvp-v2/.gitignore`, 화면 코드(`mvp-v2/tools/team.js` → `assets/js/30-team.js`, `mvp-v2/tools/db.js` → `board/assets/db.js`, `board/index.html`)
- 방법: 읽기 전용 리뷰 분신이 점검하고, 주요 줄 번호를 직접 열어 다시 확인함
- 결과: **높음 0건 · 보통 5건** → 2단계 규칙(높음만 최대 2개 수정)에 따라 높음 수정은 없음. 이후 요청으로 보통 중 시간 제한 2건을 고침(아래 '수정 기록')

## 점검표

| 관점 | 파일:줄번호 | 발견한 문제 | 심각도 | 1줄 해결안 |
|---|---|---|---|---|
| 보안 | `mvp-v2/api/ai.js:85-106` | `/api/ai`에 호출 횟수 제한과 Origin 확인이 없음. 직접 POST를 반복하면 Gemini 한도를 소진할 수 있음(화면의 3초 쉬기 `tools/team.js:52`는 앱 버튼에만 적용) | 보통 | Origin을 배포 주소로 제한하고 IP별 분당 호출 제한 |
| 보안 | `supabase/schema.sql:28-33` | anon insert 정책이 글자 수만 검사하고 횟수 제한이 없어 공개 키로 스팸 글 가능 | 보통 | 짧은 간격 반복 insert를 막는 트리거 또는 속도 제한 |
| 입력 검증 | `supabase/schema.sql:11, 32` | `trip_code`는 `like 'AGO1:%'`만 검사, 길이 상한 없음 | 보통 | 표 check와 정책 둘 다에 `char_length(trip_code) <= 2000` 추가 |
| 오류 처리 | `mvp-v2/tools/team.js:45`, `mvp-v2/api/ai.js:68, 98-104` | 화면 fetch에 시간 제한이 없고, 서버는 Gemini 시간 초과(status 0) 때 한 번 더 불러 최대 약 30초 "쓰는 중이에요…"로 멈출 수 있음 | 보통 | fetch에 `AbortSignal.timeout(20000)`, 서버는 시간 초과 때 재호출 안 함 |
| 오류 처리 | `mvp-v2/tools/db.js:32, 53` | Supabase 저장·조회 fetch에 시간 제한이 없어 네트워크가 멈추면 "불러오는 중…"이 계속 남음 | 보통 | 두 fetch에 `AbortSignal.timeout(10000)` → 기존 catch가 안내 문구 표시 |

## 문제 없음으로 확인한 것

**보안**
- `mvp-v2/.env.local`, `mvp-v2/config.js`는 git에 올라가 있지 않고 `git log --all` 기록에도 없음. 무시 규칙: `mvp-v2/.gitignore:2`(`.env*`), `.gitignore:9`(`mvp-v2/config.js`), `.gitignore:13`(`.env.local`). `.env.example`만 예외(`mvp-v2/.gitignore:3`), 자리표시 글자만 있음
- 프런트 코드에 `AIza` 키 없음. Gemini 키는 서버 `process.env`에서만 읽고(`ai.js:94`) 헤더로 보내며(`ai.js:53`), 로그에는 status만 남김(`ai.js:103`)
- 화면은 `/api/ai`만 부르고 Gemini를 직접 부르지 않음(`tools/team.js:45`)
- service_role·secret 키는 브라우저에서 연결 끊음(`db.js:12-14`), 빌드에서도 막음(`build.py:135-143`)
- RLS 켜짐(`schema.sql:16`), 권한은 select·insert만(`schema.sql:19-22`), update·delete 막힘(`schema.sql:34`), insert 정책에 `with check` 있음

**입력 검증**
- AI 메모: 화면 `maxlength="300"`(`29-app-ui.js:462`), 빈 값·300자 초과 차단(`tools/team.js:41-42`), 서버도 400으로 차단(`ai.js:32-45, 92`)
- 기록장: 제목 `maxlength=60`(`board/index.html:375`), 빈 값·300자 확인(`board/index.html:473-475`, `db.js:26-30`), DB check·정책으로 1~60자·1~300자 강제(`schema.sql:9-10, 30-31`)
- 연타: AI 버튼은 await 전에 `disabled` 확인·설정(`tools/team.js:38, 43`), 끝난 뒤 3초 쉼(`tools/team.js:52`)
- 참고: 기록장 제출은 `ED=null`(`board/index.html:483`) 덕에 우연히 두 번 저장되지 않음. 버튼 `disabled`가 더 확실함

**오류 처리**
- `ai.js`: `r.ok` 확인(`:70`), try/catch(`:73-82, 100-101`), Gemini 15초 시간 제한(`:68`), 429·500대는 재호출 없이 대체 문구로 200 응답(`:29, 104-106`), 키 없으면 500 + 짧은 안내(`:95`)
- 화면: JSON이 아니어도 견딤(`tools/team.js:46`), 400이면 서버 문구, 그 외·예외는 "잠시 뒤 다시"(`:47-50`), 버튼 항상 복구(`:51-52`), 결과는 `textContent`로만 넣음(`:36`)
- Supabase: 저장 실패 시 토스트 + 이 브라우저에 보관(`db.js:33-38`), 조회 실패 시 "불러오지 못했어요"(`db.js:54, 63-65`)

## 수정 기록

- 2단계: 높음 항목이 없어 고친 파일 없음
- 추가 수정(사용자 요청, 보통 2건 · 오류 처리 시간 제한)
  - AI 호출: 화면 fetch에 20초 시간 제한(`tools/team.js` `AI_TIMEOUT`). 서버는 두 번 합쳐 15초 안에 끝내고, 시간 초과 · 네트워크 오류 때는 다시 부르지 않음(`api/ai.js` `TOTAL_MS`). 답이 규칙에 어긋날 때만 한 번 더 부름
  - 기록장: Supabase 저장 · 조회 fetch에 10초 시간 제한(`tools/db.js` `TIMEOUT`). 넘으면 기존 catch가 안내 문구를 보임
  - `AbortSignal.timeout`이 없는 오래된 브라우저는 예전처럼 시간 제한 없이 동작
  - `build.py`를 다시 돌려 `assets/js/30-team.js`, `board/assets/db.js`에 반영
  - 확인: 가짜 Gemini로 `api/ai.js` 실행 — 정상 200(1회), 429 · 500 대체 문구(1회), 규칙 위반 뒤 재시도 성공(2회), 시간 초과 대체 문구(1회 · 15초, 고치기 전에는 2회 · 약 30초)
- 추가 수정 2(사용자 요청, 남은 보통 3건)
  - `/api/ai` 출처 확인: 브라우저가 보낸 Origin이 배포 주소(host)와 다르거나 없으면 403(`api/ai.js` `sameOrigin`)
  - `/api/ai` 호출 수 제한: 1분에 IP당 6회, 서버 인스턴스 전체 60회, 넘으면 429(`api/ai.js` `tooMany`). IP는 해시로만 메모리에 1분 두고 저장 · 로그하지 않음. 화면은 403 · 429 때 "잠시 뒤 다시 눌러 주세요"
    - 한계: Vercel 인스턴스마다 따로 세고 새로 뜨면 비어서 완전한 제한은 아님. 완전하게 하려면 Vercel KV · Upstash 같은 공용 저장소가 필요(팀 결정)
  - 기록장 스팸 막기: insert 전 트리거 `trip_posts_limit` — 같은 제목 · 본문을 10분 안에 다시 올리면, 또는 1분에 전체 글이 20건을 넘으면 막음. 사람 구분 없이 글 내용 · 시각만 봄(IP 저장 안 함)
    - 한계: 스팸이 몰리면 일반 사용자도 1분 동안 못 올림(화면은 기존 "올리지 못했어요. 이 브라우저에는 남았어요" 안내)
  - `trip_code` 길이 상한 40000자: 표 check와 쓰기 정책 둘 다(`supabase/schema.sql`). 10일 × 16곳 일정을 담는 길이(추정). 화면도 넘으면 일정 없이 글만 올림(`tools/db.js` `CMAX`)
  - 이미 만든 DB용 덧붙이기 파일: `supabase/2026-12-15-limits.sql` — **Supabase SQL Editor에서 한 번 실행해야 반영됨**(여러 번 실행해도 같음)
  - 확인
    - `api/ai.js`: Origin 없음 · 다른 사이트 · 잘못된 값 403, 같은 IP 7번째 429, 다른 IP · localhost 200
    - SQL: PGlite(Postgres 17 WebAssembly)로 새 schema.sql, 예전 schema + 덧붙이기, 덧붙이기 두 번 모두 실행 — 보통 글 저장, 같은 글 다시 막힘, 3만 자 코드 저장, 4만 1자 코드 막힘, 1분 21번째 막힘, anon이 트리거 함수 직접 호출 막힘
- 보통 항목을 고칠 때: `assets/js/30-team.js`, `board/assets/db.js`는 빌드 결과물이므로 `mvp-v2/tools/team.js`, `mvp-v2/tools/db.js`를 고친 뒤 `build.py`를 다시 돌림. `schema.sql`을 바꾸면 Supabase SQL Editor에서도 실행해야 반영됨
