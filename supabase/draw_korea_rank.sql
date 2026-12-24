-- 전국 순위: 점수는 채점 서버(함수 draw-korea-rank)만 올릴 수 있다. 브라우저는 이 함수를 직접 부를 수 없다.
create table if not exists public.draw_korea_rate(k text not null, t timestamptz not null, n int not null default 1, primary key(k,t));
create table if not exists public.draw_korea_sig(sig text primary key, pid uuid not null, at timestamptz not null default now());
alter table public.draw_korea_rate enable row level security;
alter table public.draw_korea_sig enable row level security;
revoke all on public.draw_korea_rate, public.draw_korea_sig from public, anon, authenticated;

-- 한 판이 한 명이다. 한 사람이 열 번 하면 열 명으로 센다. draw_korea_hist: 모드·점수별 판 수, draw_korea_best: 사람별 최고 기록
-- 기록하는 함수. 서버 전용. n: 전체 인원(판 수), above: 이번 점수보다 높은 판 수
create or replace function public.draw_korea_record(p_pid uuid, p_mode int, p_score int)
returns jsonb language plpgsql security definer set search_path to '' as $$
declare r jsonb;
begin
  if p_pid is null or p_mode is null or p_mode not in (0,1) or p_score is null or p_score not between 0 and 1000 then
    raise exception 'bad input' using errcode = '22023';
  end if;
  insert into public.draw_korea_best as b(mode,pid,best) values (p_mode,p_pid,p_score)
    on conflict (mode,pid) do update set best = excluded.best, updated_at = now() where excluded.best > b.best;
  update public.draw_korea_hist set n = n + 1 where mode = p_mode and s = p_score;
  select jsonb_build_object('n', coalesce(sum(n),0), 'above', coalesce(sum(n) filter (where s > p_score),0))
    into r from public.draw_korea_hist where mode = p_mode;
  return r;
end $$;
revoke all on function public.draw_korea_record(uuid,int,int) from public, anon, authenticated;
grant execute on function public.draw_korea_record(uuid,int,int) to service_role;

-- 기록 없이 순위만 보기. 기록되지 않은 이번 판도 한 명으로 쳐서 보여 준다
create or replace function public.draw_korea_peek(p_pid uuid, p_mode int, p_score int)
returns jsonb language plpgsql stable security definer set search_path to '' as $$
declare r jsonb;
begin
  if p_pid is null or p_mode is null or p_mode not in (0,1) or p_score is null or p_score not between 0 and 1000 then
    raise exception 'bad input' using errcode = '22023';
  end if;
  select jsonb_build_object('n', coalesce(sum(n),0) + 1, 'above', coalesce(sum(n) filter (where s > p_score),0), 'rec', false)
    into r from public.draw_korea_hist where mode = p_mode;
  return r;
end $$;
revoke all on function public.draw_korea_peek(uuid,int,int) from public, anon, authenticated;
grant execute on function public.draw_korea_peek(uuid,int,int) to service_role;

-- 옛 화면이 부르는 이름: 순위만 보여 주고 기록하지 않는다. 새 화면이 공개되고 나면 지워도 된다
create or replace function public.draw_korea_submit(p_pid uuid, p_mode int, p_score int)
returns jsonb language sql stable security definer set search_path to '' as $$ select public.draw_korea_peek(p_pid,p_mode,p_score) $$;
revoke all on function public.draw_korea_submit(uuid,int,int) from public, anon, authenticated;
grant execute on function public.draw_korea_submit(uuid,int,int) to anon;

-- 순위표에 거는 그림. 모드마다 점수가 가장 높은 5장과 가장 낮은 5장만 남기고 나머지는 지운다.
-- pid: 그린 브라우저의 임의 번호(화면에는 안 내보낸다), nick: 닉네임(없으면 익명), d: {"g":[본토 좌표×100],"i":[섬 x,y,반지름×100]}
create table if not exists public.draw_korea_top(
  id bigint generated always as identity primary key, mode smallint not null check (mode in (0,1)), score smallint not null check (score between 0 and 1000),
  d jsonb not null, pid uuid not null, nick text check (char_length(nick) between 1 and 10), at timestamptz not null default now());
create index if not exists draw_korea_top_i on public.draw_korea_top(mode, score desc, id);
alter table public.draw_korea_top enable row level security;
revoke all on public.draw_korea_top from public, anon, authenticated;

-- 잘 그린 5장(p_worst=false)이나 못 그린 5장(true). k: 그쪽 끝에서 센 순위(동점은 같은 순위), s: 점수×10, id·d: 그림(없으면 null), nick: 닉네임
-- 동점이면 잘 그린 쪽은 먼저 그린 사람, 못 그린 쪽은 나중에 그린 사람이 앞
create or replace function public.draw_korea_board(p_mode int, p_worst boolean default false)
returns jsonb language sql stable security definer set search_path to '' as $$
  with h as (select s, n, x, sum(n) over (order by x) - n as ahead
      from (select s, n, case when p_worst then s else -s end as x from public.draw_korea_hist where mode = p_mode and n > 0) q order by x limit 5),
  t as (select id, score, d, nick, row_number() over (partition by score order by case when p_worst then -id else id end) as i from public.draw_korea_top where mode = p_mode),
  e as (select h.s, h.x, h.ahead + 1 as k, g.i, t.id, t.d, t.nick from h cross join lateral generate_series(1, least(h.n, 5)) as g(i)
    left join t on t.score = h.s and t.i = g.i order by h.x, g.i limit 5)
  select jsonb_build_object('n', (select coalesce(sum(n),0) from public.draw_korea_hist where mode = p_mode),
    'top', coalesce((select jsonb_agg(jsonb_build_object('k',k,'s',s,'id',id,'d',d,'nick',nick) order by x, i) from e), '[]'::jsonb));
$$;
revoke all on function public.draw_korea_board(int,boolean) from public, anon, authenticated;
grant execute on function public.draw_korea_board(int,boolean) to service_role;

-- 닉네임 달기. 그 그림을 그린 브라우저만 바꿀 수 있다. 욕설 거르기는 채점 서버가 한다
create or replace function public.draw_korea_nick(p_pid uuid, p_id bigint, p_nick text)
returns boolean language plpgsql security definer set search_path to '' as $$
begin
  update public.draw_korea_top set nick = p_nick where id = p_id and pid = p_pid;
  return found;
end $$;
revoke all on function public.draw_korea_nick(uuid,bigint,text) from public, anon, authenticated;
grant execute on function public.draw_korea_nick(uuid,bigint,text) to service_role;

-- 운영자용: 랭킹에 걸린 그림을 누가 그렸는지. Supabase SQL 편집기에서 select * from draw_korea_who;
-- code가 같으면 같은 브라우저에서 그린 것. 브라우저 화면에서는 못 본다
create or replace view public.draw_korea_who with (security_invoker = true) as
  select t.id, case t.mode when 1 then '눈 감고' else '눈 뜨고' end as mode, round(t.score / 10.0, 1) as score, coalesce(t.nick,'익명') as nick, left(t.pid::text,8) as code,
    count(*) over (partition by t.pid) as pics, round(b.best / 10.0, 1) as best, date_trunc('second', t.at at time zone 'Asia/Seoul') as at, t.pid
  from public.draw_korea_top t left join public.draw_korea_best b on b.mode = t.mode and b.pid = t.pid order by t.mode, t.score desc, t.id;
revoke all on public.draw_korea_who from public, anon, authenticated;

-- p_draw: 순위표에 걸 그림. 양쪽 5등 안이면 남기고 그 번호(top)와 순위(hi: 잘 그린 쪽, lo: 뒤에서)를 돌려준다.
-- p_ip: 날마다 바뀌는 IP 해시, p_sig: 그림 해시, p_ok: 손으로 그린 것으로 보이는가.
-- 한도를 넘거나 수상하면 순위는 보여 주되 기록하지 않는다(rec=false).
drop function if exists public.draw_korea_rank(uuid,int,int,text,text,boolean);
create or replace function public.draw_korea_rank(p_pid uuid, p_mode int, p_score int, p_ip text, p_sig text, p_ok boolean, p_draw jsonb default null)
returns jsonb language plpgsql security definer set search_path to '' as $$
declare v_ok boolean := coalesce(p_ok,false); v_n int; v_owner uuid; v_first boolean; v_top bigint; r jsonb;
  v_ten timestamptz := to_timestamp(floor(extract(epoch from now())/600)*600);
begin
  if p_pid is null or p_mode is null or p_mode not in (0,1) or p_score is null or p_score not between 0 and 1000 or p_ip is null or p_sig is null then
    raise exception 'bad input' using errcode = '22023';
  end if;
  if v_ok then -- 기계가 쏟아붓는 것만 막는다: 한 인터넷에서 10분에 3000판까지
    insert into public.draw_korea_rate as q(k,t) values ('i:'||p_ip,v_ten) on conflict (k,t) do update set n = q.n+1 returning n into v_n;
    v_ok := v_n <= 3000;
  end if;
  if v_ok then -- 남이 이미 낸 그림과 똑같으면 복사한 것
    insert into public.draw_korea_sig(sig,pid) values (p_sig,p_pid) on conflict do nothing;
    v_first := found;
    select pid into v_owner from public.draw_korea_sig where sig = p_sig;
    v_ok := v_owner = p_pid;
  end if;
  if random() < .01 then
    delete from public.draw_korea_rate where t < now() - interval '2 days';
    delete from public.draw_korea_sig where at < now() - interval '30 days';
  end if;
  if v_ok and v_first then
    r := public.draw_korea_record(p_pid,p_mode,p_score) || '{"rec":true}';
    if p_draw is not null then
      insert into public.draw_korea_top(mode,score,d,pid) values (p_mode,p_score,p_draw,p_pid) returning id into v_top;
      delete from public.draw_korea_top where mode = p_mode and id not in
        ((select id from public.draw_korea_top where mode = p_mode order by score desc, id limit 5) union
         (select id from public.draw_korea_top where mode = p_mode order by score, id desc limit 5));
      if exists (select 1 from public.draw_korea_top where id = v_top) then
        r := r || jsonb_build_object('top', v_top,
          'hi', (select e->'k' from jsonb_array_elements(public.draw_korea_board(p_mode,false)->'top') e where (e->>'id')::bigint = v_top),
          'lo', (select e->'k' from jsonb_array_elements(public.draw_korea_board(p_mode,true)->'top') e where (e->>'id')::bigint = v_top));
      end if;
    end if;
    return r;
  end if;
  if v_ok then -- '다시' 버튼 등으로 같은 판이 또 온 것: 이미 셌으니 더하지 않는다
    r := public.draw_korea_peek(p_pid,p_mode,p_score);
    return r || jsonb_build_object('n', (r->>'n')::bigint - 1, 'rec', true);
  end if;
  return public.draw_korea_peek(p_pid,p_mode,p_score);
end $$;
revoke all on function public.draw_korea_rank(uuid,int,int,text,text,boolean,jsonb) from public, anon, authenticated;
grant execute on function public.draw_korea_rank(uuid,int,int,text,text,boolean,jsonb) to service_role;
