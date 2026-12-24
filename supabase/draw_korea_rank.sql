-- 전국 순위: 점수는 채점 서버(함수 draw-korea-rank)만 올릴 수 있다. 브라우저는 이 함수를 직접 부를 수 없다.
create table if not exists public.draw_korea_rate(k text not null, t timestamptz not null, n int not null default 1, primary key(k,t));
create table if not exists public.draw_korea_sig(sig text primary key, pid uuid not null, at timestamptz not null default now());
alter table public.draw_korea_rate enable row level security;
alter table public.draw_korea_sig enable row level security;
revoke all on public.draw_korea_rate, public.draw_korea_sig from public, anon, authenticated;

-- p_ip: 날마다 바뀌는 IP 해시, p_sig: 그림 해시, p_ok: 손으로 그린 것으로 보이는가.
-- 한도를 넘거나 수상하면 순위는 보여 주되 기록하지 않는다(rec=false).
create or replace function public.draw_korea_rank(p_pid uuid, p_mode int, p_score int, p_ip text, p_sig text, p_ok boolean)
returns jsonb language plpgsql security definer set search_path to '' as $$
declare v_new boolean; v_ok boolean := coalesce(p_ok,false); v_n int; v_day int; v_owner uuid; v_old smallint; r jsonb;
  v_ten timestamptz := to_timestamp(floor(extract(epoch from now())/600)*600); v_today timestamptz := date_trunc('day',now());
begin
  if p_pid is null or p_mode is null or p_mode not in (0,1) or p_score is null or p_score not between 0 and 1000 or p_ip is null or p_sig is null then
    raise exception 'bad input' using errcode = '22023';
  end if;
  v_new := not exists(select 1 from public.draw_korea_best where mode = p_mode and pid = p_pid);
  if v_ok then -- 한 사람은 10분에 30번까지
    insert into public.draw_korea_rate as q(k,t) values ('p:'||p_pid,v_ten) on conflict (k,t) do update set n = q.n+1 returning n into v_n;
    v_ok := v_n <= 30;
  end if;
  if v_ok and v_new then -- 새 참가자는 한 인터넷에서 10분에 40명, 하루 300명까지
    insert into public.draw_korea_rate as q(k,t) values ('i:'||p_ip,v_ten) on conflict (k,t) do update set n = q.n+1 returning n into v_n;
    insert into public.draw_korea_rate as q(k,t) values ('d:'||p_ip,v_today) on conflict (k,t) do update set n = q.n+1 returning n into v_day;
    v_ok := v_n <= 40 and v_day <= 300;
  end if;
  if v_ok then -- 남이 이미 낸 그림과 똑같으면 복사한 것
    insert into public.draw_korea_sig(sig,pid) values (p_sig,p_pid) on conflict do nothing;
    select pid into v_owner from public.draw_korea_sig where sig = p_sig;
    v_ok := v_owner = p_pid;
  end if;
  if random() < .01 then
    delete from public.draw_korea_rate where t < now() - interval '2 days';
    delete from public.draw_korea_sig where at < now() - interval '30 days';
  end if;
  if v_ok then return public.draw_korea_submit(p_pid,p_mode,p_score) || '{"rec":true}'; end if;
  select best into v_old from public.draw_korea_best where mode = p_mode and pid = p_pid;
  select jsonb_build_object('n', coalesce(sum(n),0) + (case when v_old is null then 1 else 0 end),
    'above', coalesce(sum(n) filter (where s > p_score),0) - (case when v_old > p_score then 1 else 0 end), 'rec', false)
    into r from public.draw_korea_hist where mode = p_mode;
  return r;
end $$;
revoke all on function public.draw_korea_rank(uuid,int,int,text,text,boolean) from public, anon, authenticated;
grant execute on function public.draw_korea_rank(uuid,int,int,text,text,boolean) to service_role;

-- 새 게임 화면이 공개된 뒤에 실행한다: 브라우저가 점수를 직접 올리던 옛 길을 닫는다
-- revoke execute on function public.draw_korea_submit(uuid,int,int) from public, anon, authenticated;
