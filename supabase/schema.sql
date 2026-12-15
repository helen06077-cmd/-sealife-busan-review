-- 어데GO 여행 기록장 · Supabase 설정 (sunghan/spec/data-security-spec.md 기준, 2026-12-15)
-- SQL Editor에 전체를 붙여 넣고 한 번 실행한다. 같은 이름 표가 이미 있으면 전체가 취소된다.
-- 로그인 없음. anon은 읽기(select) · 쓰기(insert)만 하고, 고치기 · 지우기는 막는다.
begin;

create table public.trip_posts (
  id         uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  title      text not null check (char_length(btrim(title)) between 1 and 60),
  body       text not null check (char_length(btrim(body))  between 1 and 300),
  trip_code  text check (trip_code is null or trip_code like 'AGO1:%')  -- 일정이 없으면 null
);
create index trip_posts_created_at_idx on public.trip_posts (created_at desc);

-- RLS 켜기
alter table public.trip_posts enable row level security;

-- 권한: 먼저 모두 거두고, anon에 읽기 · 쓰기만 준다
revoke all on public.trip_posts from public, anon, authenticated;
grant usage on schema public to anon;
grant select on public.trip_posts to anon;
grant insert (title, body, trip_code) on public.trip_posts to anon;  -- id · created_at은 DB가 채운다

-- 정책
create policy "trip_posts 읽기" on public.trip_posts
  for select to anon using (true);

create policy "trip_posts 쓰기" on public.trip_posts
  for insert to anon with check (
    char_length(btrim(title)) between 1 and 60
    and char_length(btrim(body)) between 1 and 300
    and (trip_code is null or trip_code like 'AGO1:%')
  );
-- update · delete: 권한도 정책도 주지 않는다 → 막힘

commit;
