# 데이터 · 보안 스펙 — 어데GO 여행 기록장 (2026-12-15 확정)

> **정한 사람 · 날:** sunghan · 2026-12-15 ("데이터 스펙 확정")
> **확정 때 바꾼 것:** 글 본문(`body`)을 **300자 이하**로 정했다(초안에서는 `[확인 필요]`).
> **읽은 자료:** `spec/spec-v2.md` · `sunghan/spec/spec-v2.md` · `mvp-v2/index.html` · `mvp-v2/board/index.html` · `brand/` · `.claude/skills/brand-visual/SKILL.md` · `.claude/skills/adego-writing/SKILL.md` · `AGENTS.md`
> **팀 스펙과의 관계:** `spec/spec-v2.md` 6 · 7절은 서버 · DB를 뺐다. 이 파일은 그 위에 DB 1개와 AI 기능 1개를 더하자는 **sunghan 안**이고, 팀이 받아들이기 전까지 `spec/spec-v2.md`가 먼저다.

## 1. 범위

| 넣는 것 | 빼는 것 (오늘 제외 범위) |
|---|---|
| Supabase 테이블 1개 `trip_posts` (열 5개) | 로그인 · 회원가입 · 내 글 고치기 · 지우기 |
| 기록장 글 올리기 · 읽기 | 별명 · 좋아요 · 댓글 · 사진 · 위치 |
| Gemini로 글 초안 만들기 1개 | 추천 장소 · 이동 계산 규칙 바꾸기 |

- 지금 기록장 글은 이 브라우저의 `localStorage` `busanBlogDemo`에만 있다(`mvp-v2/board/index.html` 16줄). 이 테이블이 그 글 목록을 대신한다. `busanTripLog` · `busanTripImport` · `busanTripScrap`은 그대로 `localStorage`에 둔다.

## 2. 테이블 `trip_posts`

| 열 이름 | 자료형 | 비고(빈 값 허용 여부) |
|---|---|---|
| `id` | `uuid` (기본값 `gen_random_uuid()`) | 안 됨 · 기본 키 |
| `created_at` | `timestamptz` (기본값 `now()`) | 안 됨 |
| `title` | `text` | 안 됨 · 1~60자 (기록장 `maxlength="60"`과 같음) |
| `body` | `text` | 안 됨 · 1~300자 · 글자만(HTML 태그 · 사진 없음) |
| `trip_code` | `text` | 됨 · 있으면 `AGO1:`로 시작 · 조건, 날짜별 장소, 시각만 담음 |

- **넣지 않는 값:** 별명(`AGENTS.md` "닉네임은 공개 자료에 넣지 않는다"), 위치("위치는 저장하거나 보내지 않는다"), 사진(블로그 사진 저작권), 연락처.
- `trip_code` 길이 상한 `[확인 필요]` — 지금 만들어지는 `AGO1:` 코드의 가장 긴 길이를 재 보지 않았다.

```sql
create table public.trip_posts (
  id         uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  title      text not null check (char_length(title) between 1 and 60),
  body       text not null check (char_length(body)  between 1 and 300),
  trip_code  text check (trip_code is null or trip_code like 'AGO1:%')
);
```

## 3. AI 킬러 기능 — "내 여행으로 기록장 글 초안 쓰기" (Gemini)

| 항목 | 내용 |
|---|---|
| 입력 | 지금 일정의 기록 코드(`AGO1:` · 동행, 도착지, 날짜별 장소 · 시각) + 사용자 한 줄 메모(200자 이하) |
| 출력 | JSON `{"title": "60자 이하", "body": "300자 이하, 3~5문장"}` → 기록장 글쓰기 칸에 초안으로 채움. 사용자가 고친 뒤 올림 |
| 브랜드 톤 | `adego-writing` 그대로: 다정한 존댓말 · 짧은 문장 · 쓰지 않는 말(최고 · 1위 · 꼭 가야 할 · 붐벼요 · 한산해요 등) 금지 · 코드에 있는 장소 이름과 시각만 쓰고, 이동 시간에는 '(추정)'을 붙임 |
| 실패할 때 | 금칙어나 코드에 없는 숫자가 나오면 한 번 다시 부름. 또 안 되면 빈 초안과 "초안을 만들지 못했어요. 직접 써 주세요."를 보임 |

- 부르는 곳: Supabase Edge Function `ai-draft`(이름은 제안). 브라우저는 Gemini를 직접 부르지 않는다.
- 쓸 Gemini 모델 · 하루 호출 한도 `[확인 필요]`.

## 4. 보안 규칙 3줄

1. **서버 키 격리:** Gemini 키는 Supabase Edge Function 비밀값 `GEMINI_API_KEY`에만 둔다. `mvp-v2/index.html` · `assets/js` · `board/` · git · 노트 어디에도 적지 않는다. 브라우저에는 공개용 anon 키만 있다.
2. **300자 검증:** `body`는 300자, `title`은 60자, AI 메모는 200자 이하다. 세 곳에서 막는다: 화면 `maxlength` → Edge Function에서 Gemini 부르기 전 검사 → DB `check` 제약(2절 SQL).
3. **RLS 읽기 · 쓰기만 허용:** RLS를 켜고 누구나 **읽기(select)** 와 **쓰기(insert)** 만 할 수 있다. 쓰기는 2절 제약을 통과해야 한다. **고치기(update) · 지우기(delete)는 모두 막는다** — 로그인이 없어 글 주인을 알 수 없다.

```sql
alter table public.trip_posts enable row level security;

create policy "trip_posts 읽기" on public.trip_posts
  for select to anon using (true);

create policy "trip_posts 쓰기" on public.trip_posts
  for insert to anon with check (
    char_length(title) between 1 and 60
    and char_length(body) between 1 and 300
    and (trip_code is null or trip_code like 'AGO1:%')
  );
-- update · delete 정책은 만들지 않는다 → RLS가 막는다
```

## 5. 완료 기준

- [ ] 글 하나를 올리고 다른 브라우저에서 새로 고치면 같은 글이 보인다.
- [ ] 301자 본문은 화면 · Edge Function · DB 세 곳 모두에서 거부된다(화면을 거치지 않고 바로 보내도 DB가 막는다).
- [ ] anon 키로 update · delete를 보내면 아무 행도 바뀌지 않는다.
- [ ] 배포 폴더(`mvp-v2/`) 전체에서 `GEMINI_API_KEY` 값과 `AIza`로 시작하는 문자열이 0건이다.
- [ ] AI 초안 10건에 '쓰지 않는 말'이 0건이고, 코드에 없는 장소 · 시각이 0건이다.

## 6. 팀이 정할 것

- [ ] `spec/spec-v2.md` 6절 "DB · 로그인 그대로 뺌"을 바꿀지(이 파일을 받아들일지)
- [ ] 로그인이 없어 누구나 쓸 수 있다 → 도배 글 막는 방법(Edge Function 호출 횟수 제한 등) `[확인 필요]`
- [ ] Gemini에 보내는 것은 기록 코드와 메모뿐이다. 메모에 개인정보를 쓰지 말라는 안내 문구를 넣을지
- [ ] `mvp-v2/tools/build.py`는 DB 주소가 남으면 멈춘다(`mvp-v2/README.md`). 이 테이블을 쓰려면 그 검사를 바꿔야 한다
