# 데이터 · 보안 스펙 — 어데GO 여행 기록장 · 황혜빈 (2026-12-15 확정)

> **정한 사람 · 날:** 황혜빈 · 2026-12-15 ("데이터 스펙 확정, 별명 빼고")
> **읽은 자료:** `hyebeen/spec/spec-v2.md` · `server/DEPLOY.md` · `jiwon/board/index.html` · `hyebeen/brand/` · `황혜빈/brand/` · `.claude/skills/adego-writing/SKILL.md` · `docs/ai-roadmap.md` · `CLAUDE.md`
> **제외 범위:** 로그인 · 회원가입은 오늘 하지 않는다.

## 0. 먼저 맞출 것 `[확인 필요]`

- **팀 합의:** DB에 글을 쌓는 것은 팀 스펙 Cut C2('DB · 로그인 뺌')와 `hyebeen/spec/spec-v2.md` 5절 1번(공개 서버 배포 안 함)을 바꾸는 일이다. 구현 전에 팀과 맞춘다.
- **배포처:** 지금 서버 문서는 PythonAnywhere(`server/DEPLOY.md`)인데, `docs/ai-roadmap.md`는 Vercel을 적었다. 어느 쪽으로 갈지 정해야 한다.
- **배포 폴더 `index.html`:** 저장소에서 찾지 못했다. 서버가 내보내는 화면은 `busan-routes_초안_v97.html`이고, 기록장은 `jiwon/board/index.html`이다.
- **무료 한도:** Supabase와 Gemini API의 무료 한도와 상업 이용 조건은 저장소에 없다. 가입 전에 공식 페이지에서 확인한다.
- **Supabase 연결 중복 (2026-12-15 황혜빈 결정):** 기록장 연결은 `hyebeen/mvp-v2` 브랜치 커밋 `214cbe3`(`supabase/schema.sql` · `hyebeen/mvp-v2/index.html`의 '☁️ 모두의 글')을 쓴다. 같은 날 origin/main에 올라온 sunghan의 `33f7dad`(`mvp-v2/board`의 `trip_posts` 연결)는 같은 일을 한 중복이다. main과 합칠 때 이 결정대로 정리하되, 팀 `mvp-v2/board` 코드를 지우거나 고치는 일은 sunghan · 팀과 맞춘 뒤에 한다. 팀 합의는 아직이다.

## 1. 테이블 `trip_posts` (단일 테이블 · 열 5개)

| 열 이름 | 자료형 | 비고(빈 값 허용 여부) |
|---|---|---|
| `id` | `uuid` | 기본 키. 비울 수 없음 · 기본값 `gen_random_uuid()` |
| `created_at` | `timestamptz` | 비울 수 없음 · 기본값 `now()` (올린 시각은 서버가 붙임) |
| `title` | `text` | 비울 수 없음 · 1~80자 |
| `body` | `text` | 빈 값 허용(길만 올리는 글) · 3000자 이하 · 일반 글(HTML 아님) |
| `route_code` | `text` | 비울 수 없음 · `AGO1:`로 시작 · 20000자 미만 |

- **별명은 저장하지 않는다**(2026-12-15 결정). 화면에는 "이름 없는 여행자"로 보인다.
- 구 목록(`gus`)은 열로 두지 않는다. 화면에서 `route_code`를 `dec()`로 풀어 얻는다.
- 좋아요 · 댓글 · 사진 · 위치 · 연락처 · 접속 주소(IP)는 저장하지 않는다.
- 글자 수 기준(80 · 3000 · 20000)은 지금 서버 규칙(`server/DEPLOY.md`)에서 그대로 가져왔다.

```sql
create table trip_posts (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  title text not null check (char_length(title) between 1 and 80),
  body text check (body is null or char_length(body) <= 3000),
  route_code text not null check (route_code like 'AGO1:%' and char_length(route_code) < 20000)
);
```

## 2. AI 킬러 기능 · 여행 기록 초안 쓰기 (Gemini API)

| 항목 | 내용 |
|---|---|
| 입력 | 글에 붙인 여행 길(`route_code`를 풀어 얻은 일차 · 구 · 장소 이름, 40개까지) + 여행자가 쓴 한 줄 메모(1~300자, 빈 값이면 400) |
| 출력 | JSON 하나 `{"headline": 40자 이하 제목 후보, "reason": 300자 이하 소개 초안 3~4문장}`. Gemini에 `responseMimeType: "application/json"`과 스키마로 받고, 서버가 글자 수 · 금지어를 한 번 더 검사한다. 화면에는 **초안으로만** 보이고, 여행자가 [제목에 넣기] · [내용에 넣기]로 옮긴 뒤 고쳐서 [올리기]를 눌러야 저장된다 |
| 브랜드 톤 | 시스템 지시에 `adego-writing` 말투를 넣는다. 다정한 존댓말로 쓰고, 들뜬 광고 말투와 최상급을 쓰지 않으며, '붐벼요 · 한산해요' 같은 금지어를 쓰지 않는다. 캐릭터 대사는 넣지 않는다 |
| 사실 지키기 · 실패 시 | 받은 장소 이름만 쓰고, 목록 밖의 장소 · 숫자 · 가격은 쓰지 않게 한다. 실패 · 429 · 형식 오류면 다시 부르지 않고 대체 문구("지금은 초안을 만들지 못했어요…")를 보여 주며, 직접 쓰는 글쓰기는 그대로 된다. 버튼은 전송 중 비활성, 응답 뒤 3초 쉰다 |
| 만든 곳 | `hyebeen/mvp-v2/api/ai.js`(Vercel 서버리스 함수 `/api/ai`) · 글쓰기 화면 '✨ AI 초안 받기'(한국어 화면만) |

- AI가 쓴 초안은 DB에 따로 저장하지 않는다. 여행자가 올린 글만 `trip_posts`에 들어간다.

## 3. 보안 스펙

1. **API 키 격리 위치 (2026-12-15 고침):**
   - **Supabase:** 브라우저가 `@supabase/supabase-js`(CDN)로 바로 붙는다. 그래서 **Project URL과 공개 키(Publishable · anon)만** 브라우저에 둔다. 두 값은 `hyebeen/mvp-v2/config.js`에만 적고, 이 파일은 `.gitignore`로 GitHub에 올리지 않는다(빈 틀 `config.example.js`만 올림). 공개 키는 브라우저에서 누구나 볼 수 있으므로, 막는 일은 3번 RLS가 맡는다.
   - **service_role(Secret) 키:** 어디에도 쓰지 않는다. 화면은 `sb_secret_…` 키나 역할이 `service_role`인 키가 들어오면 연결하지 않는다.
   - **Gemini 키:** 브라우저에 두지 않고 **서버 환경변수에만** 둔다. 브라우저는 우리 서버의 `/api/draft`만 부른다(아직 만들지 않음).
   - 어떤 키도 HTML · 노트 · 메신저에 적지 않는다(CLAUDE.md).
2. **입력 글자 수 제한:** 제목 80자 · 본문 3000자 · 메모(AI 입력) 300자 · 기록 코드 20000자 미만 · 요청 하나 64KB. 화면 `maxlength`, 서버 검사, DB `CHECK` **세 곳에서 똑같이** 막는다. 같은 접속은 10분에 10글까지 올릴 수 있다(지금 서버 규칙).
3. **Supabase RLS 규칙:** `trip_posts`에 RLS를 켠다. 익명(`anon`) 사용자에게 **SELECT는 허용**하고, **INSERT는 허용하되 `WITH CHECK`로 글자 수와 `AGO1:` 형식을 검사**한다. **UPDATE · DELETE는 정책을 두지 않아 막는다.** 글 지우기는 운영자가 Supabase 관리 화면에서 직접 한다.

```sql
alter table trip_posts enable row level security;
create policy "read all" on trip_posts for select to anon using (true);
create policy "insert checked" on trip_posts for insert to anon with check (
  char_length(title) between 1 and 80
  and (body is null or char_length(body) <= 3000)
  and route_code like 'AGO1:%' and char_length(route_code) < 20000
);
-- update · delete 정책 없음 = 차단
```

## 4. 완료 기준

- [ ] 글 하나를 올리면 `trip_posts`에 5열로 한 줄이 생기고, 별명 열은 없다.
- [ ] 81자 제목이나 `AGO1:`이 없는 코드를 넣으면 화면 · 서버 · DB 중 한 곳에서 거절된다.
- [ ] 익명 키로 UPDATE · DELETE를 시도하면 0줄이 바뀐다.
- [ ] `git grep`으로 GitHub에 올라가는 파일(git이 추적하는 파일)에서 키 문자열이 0건 나온다. 내 PC의 `config.js`는 `.gitignore`로 빠져 있어 셈에 넣지 않는다.
- [ ] Gemini를 끄더라도 글쓰기 · 올리기가 그대로 된다.

## 출처

| 사실 | 매체·날짜 | URL | 원천 | 확인 상태 · 확인일 |
|---|---|---|---|---|
| 글자 수 제한(80 · 3000 · 20000) · 64KB · 10분 10글 | `server/DEPLOY.md` · 2026-12-09 | 저장소 파일 | 팀 문서 | 확인 · 2026-12-15 |
| DB · 로그인 뺌(Cut C2), 오늘 공개 서버 배포 안 함 | `hyebeen/spec/spec-v2.md` · 2026-12-14 | 저장소 파일 | 팀 문서 | 확인 · 2026-12-15 |
| 키는 환경변수에만, Supabase RLS 켬 | `docs/ai-roadmap.md` | 저장소 파일 | 팀 문서 | 확인 · 2026-12-15 |
| 말투 규칙(다정한 존댓말 · 금지어) | `.claude/skills/adego-writing/SKILL.md` | 저장소 파일 | 팀 스킬 | 확인 · 2026-12-15 |
| Supabase · Gemini 무료 한도 · 이용 조건 | — | — | — | [확인 필요] |
