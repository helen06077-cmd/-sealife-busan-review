-- 어데GO 여행 기록장 · Supabase 설정 (sunghan/spec/data-security-spec.md 기준, 2026-12-15)
-- SQL Editor에 전체를 붙여 넣고 한 번 실행한다. 같은 이름 표가 이미 있으면 전체가 취소된다.
-- 로그인 없음. anon은 읽기(select) · 쓰기(insert)만 하고, 고치기 · 지우기는 막는다.
begin;

create table public.trip_posts (
  id         uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  title      text not null check (char_length(btrim(title)) between 1 and 60),
  body       text not null check (char_length(btrim(body))  between 1 and 300),
  trip_code  text check (trip_code is null or (trip_code like 'AGO1:%' and char_length(trip_code) <= 40000))  -- 일정이 없으면 null · 10일 × 16곳을 넉넉히 담는 길이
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
    and (trip_code is null or (trip_code like 'AGO1:%' and char_length(trip_code) <= 40000))
  );
-- update · delete: 권한도 정책도 주지 않는다 → 막힘

-- 스팸 막기(로그인이 없어 사람을 구분하지 않고 글 내용 · 시각만 본다. IP는 저장하지 않는다)
--  · 같은 제목 · 본문을 10분 안에 다시 올리면 막는다
--  · 1분 동안 전체 글이 20건을 넘으면 막는다
create or replace function public.trip_posts_limit() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if exists (select 1 from public.trip_posts
             where created_at > now() - interval '10 minutes'
               and title = new.title and body = new.body) then
    raise exception '같은 글을 방금 올렸어요';
  end if;
  if (select count(*) from public.trip_posts where created_at > now() - interval '1 minute') >= 20 then
    raise exception '지금 글이 많이 올라오고 있어요. 잠시 뒤 다시 올려 주세요';
  end if;
  return new;
end $$;
revoke all on function public.trip_posts_limit() from public, anon, authenticated;
create trigger trip_posts_limit before insert on public.trip_posts
  for each row execute function public.trip_posts_limit();

commit;
