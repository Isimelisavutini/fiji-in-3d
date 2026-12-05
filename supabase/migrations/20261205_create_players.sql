-- One row per signed-in player. Last spot only, never a route history. (Applied 2026-12-05.)
create table if not exists public.players (
  id uuid primary key references auth.users(id) on delete cascade,
  player_name text not null check (char_length(player_name) between 1 and 24),
  mode text not null default 'walk' check (mode in ('walk','drive')),
  person text not null default 'sulu-blue',
  car text not null default 'hatchback',
  start_town text not null default 'suva',
  live_location boolean not null default false,
  last_lat double precision check (last_lat between -90 and 90),
  last_lng double precision check (last_lng between -180 and 180),
  last_place text,
  last_seen_at timestamptz,
  settings jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.players enable row level security;
create policy "players read own row" on public.players for select to authenticated using ((select auth.uid()) = id);
create policy "players insert own row" on public.players for insert to authenticated with check ((select auth.uid()) = id);
create policy "players update own row" on public.players for update to authenticated using ((select auth.uid()) = id) with check ((select auth.uid()) = id);

create or replace function public.touch_players_updated_at() returns trigger
language plpgsql set search_path = '' as $$
begin new.updated_at := now(); return new; end $$;
create trigger players_touch before update on public.players for each row execute function public.touch_players_updated_at();

-- Delete my account: removes the signed-in user, which also removes their players row.
create or replace function public.delete_my_account() returns void
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'not signed in'; end if;
  delete from auth.users where id = auth.uid();
end $$;
revoke all on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;
