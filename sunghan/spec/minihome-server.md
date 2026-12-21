# 어데GO 여행 기록장(미니홈피) 서버 한눈에 보기

> 정리한 날: 2026-12-18 · 읽은 파일: `supabase/schema.sql` · `supabase/2026-12-15-limits.sql` · `mvp-v2/assets/db.js` · `mvp-v2/assets/js/12-v37-triplog.js` · `sunghan/spec/data-security-spec.md`
> 이 파일은 설명만 담는다. SQL 원본은 `supabase/schema.sql` 한 곳에만 있다. 인증키는 적지 않는다.

## 1. 서버가 두 가지 있다

| | 팀 MVP v2 기록장 (지금 쓰는 것) | 앱 안 미니홈피 (v100, 예전 설계) |
|---|---|---|
| 어디 | `mvp-v2/` → `board/` 기록장 | `adego-android` 앱 · `12-v37-triplog.js` |
| DB | Supabase 표 1개 `trip_posts` | Supabase `trip_posts` · `trip_comments` · 비공개 사진 버킷 `trip-photos` |
| 로그인 | 없음 (anon 키로 읽기 · 쓰기만) | 익명 로그인(`/auth/v1/signup`), 세션은 브라우저에 저장 |
| 지우기 · 고치기 | 막힘 | 내가 쓴 글 · 댓글만 지움 |
| 사진 · 댓글 | 없음 | JPEG 1장(2MiB, GPS 제거) · 댓글 |
| 상태 | 작동 중 (PR #42) | `mvp-v2`에서는 연결 끊음 (`SUPA={url:"",key:""}`) |

아래 2~6절은 **지금 쓰는 팀 MVP v2 기록장** 이야기다.

## 2. 표 `trip_posts`

| 열 | 자료형 | 규칙 |
|---|---|---|
| `id` | `uuid` | 기본 키 · DB가 채움 (`gen_random_uuid()`) |
| `created_at` | `timestamptz` | DB가 채움 (`now()`) · 최신순 색인 있음 |
| `title` | `text` | 빈 값 안 됨 · 1~60자 |
| `body` | `text` | 빈 값 안 됨 · 1~300자 · 글자만 |
| `trip_code` | `text` | 빈 값 됨 · 있으면 `AGO1:`로 시작 · 40,000자 이하 |

- 저장하지 않는 것: 별명, 위치, 사진, 연락처, IP.
- 처음 만들 때 예시 글 3개를 넣는다 (표가 비어 있을 때만).

## 3. 누가 무엇을 할 수 있나 (RLS)

| 동작 | anon(손님) | 이유 |
|---|---|---|
| 읽기 `select` | 됨 | 정책 "trip_posts 읽기" |
| 쓰기 `insert` | 됨 · `title` `body` `trip_code` 세 칸만 | 정책 "trip_posts 쓰기"가 글자 수를 한 번 더 확인 |
| 고치기 `update` · 지우기 `delete` | 막힘 | 권한도 정책도 주지 않음 |

## 4. 스팸 막기 (트리거 `trip_posts_limit`)

- 같은 제목 · 본문을 10분 안에 다시 올리면 막는다 → "같은 글을 방금 올렸어요"
- 1분 동안 전체 글이 20건이 되면 막는다 → "지금 글이 많이 올라오고 있어요…"
- 로그인이 없어서 사람은 구분하지 않고 글 내용 · 시각만 본다.

## 5. 앱이 서버를 부르는 방법 (`mvp-v2/assets/db.js`)

```text
config.js (window.ADG_DB = {url, key})  ── gitignore, 공개 키만
        │  비어 있으면 → 이 브라우저에만 저장(서버 안 부름)
        │  비밀 키(sb_secret_ · service_role)면 → 연결 거부
        ▼
supabase-js 2.120.0 (jsDelivr, integrity 검사, 10초 제한)
        │
        ├─ 저장 save(): 새 글 올리기 · '이 추천 저장' → insert 1건
        └─ 조회 list(): '전체 글' 위에 최신 20건 (created_at 내림차순)
```

- 글은 화면에 `textContent`로만 넣는다 (HTML 태그가 실행되지 않음).
- `trip_code`가 형식에 안 맞거나 40,000자를 넘으면 일정 없이 글만 올린다.
- `board/assets/db.js`는 `tools/build.py`가 복사한 파일이라 손으로 고치지 않는다.

## 6. 서버를 새로 만들 때 순서

1. Supabase 프로젝트를 만든다.
2. SQL Editor에 `supabase/schema.sql`을 통째로 붙여 넣고 실행한다 (여러 번 실행해도 결과 같음).
3. 12-15 전에 만든 프로젝트라면 `supabase/2026-12-15-limits.sql`도 한 번 실행한다.
4. `mvp-v2/config.example.js`를 `config.js`로 복사해 Project URL과 공개 키를 넣는다. GitHub에는 올리지 않는다.

## 7. 남은 일

- 하루 호출 한도 `[확인 필요]` (Gemini `/api/ai` 쪽)
- 팀 스펙 `spec/spec-v2.md` 6 · 7절은 아직 "DB 뺌"으로 적혀 있다. 이 서버는 sunghan 안이라 팀 확인이 남았다.
