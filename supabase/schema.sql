-- 어데GO 여행 기록장 · 단일 테이블 (황혜빈/spec/data-security-spec.md 기준 · 2026-12-15)
-- 사용법: Supabase 대시보드 → SQL Editor에 붙여 넣고 Run.
-- 별명 · 좋아요 · 댓글 · 사진 · 위치는 저장하지 않는다. 빈 값은 0이 아니라 null.

create table if not exists public.trip_posts (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  title text not null check (char_length(title) between 1 and 80),
  body text check (body is null or char_length(body) <= 3000),
  route_code text not null check (route_code like 'AGO1:%' and char_length(route_code) < 20000)
);

-- 1) RLS 켜기 (끄면 누구나 테이블을 지우거나 덮어쓸 수 있다)
alter table public.trip_posts enable row level security;

-- 2) 익명 읽기 허용 (목록) · drop … if exists: 다시 Run 해도 멈추지 않게
drop policy if exists "public_read_trip_posts" on public.trip_posts;
create policy "public_read_trip_posts"
on public.trip_posts for select to anon
using (true);

-- 3) 익명 쓰기 허용 (검사를 통과한 글만)
drop policy if exists "public_insert_trip_posts" on public.trip_posts;
create policy "public_insert_trip_posts"
on public.trip_posts for insert to anon
with check (
  char_length(title) between 1 and 80
  and (body is null or char_length(body) <= 3000)
  and route_code like 'AGO1:%' and char_length(route_code) < 20000
);

-- 4) 권한 (없으면 permission denied 42501)
grant select, insert on public.trip_posts to anon;

-- 5) 쓰기 횟수 제한 (공개 키로 끝없이 INSERT하는 것을 막음 · 2026-12-15 코드 리뷰)
--    최근 1분 동안 들어온 글이 10건 이상이면 새 글을 거절한다(테이블 전체 기준).
--    이미 테이블을 만든 뒤라면 이 5) 부분만 SQL Editor에서 다시 Run 하면 된다.
create or replace function public.trip_posts_rate_limit()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if (select count(*) from public.trip_posts where created_at > now() - interval '1 minute') >= 10 then
    raise exception 'too many posts, try again later' using errcode = 'P0001';
  end if;
  return new;
end;
$$;

drop trigger if exists trip_posts_rate_limit on public.trip_posts;
create trigger trip_posts_rate_limit
before insert on public.trip_posts
for each row execute function public.trip_posts_rate_limit();

-- UPDATE · DELETE 정책과 권한은 일부러 만들지 않는다 = 익명 수정 · 삭제 차단.
-- service_role(Secret) 키는 이 기능에서 쓰지 않는다.
