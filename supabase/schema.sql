-- 어데GO 여행 기록장 · Supabase 설정 (sunghan/spec/data-security-spec.md 기준)
-- SQL Editor에 전체를 붙여 넣고 실행한다. 여러 번 실행해도 결과가 같다.
-- 로그인 없음. anon은 읽기(select)·쓰기(insert)만 하고, 고치기·지우기는 막는다.
begin;

-- ① 테이블
create table if not exists public.trip_posts (
  id         uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  title      text not null check (char_length(btrim(title)) between 1 and 60),
  body       text not null check (char_length(btrim(body))  between 1 and 300),
  trip_code  text check (trip_code is null or (trip_code like 'AGO1:%' and char_length(trip_code) <= 40000))
);
create index if not exists trip_posts_created_at_idx on public.trip_posts (created_at desc);

-- ③ RLS + 권한 + 정책
alter table public.trip_posts enable row level security;

revoke all on public.trip_posts from public, anon, authenticated;
grant usage on schema public to anon;
grant select, insert (title, body, trip_code) on public.trip_posts to anon;  -- id·created_at은 DB가 채운다

drop policy if exists "trip_posts 읽기" on public.trip_posts;
create policy "trip_posts 읽기" on public.trip_posts
  for select to anon using (true);

drop policy if exists "trip_posts 쓰기" on public.trip_posts;
create policy "trip_posts 쓰기" on public.trip_posts
  for insert to anon with check (
    char_length(btrim(title)) between 1 and 60
    and char_length(btrim(body)) between 1 and 300
    and (trip_code is null or (trip_code like 'AGO1:%' and char_length(trip_code) <= 40000))
  );
-- update·delete: 권한도 정책도 주지 않는다 → 막힘

-- 스팸 막기(로그인이 없어 사람을 구분하지 않고 글 내용·시각만 본다. IP는 저장하지 않는다)
--  · 같은 제목·본문을 10분 안에 다시 올리면 막는다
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
drop trigger if exists trip_posts_limit on public.trip_posts;
create trigger trip_posts_limit before insert on public.trip_posts
  for each row execute function public.trip_posts_limit();

-- ② 초기 데이터 3건 (표가 비어 있을 때만 넣는다 → 다시 실행해도 겹치지 않음)
insert into public.trip_posts (title, body, trip_code)
select v.title, v.body, null
from (values
  ('[예시] 김해공항 내려서 바로 해운대',
   '공항에서 경전철과 지하철을 갈아타고 해운대에 갔어요. 짐은 역 보관함에 두고 바다부터 걸었어요. 저녁에는 더베이101 쪽 야경을 봤어요.'),
  ('[예시] 부산역 도착, 반나절 원도심',
   '부산역에서 내려 차이나타운을 지나 초량 이바구길을 걸었어요. 오후에는 지하철로 남포동에 가서 국제시장과 용두산공원을 둘러봤어요.'),
  ('[예시] 아이랑 광안리 하루',
   '아이 둘과 함께라 많이 걷지 않게 짰어요. 오전에는 광안리 바닷가에서 놀고, 오후에는 버스로 이동해 쉬엄쉬엄 다녔어요.')
) as v(title, body)
where not exists (select 1 from public.trip_posts);

commit;
