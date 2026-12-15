# 25일차 코드 리뷰 · 여행 기록장 DB · AI 연결 (황혜빈 · 2026-12-15)

> **대상:** 브랜치 `hyebeen/mvp-v2` 커밋 `bf0d254`(GitHub에 올린 판)
> **읽은 파일:** `hyebeen/mvp-v2/api/ai.js` · `supabase/schema.sql` · `.gitignore` · `hyebeen/mvp-v2/index.html` · `config.example.js` · `.env.example`
> **관점 3개:** 보안 · 입력 검증 · 오류 처리
> **줄 번호:** 리뷰할 때(`bf0d254`) 기준. 고친 뒤의 줄 번호는 '고친 내용'에 따로 적었다.

## 1. 점검표

| 관점 | 파일:줄번호 | 발견한 문제 | 심각도 | 1줄 해결안 | 상태 |
|---|---|---|---|---|---|
| 보안 | `hyebeen/mvp-v2/api/ai.js:86-107` | 서버에 호출 횟수 제한이 없다. 3초 쿨다운은 화면(`index.html:365`)에만 있어 `curl`로 `/api/ai`를 바로 부르면 우회된다. 무료 한도를 다 쓰면 모든 손님이 429를 받는다 | **높음** | 함수 안에 IP당 1분 N회 제한(메모리) + Google AI Studio 할당량 · 지출 한도 | **고침** |
| 보안 | `supabase/schema.sql:22-31` | 공개 키만 있으면 누구나 `trip_posts`에 끝없이 INSERT할 수 있다. 예전 서버(`server/DEPLOY.md`)의 '10분에 10글' 같은 제한이 없다 | **높음** | `before insert` 트리거로 최근 1분 N건을 넘으면 거절 | **고침** (SQL Editor에서 다시 Run 필요) |
| 보안 | `.gitignore:12-13` | `.env` · `.env.local`만 막는다. `.env.production.local` · `.env.development.local`은 무시되지 않는다(`git check-ignore`로 확인) | 보통 | `.env*`와 `!.env.example` 두 줄로 바꾼다 | **고침** |
| 보안 | `hyebeen/mvp-v2/index.html:175` | supabase-js를 `@2`로만 받아 버전이 고정되지 않았고, 무결성 검사(SRI)가 없다 | 보통 | 정확한 버전(`@2.x.y`) + `integrity` 속성 | **고침** |
| 입력 검증 | `hyebeen/mvp-v2/index.html:546-550` | [기록장에 올리기]를 빠르게 두 번 누르면 두 번째 처리가 `ED=null` 뒤에 `dec(ED.code)`(550줄)에서 TypeError를 낸다. 두 번 저장되지는 않지만 콘솔에 빨간 오류가 남는다 | 보통 | 처리 맨 앞에 `if(!ED) return;` 또는 저장 버튼 바로 비활성 | **고침** |
| 오류 처리 | `hyebeen/mvp-v2/index.html:327`, `:382` | CDN을 못 불러와도 "config.js에 주소와 공개 키를 넣어 주세요"가 떠서 원인과 다르게 안내한다 | 보통 | CDN 실패일 때는 "지금 모두의 글을 불러올 수 없어요"를 따로 보여 준다 | **고침** |
| 오류 처리 | `hyebeen/mvp-v2/index.html:358` | `/api/ai` 호출에 시간 제한이 없다. 응답이 걸리면 버튼이 "쓰는 중이에요…"로 오래 멈춘다(화면이 하얗게 되지는 않음) | 보통 | `fetch`에 `signal: AbortSignal.timeout(20000)` | **고침** |
| 오류 처리 | `supabase/schema.sql:17`, `:22` | `create policy`에 `if not exists`가 없어 SQL을 두 번 실행하면 "already exists" 오류로 멈춘다 | 보통 | 각 정책 앞에 `drop policy if exists …;` | **고침** |
| 입력 검증(문서) | `황혜빈/spec/data-security-spec.md:59` | 스펙은 AI 입력을 200자로 적었는데 코드는 300자다(`ai.js:9`, `index.html:339`) | 보통 | 스펙 3절 ②의 200자를 300자로 | **고침** |

## 2. 확인했고 문제없는 곳

- **키 하드코딩:** `index.html` · `config*.js`에서 `AIza` · `GEMINI_API_KEY` 값 0건. Gemini 키는 `ai.js:95`에서 `process.env`로만 읽는다.
- **`.env.local`:** git이 무시한다(`.gitignore:13`). git이 추적하는 env 파일은 `.env.example`뿐이다.
- **RLS:** 켜져 있다(`schema.sql:14`). 읽기와 검사를 통과한 쓰기만 허용하고, UPDATE · DELETE 정책은 없다(`:17-33`).
- **빈 값 · 300자:** 화면(`index.html:352-353`, `maxlength` `:455`)과 서버(`ai.js:35-36`) 두 곳에서 막는다.
- **AI 버튼 연타:** 누르면 바로 비활성(`index.html:356`), 3초 뒤 다시 켜짐(`:365`), 비활성일 때 클릭 무시(`:368`).
- **Gemini 429 · 500:** 다시 부르지 않고 대체 문구(`ai.js:105-107`). 화면은 JSON이 아닌 응답 · 네트워크 실패에도 대체 문구(`index.html:359-363`).
- **DB 실패:** 목록을 못 불러오면 안내 문구(`:385`), 저장 실패는 토스트를 띄우고 글은 이 브라우저에 남는다(`:557-558`).
- **XSS:** DB 글은 `esc()`로(`cloudCard`), AI 답은 `textContent`로만 넣는다(`:343-347`, `:372`).

## 3. 고친 내용 ('높음' 2개)

### ① `/api/ai` 서버 호출 횟수 제한 — `hyebeen/mvp-v2/api/ai.js:26-43`, `:113`
- 한 접속(IP)은 1분에 5회, 함수 인스턴스 전체는 1분에 30회까지 받는다. 넘으면 `429 {"error":"잠시 뒤 다시 눌러 주세요"}`와 `Retry-After: 60`을 돌려준다.
- 화면은 이 429를 받으면 기존 대체 문구를 보여 준다(`index.html:362`). 화면 코드는 고치지 않았다.
- IP는 메모리에서만 세고 저장 · 로그하지 않는다.
- **확인:** 제한 함수만 떼어 돌려 봤다. 같은 IP는 6번째부터 막히고, 전체 30회가 넘으면 다른 IP도 막힌다. Vercel에 올려 실제로 부르지는 않았다.
- **한계:** Vercel은 함수 인스턴스가 여러 개 뜰 수 있어 완전한 전체 제한은 아니다. Google AI Studio에서 할당량 · 지출 한도를 함께 건다 `[확인 필요]`.

### ② `trip_posts` 쓰기 횟수 제한 — `supabase/schema.sql:33-53`
- `before insert` 트리거 `trip_posts_rate_limit`이 최근 1분 동안 들어온 글이 10건 이상이면 새 글을 거절한다(테이블 전체 기준).
- 거절되면 화면은 기존 토스트 "모두의 글에는 못 올렸어요. 글은 이 브라우저에 남아 있어요."를 띄운다(`index.html:557-558`).
- `create or replace function`과 `drop trigger if exists`를 써서 이 부분만 다시 실행해도 된다.
- **확인:** Supabase에서 실행해 보지 않았다. 이미 테이블을 만들었다면 SQL Editor에서 5) 부분만 Run 한다.
- **한계:** 테이블 전체 기준이라 도배가 들어오면 다른 손님의 글도 1분 동안 막힌다.

### ③ 보통 7개 (같은 날 이어서 고침)

| 항목 | 고친 곳 | 고친 내용 | 확인 |
|---|---|---|---|
| `.env` 무시 범위 | `.gitignore` | `.env` · `.env.local` → `.env*` + `!.env.example` | `git check-ignore`: `.env.local` · `.env.production.local` · `.env.development.local` 무시, `.env.example`은 올라감 |
| CDN 고정 · SRI | `index.html` supabase-js `<script>` | `@supabase/supabase-js@2.120.0/dist/umd/supabase.js` + `integrity="sha384-…"` + `crossorigin` | 받은 파일의 sha256이 jsDelivr 기록과 같음. 버전을 올릴 때는 integrity도 함께 바꾼다 |
| 저장 연타 오류 | `index.html` 글쓰기 submit 처리 맨 앞 | `if(!ED) return;` | 문법 검사만 함 |
| CDN 실패 안내 | `index.html` `DB_WHY` · `cloudView` | 연결 안 한 까닭(config · secret · cdn)별로 다른 안내 문구 | 문법 검사만 함 |
| AI 호출 시간 제한 | `index.html` `aiAsk` | `fetch`에 `AbortSignal.timeout(20000)`(지원 안 하는 브라우저는 그대로), 넘으면 대체 문구 | 문법 검사만 함 |
| 정책 다시 실행 | `supabase/schema.sql` 2) · 3) | 각 `create policy` 앞에 `drop policy if exists …` | Supabase에서 실행해 보지 않음 |
| 스펙 글자 수 | `황혜빈/spec/data-security-spec.md` 3절 ② | 소감(AI 입력) 200자 → 메모(AI 입력) 300자 | 코드(`ai.js` `MAX_TEXT`)와 같음 |

## 4. 브라우저 · SQL에서 확인할 것

1. `curl`로 `/api/ai`를 1분 안에 6번 부르면 6번째가 429와 "잠시 뒤 다시 눌러 주세요"를 받는다.
2. SQL Editor에서 1분 안에 글 11건을 넣으면 11번째가 `too many posts`로 거절된다.
3. 화면에서 2번 상황일 때 글을 올리면 토스트가 뜨고, 글은 '✍️ 내 글'에 남는다.
4. `schema.sql` 전체를 두 번 Run 해도 오류 없이 끝난다.
5. 개발자 도구에서 jsDelivr 요청을 막고(Network → Block request URL) '☁️ 모두의 글'을 열면 "지금은 모두의 글을 불러올 수 없어요"가 뜬다. 콘솔에 SRI 오류가 없어야 한다.
