begin;
create schema if not exists arcade;
revoke all on schema arcade from public, anon, authenticated;
create table arcade.runs (
  attempt_id uuid primary key,
  player_id uuid not null,
  nickname text not null check (length(nickname) between 1 and 24 and nickname !~ '[[:cntrl:]]'),
  score integer not null check (score between 0 and 10000),
  best_streak integer not null check (best_streak between 0 and 1000),
  deer_caught integer not null check (deer_caught between 0 and 10),
  posted timestamptz not null default now()
);
alter table arcade.runs enable row level security;
revoke all on arcade.runs from public, anon, authenticated;
create index on arcade.runs (player_id,score desc,posted,attempt_id);

create function public.rudolph_submit_score(p_attempt_id uuid,p_player_id uuid,
  p_nickname text,p_score integer,p_best_streak integer,p_deer_caught integer)
returns boolean language sql security definer set search_path = '' as $$
  insert into arcade.runs(attempt_id,player_id,nickname,score,best_streak,deer_caught)
  values(p_attempt_id,p_player_id,btrim(p_nickname),p_score,p_best_streak,p_deer_caught)
  on conflict (attempt_id) do nothing;
  select true;
$$;

create function public.rudolph_leaderboard()
returns table(nickname text,score integer,best_streak integer,deer_caught integer)
language sql stable security definer set search_path = '' as $$
  select r.nickname,r.score,r.best_streak,r.deer_caught from (
    select distinct on (player_id) * from arcade.runs
    order by player_id,score desc,posted,attempt_id
  ) r order by r.score desc,r.posted,r.attempt_id limit 100;
$$;
revoke execute on function public.rudolph_submit_score(uuid,uuid,text,integer,integer,integer), public.rudolph_leaderboard() from public;
grant execute on function public.rudolph_submit_score(uuid,uuid,text,integer,integer,integer), public.rudolph_leaderboard() to anon, authenticated;
commit;
