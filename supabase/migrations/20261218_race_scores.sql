-- Shared high scores for the race routes (race/frontend/). Applied to the virtual-city Supabase project on 2026-12-18.
-- One row per finished race by a signed-in player. The name is taken from the player's own players row, never typed in,
-- so nobody can post under someone else's name. The table itself can't be read: top_race_scores() hands out only
-- the top 10 per route (name, car, time, date), never who they are or anything else about them.
create table if not exists public.race_scores (
  id bigint generated always as identity primary key,
  player_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  track text not null check (track ~ '^[a-z0-9-]{2,40}(:rev)?$'),
  car text not null check (char_length(car) between 1 and 40),
  name text not null default '' check (char_length(name) <= 24),
  ms integer not null check (ms between 60000 and 14400000),   -- 1 minute to 4 hours
  created_at timestamptz not null default now()
);
create index if not exists race_scores_track_ms on public.race_scores (track, ms);
create index if not exists race_scores_player on public.race_scores (player_id);
alter table public.race_scores enable row level security;
-- signed-in players add their own times; no reading, changing or deleting rows directly
create policy "race scores insert own" on public.race_scores for insert to authenticated
  with check ((select auth.uid()) = player_id);

-- the name and owner always come from the signed-in player
create or replace function public.race_scores_fill() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  new.player_id := auth.uid();
  if new.player_id is null then raise exception 'sign in to post a time'; end if;
  select coalesce(p.player_name, 'Player') into new.name from public.players p where p.id = new.player_id;
  if new.name is null or new.name = '' then new.name := 'Player'; end if;
  new.created_at := now();
  -- no more than 30 times an hour per player
  if (select count(*) from public.race_scores s where s.player_id = new.player_id and s.created_at > now() - interval '1 hour') >= 30 then
    raise exception 'too many times posted, try again later';
  end if;
  return new;
end $$;
drop trigger if exists race_scores_fill on public.race_scores;
create trigger race_scores_fill before insert on public.race_scores for each row execute function public.race_scores_fill();

-- the top 10 for a route: each player's best time once
create or replace function public.top_race_scores(p_track text)
returns table (name text, car text, ms integer, created_at timestamptz, mine boolean)
language sql stable security definer set search_path = '' as $$
  select b.name, b.car, b.ms, b.created_at, b.player_id = auth.uid()
  from (
    select distinct on (s.player_id) s.player_id, s.name, s.car, s.ms, s.created_at
    from public.race_scores s where s.track = p_track
    order by s.player_id, s.ms, s.created_at
  ) b
  order by b.ms, b.created_at
  limit 10
$$;
revoke all on function public.top_race_scores(text) from public;
grant execute on function public.top_race_scores(text) to anon, authenticated;

-- 2026-12-18, applied: realistic driving keeps its own tables (route:real, route:rev:real)
alter table public.race_scores drop constraint if exists race_scores_track_check;
alter table public.race_scores add constraint race_scores_track_check check (track ~ '^[a-z0-9-]{2,40}(:rev)?(:real)?$');
