-- 어데GO 여행 기록장 · 이미 만든 DB에 덧붙이는 변경 (2026-12-15, sunghan/qa/code-review-d25.md 보통 2건)
-- schema.sql을 이미 실행한 Supabase 프로젝트에서, SQL Editor에 전체를 붙여 넣고 한 번 실행한다.
-- 새로 만드는 프로젝트는 schema.sql만 실행하면 된다(같은 내용이 들어 있다). 여러 번 실행해도 결과가 같다.
begin;

-- 1) trip_code 길이 상한: 표 check와 쓰기 정책 둘 다
alter table public.trip_posts drop constraint if exists trip_posts_trip_code_check;
alter table public.trip_posts add constraint trip_posts_trip_code_check
  check (trip_code is null or (trip_code like 'AGO1:%' and char_length(trip_code) <= 40000));

alter policy "trip_posts 쓰기" on public.trip_posts
  with check (
    char_length(btrim(title)) between 1 and 60
    and char_length(btrim(body)) between 1 and 300
    and (trip_code is null or (trip_code like 'AGO1:%' and char_length(trip_code) <= 40000))
  );

-- 2) 스팸 막기(로그인이 없어 사람을 구분하지 않고 글 내용 · 시각만 본다. IP는 저장하지 않는다)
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
drop trigger if exists trip_posts_limit on public.trip_posts;
create trigger trip_posts_limit before insert on public.trip_posts
  for each row execute function public.trip_posts_limit();

commit;
