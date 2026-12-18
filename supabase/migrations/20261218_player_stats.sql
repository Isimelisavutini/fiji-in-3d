-- How many players there are, for the "N players" count in the game and for reports. Counts only: no names, no places.
-- Applied to the virtual-city Supabase project on 2026-12-18.
create or replace function public.player_stats()
returns table (players bigint, active_today bigint, drivers bigint)
language sql stable security definer set search_path = '' as $$
  select count(*),
         count(*) filter (where greatest(last_seen_at, updated_at) > now() - interval '24 hours'),
         count(*) filter (where mode = 'drive')
  from public.players
$$;
revoke all on function public.player_stats() from public;
grant execute on function public.player_stats() to anon, authenticated;
